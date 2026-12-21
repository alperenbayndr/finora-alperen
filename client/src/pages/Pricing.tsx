import { useState, useLayoutEffect, lazy, Suspense } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Brand, Lang, useText } from "../components/ui";

const Card = lazy(() => import("../components/PaymentCard"));
const monthly = 99,
  annual = 990;
// Card look shared by the plan cards and the checkout order box.
const card =
  "relative isolate rounded-[26px] p-[clamp(26px,3vw,64px)] max-[365px]:p-[20px]";
const plainCard = card + " bg-[#0a1325cc] [border:1px_solid_#bed5ff35]";
function Cycle({
  year,
  set,
  className = "",
}: {
  year: boolean;
  set: (v: boolean) => void;
  className?: string;
}) {
  const { t } = useText();
  return (
    <div
      className={
        "inline-flex items-center rounded-[40px] bg-[#03091488] p-[4px] text-[13px] [border:1px_solid_#c1d9ff30] " +
        className
      }
      role="group"
      aria-label={t("Billing period", "Ödeme dönemi")}
    >
      {[false, true].map((v) => (
        <button
          key={String(v)}
          aria-pressed={year === v}
          onClick={() => set(v)}
          className="whitespace-nowrap rounded-[40px] px-[15px] py-[10px] aria-pressed:bg-white aria-pressed:text-[#081124] max-[820px]:px-[11px] max-[820px]:py-[9px] max-[820px]:text-[12px] max-[365px]:p-[8px]"
        >
          {v ? t("Yearly", "Yıllık") : t("Monthly", "Aylık")}
          {v && (
            <span className="ml-[8px] text-[11px] text-[#8fbaff] [[aria-pressed=true]_&]:text-[#214ad2]">
              {t("2 months free", "2 ay ücretsiz")}
            </span>
          )}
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
    <section
      id="pricing"
      className="[background:radial-gradient(ellipse_at_70%_70%,#172e63_0%,#091326_49%,#050911_88%)] px-[7vw] py-[clamp(65px,8vw,145px)] text-[#f6f9ff]"
    >
      <div className="flex flex-wrap items-center justify-between gap-[24px]">
        <h2 className="text-[length:clamp(42px,6.8vw,118px)] tracking-[-0.078em]">
          {t("Pricing", "Fiyatlandırma")}
          <em>.</em>
        </h2>
        <Cycle year={year} set={set} />
      </div>
      <div className="mt-[clamp(32px,4vw,76px)] grid grid-cols-[1fr_1fr] gap-[clamp(15px,2vw,40px)] max-[820px]:grid-cols-[1fr]">
        {[false, true].map((pro) => (
          <article
            key={String(pro)}
            className={
              pro
                ? card +
                  " group [background:linear-gradient(128deg,#1d3b8b,#11275a_63%,#0c1b39)] [border:1px_solid_#6b9aff90]"
                : plainCard
            }
          >
            {pro && (
              <img
                src="/media/membership.png"
                loading="lazy"
                alt=""
                className="absolute right-[2%] top-[4%] z-[-1] w-[43%] [filter:drop-shadow(0_14px_16px_#04071954)] [transition:transform_0.55s] max-[820px]:w-[min(42%,202px)] max-[505px]:w-[39%] [@media(hover:hover)_and_(prefers-reduced-motion:no-preference)]:group-hover:[transform:perspective(700px)_rotateY(-15deg)_rotateZ(5deg)_translateY(-9px)]"
              />
            )}
            <h3 className="text-[length:clamp(23px,2vw,36px)]">
              {pro ? "Finora Pro" : t("Free", "Ücretsiz")}
            </h3>
            <div className="mb-[30px] mt-[18px] text-[length:clamp(40px,4vw,72px)] font-semibold leading-[1.2] tracking-[-0.075em]">
              ₺{pro ? (year ? annual : monthly) : 0}
              <small className="text-[14px] font-normal tracking-[0] text-[#cad7f3]">
                {" "}
                / {year ? t("year", "yıl") : t("month", "ay")}
              </small>
            </div>
            <ul className="mb-[32px] mt-0 list-none px-0 pb-0 pt-[22px] text-[14px] leading-[1.65] text-[#e0eaff] [border-top:1px_solid_#b4cfff38] [&_li+li]:mt-[12px]">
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
                <li
                  key={s}
                  className="before:mr-[12px] before:text-[#8cb4ff] before:content-['✓']"
                >
                  {s}
                </li>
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
      <p className="mt-[22px] text-[13px] text-[#b6c6e3]">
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
    <main className="[background:radial-gradient(ellipse_at_70%_70%,#172e63_0%,#091326_49%,#050911_88%)] min-h-[100svh] px-[7vw] pb-[clamp(65px,8vw,145px)] pt-[32px] text-[#f6f9ff]">
      <header className="flex flex-wrap items-center justify-between gap-[24px]">
        <Brand />
        <Lang />
      </header>
      <div className="mx-auto mb-0 mt-[7vh] grid max-w-[1300px] grid-cols-[1fr_minmax(350px,0.85fr)] items-center gap-[6vw] max-[820px]:mt-[34px] max-[820px]:max-w-[530px] max-[820px]:grid-cols-[1fr] max-[820px]:gap-[20px]">
        <section>
          <Link to={back} className="text-[14px] text-[#bccdec]">
            ← {t("Pricing", "Fiyatlandırma")}
          </Link>
          <h1 className="my-[22px] text-[length:clamp(48px,6vw,100px)] leading-[1.06] tracking-[-0.078em] max-[820px]:mb-0 max-[820px]:mt-[12px]">
            {done
              ? t("Demo complete", "Demo tamamlandı")
              : t("Checkout", "Ödeme")}
            <em>.</em>
          </h1>
          <div className="relative block aspect-[1.4] w-full place-items-center max-[820px]:m-auto max-[820px]:max-w-[345px] [&>div]:inset-0 [&>div]:!absolute [&>div]:min-h-0 [&>div]:min-w-0 [&_img]:w-[85%]">
            <Suspense fallback={<img src="/media/membership.png" alt="" />}>
              <Card decline={decline} done={done} />
            </Suspense>
          </div>
        </section>
        <section
          className={
            plainCard +
            " [&_.primary]:mt-[24px] [&_.primary]:min-h-[52px] [&_.primary]:w-full [&_.primary]:rounded-[14px] [&_[role=alert]]:text-[#ffacac] [&_p]:mt-[22px] [&_p]:text-[13px] [&_p]:text-[#b6c6e3]"
          }
        >
          <h2 className="text-[length:clamp(23px,2vw,36px)]">Finora Pro</h2>
          {!done && (
            <Cycle
              className="mt-[24px]"
              year={year}
              set={(v) =>
                update({ cycle: v ? "annual" : "monthly" }, { replace: true })
              }
            />
          )}
          <div className="mt-[24px] flex flex-wrap items-center justify-between gap-[24px] py-[20px] [border-top:1px_solid_var(--line)]">
            <span>
              {year
                ? t("Annual plan", "Yıllık plan")
                : t("Monthly plan", "Aylık plan")}
            </span>
            <strong className="text-[26px]">₺{year ? annual : monthly}</strong>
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
              <fieldset className="m-0 min-w-0 p-0 [border:0]">
                <legend className="text-[13px] text-[#b6c6e3]">
                  {t("Choose a test card", "Test kartı seç")}
                </legend>
                {[false, true].map((v) => (
                  <label
                    key={String(v)}
                    className="mt-[10px] flex cursor-pointer flex-row items-center gap-[10px] rounded-[12px] px-[12px] py-[16px] text-[14px] text-[#edf3ff] [border:1px_solid_var(--line)] has-[:checked]:border-[#739aff] has-[:checked]:bg-[#27418254]"
                  >
                    <input
                      className="m-0 mr-[4px] h-[16px] min-h-0 w-[16px] accent-[#7196ff]"
                      type="radio"
                      name="test"
                      checked={v === decline}
                      onChange={() => {
                        choose(v);
                        show(false);
                      }}
                    />
                    •••• {v ? "0002" : "4242"}
                    <span className="ml-auto text-[12px] text-[#b6c6e3]">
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
