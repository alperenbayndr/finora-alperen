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
    <div className="landing" ref={root}>
      <header className="floatnav">
        <Brand />
        <a href="#platform">{t("Platform", "Platform")}</a>
        <a data-lenis-prevent href="#overview">
          {t("Overview", "Genel bakış")}
        </a>
        <a data-lenis-prevent href="#markets">
          {t("Markets", "Piyasalar")}
        </a>
        <a href="#simulator">{t("Simulator", "Simülatör")}</a>
        <a
          data-lenis-prevent
          href="#pricing"
          onClick={(event) => {
            event.preventDefault();
            event.stopPropagation();
            location.hash = "pricing";
            document.getElementById("pricing")?.scrollIntoView();
          }}
        >
          {t("Pricing", "Fiyatlandırma")}
        </a>
        <Lang />
        <Link className="navlogin" to="/login">
          {t("Sign in", "Giriş yap")}
        </Link>
        <Link className="navcta" to="/register">
          {t("Get started", "Başla")} ↗
        </Link>
      </header>
      <section className="story" ref={story}>
        <div className="sticky-scene">
          <div className="atmosphere" />
          <div className="orbital-grid" />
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
          <div className="hero-cover" aria-hidden={idx > 0 || undefined}>
            <h1 className="hero-enter">
              {t("Your money.", "Paran.")}
              <br />
              {t("Your possibilities.", "Olasılıkların.")}
            </h1>
            <div className="hero-right hero-enter">
              <p>
                {t(
                  "Manage your finances, explore real markets and simulate investments with virtual money.",
                  "Mali durumunu yönet, gerçek piyasaları keşfet ve sanal parayla yatırımları dene.",
                )}
              </p>
              <Link className="primary" to="/register">
                {t("Get started", "Başla")} <span>↗</span>
              </Link>
              <DemoButton />
            </div>
            <div className="hero-word" aria-hidden="true">
              Finora
            </div>
            <a className="scroll-caption" href="#platform">
              <span>↓</span>
              {t("Scroll to explore", "Keşfetmek için kaydır")}
            </a>
          </div>
          <div className="feature-scene">
            <div className="story-side">
              {t("Inside Finora", "Finora’yı keşfet")}
            </div>
            <motion.article
              initial={reduced ? false : { rotateX: 9, y: 32, rotateZ: 2 }}
              animate={{ rotateX: 0, y: 0, rotateZ: -2 }}
              transition={{ duration: reduced ? 0 : 0.55 }}
              className="feature-card"
              key={idx}
            >
              <div className="sectionline">
                <Icon name={f[0]} size={58} />
                <small>0{idx + 1} / 04</small>
              </div>
              <h2>{t(f[1], f[2])}</h2>
              <p>{t(f[3], f[4])}</p>
            </motion.article>
          </div>
        </div>
      </section>
      <section id="platform" className="light-section">
        <div className="sectionline reveal-block gap-4 md:gap-[22.5px]">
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
        <div className="steps">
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
            <Link className="step reveal-block" to={url} key={icon}>
              <span>
                0{i + 1} <i>↗</i>
              </span>
              <Icon name={icon} size={105} />
              <strong>{t(en, tr)}</strong>
            </Link>
          ))}
        </div>
      </section>
      <section className="showcase" id="overview">
        <div className="sectionline reveal-block gap-4 md:gap-[22.5px]">
          <h2>
            {t("Your financial", "Finansal")}
            <br />
            <em>{t("workspace.", "çalışma alanın.")}</em>
          </h2>
        </div>
        <div className="preview-shell" id="markets">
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
      <section className="light-section simulator-section" id="simulator">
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
      <footer>
        <div>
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
        <div className="footer-sculpture">
          <Near placeholder={<img src="/media/chrome-poster.webp" alt="" />}>
            {reduced ? (
              <img src="/media/chrome-poster.webp" alt="" />
            ) : (
              <Character progress={footerProgress} chrome />
            )}
          </Near>
        </div>
        <small>© Finora</small>
      </footer>
    </div>
  );
}
