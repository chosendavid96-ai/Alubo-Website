import { pgTable, text, serial, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const notificationsTable = pgTable("notifications", {
  id: serial("id").primaryKey(),
  memberId: integer("member_id").notNull(),
  type: text("type", { enum: ["email", "sms"] }).notNull().default("email"),
  subject: text("subject"),
  message: text("message").notNull(),
  status: text("status", { enum: ["sent", "failed", "pending"] }).notNull().default("pending"),
  sentAt: timestamp("sent_at", { withTimezone: true }),
  relatedMonth: integer("related_month").notNull(),
  relatedYear: integer("related_year").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertNotificationSchema = createInsertSchema(notificationsTable).omit({ id: true, createdAt: true });
export type InsertNotification = z.infer<typeof insertNotificationSchema>;
export type Notification = typeof notificationsTable.$inferSelect;
