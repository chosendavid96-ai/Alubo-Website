import { Router, type IRouter, type Request, type Response } from "express";
import { eq, and, ilike, or, desc, sql, asc } from "drizzle-orm";
import { db, membersTable, paymentsTable, receiptsTable, notificationsTable, settingsTable } from "@workspace/db";
import { requireAdmin } from "../middlewares/auth";
import { getLevyAmount, getDueDate, getCurrentMonthYear } from "../lib/levyConfig";
import { sendEmail, buildReminderEmail } from "../lib/mailer";
import { logger } from "../lib/logger";

const router: IRouter = Router();

// --- Members ---

router.get("/admin/members", requireAdmin, async (req: Request, res: Response): Promise<void> => {
  const { search, status, page = "1", limit = "20" } = req.query as Record<string, string>;
  const pageNum = Math.max(1, parseInt(page, 10));
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10)));
  const offset = (pageNum - 1) * limitNum;

  let query = db.select().from(membersTable).$dynamic();
  const conditions = [];

  if (search) {
    conditions.push(
      or(
        ilike(membersTable.fullName, `%${search}%`),
        ilike(membersTable.email, `%${search}%`),
        ilike(membersTable.phone, `%${search}%`),
        ilike(membersTable.houseNumber, `%${search}%`)
      )
    );
  }

  if (status === "active" || status === "inactive") {
    conditions.push(eq(membersTable.status, status));
  }

  if (conditions.length > 0) {
    query = query.where(and(...conditions));
  }

  const allMembers = await query.orderBy(asc(membersTable.fullName));
  const total = allMembers.length;
  const data = allMembers.slice(offset, offset + limitNum);

  res.json({ data, total, page: pageNum, limit: limitNum });
});

router.post("/admin/members", requireAdmin, async (req: Request, res: Response): Promise<void> => {
  const { fullName, email, phone, address, houseNumber } = req.body;

  if (!fullName || !email || !phone || !address || !houseNumber) {
    res.status(400).json({ error: "All fields are required" });
    return;
  }

  const [member] = await db
    .insert(membersTable)
    .values({
      clerkUserId: `manual-${Date.now()}`,
      fullName,
      email,
      phone,
      address,
      houseNumber,
      status: "active",
      isAdmin: false,
    })
    .returning();

  res.status(201).json(member);
});

router.get("/admin/members/:id", requireAdmin, async (req: Request, res: Response): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);

  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }

  const [member] = await db.select().from(membersTable).where(eq(membersTable.id, id));
  if (!member) {
    res.status(404).json({ error: "Member not found" });
    return;
  }

  const payments = await db
    .select()
    .from(paymentsTable)
    .where(eq(paymentsTable.memberId, id))
    .orderBy(desc(paymentsTable.createdAt));

  res.json({
    member,
    payments: payments.map(p => ({
      id: p.id,
      memberId: p.memberId,
      amount: parseFloat(p.amount as string),
      paymentMonth: p.paymentMonth,
      paymentYear: p.paymentYear,
      dueDate: p.dueDate.toISOString(),
      status: p.status,
      paymentReference: p.paymentReference,
      transactionId: p.transactionId,
      paymentChannel: p.paymentChannel,
      paidAt: p.paidAt?.toISOString() ?? null,
      createdAt: p.createdAt.toISOString(),
      memberName: member.fullName,
      memberEmail: member.email,
      memberHouseNumber: member.houseNumber,
    })),
  });
});

router.patch("/admin/members/:id", requireAdmin, async (req: Request, res: Response): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);

  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }

  const { fullName, email, phone, address, houseNumber, isAdmin } = req.body;
  const updates: Record<string, unknown> = { updatedAt: new Date() };
  if (fullName != null) updates.fullName = fullName;
  if (email != null) updates.email = email;
  if (phone != null) updates.phone = phone;
  if (address != null) updates.address = address;
  if (houseNumber != null) updates.houseNumber = houseNumber;
  if (isAdmin != null) updates.isAdmin = isAdmin;

  const [member] = await db
    .update(membersTable)
    .set(updates as any)
    .where(eq(membersTable.id, id))
    .returning();

  if (!member) {
    res.status(404).json({ error: "Member not found" });
    return;
  }

  res.json(member);
});

router.post("/admin/members/:id/deactivate", requireAdmin, async (req: Request, res: Response): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);

  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }

  const { status } = req.body;
  if (status !== "active" && status !== "inactive") {
    res.status(400).json({ error: "Invalid status" });
    return;
  }

  const [member] = await db
    .update(membersTable)
    .set({ status, updatedAt: new Date() })
    .where(eq(membersTable.id, id))
    .returning();

  if (!member) {
    res.status(404).json({ error: "Member not found" });
    return;
  }

  res.json(member);
});

// --- Payments ---

