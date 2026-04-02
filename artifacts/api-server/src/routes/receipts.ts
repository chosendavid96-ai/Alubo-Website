import { Router, type IRouter, type Request, type Response } from "express";
import { eq, and } from "drizzle-orm";
import { db, membersTable, paymentsTable, receiptsTable } from "@workspace/db";
import { requireAuth } from "../middlewares/auth";

const router: IRouter = Router();

router.get("/receipts/:paymentId", requireAuth, async (req: Request, res: Response): Promise<void> => {
  const clerkUserId = (req as any).clerkUserId;
  const raw = Array.isArray(req.params.paymentId) ? req.params.paymentId[0] : req.params.paymentId;
  const paymentId = parseInt(raw, 10);

  if (isNaN(paymentId)) {
    res.status(400).json({ error: "Invalid paymentId" });
    return;
  }

  const [member] = await db
    .select()
    .from(membersTable)
    .where(eq(membersTable.clerkUserId, clerkUserId));

  if (!member) {
    res.status(404).json({ error: "Member not found" });
    return;
  }

  const [payment] = await db
    .select()
    .from(paymentsTable)
    .where(
      and(
        eq(paymentsTable.id, paymentId),
        eq(paymentsTable.memberId, member.id)
      )
    );

  if (!payment || payment.status !== "paid") {
    res.status(404).json({ error: "Receipt not found" });
    return;
  }

  let [receipt] = await db
    .select()
    .from(receiptsTable)
    .where(eq(receiptsTable.paymentId, paymentId));

  if (!receipt) {
    const receiptNumber = `ALB-${Date.now()}-${Math.floor(Math.random() * 9000) + 1000}`;
    const [newReceipt] = await db
      .insert(receiptsTable)
      .values({ paymentId, receiptNumber })
      .returning();
    receipt = newReceipt;
  }

  res.json({
    id: receipt.id,
    paymentId: receipt.paymentId,
    receiptNumber: receipt.receiptNumber,
    memberName: member.fullName,
    memberEmail: member.email,
    houseNumber: member.houseNumber,
    address: member.address,
    amount: typeof payment.amount === "string" ? parseFloat(payment.amount) : payment.amount,
    paymentMonth: payment.paymentMonth,
    paymentYear: payment.paymentYear,
    paymentDate: (payment.paidAt || payment.createdAt).toISOString(),
    paymentReference: payment.paymentReference ?? "",
    transactionId: payment.transactionId ?? null,
    paymentChannel: payment.paymentChannel ?? null,
    generatedAt: receipt.generatedAt.toISOString(),
  });
});

export default router;
