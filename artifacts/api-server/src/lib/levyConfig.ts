import { db, settingsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { logger } from "./logger";

const DEFAULT_LEVY_AMOUNT = 5000;

export async function getLevyAmount(): Promise<number> {
  try {
    const [setting] = await db
      .select()
      .from(settingsTable)
      .where(eq(settingsTable.key, "levy_amount"));
    if (setting) {
      return parseFloat(setting.value);
    }
    return DEFAULT_LEVY_AMOUNT;
  } catch (err) {
    logger.error({ err }, "Failed to get levy amount from settings");
    return DEFAULT_LEVY_AMOUNT;
  }
}

export function getDueDate(month: number, year: number): Date {
  return new Date(year, month - 1, 20, 23, 59, 59);
}

export function getCurrentMonthYear(): { month: number; year: number } {
  const now = new Date();
  return { month: now.getMonth() + 1, year: now.getFullYear() };
}
