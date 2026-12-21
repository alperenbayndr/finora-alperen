import { useState } from "react";
import { today, useText } from "../../components/ui";
import {
  type Row,
  sum,
  cat,
  Amount,
  Metrics,
  Panel,
  lineItem,
  toolbar,
  tableWrap,
} from "../../components/workspace";
export function Reports({ w }: { w: Row }) {
  const { t, tr, money, date } = useText(),
    [from, f] = useState(today().slice(0, 7) + "-01"),
    [to, d] = useState(today());
  const rows = w.entries.filter(
      (v: Row) => v.date.slice(0, 10) >= from && v.date.slice(0, 10) <= to,
    ),
    trades = w.trades.filter(
      (v: Row) =>
        v.createdAt.slice(0, 10) >= from && v.createdAt.slice(0, 10) <= to,
    );
  const headers = [
      t("Date", "Tarih"),
      t("Type", "Tür"),
      t("Category / asset", "Kategori / varlık"),
      t("Description", "Açıklama"),
      t("Amount (TRY)", "Tutar (TRY)"),
    ],
    data = [
      ...rows.map((r: Row) => [
        r.date.slice(0, 10),
        r.kind === "income" ? t("Income", "Gelir") : t("Expense", "Gider"),
        cat(w, r.categoryId, tr),
        r.note,
        r.amount,
      ]),
      ...trades.map((r: Row) => [
        r.createdAt.slice(0, 10),
        r.side === "buy"
          ? t("Virtual buy", "Sanal alış")
          : t("Virtual sell", "Sanal satış"),
        r.symbol,
        r.quantity,
        r.total,
      ]),
    ];
  function csv() {
    const esc = (v: unknown) => {
      const s = String(v);
      return (
        '"' +
        (/^[=+@\-\t\r]/.test(s) ? "'" : "") +
        s.replaceAll('"', '""') +
        '"'
      );
    };
    const url = URL.createObjectURL(
      new Blob(
        [
          "\ufeff" +
            [headers, ...data].map((r) => r.map(esc).join(",")).join("\r\n"),
        ],
        { type: "text/csv;charset=utf-8" },
      ),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "Finora-" + from + "-" + to + ".csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return (
    <>
      <div className={toolbar + " print:!hidden"}>
        <label>
          {t("From", "Başlangıç")}
          <input
            type="date"
            max={to}
            value={from}
            onChange={(e) => f(e.target.value)}
          />
        </label>
        <label>
          {t("Through", "Bitiş")}
          <input
            type="date"
            min={from}
            value={to}
            onChange={(e) => d(e.target.value)}
          />
        </label>
        <button className="soft" onClick={csv}>
          {t("Export CSV", "CSV indir")}
        </button>
        <button className="soft" onClick={() => window.print()}>
          {t("Print / Save PDF", "Yazdır / PDF kaydet")}
        </button>
      </div>
      <h3>
        {date(from)} — {date(to)}
      </h3>
      <Metrics
        items={[
          [
            t("Income", "Gelir"),
            money(
              sum(
                rows.filter((r: Row) => r.kind === "income"),
                "amount",
              ),
            ),
          ],
          [
            t("Expenses", "Gider"),
            money(
              sum(
                rows.filter((r: Row) => r.kind === "expense"),
                "amount",
              ),
            ),
          ],
          [
            t("Realized virtual P/L", "Gerçekleşen sanal K/Z"),
            money(sum(trades, "realized")),
          ],
        ]}
      />
      <Panel title={t("Expense breakdown", "Gider dağılımı")}>
        {w.categories.map((c: Row) => {
          const v = sum(
            rows.filter(
              (r: Row) => r.kind === "expense" && r.categoryId === c.id,
            ),
            "amount",
          );
          return (
            v > 0 && (
              <div className={lineItem} key={c.id}>
                <span>{c[tr ? "tr" : "en"]}</span>
                <b>{money(v)}</b>
              </div>
            )
          );
        })}
      </Panel>
      <div className={tableWrap}>
        <table>
          <thead>
            <tr>
              {headers.map((h) => (
                <th key={h}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.map((r, i) => (
              <tr key={i}>
                {r.map((c: string, i: number) => (
                  <td key={i}>{i === 4 ? money(c) : c}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
