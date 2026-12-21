import { useEffect, useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { useText } from "./ui";
import { HistoryChart } from "./charts";
import { marketService } from "../services/markets";
export default function Preview({
  overviewAction,
  marketsAction,
}: {
  overviewAction: ReactNode;
  marketsAction: ReactNode;
}) {
  const { t, tr, money, date } = useText(),
    [tab, select] = useState(() =>
      window.location.hash === "#markets" ? "markets" : "overview",
    ),
    [symbol, set] = useState("USD");
  useEffect(() => {
    const syncTab = () => {
      if (window.location.hash === "#markets") select("markets");
      if (window.location.hash === "#overview") select("overview");
    };
    window.addEventListener("hashchange", syncTab);
    return () => window.removeEventListener("hashchange", syncTab);
  }, []);
  const { data, isPending, isFetching, refetch } = useQuery<{
    points: { date: string; price: string }[];
    source: string;
    stale: boolean;
  }>({
    queryKey: ["history", symbol],
    queryFn: () => marketService.get(symbol),
    enabled: tab === "markets",
  });
  const latest = data?.points.at(-1);
  return (
    <div
      className="mt-[45px] flex overflow-hidden rounded-[13px] bg-[#111e33] [border:1px_solid_#42659664] [box-shadow:0_18px_90px_#0004] [transform-origin:50%_0] max-[760px]:mt-[25px]"
      aria-label={t("Finora preview", "Finora önizlemesi")}
    >
      <div className="min-w-0 flex-1 p-[32px] max-[760px]:p-[16px] max-[480px]:p-[12px] [&_small]:text-[color:var(--muted)]">
        <div className="sectionline">
          <div className="seg">
            {[
              ["overview", "Overview", "Genel bakış"],
              ["markets", "Markets", "Piyasalar"],
            ].map(([id, en, tr]) => (
              <button
                key={id}
                aria-pressed={tab === id}
                className={tab === id ? "on" : ""}
                onClick={() => {
                  select(id);
                  if (window.location.hash !== "#" + id) {
                    window.history.replaceState(
                      window.history.state,
                      "",
                      "#" + id,
                    );
                  }
                }}
              >
                {t(en, tr)}
              </button>
            ))}
          </div>
          {tab === "markets" && (
            <div className="seg">
              {["USD", "EUR", "BTC", "GAU"].map((v) => (
                <button
                  className={symbol === v ? "on" : ""}
                  aria-pressed={symbol === v}
                  key={v}
                  onClick={() => set(v)}
                >
                  {v}
                </button>
              ))}
            </div>
          )}
        </div>
        {tab === "overview" ? (
          <img
            className="dashboard-preview mt-[18px] block h-auto w-full rounded-[8px] [border:1px_solid_var(--line)]"
            alt={t(
              "Finora dashboard with a sample ledger, expense breakdown and budget progress.",
              "Örnek kayıtlar, gider dağılımı ve bütçe durumuyla Finora paneli.",
            )}
            src={"/media/workspace-" + (tr ? "tr" : "en") + ".webp"}
          />
        ) : (
          <>
            {latest && data ? (
              <>
                <p className="mt-[20px] text-[38px] font-semibold tracking-[-0.06em]">
                  {money(latest.price)}
                </p>
                <small>
                  {symbol} / TRY · {data.source} · {date(latest.date)}
                  {data.stale && t(" · Cached data", " · Önbellekteki veri")}
                </small>
                <HistoryChart
                  values={data.points}
                  className="max-[760px]:h-[180px]"
                />
              </>
            ) : (
              <div role="status">
                <p>
                  {isPending || isFetching
                    ? t("Loading prices…", "Fiyatlar yükleniyor…")
                    : t(
                        "Historical data unavailable.",
                        "Geçmiş veri kullanılamıyor.",
                      )}
                </p>
                {!isFetching && !isPending && (
                  <button className="soft" onClick={() => void refetch()}>
                    {t("Try again", "Tekrar dene")}
                  </button>
                )}
              </div>
            )}
          </>
        )}
        <div className="mt-[1rem] flex flex-wrap items-center gap-[0.75rem]">
          {tab === "overview" ? overviewAction : marketsAction}
        </div>
      </div>
    </div>
  );
}
