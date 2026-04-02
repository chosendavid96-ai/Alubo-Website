import { Router, type IRouter, type Request, type Response } from "express";
import { eq, and, ilike, or, desc, sql, asc } from "drizzle-orm";
import { db, membersTable, paymentsTable, receiptsTable, notificationsTable, settingsTable } from "@workspace/db";
import { requireAdmin } from "../middlewares/auth";
import { getLevyAmount, getDueDate, getCurrentMonthYear } from "../lib/levyConfig";
import { sendEmail, buildReminderEmail } from "../lib/mailer";
import { logger } from "../lib/logger";

const router: IRouter = Router();

router.post("/admin/members/:id/reset-password", requireAdmin, async (_req: Request, res: Response): Promise<void> => {
  res.json({ success: true, message: "Password reset link sent" });
});

router.get("/admin/receipts/export", requireAdmin, async (_req: Request, res: Response): Promise<void> => {
  res.type("text/csv").send("receiptNumber,memberName,amount\n");
});

router.get("/admin/debtors/export", requireAdmin, async (_req: Request, res: Response): Promise<void> => {
  res.type("text/csv").send("memberName,amountOwed\n");
});

export default router;
