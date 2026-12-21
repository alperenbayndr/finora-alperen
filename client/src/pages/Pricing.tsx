import { useState, useLayoutEffect, lazy, Suspense } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Brand, Lang, useText } from "../components/ui";
import "./pricing.css";

const Card = lazy(() => import("../components/PaymentCard"));
const monthly = 99,
  annual = 990;
function Cycle({ year, set }: { year: boolean; set: (v: boolean) => void }) {
  const { t } = useText();
  return (
    <div
      className="cycle"
      role="group"
      aria-label={t("Billing period", "Ödeme dönemi")}
    >
      {[false, true].map((v) => (
        <button
          key={String(v)}
          aria-pressed={year === v}
          onClick={() => set(v)}
        >
          {v ? t("Yearly", "Yıllık") : t("Monthly", "Aylık")}
          {v && <span>{t("2 months free", "2 ay ücretsiz")}</span>}
        </button>
      ))}
    </div>
  );
}
export function Pricing() {
  const { t } = useText(),
    [year, set] = useState(() => location.search.includes("cycle=annual"));
  useLayoutEffect(() => {
    // The lazy dashboard and simulator can change height above this anchor.
    const section = document.getElementById("pricing")!;
    const align = () => section.scrollIntoView({ behavior: "instant" });
    const observer = new ResizeObserver(align);
    let timeout = 0;
    const stop = () => {
      observer.disconnect();
      clearTimeout(timeout);
    };
    const track = () => {
      stop();
      if (location.hash !== "#pricing") return;
      align();
      observer.observe(section.parentElement!);
      timeout = window.setTimeout(stop, 3000);
    };
    track();
    window.addEventListener("hashchange", track);
    const events = ["pointerdown", "wheel", "touchstart", "keydown"];
    events.forEach((e) => window.addEventListener(e, stop, { passive: true }));
    return () => {
      stop();
      window.removeEventListener("hashchange", track);
      events.forEach((e) => window.removeEventListener(e, stop));
    };
  }, []);
  return (
    <section id="pricing" className="plans">
      <div className="plan-intro">
        <h2>
          {t("Pricing", "Fiyatlandırma")}
          <em>.</em>
        </h2>
        <Cycle year={year} set={set} />
      </div>
      <div className="tiers">
        {[false, true].map((pro) => (
          <article key={String(pro)} className={pro ? "tier pro" : "tier"}>
            {pro && <img src="/media/membership.png" loading="lazy" alt="" />}
            <h3>{pro ? "Finora Pro" : t("Free", "Ücretsiz")}</h3>
            <div className="fee">
              ₺{pro ? (year ? annual : monthly) : 0}
              <small> / {year ? t("year", "yıl") : t("month", "ay")}</small>
            </div>
            <ul>
              {(pro
                ? [
                    t("Everything in Free", "Ücretsiz planın tüm özellikleri"),
                    t(
                      "Compare multiple portfolios",
                      "Birden fazla portföyü karşılaştırma",
                    ),
                    t(
                      "Monthly performance reports",
                      "Aylık performans raporları",
                    ),
                  ]
                : [
                    t("Expense and budget tracking", "Harcama ve bütçe takibi"),
                    t("Market watchlist", "Piyasa izleme listesi"),
                    t(
                      "Virtual portfolio and simulator",
                      "Sanal portföy ve simülatör",
                    ),
                  ]
              ).map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
            <Link
              className={pro ? "primary" : "soft"}
              to={
                pro
                  ? "/checkout?cycle=" + (year ? "annual" : "monthly")
                  : "/register"
              }
            >
              {pro
                ? t("Try demo checkout", "Demo ödemeyi dene")
                : t("Start for free", "Ücretsiz başla")}{" "}
              ↗
            </Link>
          </article>
        ))}
      </div>
      <p>
        {t(
          "Pro is a preview. Checkout is simulated and no payment is taken.",
          "Pro bir ön izlemedir. Demo ödeme sırasında ücret alınmaz.",
        )}
      </p>
    </section>
  );
}
export function Checkout() {
  const { t } = useText(),
    [params, update] = useSearchParams(),
    year = params.get("cycle") === "annual",
    [done, finish] = useState(false),
    [decline, choose] = useState(false),
    [error, show] = useState(false);
  useLayoutEffect(() => {
    window.scrollTo(0, 0);
  }, []);
  const back = year ? "/?cycle=annual#pricing" : "/#pricing";
  return (
    <main className="checkout">
      <header>
        <Brand />
        <Lang />
      </header>
      <div className="checkout-grid">
        <section>
          <Link to={back}>← {t("Pricing", "Fiyatlandırma")}</Link>
          <h1>
            {done
              ? t("Demo complete", "Demo tamamlandı")
              : t("Checkout", "Ödeme")}
            <em>.</em>
          </h1>
          <div className="plastic">
            <Suspense fallback={<img src="/media/membership.png" alt="" />}>
              <Card decline={decline} done={done} />
            </Suspense>
          </div>
        </section>
        <section className="order">
          <h2>Finora Pro</h2>
          {!done && (
            <Cycle
              year={year}
              set={(v) =>
                update({ cycle: v ? "annual" : "monthly" }, { replace: true })
              }
            />
          )}
          <div className="amount">
            <span>
              {year
                ? t("Annual plan", "Yıllık plan")
                : t("Monthly plan", "Aylık plan")}
            </span>
            <strong>₺{year ? annual : monthly}</strong>
          </div>
          {done ? (
            <div role="status">
              <p>
                {t(
                  "The demo succeeded. No money was charged and no subscription was started.",
                  "Demo ödeme başarılı. Ücret alınmadı ve abonelik başlatılmadı.",
                )}
              </p>
              <Link className="primary" to="/register">
                {t("Create a free account", "Ücretsiz hesap oluştur")} ↗
              </Link>
            </div>
          ) : (
            <>
              <fieldset>
                <legend>{t("Choose a test card", "Test kartı seç")}</legend>
                {[false, true].map((v) => (
                  <label key={String(v)}>
                    <input
                      type="radio"
                      name="test"
                      checked={v === decline}
                      onChange={() => {
                        choose(v);
                        show(false);
                      }}
                    />
                    •••• {v ? "0002" : "4242"}
                    <span>
                      {v
                        ? t("Declined", "Reddedilir")
                        : t("Approved", "Onaylanır")}
                    </span>
                  </label>
                ))}
              </fieldset>
              <p>
                {t(
                  "Demo only. No card details needed. You will not be charged.",
                  "Demo ödeme için kart bilgisi gerekmez. Ücret alınmaz.",
                )}
              </p>
              {error && (
                <p role="alert">
                  {t(
                    "Test card declined. Try the card ending in 4242.",
                    "Test kartı reddedildi. 4242 ile biten kartı dene.",
                  )}
                </p>
              )}
              <button
                className="primary"
                onClick={() => (decline ? show(true) : finish(true))}
              >
                {t("Complete demo payment", "Demo ödemeyi tamamla")} ↗
              </button>
            </>
          )}
        </section>
      </div>
    </main>
  );
}
