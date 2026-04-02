import { Router, type IRouter, type Request, type Response } from "express";
import { eq, and } from "drizzle-orm";
import { db, membersTable, paymentsTable } from "@workspace/db";
import { requireAuth } from "../middlewares/auth";

const router: IRouter = Router();

router.get("/community/payments", requireAuth, async (req: Request, res: Response): Promise<void> => {
  const month = parseInt(req.query.month as string, 10);
  const year = parseInt(req.query.year as string, 10);

  if (isNaN(month) || isNaN(year) || month < 1 || month > 12) {
    res.status(400).json({ error: "Invalid month or year" });
    return;
  }

  const payments = await db
    .select({
      memberId: paymentsTable.memberId,
      fullName: membersTable.fullName,
      houseNumber: membersTable.houseNumber,
      zone: membersTable.zone,
      paidAt: paymentsTable.paidAt,
      amount: paymentsTable.amount,
    })
    .from(paymentsTable)
    .innerJoin(membersTable, eq(paymentsTable.memberId, membersTable.id))
    .where(
      and(
        eq(paymentsTable.paymentMonth, month),
        eq(paymentsTable.paymentYear, year),
        eq(paymentsTable.status, "paid"),
      )
    )
    .orderBy(paymentsTable.paidAt);

  res.json({
    month,
    year,
    totalPaid: payments.length,
    payments: payments.map(p => ({
      memberId: p.memberId,
      fullName: p.fullName,
      houseNumber: p.houseNumber,
      zone: p.zone,
      paidAt: p.paidAt,
      amount: Number(p.amount),
    })),
  });
});

export default router;
