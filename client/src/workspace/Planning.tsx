import { useState } from "react";
import { api, Field, Form, Empty, today, useText } from "../ui";
import { type Row, sum, cat, Amount, Panel } from "./shared";
export function BudgetRows({ w, month }: { w: Row; month: string }) {
  const { t, tr, money, num } = useText(),
    rows = w.budgets.filter((b: Row) => b.month === month);
  const prior = new Date(month + "-01T12:00:00Z");
  prior.setUTCMonth(prior.getUTCMonth() - 1);
  return rows.length ? (
    rows.map((b: Row) => {
      const amounts = (m: string) =>
          sum(
            w.entries.filter(
              (v: Row) =>
                v.categoryId === b.categoryId &&
                v.kind === "expense" &&
                v.date.startsWith(m),
            ),
            "amount",
          ),
        spent = amounts(month),
        pct = (spent / Number(b.amount)) * 100;
      return (
        <div className="progressrow" key={b.id}>
          <div className="sectionline">
            <b>{cat(w, b.categoryId, tr)}</b>
            <span>
              {money(spent)} / {money(b.amount)}
            </span>
          </div>
          <progress max="100" value={Math.min(100, pct)} />
          <small>
            {num(Number(pct.toFixed(1)))}% · {t("Previous month", "Önceki ay")}{" "}
            {money(amounts(prior.toISOString().slice(0, 7)))}{" "}
            {pct > 100
              ? t(" · Budget exceeded", " · Bütçe aşıldı")
              : pct === 100
                ? t(" · Limit reached", " · Limite ulaşıldı")
                : pct >= 80
                  ? t(" · Near limit", " · Limite yaklaşıldı")
                  : ""}
          </small>
        </div>
      );
    })
  ) : (
    <Empty />
  );
}
export function Budgets({ w }: { w: Row }) {
  const { t, tr } = useText(),
    [month, m] = useState(today().slice(0, 7));
  return (
    <>
      <label>
        {t("Month", "Ay")}
        <input
          type="month"
          value={month}
          onChange={(e) => e.target.value && m(e.target.value)}
        />
      </label>
      <Panel title={t("Monthly limits", "Aylık limitler")}>
        <BudgetRows w={w} month={month} />
      </Panel>
      <Panel title={t("Set a category limit", "Kategori limiti belirle")}>
        <Form save={(v) => api("/budgets", "POST", { ...v, month })}>
          <Field name="categoryId" label={t("Category", "Kategori")}>
            {w.categories.map((c: Row) => (
              <option value={c.id} key={c.id}>
                {c[tr ? "tr" : "en"]}
              </option>
            ))}
          </Field>
          <Amount />
        </Form>
      </Panel>
    </>
  );
}
export function Goals({ w }: { w: Row }) {
  const { t, money, date } = useText();
  return (
    <>
      <Panel title={t("Create a goal", "Hedef oluştur")}>
        <Form save={(v) => api("/goals", "POST", v)}>
          <Field name="name" label={t("Goal name", "Hedef adı")} />
          <Amount name="target" label={t("Target (TRY)", "Hedef (TRY)")} />
          <Field
            name="date"
            type="date"
            min={today()}
            label={t("Target date", "Hedef tarihi")}
          />
        </Form>
      </Panel>
      {w.goals.map((g: Row) => (
        <Panel key={g.id} title={g.name}>
          <p>
            {money(sum(g.contributions, "amount"))} / {money(g.target)} ·{" "}
            {date(g.date)}
          </p>
          <progress max={+g.target} value={sum(g.contributions, "amount")} />
          <Form
            label={t("Add contribution", "Katkı ekle")}
            save={(v) => api("/goals/" + g.id + "/contributions", "POST", v)}
          >
            <Amount />
          </Form>
          <details>
            <summary>{t("Contribution history", "Katkı geçmişi")}</summary>
            {g.contributions.map((v: Row) => (
              <p key={v.id}>
                {date(v.createdAt)} · {money(v.amount)}
              </p>
            ))}
          </details>
        </Panel>
      ))}
    </>
  );
}
