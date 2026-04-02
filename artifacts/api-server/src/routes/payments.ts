import { Router, type IRouter, type Request, type Response } from "express";
import { eq, and, desc } from "drizzle-orm";
import { db, membersTable, paymentsTable, receiptsTable } from "@workspace/db";
import { requireAuth } from "../middlewares/auth";
import { initializePayment, verifyTransaction, verifyWebhookSignature } from "../lib/paystack";
import { getLevyAmount, getDueDate, getCurrentMonthYear } from "../lib/levyConfig";
import { logger } from "../lib/logger";
import {
  InitiatePaymentBody,
  GetMyPaymentHistoryQueryParams,
} from "@workspace/api-zod";
import crypto from "crypto";

const router: IRouter = Router();

const LEVY_AMOUNT_KOBO = 5000;

async function generateReceiptNumber(): Promise<string> {
  const now = new Date();
  const ts = now.getFullYear().toString() +
    String(now.getMonth() + 1).padStart(2, "0") +
    String(now.getDate()).padStart(2, "0");
  const rand = Math.floor(Math.random() * 9000) + 1000;
  return `ALB-${ts}-${rand}`;
}

router.get("/payments/current-status", requireAuth, async (req: Request, res: Response): Promise<void> => {
  const clerkUserId = (req as { clerkUserId?: string }).clerkUserId;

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

  const [payment] = await db
    .select()
    .from(paymentsTable)
    .where(
      and(
        eq(paymentsTable.memberId, member.id),
        eq(paymentsTable.paymentMonth, month),
        eq(paymentsTable.paymentYear, year)
      )
    )
    .limit(1);

  const isPaid = payment?.status === "paid";

  res.json({
    month,
    year,
    dueDate: dueDate.toISOString(),
    isPaid,
    amount: levyAmount,
    payment: payment ? formatPayment(payment, member) : undefined,
  });
});

router.get("/payments/my-history", requireAuth, async (req: Request, res: Response): Promise<void> => {
  const clerkUserId = (req as { clerkUserId?: string }).clerkUserId;
  const queryParsed = GetMyPaymentHistoryQueryParams.safeParse(req.query);
  const page = queryParsed.success ? (queryParsed.data.page ?? 1) : 1;
  const limit = queryParsed.success ? (queryParsed.data.limit ?? 12) : 12;

  const [member] = await db
    .select()
    .from(membersTable)
    .where(eq(membersTable.clerkUserId, clerkUserId));

  if (!member) {
    res.status(404).json({ error: "Member not found" });
    return;
  }

  const offset = (page - 1) * limit;
  const payments = await db
    .select()
    .from(paymentsTable)
    .where(eq(paymentsTable.memberId, member.id))
    .orderBy(desc(paymentsTable.createdAt))
    .limit(limit)
    .offset(offset);

  const totalResult = await db
    .select()
    .from(paymentsTable)
    .where(eq(paymentsTable.memberId, member.id));

  res.json({
    data: payments.map(p => formatPayment(p, member)),
    total: totalResult.length,
    page,
    limit,
  });
});

router.post("/payments/initiate", requireAuth, async (req: Request, res: Response): Promise<void> => {
  const clerkUserId = (req as { clerkUserId?: string }).clerkUserId;

  const [member] = await db
    .select()
    .from(membersTable)
    .where(eq(membersTable.clerkUserId, clerkUserId));

  if (!member) {
    res.status(404).json({ error: "Member not found" });
    return;
  }

  const parsed = InitiatePaymentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { month, year } = parsed.data;
  const levyAmount = await getLevyAmount();
  const dueDate = getDueDate(month, year);

  const existing = await db
    .select()
    .from(paymentsTable)
    .where(
      and(
        eq(paymentsTable.memberId, member.id),
        eq(paymentsTable.paymentMonth, month),
        eq(paymentsTable.paymentYear, year)
      )
    );

  const paidRecord = existing.find(p => p.status === "paid");
  if (paidRecord) {
    res.status(400).json({ error: "Already paid for this month" });
    return;
  }

  const reference = `ALB-${Date.now()}-${crypto.randomBytes(4).toString("hex")}`;

  const callbackUrl = `${process.env.APP_URL || "http://localhost:80"}/payment/callback?reference=${reference}`;

  let authorizationUrl = "";
  let paystackRef = reference;

  if (process.env.PAYSTACK_SECRET_KEY) {
    try {
      const paystackRes = await initializePayment({
        email: member.email,
        amount: levyAmount,
        reference,
        callbackUrl,
        metadata: {
          memberId: member.id,
          month,
          year,
          memberName: member.fullName,
        },
      });
      authorizationUrl = paystackRes.data.authorization_url;
      paystackRef = paystackRes.data.reference;
    } catch (err) {
      req.log.error({ err }, "Failed to initialize Paystack payment");
      res.status(500).json({ error: "Payment initialization failed" });
      return;
    }
  } else {
    authorizationUrl = `https://checkout.paystack.com/demo?reference=${reference}`;
  }

  const [payment] = await db
    .insert(paymentsTable)
    .values({
      memberId: member.id,
      amount: levyAmount.toString(),
      paymentMonth: month,
      paymentYear: year,
      dueDate,
      status: "pending",
      paymentReference: paystackRef,
    })
    .returning();

  res.json({
    authorizationUrl,
    reference: paystackRef,
    paymentId: payment.id,
  });
});

