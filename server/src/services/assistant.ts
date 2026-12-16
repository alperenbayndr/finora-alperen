import { env } from "../config/env";
import { fail } from "../middleware/access";

export async function askAssistant(question: string, language: "en" | "tr") {
  if (!env.OPENROUTER_API_KEY) return fail(503, "assistantUnavailable");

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
          {
            role: "system",
            content:
              "You are Finora's financial literacy assistant. Explain budgeting, savings, market terms, and the virtual investment simulator in general educational terms. Keep the answer concise. You have no access to live quotes, account data, or tools. Do not invent data, make predictions, or give personalized investment advice. Politely redirect unrelated questions. Reply in " +
              (language === "tr" ? "Turkish." : "English."),
          },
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