router.get("/admin/payments", requireAdmin, async (req: Request, res: Response): Promise<void> => {
  const { month, year, status, memberId, page = "1", limit = "20" } = req.query as Record<string, string>;
  const pageNum = Math.max(1, parseInt(page, 10));
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10)));
  const offset = (pageNum - 1) * limitNum;

  const conditions = [];

  if (month) conditions.push(eq(paymentsTable.paymentMonth, parseInt(month, 10)));
  if (year) conditions.push(eq(paymentsTable.paymentYear, parseInt(year, 10)));
  if (status) conditions.push(eq(paymentsTable.status, status as any));
  if (memberId) conditions.push(eq(paymentsTable.memberId, parseInt(memberId, 10)));

  let query = db.select({
    payment: paymentsTable,
    member: membersTable,
  })
    .from(paymentsTable)
    .leftJoin(membersTable, eq(paymentsTable.memberId, membersTable.id))
    .$dynamic();

  if (conditions.length > 0) {
    query = query.where(and(...conditions));
  }

  const all = await query.orderBy(desc(paymentsTable.createdAt));
  const total = all.length;
  const data = all.slice(offset, offset + limitNum).map(({ payment, member }) => ({
    id: payment.id,
    memberId: payment.memberId,
    amount: parseFloat(payment.amount as string),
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
  }));

  res.json({ data, total, page: pageNum, limit: limitNum });
});

// --- Stats ---

router.get("/admin/stats", requireAdmin, async (req: Request, res: Response): Promise<void> => {
  const { month: monthQ, year: yearQ } = req.query as Record<string, string>;
  const { month: currMonth, year: currYear } = getCurrentMonthYear();
  const month = monthQ ? parseInt(monthQ, 10) : currMonth;
  const year = yearQ ? parseInt(yearQ, 10) : currYear;

  const levyAmount = await getLevyAmount();
  const allMembers = await db.select().from(membersTable).where(eq(membersTable.status, "active"));
  const totalMembers = allMembers.length;

  const monthPayments = await db
    .select()
    .from(paymentsTable)
    .where(and(eq(paymentsTable.paymentMonth, month), eq(paymentsTable.paymentYear, year)));

  const paid = monthPayments.filter(p => p.status === "paid");
  const totalPaidThisMonth = paid.length;
  const totalUnpaidThisMonth = totalMembers - totalPaidThisMonth;
  const totalAmountCollected = paid.reduce((acc, p) => acc + parseFloat(p.amount as string), 0);
  const totalOutstanding = totalUnpaidThisMonth * levyAmount;

  res.json({
    month,
    year,
    totalMembers,
    totalPaidThisMonth,
    totalUnpaidThisMonth,
    totalAmountCollected,
    totalOutstanding,
    levyAmount,
  });
});

// --- Debtors ---

router.get("/admin/debtors", requireAdmin, async (req: Request, res: Response): Promise<void> => {
  const { month: monthQ, year: yearQ } = req.query as Record<string, string>;

  if (!monthQ || !yearQ) {
    res.status(400).json({ error: "month and year are required" });
    return;
  }

  const month = parseInt(monthQ, 10);
  const year = parseInt(yearQ, 10);
  const levyAmount = await getLevyAmount();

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

  const debtors = allActiveMembers
    .filter(m => !paidMemberIds.has(m.id))
    .map(m => ({
      memberId: m.id,
      fullName: m.fullName,
      email: m.email,
      phone: m.phone,
      address: m.address,
      houseNumber: m.houseNumber,
      amountOwed: levyAmount,
      month,
      year,
    }));

  res.json(debtors);
});

// --- Notifications ---

router.get("/admin/notifications", requireAdmin, async (req: Request, res: Response): Promise<void> => {
  const { month, year, page = "1", limit = "20" } = req.query as Record<string, string>;
  const pageNum = Math.max(1, parseInt(page, 10));
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10)));
  const offset = (pageNum - 1) * limitNum;

  const conditions = [];
  if (month) conditions.push(eq(notificationsTable.relatedMonth, parseInt(month, 10)));
  if (year) conditions.push(eq(notificationsTable.relatedYear, parseInt(year, 10)));

  let query = db.select({
    notification: notificationsTable,
    member: membersTable,
  })
    .from(notificationsTable)
    .leftJoin(membersTable, eq(notificationsTable.memberId, membersTable.id))
    .$dynamic();

  if (conditions.length > 0) {
    query = query.where(and(...conditions));
  }

  const all = await query.orderBy(desc(notificationsTable.createdAt));
  const total = all.length;
  const data = all.slice(offset, offset + limitNum).map(({ notification, member }) => ({
    id: notification.id,
    memberId: notification.memberId,
    type: notification.type,
    subject: notification.subject,
    message: notification.message,
    status: notification.status,
    sentAt: notification.sentAt?.toISOString() ?? null,
    relatedMonth: notification.relatedMonth,
    relatedYear: notification.relatedYear,
    createdAt: notification.createdAt.toISOString(),
    memberName: member?.fullName ?? null,
    memberEmail: member?.email ?? null,
  }));

  res.json({ data, total, page: pageNum, limit: limitNum });
});

