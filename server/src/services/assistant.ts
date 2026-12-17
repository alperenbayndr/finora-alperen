import { env } from "../config/env";
import { fail } from "../middleware/access";
import { db } from "../models/db";

async function buildUserContext(userId: string) {
  const [account, entries, budgets, goals, holdings] = await Promise.all([
    db.user.findUnique({
      where: { id: userId },
      select: { name: true, cash: true },
    }),
    db.entry.findMany({
      where: { userId },
      orderBy: [{ date: "desc" }, { id: "desc" }],
      take: 20,
      select: {
        kind: true,
        amount: true,
        categoryId: true,
        note: true,
        date: true,
      },
    }),
    db.budget.findMany({
      where: { userId },
      select: { month: true, categoryId: true, amount: true },
    }),
    db.goal.findMany({
      where: { userId },
      select: {
        name: true,
        target: true,
        date: true,
        contributions: { select: { amount: true } },
      },
    }),
    db.holding.findMany({
      where: { userId },
      select: { symbol: true, quantity: true },
    }),
  ]);

  if (!account) return "";

  const summary = {
    name: account.name,
    cash: account.cash.toString(),
    recentEntries: entries.map((e) => ({
      date: e.date.toISOString().slice(0, 10),
      kind: e.kind,
      amount: e.amount.toString(),
      category: e.categoryId,
      note: e.note,
    })),
    budgets: budgets.map((b) => ({
      month: b.month,
      category: b.categoryId,
      amount: b.amount.toString(),
    })),
    goals: goals.map((g) => ({
      name: g.name,
      target: g.target.toString(),
      date: g.date.toISOString().slice(0, 10),
      saved: g.contributions
        .reduce((sum, c) => sum + Number(c.amount), 0)
        .toFixed(2),
    })),
    holdings: holdings.map((h) => ({
      symbol: h.symbol,
      quantity: h.quantity.toString(),
    })),
  };

  return (
    "\n\nAuthenticated user's personal Finora data (JSON):\n" +
    JSON.stringify(summary)
  );
}

export async function askAssistant(
  question: string,
  language: "en" | "tr",
  userId?: string,
) {
  if (!env.OPENROUTER_API_KEY) return fail(503, "assistantUnavailable");

  const userContext = userId ? await buildUserContext(userId).catch(() => "") : "";
  const systemPrompt = userContext
    ? "You are Finora's financial assistant. You can explain budgeting, savings, market terms, and the virtual investment simulator, AND you have read-only access to the authenticated user's Finora account data below. Use that data accurately to answer questions about their cash balance, entries, budgets, goals, and holdings. Keep the answer concise. Do not invent data, make predictions, or give guaranteed investment advice. Politely redirect unrelated questions. Reply in " +
      (language === "tr" ? "Turkish." : "English.") +
      userContext
    : "You are Finora's financial literacy assistant. Explain budgeting, savings, market terms, and the virtual investment simulator in general educational terms. Keep the answer concise. You have no access to live quotes, account data, or tools. Do not invent data, make predictions, or give personalized investment advice. Politely redirect unrelated questions. Reply in " +
      (language === "tr" ? "Turkish." : "English.");

  let response: Response;
  try {
    response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + env.OPENROUTER_API_KEY,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "z-ai/glm-5.3:free",
        max_tokens: 1200,
        reasoning: { effort: "low", exclude: true },
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: question },
        ],
      }),
      signal: AbortSignal.timeout(25_000),
    });
  } catch {
    return fail(503, "assistantUnavailable");
  }

  if (response.status === 429) return fail(429, "rate");
  if (!response.ok) return fail(503, "assistantUnavailable");

  const data = await response.json().catch(() => null);
  const answer = data?.choices?.[0]?.message?.content;
  if (typeof answer !== "string" || !answer.trim()) {
    return fail(503, "assistantUnavailable");
  }
  return answer.trim();
}