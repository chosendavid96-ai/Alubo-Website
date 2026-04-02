import cron from "node-cron";
import { eq, and } from "drizzle-orm";
import { db, membersTable, paymentsTable, notificationsTable } from "@workspace/db";
import { getLevyAmount, getDueDate, getCurrentMonthYear } from "./levyConfig";
import { sendEmail, buildReminderEmail } from "./mailer";
import { logger } from "./logger";

async function sendMonthlyReminders(): Promise<void> {
  const { month, year } = getCurrentMonthYear();
  const levyAmount = await getLevyAmount();
  const dueDate = getDueDate(month, year);
  const dueDateStr = dueDate.toLocaleDateString("en-NG", { day: "numeric", month: "long", year: "numeric" });
  const appUrl = process.env.APP_URL || "http://localhost:80";

  const allActiveMembers = await db.select().from(membersTable).where(eq(membersTable.status, "active"));

  const paidPayments = await db
    .select()
    .from(paymentsTable)
    .where(
      and(
        eq(paymentsTable.paymentMonth, month),
        eq(paymentsTable.paymentYear, year),
        eq(paymentsTable.status, "paid")
      )
    );

  const paidMemberIds = new Set(paidPayments.map(p => p.memberId));
  const unpaidMembers = allActiveMembers.filter(m => !paidMemberIds.has(m.id));

  logger.info({ month, year, unpaidCount: unpaidMembers.length }, "Sending monthly reminders");

  for (const member of unpaidMembers) {
    const emailContent = buildReminderEmail({
      memberName: member.fullName,
      amount: levyAmount,
      dueDate: dueDateStr,
      paymentLink: `${appUrl}/pay`,
    });

    const [notif] = await db
      .insert(notificationsTable)
      .values({
        memberId: member.id,
        type: "email",
        subject: emailContent.subject,
        message: emailContent.text,
        status: "pending",
        relatedMonth: month,
        relatedYear: year,
      })
      .returning();

    const success = await sendEmail({
      to: member.email,
      subject: emailContent.subject,
      html: emailContent.html,
      text: emailContent.text,
    });

    await db
      .update(notificationsTable)
      .set({
        status: success ? "sent" : "failed",
        sentAt: success ? new Date() : null,
      })
      .where(eq(notificationsTable.id, notif.id));
  }

  logger.info({ month, year, processed: unpaidMembers.length }, "Monthly reminders sent");
}

export function startReminderScheduler(): void {
  // First reminder: 13th of every month at 9am
  cron.schedule("0 9 13 * *", async () => {
    logger.info("Running 13th reminder job");
    await sendMonthlyReminders();
  });

  // Second reminder: 17th of every month at 9am
  cron.schedule("0 9 17 * *", async () => {
    logger.info("Running 17th reminder job");
    await sendMonthlyReminders();
  });

  // Final reminder: 20th of every month at 9am (due date)
  cron.schedule("0 9 20 * *", async () => {
    logger.info("Running due date reminder job");
    await sendMonthlyReminders();
  });

  // Overdue reminder: 21st of every month at 9am
  cron.schedule("0 9 21 * *", async () => {
    logger.info("Running overdue reminder job");
    await sendMonthlyReminders();
  });

  logger.info("Reminder scheduler started");
}
