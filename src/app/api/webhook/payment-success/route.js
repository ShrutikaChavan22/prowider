
import { NextResponse } from "next/server";
import { createHmac, timingSafeEqual } from "crypto";
import prisma from "@/lib/prisma";

export async function POST(request) {
  try {
    const secret = process.env.WEBHOOK_SECRET;

    if (!secret) {
      console.error("WEBHOOK_SECRET is missing.");
      return NextResponse.json(
        { success: false, message: "Webhook configuration error." },
        { status: 500 }
      );
    }

    // Read the exact raw body for signature verification.
    const rawBody = await request.text();
    const signature = request.headers.get("x-webhook-signature");

    if (!signature || !/^[a-f0-9]{64}$/i.test(signature)) {
      return NextResponse.json(
        { success: false, message: "Invalid or missing signature." },
        { status: 401 }
      );
    }

    const expectedSignature = createHmac("sha256", secret)
      .update(rawBody)
      .digest("hex");

    const signatureBuffer = Buffer.from(signature, "hex");
    const expectedBuffer = Buffer.from(expectedSignature, "hex");

    if (
      signatureBuffer.length !== expectedBuffer.length ||
      !timingSafeEqual(signatureBuffer, expectedBuffer)
    ) {
      return NextResponse.json(
        { success: false, message: "Webhook signature verification failed." },
        { status: 401 }
      );
    }

    let body;

    try {
      body = JSON.parse(rawBody);
    } catch {
      return NextResponse.json(
        { success: false, message: "Invalid JSON payload." },
        { status: 400 }
      );
    }

    const { eventId, providerId, subscriptionId, paymentStatus } = body;

    if (
      typeof eventId !== "string" ||
      !eventId.trim() ||
      !Number.isInteger(providerId) ||
      providerId <= 0 ||
      !Number.isInteger(subscriptionId) ||
      subscriptionId <= 0 ||
      !["SUCCESS", "FAILED"].includes(paymentStatus)
    ) {
      return NextResponse.json(
        { success: false, message: "Invalid webhook payload." },
        { status: 400 }
      );
    }

    const result = await prisma.$transaction(
      async (tx) => {
        const existingEvent = await tx.paymentEvent.findUnique({
          where: { eventId },
        });

        if (existingEvent) {
          return {
            duplicate: true,
            message: "This payment event was already processed.",
          };
        }

        const subscription = await tx.subscription.findUnique({
          where: { id: subscriptionId },
        });

        if (!subscription || subscription.providerId !== providerId) {
          throw new Error("SUBSCRIPTION_NOT_FOUND");
        }

        await tx.paymentEvent.create({
          data: {
            eventId,
            providerId,
            status: paymentStatus,
            payload: body,
          },
        });

        if (subscription.status !== "PENDING") {
          return {
            duplicate: false,
            message: "Subscription was already processed. No quota reset performed.",
          };
        }

        if (paymentStatus === "SUCCESS") {
          await tx.subscription.update({
            where: { id: subscriptionId },
            data: { status: "ACTIVE" },
          });

          await tx.provider.update({
            where: { id: providerId },
            data: {
              receivedCount: 0,
              monthlyQuota: 10,
              quotaMonth: new Date(),
            },
          });

          return {
            duplicate: false,
            message: "Payment verified. Subscription activated and monthly quota reset to 10.",
          };
        }

        await tx.subscription.update({
          where: { id: subscriptionId },
          data: { status: "FAILED" },
        });

        return {
          duplicate: false,
          message: "Payment failed. Subscription marked as FAILED.",
        };
      },
      {
        isolationLevel: "Serializable",
      }
    );

    return NextResponse.json({
      success: true,
      duplicate: result.duplicate,
      message: result.message,
    });
  } catch (error) {
    if (error.message === "SUBSCRIPTION_NOT_FOUND") {
      return NextResponse.json(
        { success: false, message: "Subscription not found for this provider." },
        { status: 404 }
      );
    }

    if (error.code === "P2002") {
      return NextResponse.json({
        success: true,
        duplicate: true,
        message: "This payment event was already processed.",
      });
    }

    if (error.code === "P2034") {
      return NextResponse.json(
        { success: false, message: "Transaction conflict. Please retry the webhook." },
        { status: 409 }
      );
    }

    console.error("Payment webhook error:", error);

    return NextResponse.json(
      { success: false, message: "Unable to process payment webhook." },
      { status: 500 }
    );
  }
}
