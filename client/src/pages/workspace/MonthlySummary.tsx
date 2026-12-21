import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { today, useError, useText } from "../../components/ui";
import { Panel, sum, type Row, tableWrap } from "../../components/workspace";
import { assistantService } from "../../services/assistant";

export function MonthlySummary({ w }: { w: Row }) {
  const { t, tr, locale, money } = useText();
  const describeError = useError();
  const [month, setMonth] = useState(today().slice(0, 7));
  const explanation = useMutation<{ answer: string }, Error, string>({
    mutationFn: (question) =>
      assistantService.ask({ question, language: tr ? "tr" : "en" }),
  });
  const previous = new Date(month + "-01T00:00:00Z");
  previous.setUTCMonth(previous.getUTCMonth() - 1);
  const prior = previous.toISOString().slice(0, 7);
  const priorName = new Intl.DateTimeFormat(locale, {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(previous);
  const totals = (period: string) => {
    const entries: Row[] = w.entries.filter((r: Row) =>
      r.date.startsWith(period),
    );
    const expenses = entries.filter((r) => r.kind === "expense");
    const income = sum(
      entries.filter((r) => r.kind === "income"),
      "amount",
    );
    const spending = sum(expenses, "amount");
    const budgets: Row[] = w.budgets.filter((r: Row) => r.month === period);
    const over = budgets.filter(
      (b) =>
        sum(
          expenses.filter((r) => r.categoryId === b.categoryId),
          "amount",
        ) > Number(b.amount),
    );
    return {
      income,
      spending,
      net: income - spending,
      over: over.length,
      budgets: budgets.length,
    };
  };
  const current = totals(month);
  const last = totals(prior);
  return (
    <Panel title={t("Monthly summary", "Aylık özet")}>
      <label>
        {t("Month", "Ay")}{" "}
        <input
          type="month"
          value={month}
          max={today().slice(0, 7)}
          onChange={(event) => {
            if (/^[1-9]\d{3}-(0[1-9]|1[0-2])$/.test(event.target.value)) {
              setMonth(event.target.value);
              explanation.reset();
            }
          }}
        />
      </label>
      <div className={tableWrap}>
        <table>
          <thead>
            <tr>
              <th scope="col">{t("Metric", "Ölçüm")}</th>
              <th scope="col">{t("Selected month", "Seçilen ay")}</th>
              <th scope="col">{priorName}</th>
              <th scope="col">{t("Change", "Değişim")}</th>
            </tr>
          </thead>
          <tbody>
            {(
              [
                [t("Income", "Gelir"), "income"],
                [t("Expenses", "Giderler"), "spending"],
                [t("Net cash flow", "Net nakit akışı"), "net"],
              ] as const
            ).map(([label, key]) => (
              <tr key={key}>
                <th scope="row">{label}</th>
                <td>{money(current[key])}</td>
                <td>{money(last[key])}</td>
                <td>
                  {current[key] > last[key] ? "+" : ""}
                  {money(current[key] - last[key])}
                </td>
              </tr>
            ))}
            <tr>
              <th scope="row">
                {t("Budgets over limit", "Limiti aşan bütçeler")}
              </th>
              <td>
                {current.budgets ? `${current.over} / ${current.budgets}` : "—"}
              </td>
              <td>{last.budgets ? `${last.over} / ${last.budgets}` : "—"}</td>
              <td>—</td>
            </tr>
          </tbody>
        </table>
      </div>
      <button
        className="soft"
        disabled={explanation.isPending}
        onClick={() => {
          const describePeriod = (period: string, values: typeof current) =>
            `${period}: income ${values.income.toFixed(2)} TRY, expenses ${values.spending.toFixed(2)} TRY, net ${values.net.toFixed(2)} TRY, ${values.over} of ${values.budgets} category budgets exceeded.`;
          explanation.mutate(
            `Explain these calculated monthly totals in plain language. Discuss changes without speculating about causes. The selected month may still be in progress. ${describePeriod(month, current)} Previous month: ${describePeriod(prior, last)}`,
          );
        }}
      >
        {explanation.isPending
          ? t("Explaining…", "Açıklanıyor…")
          : t("Explain with AI", "Yapay zekâyla açıkla")}
      </button>
      <p>
        <small>
          {t(
            "This sends the displayed monthly totals to OpenRouter.",
            "Bu işlem ekrandaki aylık toplamları OpenRouter’a gönderir.",
          )}
        </small>
      </p>
      {explanation.isError && (
        <p role="alert">{describeError(explanation.error)}</p>
      )}
      {explanation.data && (
        <p
          role="status"
          style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}
        >
          {explanation.data.answer}
        </p>
      )}
    </Panel>
  );
}
