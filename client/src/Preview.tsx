import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api, useText } from "./ui";
import { HistoryChart } from "./charts";
export default function Preview() {
  const { t, tr, num } = useText(),
    [tab, select] = useState("overview"),
    [symbol, set] = useState("USD");
  const { data, isError } = useQuery({
    queryKey: ["history", symbol],
    queryFn: () => api("/markets/" + symbol),
    enabled: tab === "markets",
  });
  return (
    <div className="product-preview">
      <div className="preview-main">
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
                onClick={() => select(id)}
              >
                {t(en, tr)}
              </button>
            ))}
          </div>
          {tab === "markets" && (
            <div className="seg">
              {["USD", "EUR", "BTC"].map((v) => (
                <button
                  className={symbol === v ? "on" : ""}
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
            className="dashboard-preview"
            alt={t(
              "Finora dashboard with a sample ledger, expense breakdown and budget progress.",
              "Örnek kayıtlar, gider dağılımı ve bütçe durumuyla Finora paneli.",
            )}
            src={"/media/workspace-" + (tr ? "tr" : "en") + ".webp"}
          />
        ) : (
          <>
            <p className="quotehero">
              {data ? "₺" + num(data.points.at(-1).price) : "—"}
            </p>
            <small>
              {symbol} / TRY · {data?.source ?? "…"}
            </small>
            {data ? (
              <HistoryChart values={data.points} />
            ) : (
              <p>
                {isError
                  ? t(
                      "Historical data unavailable.",
                      "Geçmiş veri kullanılamıyor.",
                    )
                  : t("Loading prices…", "Fiyatlar yükleniyor…")}
              </p>
            )}
          </>
        )}
      </div>
    </div>
  );
}
