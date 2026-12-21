import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  Icon,
  Field,
  Form,
  Empty,
  query,
  useText,
  useError,
} from "../../components/ui";
import { Donut, HistoryChart } from "../../components/charts";
import {
  type Row,
  sum,
  Metrics,
  Panel,
  Modal,
  twoColumns,
  valuation,
  lineItem,
  toolbar,
} from "../../components/workspace";
import { marketService } from "../../services/markets";
function TradeForm({ market }: { market: Row }) {
  const { t, money, num } = useText(),
    [order, set] = useState<Row | null>(null);
  return (
    <>
      <form
        className="form"
        onSubmit={(event) => {
          event.preventDefault();
          const values = Object.fromEntries(new FormData(event.currentTarget));
          set({
            ...values,
            symbol: market.symbol,
            requestId: crypto.randomUUID(),
          });
        }}
      >
        <Field name="side" label={t("Side", "İşlem yönü")}>
          <option value="buy">{t("Buy", "Al")}</option>
          <option value="sell">{t("Sell", "Sat")}</option>
        </Field>
        <Field
          type="number"
          min="0.000000000001"
          step="any"
          name="quantity"
          label={t("Quantity", "Miktar")}
        />
        <button className="primary">
          {t("Review trade", "İşlemi incele")}
        </button>
      </form>
      {order && (
        <Modal
          close={() => set(null)}
          title={t("Confirm virtual trade", "Sanal işlemi onayla")}
        >
          <p>
            {order.side === "buy" ? t("Buy", "Al") : t("Sell", "Sat")}{" "}
            {num(order.quantity)} {market.symbol}
          </p>
          <p>
            {t("Estimated total", "Tahmini toplam")}{" "}
            {market.quote ? money(+order.quantity * +market.quote.price) : "—"}
          </p>
          <small>
            {t(
              "Execution uses the latest server-verified price.",
              "İşlem, sunucunun doğruladığı güncel fiyatla gerçekleşir.",
            )}
          </small>
          <Form
            save={() => marketService.trade(order)}
            after={() => set(null)}
            label={t("Confirm trade", "İşlemi onayla")}
          >
            {null}
          </Form>
        </Modal>
      )}
    </>
  );
}
function MarketDetail({ a }: { a: Row }) {
  const { t, tr, money, date } = useText();
  const h = useQuery({
    queryKey: ["history", a.symbol],
    queryFn: () => marketService.get(a.symbol),
  });
  return (
    <>
      <Link to="/app/markets">← {t("Markets", "Piyasalar")}</Link>
      <Panel title={a[tr ? "tr" : "en"] + " · " + a.symbol}>
        <h2>{a.quote ? money(a.quote.price) : "—"}</h2>
        <small>
          {a.quote
            ? a.quote.source +
              " · " +
              (a.quote.source === "CoinGecko"
                ? new Date(a.quote.time).toLocaleString(
                    tr ? "tr-TR" : "en-GB",
                    { dateStyle: "short", timeStyle: "short" },
                  )
                : date(a.quote.time))
            : t("Price unavailable", "Fiyat kullanılamıyor")}{" "}
          {a.quote?.stale && t(" · Cached price", " · Önbellekteki fiyat")}
        </small>
        {h.data ? (
          <HistoryChart values={h.data.points} />
        ) : (
          <p>
            {h.isLoading
              ? "…"
              : t("History unavailable", "Geçmiş veriler kullanılamıyor")}
          </p>
        )}
      </Panel>
      <Panel title={t("Virtual order", "Sanal emir")}>
        <TradeForm market={a} />
      </Panel>
    </>
  );
}
// One row of the market list. The list is a size container, so the row
// reflows by the width of the list (@container), not of the whole window.
const marketRow =
  "grid grid-cols-[34px_minmax(0,1fr)_218px] items-center gap-[12px] py-[14px] [border-bottom:1px_solid_var(--line)] max-[760px]:flex-wrap [@container(max-width:730px)]:grid-cols-[34px_minmax(0,1fr)] [@container(max-width:730px)]:gap-y-[3px] [@container(max-width:495px)]:gap-x-[6px] [&>button[aria-pressed=false]]:opacity-[0.55] [&>button[aria-pressed=false]]:[filter:grayscale(1)] [&_small]:text-right [&_small]:tabular-nums [&>small]:m-0 [&>small]:max-w-none [&>small]:text-[12px] [&>small]:text-[color:var(--muted)] [@container(max-width:730px)]:[&>small]:col-start-2 [@container(max-width:730px)]:[&>small]:text-[11px]";
