import { db, membersTable, paymentsTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const NIGERIAN_NAMES = [
  "Adebayo Johnson", "Chioma Okafor", "Emeka Nwosu", "Fatima Bello",
  "Gbenga Adeyemi", "Halima Suleiman", "Ibrahim Musa", "Josephine Eze",
  "Kunle Adesanya", "Lola Fadahunsi", "Mohammed Yusuf", "Ngozi Okonkwo",
  "Olumide Bakare", "Patricia Igwe", "Quadri Hassan", "Rita Obiora",
  "Segun Afolabi", "Taiwo Olawale", "Uche Obi", "Victoria Adeleke",
  "Wasiu Ogundimu", "Xoliswa Adetoye", "Yetunde Akinwande", "Zainab Garba",
  "Abiodun Olatunji", "Blessing Chukwu", "Celestine Anyanwu", "Damilola Ojo",
  "Esther Aminu", "Felix Okafor",
];

const ZONES: Array<"A" | "B" | "C" | "D"> = ["A", "B", "C", "D"];
const HOUSES = ["1A", "2B", "3C", "4D", "5A", "6B", "7C", "8D", "9A", "10B",
                 "11C", "12D", "13A", "14B", "15C", "16D", "17A", "18B", "19C", "20D",
                 "21A", "22B", "23C", "24D", "25A", "26B", "27C", "28D", "29A", "30B"];

async function seed() {
  console.log("Starting community seed...");

  const existingSeeds = await db.select({ id: membersTable.id })
    .from(membersTable)
    .where(eq(membersTable.clerkUserId, "seed-member-1"));

  if (existingSeeds.length > 0) {
    console.log("Seed data already exists, skipping.");
    return;
  }

  const members: typeof membersTable.$inferInsert[] = NIGERIAN_NAMES.map((name, i) => ({
    clerkUserId: `seed-member-${i + 1}`,
    fullName: name,
    email: `${name.toLowerCase().replace(/\s+/g, ".")}${i}@alubo11.ng`,
    phone: `0${80 + (i % 10)}${String(Math.floor(Math.random() * 90000000) + 10000000)}`,
    address: `Alubo 11 Estate`,
    houseNumber: HOUSES[i % HOUSES.length],
    zone: ZONES[i % ZONES.length],
    status: "active" as const,
    isAdmin: false,
  }));

  const inserted = await db.insert(membersTable).values(members).returning();
  console.log(`Inserted ${inserted.length} seed members`);

  const LEVY_AMOUNT = "5000";
  const payments: typeof paymentsTable.$inferInsert[] = [];

  const now = new Date();
  let monthCursor = new Date(2025, 6, 1); // July 2025

  while (monthCursor <= now) {
    const month = monthCursor.getMonth() + 1;
    const year = monthCursor.getFullYear();
    const dueDate = new Date(year, month - 1, 20);

    // 70-90% of members pay each month
    const payingCount = Math.floor(inserted.length * (0.70 + Math.random() * 0.20));
    const shuffled = [...inserted].sort(() => Math.random() - 0.5).slice(0, payingCount);

    for (const member of shuffled) {
      const paidDay = Math.floor(Math.random() * 22) + 1; // 1st to 22nd of month
      const paidAt = new Date(year, month - 1, paidDay, 9 + Math.floor(Math.random() * 8), Math.floor(Math.random() * 60));

      payments.push({
        memberId: member.id,
        amount: LEVY_AMOUNT,
        paymentMonth: month,
        paymentYear: year,
        dueDate,
        status: "paid" as const,
        paymentReference: `REF-${year}${String(month).padStart(2, "0")}-${member.id}-${Math.floor(Math.random() * 99999)}`,
        transactionId: `TXN-${Math.random().toString(36).toUpperCase().slice(2, 12)}`,
        paymentChannel: ["card", "bank_transfer", "ussd"][Math.floor(Math.random() * 3)],
        paidAt,
      });
    }

    monthCursor.setMonth(monthCursor.getMonth() + 1);
  }

  if (payments.length > 0) {
    await db.insert(paymentsTable).values(payments);
    console.log(`Inserted ${payments.length} seed payments across ${Math.ceil(payments.length / inserted.length)} months`);
  }

  console.log("Seed complete!");
}

seed().catch(console.error).finally(() => process.exit(0));
