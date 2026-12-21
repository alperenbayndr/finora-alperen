import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Field, today, useText, useError } from "./ui";
import { Trend } from "./charts";
import { ScenarioComparison } from "./ScenarioComparison";
import { marketService, simulationService } from "../services/markets";
import { metricsRow } from "./workspace";
export default function Simulator({ entries = [] }: { entries?: any[] }) {
  const { t, tr, money, num, date } = useText(),
    error = useError();
  const { data: markets = [] } = useQuery({
    queryKey: ["markets"],
    queryFn: marketService.list,
  });
  const [result, set] = useState<any>(),
    [err, e] = useState(""),
    [busy, b] = useState(false),
    [mode, m] = useState(false),
    [ids, choose] = useState<string[]>([]);
  return (
    <div className="simbox max-[480px]:[&_.form]:grid max-[480px]:[&_.form]:grid-cols-[1fr]">
      <form
        className="form"
        onSubmit={async (ev) => {
          ev.preventDefault();
          const v = Object.fromEntries(new FormData(ev.currentTarget));
          b(true);
          e("");
          set(null);
          try {
            set(
              await (mode
                ? simulationService.fromEntries(String(v.symbol), ids)
                : simulationService.single(v)),
            );
          } catch (x) {
            e(error(x));
          } finally {
            b(false);
          }
        }}
      >
        <Field name="symbol" label={t("Asset", "Varlık")} value="BTC">
          {(markets.length
            ? markets
            : [{ symbol: "BTC", en: "Bitcoin", tr: "Bitcoin" }]
          ).map((a: any) => (
            <option key={a.symbol} value={a.symbol}>
              {a[tr ? "tr" : "en"]} · {a.symbol}
            </option>
          ))}
        </Field>
        {!!entries.length && (
          <label className="check">
            <input
              type="checkbox"
              checked={mode}
              onChange={(e) => m(e.target.checked)}
            />
            {t("Use my transactions", "İşlemlerimi kullan")}
          </label>
        )}
        {mode ? (
          <div className="checklist">
            {entries.map((v) => (
              <label className="check" key={v.id}>
                <input
                  type="checkbox"
                  checked={ids.includes(v.id)}
                  onChange={(e) =>
                    choose(
                      e.target.checked
                        ? [...ids, v.id]
                        : ids.filter((id) => id !== v.id),
                    )
                  }
                />
                {date(v.date)} · {v.note} · {money(v.amount)}
              </label>
            ))}
          </div>
        ) : (
          <>
            <Field
              name="amount"
              type="number"
              min="0.01"
              step="0.01"
              value="10000"
              label={t("Investment (TRY)", "Yatırım (TRY)")}
            />
            <Field
              name="date"
              type="date"
              min={new Date(Date.now() - 364 * 86400e3)
                .toISOString()
                .slice(0, 10)}
              max={today()}
              value={new Date(Date.now() - 182 * 86400e3)
                .toISOString()
                .slice(0, 10)}
              label={t("Investment date", "Yatırım tarihi")}
            />
          </>
        )}
        <button disabled={busy} className="primary">
          {busy
            ? t("Calculating…", "Hesaplanıyor…")
            : t("Run simulation", "Simülasyonu çalıştır")}{" "}
          <span>↗</span>
        </button>
        {err && <output role="alert">{err}</output>}
      </form>
      {result && (
        <div className="simresult pt-[28px]" aria-live="polite">
          <div className={metricsRow}>
            <div>
              {t("Initial investment", "Başlangıç yatırımı")}
              <strong>{money(result.initial)}</strong>
            </div>
            <div>
              {t("Hypothetical value", "Varsayımsal değer")}
              <strong>{money(result.value)}</strong>
            </div>
            <div>
              {t("Gain / loss", "Kâr / zarar")}
              <strong>
                {money(result.gain)} ({num(result.percent)}%)
              </strong>
            </div>
          </div>
          <Trend
            rows={result.series.map((v: any) => ({
              name: date(v.date),
              first: +v.value,
              second: +v.initial,
            }))}
            a={t("Value", "Değer")}
            b={t("Invested", "Yatırılan")}
          />
          <small>
            {result.source} · {date(result.asOf)}{" "}
            {result.stale && t(" · Cached price", " · Önbellekteki fiyat")}
          </small>
        </div>
      )}
      <ScenarioComparison markets={markets} />
    </div>
  );
}
