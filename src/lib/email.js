
import nodemailer from "nodemailer";

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT || 587),
  secure: process.env.SMTP_SECURE === "true",
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASSWORD,
  },
});

export async function sendProviderNotification({
  providerName,
  providerEmail,
  leadId,
  customerName,
  mobile,
  city,
  serviceName,
  description,
}) {
  if (
    !process.env.SMTP_HOST ||
    !process.env.SMTP_USER ||
    !process.env.SMTP_PASSWORD
  ) {
    throw new Error("SMTP email configuration is missing.");
  }

  return transporter.sendMail({
    from: process.env.SMTP_FROM || process.env.SMTP_USER,
    to: providerEmail,
    subject: `New Lead Assigned - Lead #${leadId}`,
    text: `
Hello ${providerName},

A new customer lead has been assigned to you.

Lead ID: ${leadId}
Customer Name: ${customerName}
Mobile: ${mobile}
City: ${city}
Service: ${serviceName}
Description: ${description}

Please contact the customer.

Regards,
Prowider Team
    `,
  });
}