const marketLink =
  "grid min-w-0 flex-1 grid-cols-[100px_minmax(0,1fr)_minmax(132px,0.85fr)_74px] items-center justify-between gap-[12px] max-[480px]:gap-[6px] [@container(max-width:495px)]:!grid-cols-[minmax(0,1fr)_auto] [@container(max-width:495px)]:!gap-[2px_6px] [&>b]:flex [&>b]:items-center [&>b]:gap-[8px] [@container(max-width:495px)]:[&>b]:gap-[5px] [@container(max-width:495px)]:[&>b]:text-[13px] [&>b_img]:h-[31px] [&>b_img]:w-[31px] [&>b_img]:object-contain max-[480px]:[&>b_img]:h-[25px] max-[480px]:[&>b_img]:w-[25px] [@container(max-width:495px)]:[&>b_img]:!h-[23px] [@container(max-width:495px)]:[&>b_img]:!w-[23px] [&_span]:max-w-none [&_span]:text-[12px] [&_span]:text-[color:var(--muted)] [&_span]:[overflow-wrap:anywhere] [@container(max-width:495px)]:[&_span]:col-start-1 [@container(max-width:495px)]:[&_span]:row-start-2 [&_strong]:text-right [&_strong]:tabular-nums [@container(max-width:495px)]:[&_strong]:col-start-2 [@container(max-width:495px)]:[&_strong]:row-start-1 [@container(max-width:495px)]:[&_strong]:text-[length:clamp(12px,4cqw,15px)]";
