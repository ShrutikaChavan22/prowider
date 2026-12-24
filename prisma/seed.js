
const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

async function main() {
  console.log("Starting Prowider database seeding...");

  // Create the 3 services
  const service1 = await prisma.service.upsert({
    where: { name: "Service 1" },
    update: {},
    create: { name: "Service 1" },
  });

  const service2 = await prisma.service.upsert({
    where: { name: "Service 2" },
    update: {},
    create: { name: "Service 2" },
  });

  const service3 = await prisma.service.upsert({
    where: { name: "Service 3" },
    update: {},
    create: { name: "Service 3" },
  });

  const services = [service1, service2, service3];

  // Create the 8 providers
  const providers = [];

  for (let i = 1; i <= 8; i++) {
    const provider = await prisma.provider.upsert({
      where: { email: `provider${i}@prowider.com` },
      update: {},
      create: {
        name: `Provider ${i}`,
        email: `provider${i}@prowider.com`,
        status: "ACTIVE",
        monthlyQuota: 10,
        receivedCount: 0,
      },
    });

    providers.push(provider);
  }

  // Provider-service mapping
  const providerServiceMapping = {
    1: [1, 3],
    2: [1, 3],
    3: [1, 3],
    4: [1, 3],
    5: [2, 3],
    6: [2, 3],
    7: [2, 3],
    8: [2, 3],
  };

  const providerServices = [];

  for (const [providerNumber, serviceNumbers] of Object.entries(
    providerServiceMapping
  )) {
    for (const serviceNumber of serviceNumbers) {
      providerServices.push({
        providerId: providers[Number(providerNumber) - 1].id,
        serviceId: services[serviceNumber - 1].id,
      });
    }
  }

  await prisma.providerService.createMany({
    data: providerServices,
    skipDuplicates: true,
  });

  console.log("Successfully created 3 services and 8 providers!");
  console.log("Provider-service relationships created:", providerServices.length);
}

main()
  .catch((error) => {
    console.error("Seeding failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
