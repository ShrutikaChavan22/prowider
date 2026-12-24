
import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function GET() {
  try {
    const [
      providers,
      leads,
      totalLeads,
      allocatedLeads,
      pendingLeads,
      subscriptions,
      paymentEvents,
      notifications,
      totalNotifications,
      sentNotifications,
      pendingNotifications,
      failedNotifications,
    ] = await Promise.all([
      prisma.provider.findMany({
        orderBy: { id: "asc" },
        include: {
          services: {
            include: {
              service: true,
            },
          },
        },
      }),

      prisma.lead.findMany({
        orderBy: { createdAt: "desc" },
        include: {
          service: true,
          allocations: {
            include: {
              provider: {
                select: {
                  id: true,
                  name: true,
                },
              },
            },
          },
        },
      }),

      prisma.lead.count(),

      prisma.lead.count({
        where: { status: "ALLOCATED" },
      }),

      prisma.lead.count({
        where: { status: "PENDING" },
      }),

      prisma.subscription.findMany({
        orderBy: { createdAt: "desc" },
        include: {
          provider: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
      }),

      prisma.paymentEvent.findMany({
        orderBy: { createdAt: "desc" },
      }),

      // Notification history
      prisma.notification.findMany({
        orderBy: { createdAt: "desc" },
        include: {
          provider: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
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
        },
      }),

      prisma.notification.count(),

      prisma.notification.count({
        where: { status: "SENT" },
      }),

      prisma.notification.count({
        where: { status: "PENDING" },
      }),

      prisma.notification.count({
        where: { status: "FAILED" },
      }),
    ]);

    const now = new Date();

    const providerData = providers.map((provider) => {
      const sameMonth =
        provider.quotaMonth.getUTCFullYear() === now.getUTCFullYear() &&
        provider.quotaMonth.getUTCMonth() === now.getUTCMonth();

      const receivedCount = sameMonth ? provider.receivedCount : 0;

      return {
        id: provider.id,
        name: provider.name,
        email: provider.email,
        status: provider.status,
        monthlyQuota: provider.monthlyQuota,
        receivedCount,
        remainingQuota: Math.max(
          provider.monthlyQuota - receivedCount,
          0
        ),
        services: provider.services.map(
          (item) => item.service.name
        ),
      };
    });

    const leadData = leads.map((lead) => ({
      id: lead.id,
      customerName: lead.customerName,
      mobile: lead.mobile,
      city: lead.city,
      description: lead.description,
      service: lead.service.name,
      status: lead.status,
      pendingReason: lead.pendingReason,
      createdAt: lead.createdAt,
      allocatedProviders: lead.allocations.map(
        (allocation) => allocation.provider.name
      ),
    }));

    const subscriptionData = subscriptions.map((subscription) => ({
      id: subscription.id,
      providerId: subscription.providerId,
      providerName: subscription.provider.name,
      providerEmail: subscription.provider.email,
      status: subscription.status,
      createdAt: subscription.createdAt,
      updatedAt: subscription.updatedAt,
    }));

    const paymentData = paymentEvents.map((event) => ({
      id: event.id,
      eventId: event.eventId,
      providerId: event.providerId,
      status: event.status,
      createdAt: event.createdAt,
    }));

    // Format notification history
    const notificationData = notifications.map((notification) => ({
      id: notification.id,
      leadId: notification.leadId,
      providerId: notification.providerId,
      providerName: notification.provider.name,
      providerEmail: notification.provider.email,
      customerName: notification.lead.customerName,
      customerMobile: notification.lead.mobile,
      serviceName: notification.lead.service.name,
      status: notification.status,
      attempts: notification.attempts,
      lastError: notification.lastError,
      sentAt: notification.sentAt,
      createdAt: notification.createdAt,
      nextAttemptAt: notification.nextAttemptAt,
    }));

    return NextResponse.json({
      success: true,

      summary: {
        totalProviders: providers.length,
        activeProviders: providers.filter(
          (provider) => provider.status === "ACTIVE"
        ).length,
        totalLeads,
        allocatedLeads,
        pendingLeads,

        // Notification summary
        totalNotifications,
        sentNotifications,
        pendingNotifications,
        failedNotifications,
      },

      providers: providerData,
      leads: leadData,
      subscriptions: subscriptionData,
      paymentEvents: paymentData,
      notifications: notificationData,
    });
  } catch (error) {
    console.error("Dashboard API error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to load dashboard data.",
      },
      { status: 500 }
    );
  }
}
