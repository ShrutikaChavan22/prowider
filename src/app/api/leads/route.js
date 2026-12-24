
import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { createAndDistributeLead } from "@/lib/lead-distribution";


export async function POST(request) {
  try {
    const body = await request.json();

    const customerName = String(body.customerName || "").trim();
    const mobile = String(body.mobile || "").replace(/\s+/g, "");
    const city = String(body.city || "").trim();
    const description = String(body.description || "").trim();
    const serviceId = Number(body.serviceId);

    if (
      !customerName ||
      !mobile ||
      !city ||
      !description ||
      !Number.isInteger(serviceId)
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Please provide all required fields.",
        },
        { status: 400 }
      );
    }

    if (!/^[6-9]\d{9}$/.test(mobile)) {
      return NextResponse.json(
        {
          success: false,
          message: "Enter a valid 10-digit Indian mobile number.",
        },
        { status: 400 }
      );
    }

    if (![1, 2, 3].includes(serviceId)) {
      return NextResponse.json(
        {
          success: false,
          message: "Please select a valid service.",
        },
        { status: 400 }
      );
    }

    if (
      customerName.length > 100 ||
      city.length > 100 ||
      description.length > 2000
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "One or more fields exceed the allowed length.",
        },
        { status: 400 }
      );
    }

    const service = await prisma.service.findUnique({
      where: { id: serviceId },
    });

    if (!service) {
      return NextResponse.json(
        {
          success: false,
          message: "Selected service was not found.",
        },
        { status: 404 }
      );
    }

    const result = await createAndDistributeLead({
      customerName,
      mobile,
      city,
      description,
      serviceId,
    });

    return NextResponse.json(
      {
        success: true,
        message: result.message,
        lead: result.lead,
        allocatedProviders: result.allocatedProviders,
      },
      { status: result.lead.status === "ALLOCATED" ? 201 : 202 }
    );
  } catch (error) {
    console.error("Lead API error:", error);

    if (error.code === "DUPLICATE_LEAD") {
      return NextResponse.json(
        {
          success: false,
          message: error.message,
        },
        { status: 409 }
      );
    }

    return NextResponse.json(
      {
        success: false,
        message: "Unable to submit your request. Please try again.",
      },
      { status: 500 }
    );
  }
}
