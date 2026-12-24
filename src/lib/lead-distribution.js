
import { Prisma, ProviderStatus } from "@prisma/client";
import prisma from "@/lib/prisma";

const SERVICE_RULES = {
  1: {
    mandatory: [1],
    rotating: [2, 3, 4],
    rotatingCount: 2,
  },
  2: {
    mandatory: [5],
    rotating: [6, 7, 8],
    rotatingCount: 2,
  },
  3: {
    mandatory: [1, 4],
    rotating: [2, 3, 5, 6, 7, 8],
    rotatingCount: 1,
  },
};

function isSameMonth(date1, date2) {
  return (
    date1.getUTCFullYear() === date2.getUTCFullYear() &&
    date1.getUTCMonth() === date2.getUTCMonth()
  );
}

function hasQuota(provider, now) {
  const count = isSameMonth(provider.quotaMonth, now)
    ? provider.receivedCount
    : 0;

  return count < provider.monthlyQuota;
}

function getNextMonthIndex(lastSelectedIndex, total) {
  return (lastSelectedIndex + 1) % total;
}

async function distributeInsideTransaction(tx, leadData) {
  const { customerName, mobile, city, serviceId, description } = leadData;

  const rule = SERVICE_RULES[serviceId];

  if (!rule) {
    throw new Error("Invalid service ID.");
  }

  const now = new Date();

  const allProviderNumbers = [
    ...rule.mandatory,
    ...rule.rotating,
  ];

  // Find providers using their database IDs, not email addresses.
  const providers = await tx.provider.findMany({
    where: {
      id: { in: allProviderNumbers },
    },
    include: {
      services: {
        where: { serviceId },
      },
    },
  });

  const providerMap = new Map(
    providers.map((provider) => [provider.id, provider])
  );

  const mandatoryProviders = rule.mandatory.map((id) =>
    providerMap.get(id)
  );

  const missingMandatory = rule.mandatory.filter(
    (id) => !providerMap.has(id)
  );

  const mandatoryProblems = [];

  if (missingMandatory.length > 0) {
    mandatoryProblems.push(
      `Mandatory provider(s) missing: ${missingMandatory
        .map((id) => `P${id}`)
        .join(", ")}`
    );
  }

  for (const provider of mandatoryProviders.filter(Boolean)) {
    if (provider.status !== ProviderStatus.ACTIVE) {
      mandatoryProblems.push(`${provider.name} is inactive`);
    } else if (!hasQuota(provider, now)) {
      mandatoryProblems.push(
        `${provider.name} has exhausted monthly quota`
      );
    } else if (provider.services.length === 0) {
      mandatoryProblems.push(
        `${provider.name} is not mapped to this service`
      );
    }
  }

  const eligibleRotating = rule.rotating
    .map((id) => providerMap.get(id))
    .filter(
      (provider) =>
        provider &&
        provider.status === ProviderStatus.ACTIVE &&
        hasQuota(provider, now) &&
        provider.services.length > 0
    );

  const rotation = await tx.rotationState.upsert({
    where: { serviceId },
    update: {},
    create: {
      serviceId,
      nextIndex: 0,
    },
  });

  const pendingReasons = [...mandatoryProblems];

  if (eligibleRotating.length < rule.rotatingCount) {
    pendingReasons.push(
      `Only ${eligibleRotating.length} eligible rotating provider(s) available; ${rule.rotatingCount} required`
    );
  }

  const lead = await tx.lead.create({
    data: {
      customerName,
      mobile,
      city,
      description,
      serviceId,
      status: "PENDING",
      pendingReason: pendingReasons.length
        ? pendingReasons.join("; ")
        : null,
    },
  });

  if (pendingReasons.length > 0) {
    return {
      lead,
      allocatedProviders: [],
      message:
        "Lead saved as pending because allocation requirements were not met.",
    };
  }

  const rotatingProviders = rule.rotating.map((id) =>
    providerMap.get(id)
  );

  const selectedRotating = [];
  let lastSelectedIndex = rotation.nextIndex;

  for (let offset = 0; offset < rotatingProviders.length; offset++) {
    const index =
      (rotation.nextIndex + offset) % rotatingProviders.length;

    const provider = rotatingProviders[index];

    if (
      provider &&
      provider.status === ProviderStatus.ACTIVE &&
      hasQuota(provider, now) &&
      provider.services.length > 0
    ) {
      selectedRotating.push(provider);
      lastSelectedIndex = index;

      if (selectedRotating.length === rule.rotatingCount) {
        break;
      }
    }
  }

  const selectedProviders = [
    ...mandatoryProviders,
    ...selectedRotating,
  ];

  if (
    selectedProviders.length !== 3 ||
    selectedProviders.some((provider) => !provider)
  ) {
    throw new Error(
      "Allocation did not produce exactly three providers."
    );
  }

  for (const provider of selectedProviders) {
    const currentMonth = isSameMonth(provider.quotaMonth, now);

    await tx.provider.update({
      where: { id: provider.id },
      data: currentMonth
        ? {
            receivedCount: { increment: 1 },
          }
        : {
            receivedCount: 1,
            quotaMonth: now,
          },
    });
  }

  await tx.leadAllocation.createMany({
    data: selectedProviders.map((provider) => ({
      leadId: lead.id,
      providerId: provider.id,
    })),
  });

  await tx.notification.createMany({
    data: selectedProviders.map((provider) => ({
      leadId: lead.id,
      providerId: provider.id,
      status: "PENDING",
    })),
  });

  await tx.lead.update({
    where: { id: lead.id },
    data: {
      status: "ALLOCATED",
      pendingReason: null,
    },
  });

  await tx.rotationState.update({
    where: { serviceId },
    data: {
      nextIndex: getNextMonthIndex(
        lastSelectedIndex,
        rotatingProviders.length
      ),
    },
  });

  const updatedLead = await tx.lead.findUnique({
    where: { id: lead.id },
    include: {
      service: true,
      allocations: {
        include: {
          provider: true,
        },
      },
    },
  });

  return {
    lead: updatedLead,
    allocatedProviders: selectedProviders.map(
      (provider) => provider.name
    ),
    message: "Lead successfully allocated to three providers.",
  };
}

export async function createAndDistributeLead(leadData) {
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      return await prisma.$transaction(
        async (tx) => distributeInsideTransaction(tx, leadData),
        {
          isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
        }
      );
    } catch (error) {
      if (error.code === "P2034" && attempt < 3) {
        continue;
      }

      if (error.code === "P2002") {
        const duplicateError = new Error(
          "This mobile number has already submitted this service."
        );
        duplicateError.code = "DUPLICATE_LEAD";
        throw duplicateError;
      }

      throw error;
    }
  }

  throw new Error(
    "Could not complete lead allocation. Please try again."
  );
}