router.get("/payments/verify/:reference", requireAuth, async (req: Request, res: Response): Promise<void> => {
  const clerkUserId = (req as any).clerkUserId;
  const raw = Array.isArray(req.params.reference) ? req.params.reference[0] : req.params.reference;
  const reference = raw;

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
    .where(eq(paymentsTable.paymentReference, reference));

  if (!payment) {
    res.status(404).json({ error: "Payment not found" });
    return;
  }

  if (payment.status === "paid") {
    res.json(formatPayment(payment, member));
    return;
  }

  if (process.env.PAYSTACK_SECRET_KEY) {
    try {
      const verify = await verifyTransaction(reference);
      if (verify.data.status === "success") {
        const [updated] = await db
          .update(paymentsTable)
          .set({
            status: "paid",
            paidAt: new Date(verify.data.paid_at),
            transactionId: String(verify.data.id),
            paymentChannel: verify.data.channel,
          })
          .where(eq(paymentsTable.id, payment.id))
          .returning();

        const receiptNumber = await generateReceiptNumber();
        await db.insert(receiptsTable).values({
          paymentId: payment.id,
          receiptNumber,
        }).onConflictDoNothing();

        res.json(formatPayment(updated, member));
        return;
      } else {
        await db
          .update(paymentsTable)
          .set({ status: "failed" })
          .where(eq(paymentsTable.id, payment.id));

        res.json(formatPayment({ ...payment, status: "failed" as const }, member));
        return;
      }
    } catch (err) {
      req.log.error({ err }, "Failed to verify Paystack transaction");
    }
  }

  res.json(formatPayment(payment, member));
});

router.post("/payments/webhook", async (req: Request, res: Response): Promise<void> => {
  const signature = req.headers["x-paystack-signature"] as string;
  const payload = JSON.stringify(req.body);

  if (process.env.PAYSTACK_SECRET_KEY && !verifyWebhookSignature(payload, signature)) {
    req.log.warn("Invalid Paystack webhook signature");
    res.status(400).json({ error: "Invalid signature" });
    return;
  }

  const event = req.body;

  if (event.event === "charge.success") {
    const data = event.data;
    const reference = data.reference;

    const [payment] = await db
      .select()
      .from(paymentsTable)
      .where(eq(paymentsTable.paymentReference, reference));

    if (payment && payment.status !== "paid") {
      await db
        .update(paymentsTable)
        .set({
          status: "paid",
          paidAt: new Date(data.paid_at),
          transactionId: String(data.id),
          paymentChannel: data.channel,
        })
        .where(eq(paymentsTable.id, payment.id));

      const receiptNumber = await generateReceiptNumber();
      await db.insert(receiptsTable).values({
        paymentId: payment.id,
        receiptNumber,
      }).onConflictDoNothing();

      logger.info({ paymentId: payment.id, reference }, "Payment verified via webhook");
    }
  }

  res.json({ status: "ok" });
});

function formatPayment(
  payment: { id: number; memberId: number; amount: string | number; paymentMonth: number; paymentYear: number; dueDate: Date; status: string; paymentReference: string | null; transactionId: string | null; paymentChannel: string | null; paidAt: Date | null; createdAt: Date },
  member: { fullName: string; email: string; houseNumber: string } | null
) {
  return {
    id: payment.id,
    memberId: payment.memberId,
    amount: typeof payment.amount === "string" ? parseFloat(payment.amount) : payment.amount,
    paymentMonth: payment.paymentMonth,
    paymentYear: payment.paymentYear,
    dueDate: payment.dueDate.toISOString(),
    status: payment.status,
    paymentReference: payment.paymentReference,
    transactionId: payment.transactionId,
    paymentChannel: payment.paymentChannel,
    paidAt: payment.paidAt?.toISOString() ?? null,
    createdAt: payment.createdAt.toISOString(),
    memberName: member?.fullName ?? null,
    memberEmail: member?.email ?? null,
    memberHouseNumber: member?.houseNumber ?? null,
  };
}

export { formatPayment };
export default router;