router.post("/admin/notifications/send-reminder", requireAdmin, async (req: Request, res: Response): Promise<void> => {
  const { month, year } = req.body;

  if (!month || !year) {
    res.status(400).json({ error: "month and year are required" });
    return;
  }

  const levyAmount = await getLevyAmount();
  const dueDate = getDueDate(month, year);
  const dueDateStr = dueDate.toLocaleDateString("en-NG", { day: "numeric", month: "long", year: "numeric" });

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

  const appUrl = process.env.APP_URL || "http://localhost:80";
  let sent = 0;
  let failed = 0;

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

    if (success) {
      sent++;
    } else {
      failed++;
    }
  }

  res.json({ sent, failed });
});

// --- Receipts ---

router.get("/admin/receipts", requireAdmin, async (req: Request, res: Response): Promise<void> => {
  const { month, year, memberId, page = "1", limit = "20" } = req.query as Record<string, string>;
  const pageNum = Math.max(1, parseInt(page, 10));
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10)));
  const offset = (pageNum - 1) * limitNum;

  const conditions = [];
  if (month) conditions.push(eq(paymentsTable.paymentMonth, parseInt(month, 10)));
  if (year) conditions.push(eq(paymentsTable.paymentYear, parseInt(year, 10)));
  if (memberId) conditions.push(eq(paymentsTable.memberId, parseInt(memberId, 10)));
  conditions.push(eq(paymentsTable.status, "paid"));

  let query = db.select({
    receipt: receiptsTable,
    payment: paymentsTable,
    member: membersTable,
  })
    .from(receiptsTable)
    .leftJoin(paymentsTable, eq(receiptsTable.paymentId, paymentsTable.id))
    .leftJoin(membersTable, eq(paymentsTable.memberId, membersTable.id))
    .$dynamic();

  if (conditions.length > 0) {
    query = query.where(and(...conditions));
  }

  const all = await query.orderBy(desc(receiptsTable.generatedAt));
  const total = all.length;
  const data = all.slice(offset, offset + limitNum).map(({ receipt, payment, member }) => ({
    id: receipt.id,
    paymentId: receipt.paymentId,
    receiptNumber: receipt.receiptNumber,
    memberName: member?.fullName ?? "",
    memberEmail: member?.email ?? "",
    houseNumber: member?.houseNumber ?? "",
    address: member?.address ?? "",
    amount: payment ? parseFloat(payment.amount as string) : 0,
    paymentMonth: payment?.paymentMonth ?? 0,
    paymentYear: payment?.paymentYear ?? 0,
    paymentDate: (payment?.paidAt || payment?.createdAt)?.toISOString() ?? "",
    paymentReference: payment?.paymentReference ?? "",
    transactionId: payment?.transactionId ?? null,
    paymentChannel: payment?.paymentChannel ?? null,
    generatedAt: receipt.generatedAt.toISOString(),
  }));

  res.json({ data, total, page: pageNum, limit: limitNum });
});

// --- Recent Activity ---

router.get("/admin/recent-activity", requireAdmin, async (req: Request, res: Response): Promise<void> => {
  const { limit = "10" } = req.query as Record<string, string>;
  const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10)));

  const data = await db
    .select({
      payment: paymentsTable,
      member: membersTable,
    })
    .from(paymentsTable)
    .leftJoin(membersTable, eq(paymentsTable.memberId, membersTable.id))
    .orderBy(desc(paymentsTable.createdAt))
    .limit(limitNum);

  res.json(data.map(({ payment, member }) => ({
    paymentId: payment.id,
    memberId: payment.memberId,
    memberName: member?.fullName ?? "",
    houseNumber: member?.houseNumber ?? "",
    amount: parseFloat(payment.amount as string),
    paymentMonth: payment.paymentMonth,
    paymentYear: payment.paymentYear,
    paidAt: payment.paidAt?.toISOString() ?? null,
    status: payment.status,
  })));
});

// --- Compliance ---

router.get("/admin/compliance", requireAdmin, async (req: Request, res: Response): Promise<void> => {
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const now = new Date();
  const results = [];

  const totalMembers = await db
    .select()
    .from(membersTable)
    .where(eq(membersTable.status, "active"));

  const total = totalMembers.length;

  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const month = d.getMonth() + 1;
    const year = d.getFullYear();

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

    const paid = paidPayments.length;
    const compliancePercentage = total > 0 ? Math.round((paid / total) * 100) : 0;

    results.push({
      month,
      year,
      label: `${months[month - 1]} ${year}`,
      compliancePercentage,
      paid,
      total,
    });
  }

  res.json(results);
});

export default router;
