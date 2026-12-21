import { useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Field, Form, today, useText } from "./ui";
import { simulationService } from "../services/markets";
import { tableWrap } from "./workspace";

type Asset = { symbol: string; tr: string; en: string };
type Simulation = {
  initial: string;
  value: string;
  gain: string;
  percent: string;
  series: { date: string; value: string }[];
  source: string;
  asOf: string;
  stale: boolean;
};
type Scenario = { symbol: string; result: Simulation | null };
const colors = ["#597fff", "#81cabd", "#e7a75d"];

export function ScenarioComparison({ markets }: { markets: Asset[] }) {
  const { t, tr, money, date, num } = useText();
  const [symbols, select] = useState<string[]>([]);
  const [results, setResults] = useState<Scenario[]>([]);
  const points = new Map<string, Record<string, number | string>>();
  for (const { symbol, result } of results) {
    for (const point of result?.series ?? []) {
      const row = points.get(point.date) ?? { date: point.date };
      row[symbol] = Number(point.value);
      points.set(point.date, row);
    }
  }
  const chart = [...points.values()].sort((a, b) =>
    String(a.date).localeCompare(String(b.date)),
  );
  return (
    <details className="simbox max-[480px]:[&_.form]:grid max-[480px]:[&_.form]:grid-cols-[1fr]">
      <summary>
        {t("Compare monthly investments", "Aylık yatırımları karşılaştır")}
      </summary>
      <p>
        {t(
          "Choose two or three assets. Each scenario invests the same TRY amount every month from the start date.",
          "İki veya üç varlık seç. Her senaryo başlangıç tarihinden itibaren her ay aynı TL tutarını yatırır.",
        )}
      </p>
      {markets.length < 2 ? (
        <p role="status">
          {t("Waiting for market data.", "Piyasa verileri bekleniyor.")}
        </p>
      ) : (
        <Form
          label={t("Compare scenarios", "Senaryoları karşılaştır")}
          save={async (values) => {
            if (symbols.length < 2) throw Error("comparisonAssets");
            setResults([]);
            const comparison = await simulationService.compare({
              ...values,
              symbols,
            });
            setResults(comparison);
          }}
        >
          <fieldset className="checklist">
            <legend>{t("Assets", "Varlıklar")}</legend>
            {markets.map((asset) => (
              <label className="check" key={asset.symbol}>
                <input
                  type="checkbox"
                  checked={symbols.includes(asset.symbol)}
                  disabled={
                    symbols.length === 3 && !symbols.includes(asset.symbol)
                  }
                  onChange={(event) =>
                    select(
                      event.target.checked
                        ? [...symbols, asset.symbol]
                        : symbols.filter((symbol) => symbol !== asset.symbol),
                    )
                  }
                />
                {asset[tr ? "tr" : "en"]} · {asset.symbol}
              </label>
            ))}
          </fieldset>
          <Field
            name="amount"
            type="number"
            min="0.01"
            step="0.01"
            value="1000"
            label={t("Monthly amount (TRY)", "Aylık tutar (TL)")}
          />
          <Field
            name="date"
            type="date"
            max={today()}
            min={new Date(Date.now() - 364 * 86400e3)
              .toISOString()
              .slice(0, 10)}
            value={new Date(Date.now() - 182 * 86400e3)
              .toISOString()
              .slice(0, 10)}
            label={t("Start date", "Başlangıç tarihi")}
          />
        </Form>
      )}
      {!!chart.length && (
        <div
          className="h-[220px] min-w-0"
          aria-label={t(
            "Monthly investment comparison chart",
            "Aylık yatırım karşılaştırma grafiği",
          )}
        >
          <ResponsiveContainer>
            <AreaChart data={chart}>
              <CartesianGrid vertical={false} stroke="#8395b329" />
              <XAxis dataKey="date" tickFormatter={date} minTickGap={44} />
              <YAxis tickFormatter={(value) => num(value)} />
              <Tooltip
                formatter={(value) => money(value)}
                labelFormatter={(value) =>
                  typeof value === "string" ? date(value) : value
                }
              />
              <Legend />
              {results.map(
                ({ symbol, result }, index) =>
                  result && (
                    <Area
                      key={symbol}
                      dataKey={symbol}
                      stroke={colors[index]}
                      fill={colors[index]}
                      fillOpacity={0.08}
                      connectNulls
                      isAnimationActive={false}
                      strokeWidth={2}
                    />
                  ),
              )}
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
      {!!results.length && (
        <div aria-live="polite">
          <div className={tableWrap}>
            <table>
              <thead>
                <tr>
                  {[
                    t("Asset", "Varlık"),
                    t("Invested", "Yatırılan"),
                    t("Value", "Değer"),
                    t("Gain / loss", "Kâr / zarar"),
                    t("Observation", "Gözlem"),
                  ].map((label) => (
                    <th key={label}>{label}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {results.map(({ symbol, result }) => (
                  <tr key={symbol}>
                    <th scope="row">{symbol}</th>
                    {result ? (
                      <>
                        <td>{money(result.initial)}</td>
                        <td>{money(result.value)}</td>
                        <td>
                          {money(result.gain)} ({num(result.percent)}%)
                        </td>
                        <td>
                          {result.source} · {date(result.asOf)}
                          {result.stale && t(" · Cached", " · Önbellekte")}
                        </td>
                      </>
                    ) : (
                      <td colSpan={4}>
                        {t(
                          "Price history unavailable",
                          "Geçmiş fiyat verisi kullanılamıyor",
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </details>
  );
}
