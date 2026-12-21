import { Link } from "react-router-dom";
import type { ReactNode } from "react";
import { Icon, Empty, today, entryNote, useText } from "../../components/ui";
import { Trend, Donut } from "../../components/charts";
import {
  type Row,
  sum,
  cat,
  Metrics,
  Panel,
  twoColumns,
  valuation,
  lineItem,
} from "../../components/workspace";
import { BudgetRows } from "./Planning";
import { Assistant } from "./Assistant";
import { MonthlySummary } from "./MonthlySummary";
export function Overview({
  w,
  markets,
  marketStatus,
}: {
  w: Row;
  markets: Row[];
  marketStatus: ReactNode;
}) {
  const { t, tr, money, num, locale, date } = useText(),
    month = today().slice(0, 7),
    rows = w.entries.filter((r: Row) => r.date.startsWith(month)),
    income = sum(
      rows.filter((r: Row) => r.kind === "income"),
      "amount",
    ),
    expense = sum(
      rows.filter((r: Row) => r.kind === "expense"),
      "amount",
    );
  const months = Array.from({ length: 6 }, (_, i) => {
    const d = new Date();
    d.setUTCDate(1);
    d.setUTCMonth(d.getUTCMonth() - 5 + i);
    const m = d.toISOString().slice(0, 7),
      items = w.entries.filter((v: Row) => v.date.startsWith(m));
    return {
      name: d.toLocaleDateString(locale, { month: "short" }),
      first: sum(
        items.filter((v: Row) => v.kind === "income"),
        "amount",
      ),
      second: sum(
        items.filter((v: Row) => v.kind === "expense"),
        "amount",
      ),
    };
  });
  const categories = w.categories
    .map((c: Row) => ({
      name: c[tr ? "tr" : "en"],
      value: sum(
        rows.filter((v: Row) => v.kind === "expense" && v.categoryId === c.id),
        "amount",
      ),
    }))
    .filter((v: Row) => v.value);
  const { value, complete, allocation } = valuation(w, markets);
  const featured = markets.filter((m) =>
    ["BTC", "USD", "GAU"].includes(m.symbol),
  );
  const upcoming = (w.recurringEntries ?? []).slice(0, 5);
  return (
    <>
      <div className="flex items-center justify-between rounded-[12px] px-[30px] py-[25px] text-white [background:radial-gradient(at_92%_0%,#4069d9,transparent_65%),#193276]">
        <div>
          <small>{t("Personal balance", "Kişisel bakiye")}</small>
          <h2 className="mt-[8px] text-[length:clamp(30px,3.8vw,58px)]">
            {money(
              sum(
                w.entries.filter((r: Row) => r.kind === "income"),
                "amount",
              ) -
                sum(
                  w.entries.filter((r: Row) => r.kind === "expense"),
                  "amount",
                ),
            )}
          </h2>
        </div>
        <Icon
          name="coins"
          size={90}
          className="max-[760px]:h-[62px] max-[760px]:w-[62px]"
        />
      </div>
      <Metrics
        items={[
          [t("Monthly income", "Aylık gelir"), money(income)],
          [t("Monthly expenses", "Aylık gider"), money(expense)],
          [
            t("Savings rate", "Tasarruf oranı"),
            income
              ? num(Number((((income - expense) / income) * 100).toFixed(1))) +
                "%"
              : "—",
          ],
          [
            t("Virtual portfolio", "Sanal portföy"),
            complete ? money(value) : "—",
          ],
          [
            t("Total profit / loss", "Toplam kâr / zarar"),
            complete ? money(value - 100000) : "—",
          ],
        ]}
      />
      <div className={twoColumns}>
        <Panel title={t("Income & expenses", "Gelir ve giderler")}>
          <Trend
            rows={months}
            a={t("Income", "Gelir")}
            b={t("Expenses", "Gider")}
          />
        </Panel>
        <Panel title={t("Expense categories", "Gider kategorileri")}>
          {categories.length ? <Donut rows={categories} /> : <Empty />}
        </Panel>
      </div>
      <div className={twoColumns}>
        <Panel title={t("Recent transactions", "Son işlemler")}>
          {w.entries.length ? (
            w.entries.slice(0, 5).map((r: Row) => (
              <div className={lineItem} key={r.id}>
                <span>
                  {entryNote(
                    r.note,
                    w.account.email.endsWith("@demo.invalid"),
                    tr,
                  ) || cat(w, r.categoryId, tr)}
                  <small>{date(r.date)}</small>
                </span>
                <b>
                  {r.kind === "income" ? "+" : "−"}
                  {money(r.amount)}
                </b>
              </div>
            ))
          ) : (
            <Empty />
          )}
        </Panel>
        <Panel title={t("Budget progress", "Bütçe durumu")}>
          <BudgetRows w={w} month={month} />
        </Panel>
      </div>
      <div className={twoColumns}>
        <Panel title={t("Asset allocation", "Varlık dağılımı")}>
          {complete ? (
            <Donut rows={allocation} />
          ) : (
            <p>{t("Valuation unavailable", "Değerleme kullanılamıyor")}</p>
          )}
        </Panel>
        <Panel title={t("Market overview", "Piyasa görünümü")}>
          {marketStatus ??
            (featured.length ? (
              featured.map((m) => (
                <Link
                  className={lineItem}
                  key={m.symbol}
                  to={"/app/markets/" + m.symbol}
                >
                  <b>{m.symbol}</b>
                  <span>{m.quote ? money(m.quote.price) : "—"} ↗</span>
                </Link>
              ))
            ) : (
              <Empty />
            ))}
          <Link className="soft" to="/app/markets">
            {t("View all markets", "Tüm piyasaları gör")} ↗
          </Link>
        </Panel>
      </div>
      <Panel
        title={t("Upcoming monthly transactions", "Yaklaşan aylık işlemler")}
      >
        {upcoming.length ? (
          upcoming.map((r: Row) => (
            <div className={lineItem} key={r.id}>
              <span>
                {r.note || cat(w, r.categoryId, tr)}
                <small>{date(r.nextDate)}</small>
              </span>
              <strong>
                {r.kind === "expense" ? "−" : "+"}
                {money(r.amount)}
              </strong>
            </div>
          ))
        ) : (
          <Empty />
        )}
        <Link className="soft" to="/app/entries">
          {t("Manage transactions", "İşlemleri yönet")} ↗
        </Link>
      </Panel>
      <MonthlySummary w={w} />
      <Assistant />
    </>
  );
}
