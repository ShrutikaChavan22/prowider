
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createHmac, randomUUID } from "crypto";
import { verifyTestToolsSession } from "@/lib/test-tools-auth";

export async function POST(request) {
  try {
    const cookieStore = await cookies();
    const session = cookieStore.get("test_tools_session")?.value;

    if (!verifyTestToolsSession(session)) {
      return NextResponse.json(
        { success: false, message: "Unauthorized. Please log in." },
        { status: 401 }
      );
    }

    const { providerId, subscriptionId, paymentStatus, eventId } =
      await request.json();

    if (
      !Number.isInteger(providerId) ||
      providerId <= 0 ||
      !Number.isInteger(subscriptionId) ||
      subscriptionId <= 0 ||
      !["SUCCESS", "FAILED"].includes(paymentStatus)
    ) {
      return NextResponse.json(
        { success: false, message: "Invalid simulation details." },
        { status: 400 }
      );
    }

    if (
      eventId !== undefined &&
      (typeof eventId !== "string" ||
        !eventId.trim() ||
        eventId.length > 150)
    ) {
      return NextResponse.json(
        { success: false, message: "Invalid event ID." },
        { status: 400 }
      );
    }

    const secret = process.env.WEBHOOK_SECRET;

    if (!secret) {
      return NextResponse.json(
        { success: false, message: "Webhook secret is missing." },
        { status: 500 }
      );
    }

    const payload = {
      eventId: eventId?.trim() || `test-${randomUUID()}`,
      providerId,
      subscriptionId,
      paymentStatus,
    };

    const rawBody = JSON.stringify(payload);

    const signature = createHmac("sha256", secret)
      .update(rawBody)
      .digest("hex");

    const webhookResponse = await fetch(
      new URL("/api/webhook/payment-success", request.url),
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-webhook-signature": signature,
        },
        body: rawBody,
        cache: "no-store",
      }
    );

    const data = await webhookResponse.json();

    return NextResponse.json(
      {
        success: data.success,
        simulation: true,
        eventId: payload.eventId,
        paymentStatus,
        webhookResult: data,
      },
      { status: webhookResponse.status }
    );
  } catch (error) {
    console.error("Payment simulation error:", error);

    return NextResponse.json(
      { success: false, message: "Payment simulation failed." },
      { status: 500 }
    );
  }
}