export function Markets({
  w,
  markets,
  symbol,
}: {
  w: Row;
  markets: Row[];
  symbol?: string;
}) {
  const { t, tr, money, num, date, locale } = useText(),
    [search, s] = useState(""),
    [type, k] = useState(""),
    [err, e] = useState(""),
    error = useError();
  if (symbol) {
    const a = markets.find((v) => v.symbol === symbol);
    return a ? (
      <MarketDetail a={a} />
    ) : (
      <p>{t("Asset unavailable", "Varlık kullanılamıyor")}</p>
    );
  }
  const searchTerm = search.trim();
  const symbolTerm = searchTerm.toLowerCase();
  const nameTerm = searchTerm.toLocaleLowerCase(locale);
  const filteredMarkets = markets.filter((asset) => {
    const matchesType =
      !type ||
      asset.kind === type ||
      (type === "watch" &&
        w.watches.some((watch: Row) => watch.symbol === asset.symbol));
    const name = asset[tr ? "tr" : "en"];
    return (
      matchesType &&
      (asset.symbol.toLowerCase().includes(symbolTerm) ||
        name.toLocaleLowerCase(locale).includes(nameTerm))
    );
  });
  return (
    <>
      <div className={toolbar}>
        <input
          aria-label={t("Search assets", "Varlık ara")}
          placeholder={t("Search assets", "Varlık ara")}
          value={search}
          onChange={(e) => s(e.target.value)}
        />
        <select
          value={type}
          aria-label={t("Asset type", "Varlık türü")}
          onChange={(e) => k(e.target.value)}
        >
          {[
            ["", "All assets", "Tüm varlıklar"],
            ["watch", "Watchlist", "İzleme listesi"],
            ["crypto", "Crypto", "Kripto"],
            ["fx", "Currencies", "Döviz"],
            ["metal", "Metals", "Metaller"],
          ].map(([v, en, tr]) => (
            <option value={v} key={v}>
              {t(en, tr)}
            </option>
          ))}
        </select>
      </div>
      {err && <p role="alert">{err}</p>}
      {!filteredMarkets.length && (
        <p role="status">
          {type === "watch" && !searchTerm
            ? t("Your watchlist is empty.", "İzleme listen boş.")
            : t(
                "No assets match these filters.",
                "Bu filtrelere uyan varlık bulunamadı.",
              )}
        </p>
      )}
      <div className="[container-type:inline-size]">
        {filteredMarkets.map((a) => {
          const fav = w.watches.some((v: Row) => v.symbol === a.symbol);
          return (
            <div className={marketRow} key={a.symbol}>
              <button
                aria-pressed={fav}
                aria-label={t("Watch", "İzle") + " " + a.symbol}
                onClick={async () => {
                  try {
                    e("");
                    await marketService.watch(a.symbol, !fav);
                    await query.invalidateQueries({
                      queryKey: ["workspace"],
                    });
                  } catch (x) {
                    e(error(x));
                  }
                }}
              >
                <Icon name="watch" size={22} />
              </button>
              <Link to={"/app/markets/" + a.symbol} className={marketLink}>
                <b>
                  <img src={"/media/assets/" + a.symbol + ".webp"} alt="" />
                  {a.symbol}
                </b>
                <span>{a[tr ? "tr" : "en"]}</span>
                <strong>{a.quote ? money(a.quote.price) : "—"}</strong>
                <small>
                  {a.quote?.change != null
                    ? num(Number(a.quote.change.toFixed(2))) + "%"
                    : "—"}
                </small>
              </Link>
              <small>
                {a.quote
                  ? a.quote.source +
                    " · " +
                    (a.quote.source === "CoinGecko"
                      ? new Date(a.quote.time).toLocaleString(
                          tr ? "tr-TR" : "en-GB",
                          { dateStyle: "short", timeStyle: "short" },
                        )
                      : date(a.quote.time))
                  : t("Unavailable", "Kullanılamıyor")}{" "}
                {a.quote?.stale && t("Cached", "Önbellek")}
              </small>
            </div>
          );
        })}
      </div>
    </>
  );
}
export function Portfolio({ w, markets }: { w: Row; markets: Row[] }) {
  const { t, money, num, date } = useText(),
    { value, complete, allocation } = valuation(w, markets);
  const perf = useQuery({
    queryKey: ["performance"],
    queryFn: marketService.performance,
  });
  return (
    <>
      <Metrics
        items={[
          [t("Virtual cash", "Sanal nakit"), money(w.account.cash)],
          [
            t("Portfolio value", "Portföy değeri"),
            complete ? money(value) : "—",
          ],
          [
            t("Realized P/L", "Gerçekleşen K/Z"),
            money(sum(w.trades, "realized")),
          ],
          [
            t("Unrealized P/L", "Gerçekleşmemiş K/Z"),
            complete
              ? money(value - w.account.cash - sum(w.holdings, "cost"))
              : "—",
          ],
        ]}
      />
      <Link to="/app/markets" className="primary">
        {t("Trade on markets", "Piyasalarda işlem yap")} ↗
      </Link>
      <div className={twoColumns}>
        <Panel title={t("Holdings", "Varlıklarım")}>
          {w.holdings.length ? (
            w.holdings.map((h: Row) => (
              <Link
                className={lineItem}
                to={"/app/markets/" + h.symbol}
                key={h.symbol}
              >
                <b>
                  {h.symbol} · {num(h.quantity)}
                </b>
                <small>
                  {t("Average cost", "Ortalama maliyet")}{" "}
                  {money(+h.cost / +h.quantity)}
                </small>
              </Link>
            ))
          ) : (
            <Empty />
          )}
        </Panel>
        <Panel title={t("Allocation", "Dağılım")}>
          {complete && <Donut rows={allocation} />}
        </Panel>
      </div>
      <Panel title={t("Daily portfolio value", "Günlük portföy değeri")}>
        {perf.data?.length > 1 ? (
          <HistoryChart values={perf.data} />
        ) : (
          <p>
            {perf.data?.length
              ? money(perf.data[0].price) + " · " + date(perf.data[0].date)
              : perf.isLoading
                ? "…"
                : t(
                    "Historical valuation unavailable.",
                    "Geçmiş değerleme kullanılamıyor.",
                  )}
          </p>
        )}
      </Panel>
      <Panel title={t("Trade history", "İşlem geçmişi")}>
        {w.trades.length ? (
          w.trades.map((r: Row) => (
            <div className={lineItem} key={r.id}>
              <span>
                {date(r.createdAt)} ·{" "}
                {r.side === "buy" ? t("Buy", "Al") : t("Sell", "Sat")} ·{" "}
                {r.symbol}
              </span>
              <b>
                {num(r.quantity)} × {money(r.price)}
              </b>
            </div>
          ))
        ) : (
          <Empty />
        )}
      </Panel>
    </>
  );
}
