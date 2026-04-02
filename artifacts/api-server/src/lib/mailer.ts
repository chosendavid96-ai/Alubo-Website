import nodemailer from "nodemailer";
import { logger } from "./logger";

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || "smtp.gmail.com",
  port: parseInt(process.env.SMTP_PORT || "587"),
  secure: false,
  auth: {
    user: process.env.SMTP_USER || "",
    pass: process.env.SMTP_PASS || "",
  },
});

export async function sendEmail(params: {
  to: string;
  subject: string;
  html: string;
  text?: string;
}): Promise<boolean> {
  if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
    logger.warn("SMTP credentials not configured, skipping email send");
    return false;
  }

  try {
    await transporter.sendMail({
      from: `"Alubo 11 Community" <${process.env.SMTP_USER}>`,
      to: params.to,
      subject: params.subject,
      html: params.html,
      text: params.text,
    });
    return true;
  } catch (err) {
    logger.error({ err, to: params.to }, "Failed to send email");
    return false;
  }
}

export function buildReminderEmail(params: {
  memberName: string;
  amount: number;
  dueDate: string;
  paymentLink: string;
}): { subject: string; html: string; text: string } {
  const subject = "Alubo 11 Community - Security Levy Payment Reminder";
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2 style="color: #1a5276;">Alubo 11 Community Security Levy Reminder</h2>
      <p>Dear ${params.memberName},</p>
      <p>This is a reminder that your Alubo 11 Community security levy of <strong>₦${params.amount.toLocaleString()}</strong> is due on <strong>${params.dueDate}</strong>.</p>
      <p>Please make your payment using the portal:</p>
      <a href="${params.paymentLink}" style="display: inline-block; padding: 12px 24px; background-color: #1a5276; color: white; text-decoration: none; border-radius: 4px;">Pay Now</a>
      <p style="margin-top: 20px;">Or copy this link: ${params.paymentLink}</p>
      <hr />
      <p style="color: #666; font-size: 12px;">Alubo 11 Community Portal</p>
    </div>
  `;
  const text = `Dear ${params.memberName},\n\nThis is a reminder that your Alubo 11 Community security levy of ₦${params.amount.toLocaleString()} is due on ${params.dueDate}.\n\nPlease pay via: ${params.paymentLink}\n\nThank you.`;

  return { subject, html, text };
}
