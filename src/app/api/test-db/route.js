
import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function GET() {
  try {
    const services = await prisma.service.findMany({
      orderBy: { id: "asc" },
    });

    const providers = await prisma.provider.findMany({
      orderBy: { id: "asc" },
    });

    return NextResponse.json({
      success: true,
      message: "Prowider database connected successfully!",
      totalServices: services.length,
      totalProviders: providers.length,
      services,
      providers,
    });
  } catch (error) {
    console.error("Database test error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Database connection failed.",
      },
      { status: 500 }
    );
  }
}
