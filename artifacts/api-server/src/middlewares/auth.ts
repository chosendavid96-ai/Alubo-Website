import { getAuth } from "@clerk/express";
import type { Request, Response, NextFunction } from "express";
import { db, membersTable } from "@workspace/db";
import { eq } from "drizzle-orm";

export const requireAuth = (req: Request, res: Response, next: NextFunction): void => {
  const auth = getAuth(req);
  const userId = auth?.userId;
  if (!userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  (req as any).clerkUserId = userId;
  next();
};

export const requireAdmin = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  const auth = getAuth(req);
  const userId = auth?.userId;
  if (!userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  (req as any).clerkUserId = userId;

  const [member] = await db
    .select()
    .from(membersTable)
    .where(eq(membersTable.clerkUserId, userId));

  if (!member || !member.isAdmin) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  (req as any).member = member;
  next();
};
