import { Pricing } from "./Pricing";
import {
  lazy,
  Suspense,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { motion } from "motion/react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { Link, useNavigate } from "react-router-dom";
import { Brand, Lang, Icon, query, useText, useError } from "../components/ui";
import { authService } from "../services/auth";
const Simulator = lazy(() => import("../components/Simulator"));
const Preview = lazy(() => import("../components/Preview"));
const Character = lazy(() => import("../components/Character"));
gsap.registerPlugin(ScrollTrigger);
const features = [
  [
    "entries",
    "Track your spending",
    "Harcamalarını takip et",
    "See where your money goes, down to the last coffee.",
    "Son kahvene kadar paranı nereye harcadığını gör.",
  ],
  [
    "budgets",
    "Master your budget",
    "Bütçeni yönet",
    "Set monthly limits and catch overspending while you can still act.",
    "Aylık limitler belirle, bütçeni aşmadan önlem al.",
  ],
  [
    "portfolio",
    "Simulate investments",
    "Yatırımları dene",
    "Build a virtual portfolio with ₺100,000 and real market prices.",
    "₺100.000 sanal bakiye ve gerçek piyasa fiyatlarıyla portföy kur.",
  ],
  [
    "simulator",
    "Explore possibilities",
    "Olasılıkları keşfet",
    "Replay past decisions using historical prices.",
    "Geçmiş fiyatları kullanarak alternatif kararları incele.",
  ],
];
// Padding and big headings shared by the landing sections below the hero.
const section =
  "relative px-[7vw] py-[clamp(65px,8vw,145px)] max-[760px]:px-[6vw] max-[760px]:py-[65px] [&_h2]:text-[length:clamp(45px,6.8vw,120px)] [&_h2]:leading-[0.99] [&_h2]:tracking-[-0.08em]";
// Section heading rows stack on phones.
const stackOnPhones =
  "max-[760px]:[&>.sectionline]:flex-col max-[760px]:[&>.sectionline]:items-start";
const lightSection =
  section +
  " light-section bg-[#f6f7fa] text-[#0b1120] [&>.sectionline>p]:max-w-[340px] [&>.sectionline>p]:text-[#46546c] " +
  stackOnPhones;
export function DemoButton({
  className = "textbtn",
  destination = "/app",
}: {
  className?: string;
  destination?: string;
}) {
  const n = useNavigate(),
    { t } = useText(),
    error = useError(),
    [busy, b] = useState(false),
    [err, e] = useState("");
  return (
    <>
      <button
        className={className}
        disabled={busy}
        onClick={async () => {
          b(true);
          try {
            try {
              await authService.me();
            } catch {
              await authService.demo();
            }
            query.clear();
            n(destination);
          } catch (x) {
            e(error(x));
            b(false);
          }
        }}
      >
        {busy ? "…" : t("Explore demo", "Demoyu keşfet")} <span>↗</span>
      </button>
      {err && <small role="alert">{err}</small>}
    </>
  );
}
function Near({
  children,
  placeholder,
}: {
  children: React.ReactNode;
  placeholder?: React.ReactNode;
}) {
  const el = useRef<HTMLDivElement>(null),
    [show, set] = useState(false);
  useEffect(() => {
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          set(true);
          io.disconnect();
        }
      },
      { rootMargin: "400px" },
    );
    if (el.current) io.observe(el.current);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={el}>
      {show ? (
        <Suspense fallback={placeholder ?? <div className="skeleton" />}>
          {children}
        </Suspense>
      ) : (
        (placeholder ?? <div className="skeleton" />)
      )}
    </div>
  );
}
export default function Landing() {
  const { t } = useText(),
    root = useRef<HTMLDivElement>(null),
    story = useRef<HTMLElement>(null),
    p = useRef(0),
    footerProgress = useRef(0),
    [idx, setIdx] = useState(0),
    [reduced, re] = useState(
      matchMedia("(prefers-reduced-motion: reduce)").matches,
    );
  useEffect(() => {
    const m = matchMedia("(prefers-reduced-motion: reduce)");
    const change = () => re(m.matches);
    m.addEventListener("change", change);
    return () => m.removeEventListener("change", change);
  }, []);
  useLayoutEffect(() => {
    const context = gsap.context(() => {
      const update = (progress: number) => {
        p.current = progress;
        if (story.current)
          story.current.dataset.phase = progress > 0.17 ? "features" : "hero";
        story.current?.style.setProperty("--story", String(progress));
        story.current?.style.setProperty(
          "--cover",
          String(Math.max(0, 1 - progress * 6)),
        );
        story.current?.style.setProperty(
          "--reveal",
          String(Math.min(1, Math.max(0, (progress - 0.12) * 12))),
        );
        setIdx(Math.min(3, Math.max(0, Math.floor((progress - 0.18) / 0.205))));
      };
      ScrollTrigger.create({
        trigger: story.current,
        start: "top top",
        end: "bottom bottom",
        onUpdate: (s) => update(s.progress),
      });
      if (!reduced) {
        gsap.fromTo(
          ".showcase .preview-shell",
          { rotateX: 5, y: 22 },
          {
            rotateX: 0,
            y: 0,
            ease: "none",
            scrollTrigger: {
              trigger: ".showcase",
              start: "top 82%",
              end: "center 66%",
              scrub: true,
            },
          },
        );
        gsap.from(".hero-enter", {
          opacity: 0,
          y: 18,
          duration: 1,
          stagger: 0.12,
          ease: "power3.out",
          clearProps: "transform,opacity",
        });
        gsap.utils.toArray<HTMLElement>(".reveal-block").forEach((el) =>
          gsap.from(el, {
            y: 30,
            opacity: 0.4,
            duration: 0.7,
            scrollTrigger: { trigger: el, start: "top 96%" },
          }),
        );
      }
    }, root);
    if (reduced) return () => context.revert();
    const lenis = new Lenis({ autoRaf: true, anchors: true, duration: 0.9 });
    lenis.on("scroll", ScrollTrigger.update);
    return () => {
      context.revert();
      lenis.destroy();
    };
  }, [reduced]);
  useLayoutEffect(() => {
    const alignPreview = () => {
      const id = window.location.hash.slice(1);
      if (id === "overview" || id === "markets") {
        document.getElementById(id)?.scrollIntoView();
      }
    };
    const frame = requestAnimationFrame(alignPreview);
    window.addEventListener("hashchange", alignPreview);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("hashchange", alignPreview);
    };
  }, []);
  const f = features[idx];
  return (
    <div ref={root}>
      <header className="absolute left-1/2 top-[24px] z-[12] flex items-center gap-[24px] whitespace-nowrap rounded-[32px] bg-[rgba(8,14,24,0.88)] pb-[7px] pl-[18px] pr-[8px] pt-[7px] [backdrop-filter:blur(12px)] [border:1px_solid_#99b6e138] [box-shadow:0_8px_38px_#0005] [transform:translateX(-50%)] max-[1000px]:gap-[15px] max-[760px]:top-[15px] max-[760px]:w-max max-[760px]:max-w-[94vw] max-[760px]:flex-wrap max-[760px]:justify-center max-[760px]:gap-x-[clamp(8px,2.6vw,16px)] max-[760px]:gap-y-[6px] max-[760px]:pl-[12px] max-[505px]:gap-x-[3.5vw] max-[505px]:px-[15px] max-[505px]:py-[11px] max-[365px]:gap-x-[9px] max-[365px]:p-[10px]">
        <Brand className="pr-[23px] [border-right:1px_solid_var(--line)] max-[760px]:pr-0 max-[760px]:[border:0] max-[365px]:[&_img]:hidden" />
        <a href="#platform" className="text-[12px] max-[760px]:hidden">
          {t("Platform", "Platform")}
        </a>
        <a
          data-lenis-prevent
          href="#overview"
          className="text-[12px] max-[760px]:inline-flex"
        >
          {t("Overview", "Genel bakış")}
        </a>
        <a
          data-lenis-prevent
          href="#markets"
          className="text-[12px] max-[760px]:inline-flex"
        >
          {t("Markets", "Piyasalar")}
        </a>
        <a href="#simulator" className="text-[12px] max-[760px]:hidden">
          {t("Simulator", "Simülatör")}
        </a>
        <a
          data-lenis-prevent
          href="#pricing"
          className="text-[12px] max-[760px]:block"
          onClick={(event) => {
            event.preventDefault();
            event.stopPropagation();
            location.hash = "pricing";
            document.getElementById("pricing")?.scrollIntoView();
          }}
        >
          {t("Pricing", "Fiyatlandırma")}
        </a>
        <Lang className="max-[505px]:gap-[2px]" />
        <Link className="text-[12px]" to="/login">
          {t("Sign in", "Giriş yap")}
        </Link>
        <Link className="navcta text-[12px] max-[505px]:hidden" to="/register">
          {t("Get started", "Başla")} ↗
        </Link>
      </header>
      {/* "story" is a hook: the hero/feature visibility follows its data-phase. */}
      <section
        className="story relative h-[360svh] [--cover:1] [--reveal:0] max-[760px]:h-[305svh]"
        ref={story}
      >
        <div className="sticky top-0 isolate h-[100svh] min-h-[580px] overflow-hidden bg-[#070c18] max-[480px]:min-h-[540px] [&>.stage-model]:[transform:translateY(calc(10%*var(--cover,1)))] motion-safe:[&>.stage-model]:[animation:appear-model_0.86s_cubic-bezier(0.2,0.8,0.2,1)_both] [@media(max-aspect-ratio:82/100)]:[&>.stage-model]:[transform-origin:70%_50%] [@media(max-aspect-ratio:82/100)]:[&>.stage-model]:[transform:translateY(calc(13%*var(--cover,1)))_scale(calc(1+0.12*var(--cover,1)))]">
          <div className="absolute inset-0 [background:radial-gradient(ellipse_at_51%_87%,#627bb2_0%,#263e70_24%,#15233e_49%,#090f1b_76%,#04070d_100%)]" />
          <div className="absolute inset-0 opacity-30 [background-image:radial-gradient(#91b7ff70_0.75px,transparent_0.95px)] [background-size:9px_9px] [mask-image:linear-gradient(transparent_22%,#000_85%)] [transform-origin:center_bottom] [transform:perspective(530px)_rotateX(56deg)_scale(1.7)]" />
          {reduced ? (
            <div className="stage-model">
              <img className="stage-poster" src="/media/guide.webp" alt="" />
            </div>
          ) : (
            <Suspense
              fallback={
                <div className="stage-model">
                  <img
                    className="stage-poster"
                    alt=""
                    src="/media/guide.webp"
                  />
                </div>
              }
            >
              <Character progress={p} />
            </Suspense>
          )}
          <div
            className="pointer-events-none absolute inset-0 opacity-[var(--cover)] [transform:translateY(calc(var(--story,0)*-55px))] [.story[data-phase=features]_&]:invisible [&_a]:pointer-events-auto [&_button]:pointer-events-auto"
            aria-hidden={idx > 0 || undefined}
          >
            <h1 className="hero-enter absolute left-[5.2%] top-[20%] max-w-[41%] text-[length:clamp(46px,4.5vw,96px)] leading-[1.01] tracking-[-0.047em] [-webkit-font-smoothing:antialiased] max-[760px]:left-[6%] max-[760px]:top-[13%] max-[760px]:max-w-[88%] max-[760px]:text-[length:clamp(37px,7.8vw,55px)] max-[480px]:text-[39px] [@media(max-height:670px)_and_(min-width:761px)]:top-[21%] [@media(min-width:761px)_and_(max-aspect-ratio:3/2)]:text-[4.05vw]">
              {t("Your money.", "Paran.")}
              <br />
              {t("Your possibilities.", "Olasılıkların.")}
            </h1>
            <div className="hero-enter absolute right-[5%] top-[21%] w-[22%] max-w-[335px] max-[1000px]:w-[24%] max-[760px]:left-[6%] max-[760px]:right-auto max-[760px]:top-[29%] max-[760px]:w-[43%] max-[760px]:max-w-[230px] [@media(max-height:670px)_and_(min-width:761px)]:top-[21%]">
              <p className="mb-[19px] text-[length:clamp(14px,1.17vw,21px)] leading-[1.52] tracking-[-0.025em] text-[#e2e9f6] max-[760px]:mb-[12px] max-[760px]:text-[12px] max-[760px]:leading-[1.5] max-[480px]:max-w-[170px]">
                {t(
                  "Manage your finances, explore real markets and simulate investments with virtual money.",
                  "Mali durumunu yönet, gerçek piyasaları keşfet ve sanal parayla yatırımları dene.",
                )}
              </p>
              <Link
                className="primary rounded-[24px] max-[760px]:min-h-[35px] max-[760px]:px-[12px] max-[760px]:py-[7px] max-[760px]:text-[12px]"
                to="/register"
              >
                {t("Get started", "Başla")} <span>↗</span>
              </Link>
              <DemoButton className="textbtn ml-[14px] text-[12px] max-[1000px]:mx-0 max-[1000px]:my-[3px] max-[1000px]:flex max-[760px]:text-[11px]" />
            </div>
            <div
              className="absolute bottom-[5.2%] left-1/2 whitespace-nowrap pr-[0.055em] text-[30.3vw] font-extrabold leading-[0.85] tracking-[-0.064em] text-[#f7f9ff] [-webkit-font-smoothing:antialiased] [transform:translateX(-50%)] max-[760px]:bottom-[7%] max-[760px]:text-[30.8vw] [@media(max-height:670px)_and_(min-width:761px)]:text-[length:min(29vw,44vh)]"
              aria-hidden="true"
            >
              Finora
            </div>
            <a
              className="absolute bottom-[1.8%] left-[5.4%] flex items-center gap-[9px] text-[10px] uppercase tracking-[0.08em] max-[760px]:bottom-[3%]"
              href="#platform"
            >
              <span className="text-[16px]">↓</span>
              {t("Scroll to explore", "Keşfetmek için kaydır")}
            </a>
          </div>
          <div className="pointer-events-none absolute inset-0 grid place-items-center opacity-[var(--reveal)] [perspective:900px] [.story:not([data-phase=features])_&]:invisible">
            <div className="absolute left-[6%] top-[17%] text-[length:clamp(24px,3vw,56px)] font-semibold tracking-[-0.07em] max-[760px]:top-[12%]">
              {t("Inside Finora", "Finora’yı keşfet")}
            </div>
            <motion.article
              initial={reduced ? false : { rotateX: 9, y: 32, rotateZ: 2 }}
              animate={{ rotateX: 0, y: 0, rotateZ: -2 }}
              transition={{ duration: reduced ? 0 : 0.55 }}
              className="min-h-[265px] w-[min(420px,84vw)] rounded-[10px] p-[clamp(25px,3vw,52px)] text-[#0c1628] [animation:card-in_0.55s_cubic-bezier(0.2,0.7,0.2,1)] [background:linear-gradient(135deg,#fff,#dce5f4)] [box-shadow:0_25px_90px_#02081755] [transform:rotate(-2deg)]"
              key={idx}
            >
              <div className="sectionline">
                <Icon name={f[0]} size={58} />
                <small className="text-[#5e6d84]">0{idx + 1} / 04</small>
              </div>
              <h2 className="mb-[10px] mt-[28px] text-[length:clamp(29px,3vw,48px)]">
                {t(f[1], f[2])}
              </h2>
              <p className="text-[14px] text-[#40516a]">{t(f[3], f[4])}</p>
            </motion.article>
          </div>
        </div>
      </section>
      <section id="platform" className={lightSection}>
        <div className="sectionline reveal-block md:gap-[22.5px]">
          <h2>
            {t("How Finora", "Finora nasıl")}
            <br />
            <em>{t("works.", "çalışır?")}</em>
          </h2>
          <p>
            {t(
              "From your first transaction to your first virtual investment.",
              "İlk işleminden ilk sanal yatırımına kadar.",
            )}
          </p>
        </div>
        <div className="mt-[54px] grid grid-cols-[repeat(3,minmax(0,1fr))] gap-[16px] max-[760px]:mt-[28px] max-[760px]:grid-cols-[1fr] max-[760px]:gap-[12px]">
          {[
            ["profile", "Create your account", "Hesabını oluştur", "/register"],
            [
              "entries",
              "Manage your finances",
              "Mali durumunu yönet",
              "/app/entries",
            ],
            [
              "portfolio",
              "Build your portfolio",
              "Portföyünü kur",
              "/app/portfolio",
            ],
          ].map(([icon, en, tr, url], i) => (
            <Link
              className="reveal-block group flex min-h-[265px] flex-col items-start justify-between rounded-[12px] p-[25px] text-white [background:radial-gradient(at_100%_10%,#668dff,transparent_65%),#294fec] [transition:transform_0.24s] hover:[transform:translateY(-6px)] max-[760px]:relative max-[760px]:min-h-[138px] max-[760px]:p-[20px]"
              to={url}
              key={icon}
            >
              <span className="flex w-full justify-between">
                0{i + 1} <i className="not-italic">↗</i>
              </span>
              <Icon
                name={icon}
                size={105}
                className="self-end [filter:drop-shadow(0_12px_12px_#071f9366)] [transition:transform_0.4s] group-hover:[transform:rotate(7deg)_scale(1.08)] max-[760px]:absolute max-[760px]:right-[35px] max-[760px]:top-[26px] max-[760px]:h-[78px] max-[760px]:w-[78px] max-[480px]:h-[70px] max-[480px]:w-[70px]"
              />
              <strong className="text-[length:clamp(19px,2vw,36px)] tracking-[-0.05em] max-[760px]:max-w-[70%]">
                {t(en, tr)}
              </strong>
            </Link>
          ))}
        </div>
      </section>
      {/* "showcase" and "preview-shell" are hooks for the scroll animation. */}
      <section
        className={
          section +
          " showcase scroll-mt-[6rem] bg-[#091226] [perspective:1100px] [&_.skeleton]:mt-[45px] [&_.skeleton]:h-[320px] [&_em]:text-[#90b4ff] " +
          stackOnPhones
        }
        id="overview"
      >
        <div className="sectionline reveal-block md:gap-[22.5px]">
          <h2>
            {t("Your financial", "Finansal")}
            <br />
            <em>{t("workspace.", "çalışma alanın.")}</em>
          </h2>
        </div>
        <div className="preview-shell scroll-mt-[6rem]" id="markets">
          <Near>
            <Preview
              overviewAction={<DemoButton key="overview" className="primary" />}
              marketsAction={
                <DemoButton
                  key="markets"
                  className="primary"
                  destination="/app/markets"
                />
              }
            />
          </Near>
        </div>
      </section>
      <section
        className={
          lightSection +
          " [--field:#fff] [--ink:#111c30] [--muted:#526078] [&_.simbox]:mt-[40px] [&_.skeleton]:h-[110px]"
        }
        id="simulator"
      >
        <div className="sectionline">
          <h2>
            {t("What if", "Ya o gün")}
            <br />
            <em>{t("you invested?", "yatırım yapsaydın?")}</em>
          </h2>
          <p>
            {t(
              "Pick a date and an amount. Compare your decision against real historical prices.",
              "Bir tarih ve tutar seç. Kararını gerçek geçmiş fiyatlarla karşılaştır.",
            )}
          </p>
        </div>
        <Near>
          <Simulator />
        </Near>
      </section>
      <Pricing />
      <footer
        className={
          section +
          " min-h-[500px] overflow-hidden bg-[#050a14] [&_h2]:mb-[25px] [&_h2]:mt-[45px] max-[760px]:[&_h2]:text-[50px]"
        }
      >
        <div className="relative z-[2]">
          <Brand />
          <h2>
            {t("Find your", "Olasılıklarını")}
            <br />
            {t("possibilities.", "keşfet.")}
          </h2>
          <Link className="primary" to="/register">
            {t("Create your account", "Hesabını oluştur")} ↗
          </Link>
        </div>
        <div className="absolute bottom-[-9%] right-0 z-0 h-[112%] w-[52%] [mask-image:linear-gradient(90deg,transparent,#000_18%)] max-[760px]:right-[-8%] max-[760px]:w-[64%] max-[760px]:opacity-[0.65] [&>div]:h-full [&_.stage-poster]:bottom-0 [&_.stage-poster]:h-full [&_img]:h-full [&_img]:w-full [&_img]:object-contain">
          <Near placeholder={<img src="/media/chrome-poster.webp" alt="" />}>
            {reduced ? (
              <img src="/media/chrome-poster.webp" alt="" />
            ) : (
              <Character progress={footerProgress} chrome />
            )}
          </Near>
        </div>
        <small className="relative z-[2] mt-[60px] block text-[#9baac2]">
          © Finora
        </small>
      </footer>
    </div>
  );
}
