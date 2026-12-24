
import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function GET() {
  try {
    const notifications = await prisma.notification.findMany({
      orderBy: {
        createdAt: "desc",
      },
      include: {
        lead: {
          select: {
            id: true,
            customerName: true,
            mobile: true,
            service: {
              select: {
                name: true,
              },
            },
          },
        },
        provider: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    const summary = {
      total: notifications.length,
      pending: notifications.filter((n) => n.status === "PENDING").length,
      sent: notifications.filter((n) => n.status === "SENT").length,
      failed: notifications.filter((n) => n.status === "FAILED").length,
    };

    return NextResponse.json({
      success: true,
      summary,
      notifications,
    });
  } catch (error) {
    console.error("Notifications API error:", error);

    return NextResponse.json(
      { success: false, message: "Could not fetch notifications." },
      { status: 500 }
    );
  }
}
