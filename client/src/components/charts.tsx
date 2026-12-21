import { useEffect, useRef } from "react";
import {
  createChart,
  LineSeries,
  ColorType,
  type Time,
} from "lightweight-charts";
import {
  AreaChart,
  Area,
  CartesianGrid,
  ResponsiveContainer,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { useText } from "./ui";
export function HistoryChart({
  values,
  className = "",
}: {
  values: { date: string; price: string }[];
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const { locale } = useText();
  useEffect(() => {
    if (!ref.current) return;
    const chart = createChart(ref.current, {
      autoSize: true,
      layout: {
        background: { type: ColorType.Solid, color: "transparent" },
        textColor: "#8190aa",
        attributionLogo: false,
      },
      localization: { locale },
      grid: {
        vertLines: { visible: false },
        horzLines: { color: "#8290aa25" },
      },
      rightPriceScale: { borderVisible: false },
      timeScale: { borderVisible: false },
    });
    const line = chart.addSeries(LineSeries, {
      color: "#5c80ff",
      lineWidth: 3,
    });
    line.setData(
      values.map((p) => ({ time: p.date as Time, value: Number(p.price) })),
    );
    chart.timeScale().fitContent();
    return () => chart.remove();
  }, [values, locale]);
  // "historychart" stays as a hook for server/tests/workflows.mjs.
  return (
    <div className={"historychart h-[230px] min-w-0 " + className} ref={ref} />
  );
}
export function Trend({
  rows,
  a,
  b,
}: {
  rows: { name: string; first: number; second: number }[];
  a: string;
  b: string;
}) {
  const { money, locale } = useText();
  return (
    <div className="h-[220px] min-w-0">
      <ResponsiveContainer>
        <AreaChart
          data={rows}
          margin={{ left: 0, right: 8, top: 10, bottom: 0 }}
        >
          <defs>
            <linearGradient id="glow" x2="0" y2="1">
              <stop offset="0%" stopColor="#4169ff" stopOpacity={0.45} />
              <stop offset="100%" stopColor="#4169ff" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid
            vertical={false}
            stroke="#8395b329"
            strokeDasharray="3 5"
          />
          <XAxis
            dataKey="name"
            tick={{ fill: "#8896ad", fontSize: 10 }}
            axisLine={false}
            tickLine={false}
            minTickGap={40}
          />
          <YAxis
            width={48}
            tick={{ fill: "#8896ad", fontSize: 10 }}
            tickFormatter={(v) =>
              Intl.NumberFormat(locale, { notation: "compact" }).format(v)
            }
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            contentStyle={{
              background: "#0f192c",
              border: "1px solid #364665",
              borderRadius: 9,
              color: "#fff",
            }}
            formatter={(v) => money(v)}
          />
          <Area
            dataKey="first"
            name={a}
            type="monotone"
            fill="url(#glow)"
            stroke="#597fff"
            strokeWidth={3}
            isAnimationActive={false}
          />
          <Area
            dataKey="second"
            name={b}
            type="monotone"
            fill="none"
            stroke="#81cabd"
            strokeWidth={2}
            strokeDasharray="4 4"
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
export function Donut({ rows }: { rows: { name: string; value: number }[] }) {
  const { money } = useText();
  return (
    <div>
      <div className="h-[220px] min-w-0">
        <ResponsiveContainer>
          <PieChart>
            <Pie
              data={rows}
              dataKey="value"
              nameKey="name"
              innerRadius="53%"
              outerRadius="84%"
              stroke="none"
              isAnimationActive={false}
            >
              {rows.map((r, i) => (
                <Cell
                  key={r.name}
                  fill={
                    [
                      "#4169ff",
                      "#7bb8ff",
                      "#67c2ac",
                      "#a192ef",
                      "#aab8ce",
                      "#7095a9",
                    ][i % 6]
                  }
                />
              ))}
            </Pie>
            <Tooltip formatter={(v) => money(v)} />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <div className="flex flex-wrap items-center gap-x-[13px] gap-y-[7px] text-[10px] text-[color:var(--muted)] [&_i]:inline-block [&_i]:h-[7px] [&_i]:w-[7px] [&_i]:rounded-[50%] [&_span]:inline-flex [&_span]:items-center [&_span]:gap-[5px]">
        {rows
          .filter((r) => r.value > 0)
          .map((r, i) => (
            <span key={r.name}>
              <i
                style={{
                  background: [
                    "#4169ff",
                    "#7bb8ff",
                    "#67c2ac",
                    "#a192ef",
                    "#aab8ce",
                    "#7095a9",
                  ][i % 6],
                }}
              />
              {r.name} · {money(r.value)}
            </span>
          ))}
      </div>
    </div>
  );
}
