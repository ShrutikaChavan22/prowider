
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import prisma from "@/lib/prisma";
import { sendProviderNotification } from "@/lib/email";
import { verifyTestToolsSession } from "@/lib/test-tools-auth";

export async function POST() {
  try {
    // Protect the email processing API.
    const cookieStore = await cookies();
    const session = cookieStore.get("test_tools_session")?.value;

    if (!verifyTestToolsSession(session)) {
      return NextResponse.json(
        { success: false, message: "Unauthorized. Please log in to Test Tools." },
        { status: 401 }
      );
    }

    const now = new Date();

    const notifications = await prisma.notification.findMany({
      where: {
        status: { in: ["PENDING", "FAILED"] },
        OR: [
          { nextAttemptAt: null },
          { nextAttemptAt: { lte: now } },
        ],
      },
      orderBy: { createdAt: "asc" },
      take: 50,
      include: {
        lead: {
          include: { service: true },
        },
        provider: true,
      },
    });

    const results = [];

    for (const notification of notifications) {
      // Claim this notification for 10 minutes to reduce duplicate sends.
      const claimUntil = new Date(Date.now() + 10 * 60 * 1000);

      const claim = await prisma.notification.updateMany({
        where: {
          id: notification.id,
          status: { in: ["PENDING", "FAILED"] },
          OR: [
            { nextAttemptAt: null },
            { nextAttemptAt: { lte: new Date() } },
          ],
        },
        data: {
          nextAttemptAt: claimUntil,
          attempts: { increment: 1 },
        },
      });

      if (claim.count !== 1) continue;

      const attemptNumber = notification.attempts + 1;

      try {
        await sendProviderNotification({
          providerName: notification.provider.name,
          providerEmail: notification.provider.email,
          leadId: notification.lead.id,
          customerName: notification.lead.customerName,
          mobile: notification.lead.mobile,
          city: notification.lead.city,
          serviceName: notification.lead.service.name,
          description: notification.lead.description,
        });

        await prisma.notification.update({
          where: { id: notification.id },
          data: {
            status: "SENT",
            sentAt: new Date(),
            lastError: null,
            nextAttemptAt: null,
          },
        });

        results.push({
          notificationId: notification.id,
          provider: notification.provider.name,
          status: "SENT",
        });
      } catch (error) {
        const delayMinutes = Math.min(
          60,
          5 * Math.pow(2, attemptNumber - 1)
        );

        await prisma.notification.update({
          where: { id: notification.id },
          data: {
            status: "FAILED",
            lastError: String(error.message || error).slice(0, 1000),
            nextAttemptAt: new Date(
              Date.now() + delayMinutes * 60 * 1000
            ),
          },
        });

        results.push({
          notificationId: notification.id,
          provider: notification.provider.name,
          status: "FAILED",
          retryAfterMinutes: delayMinutes,
        });
      }
    }

    return NextResponse.json({
      success: true,
      processed: results.length,
      results,
      message: "Notification processing completed.",
    });
  } catch (error) {
    console.error("Notification processing error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Notification processing failed.",
      },
      { status: 500 }
    );
  }
}
