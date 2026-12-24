
import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function POST(request) {
  try {
    const body = await request.json();
    const providerId = Number(body.providerId);

    if (!Number.isInteger(providerId) || providerId <= 0) {
      return NextResponse.json(
        { success: false, message: "A valid provider ID is required." },
        { status: 400 }
      );
    }

    const provider = await prisma.provider.findUnique({
      where: { id: providerId },
      select: {
        id: true,
        name: true,
        email: true,
      },
    });

    if (!provider) {
      return NextResponse.json(
        { success: false, message: "Provider not found." },
        { status: 404 }
      );
    }

    const subscription = await prisma.subscription.create({
      data: {
        providerId,
        status: "PENDING",
      },
    });

    return NextResponse.json(
      {
        success: true,
        message: "Subscription request created. Payment is pending.",
        subscription,
        provider,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Subscription API error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to create subscription.",
      },
      { status: 500 }
    );
  }
}
