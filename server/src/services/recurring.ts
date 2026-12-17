import { db } from "../models/db";

export function nextMonth(date: Date, day: number) {
  const next = new Date(date);
  next.setUTCDate(1);
  next.setUTCMonth(next.getUTCMonth() + 1);
  const end = new Date(next);
  end.setUTCMonth(end.getUTCMonth() + 1, 0);
  next.setUTCDate(Math.min(day, end.getUTCDate()));
  return next;
}

export async function postRecurringEntries(userId: string) {
  const today = new Date(new Date().toISOString().slice(0, 10));
  const due = { userId, nextDate: { lte: today } };
  if (
    !(await db.recurringEntry.findFirst({ where: due, select: { id: true } }))
  )
    return;
  await db.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM finora."User" WHERE id=${userId} FOR UPDATE`;
    const rules = await tx.recurringEntry.findMany({ where: due });
    for (const { id, day, nextDate, kind, amount, categoryId, note } of rules) {
      const entries = [];
      let date = nextDate;
      while (date <= today && entries.length < 120) {
        entries.push({ userId, kind, amount, categoryId, note, date });
        date = nextMonth(date, day);
      }
      await tx.entry.createMany({ data: entries });
      await tx.recurringEntry.update({
        where: { id },
        data: { nextDate: date },
      });
    }
  });
}
