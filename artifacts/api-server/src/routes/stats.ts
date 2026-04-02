import { Router, type IRouter, type Request, type Response } from "express";
import { eq, and, sum, count } from "drizzle-orm";
import { db, membersTable, paymentsTable } from "@workspace/db";
import { requireAuth } from "../middlewares/auth";
import { getLevyAmount, getDueDate, getCurrentMonthYear } from "../lib/levyConfig";

const router: IRouter = Router();

router.get("/stats/dashboard", requireAuth, async (req: Request, res: Response): Promise<void> => {
  const clerkUserId = (req as any).clerkUserId;

  const [member] = await db
    .select()
    .from(membersTable)
    .where(eq(membersTable.clerkUserId, clerkUserId));

  if (!member) {
    res.status(404).json({ error: "Member not found" });
    return;
  }

  const { month, year } = getCurrentMonthYear();
  const dueDate = getDueDate(month, year);
  const levyAmount = await getLevyAmount();

  const allPayments = await db
    .select()
    .from(paymentsTable)
    .where(eq(paymentsTable.memberId, member.id));

  const paidPayments = allPayments.filter(p => p.status === "paid");
  const currentPayment = allPayments.find(
    p => p.paymentMonth === month && p.paymentYear === year
  );

  const isPaid = currentPayment?.status === "paid";
  const totalPaid = paidPayments.reduce((acc, p) => acc + parseFloat(p.amount as string), 0);
  const lastPayment = paidPayments.sort((a, b) =>
    new Date(b.paidAt || b.createdAt).getTime() - new Date(a.paidAt || a.createdAt).getTime()
  )[0];

  res.json({
    currentMonth: month,
    currentYear: year,
    dueDate: dueDate.toISOString(),
    isPaid,
    amountDue: levyAmount,
    lastPaymentDate: lastPayment?.paidAt?.toISOString() ?? null,
    totalPaid,
    totalPayments: paidPayments.length,
    currentPayment: currentPayment ? {
      id: currentPayment.id,
      memberId: currentPayment.memberId,
      amount: parseFloat(currentPayment.amount as string),
      paymentMonth: currentPayment.paymentMonth,
      paymentYear: currentPayment.paymentYear,
      dueDate: currentPayment.dueDate.toISOString(),
      status: currentPayment.status,
      paymentReference: currentPayment.paymentReference,
      transactionId: currentPayment.transactionId,
      paymentChannel: currentPayment.paymentChannel,
      paidAt: currentPayment.paidAt?.toISOString() ?? null,
      createdAt: currentPayment.createdAt.toISOString(),
      memberName: member.fullName,
      memberEmail: member.email,
      memberHouseNumber: member.houseNumber,
    } : undefined,
  });
});

export default router;
