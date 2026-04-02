import { Router, type IRouter, type Request, type Response } from "express";
import { eq } from "drizzle-orm";
import { db, membersTable } from "@workspace/db";
import { getAuth, clerkClient } from "@clerk/express";
import { requireAuth } from "../middlewares/auth";
import {
  RegisterMemberBody,
  UpdateMyProfileBody,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/members/me", requireAuth, async (req: Request, res: Response): Promise<void> => {
  const clerkUserId = (req as any).clerkUserId;

  const [member] = await db
    .select()
    .from(membersTable)
    .where(eq(membersTable.clerkUserId, clerkUserId));

  if (!member) {
    res.status(404).json({ error: "Member not found" });
    return;
  }

  res.json(member);
});

router.patch("/members/me", requireAuth, async (req: Request, res: Response): Promise<void> => {
  const clerkUserId = (req as any).clerkUserId;
  const parsed = UpdateMyProfileBody.safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [member] = await db
    .update(membersTable)
    .set({ ...parsed.data, updatedAt: new Date() })
    .where(eq(membersTable.clerkUserId, clerkUserId))
    .returning();

  if (!member) {
    res.status(404).json({ error: "Member not found" });
    return;
  }

  res.json(member);
});

router.post("/members/register", requireAuth, async (req: Request, res: Response): Promise<void> => {
  const auth = getAuth(req);
  const clerkUserId = auth?.userId;

  if (!clerkUserId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const existing = await db
    .select()
    .from(membersTable)
    .where(eq(membersTable.clerkUserId, clerkUserId));

  if (existing.length > 0) {
    res.status(409).json({ error: "Member already exists" });
    return;
  }

  const parsed = RegisterMemberBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  let email = (auth?.sessionClaims?.email as string | undefined) || "";

  if (!email) {
    try {
      const clerkUser = await clerkClient.users.getUser(clerkUserId);
      email = clerkUser.emailAddresses[0]?.emailAddress || "";
    } catch {
      // ignore — handled below
    }
  }

  if (!email) {
    res.status(400).json({ error: "Email not found in Clerk session" });
    return;
  }

  const [member] = await db
    .insert(membersTable)
    .values({
      clerkUserId,
      email,
      fullName: parsed.data.fullName,
      phone: parsed.data.phone,
      address: parsed.data.address,
      houseNumber: parsed.data.houseNumber,
      status: "active",
      isAdmin: false,
    })
    .returning();

  res.status(201).json(member);
});

export default router;
