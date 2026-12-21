import Simulator from "../components/Simulator";
import { Panel } from "../components/workspace";
import { Budgets, Goals } from "./workspace/Planning";
import { Overview } from "./workspace/Overview";
import { Entries } from "./workspace/Entries";
import { Markets, Portfolio } from "./workspace/Investments";
import { Reports } from "./workspace/Reports";
import { Admin } from "./workspace/Admin";
import { useState, useEffect } from "react";
import {
  Link,
  NavLink,
  Navigate,
  useNavigate,
  useParams,
  useLocation,
} from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  Brand,
  Lang,
  Icon,
  Field,
  Form,
  query,
  today,
  useText,
  useError,
} from "../components/ui";
import { authService } from "../services/auth";
import { marketService } from "../services/markets";
import { workspaceService } from "../services/workspace";
// Shared look of the sidebar links and the sign-out button.
const sideItem =
  "flex items-center gap-3 rounded-[7px] px-3 py-2.5 text-[13px]";
const nav = [
  ["overview", "Overview", "Genel bakış"],
  ["entries", "Transactions", "İşlemler"],
  ["budgets", "Budgets", "Bütçeler"],
  ["goals", "Savings goals", "Birikim hedefleri"],
  ["markets", "Markets", "Piyasalar"],
  ["portfolio", "Portfolio", "Portföy"],
  ["simulator", "What if", "Ya olsaydı"],
  ["reports", "Reports", "Raporlar"],
  ["profile", "Profile", "Profil"],
  ["admin", "Administration", "Yönetim"],
];
export default function Workspace() {
  const location = useLocation();
  const { section = "overview", symbol } = useParams(),
    { t, date } = useText(),
    n = useNavigate(),
    error = useError(),
    [light, l] = useState(localStorage.getItem("finora.theme") === "light"),
    [menu, m] = useState(false),
    [msg, setMsg] = useState("");
  const {
    data: w,
    isLoading,
    error: problem,
  } = useQuery({ queryKey: ["workspace"], queryFn: workspaceService.get });
  const market = useQuery({
    queryKey: ["markets"],
    queryFn: marketService.list,
    enabled: !!w,
    refetchInterval: 180000,
  });
  useEffect(() => {
    m(false);
    window.scrollTo(0, 0);
  }, [section, symbol]);
  if (isLoading)
    return (
      <main className="px-[8vw] py-[10vh]">
        <div className="skeleton" />
        {t("Opening workspace…", "Çalışma alanı açılıyor…")}
      </main>
    );
  if (problem instanceof Error && problem.message === "session")
    return (
      <Navigate to="/login" state={{ returnTo: location.pathname }} replace />
    );
  if (!w) return <p role="alert">{error(problem)}</p>;
  const values = market.data ?? [],
    name = nav.find((v) => v[0] === section);
  const marketStatus = market.isPending ? (
    <p role="status">{t("Loading markets…", "Piyasalar yükleniyor…")}</p>
  ) : market.isError && !market.data ? (
    <div role="status">
      <p>
        {t("Market data is unavailable.", "Piyasa verilerine ulaşılamıyor.")}
      </p>
      <button
        className="soft"
        disabled={market.isFetching}
        onClick={() => void market.refetch()}
      >
        {t("Try again", "Tekrar dene")}
      </button>
    </div>
  ) : null;
  if (!name || (section === "admin" && w.account.role !== "admin"))
    return <Navigate to="/app" replace />;
  const content =
    section === "entries" ? (
      <Entries w={w} />
    ) : section === "budgets" ? (
      <Budgets w={w} />
    ) : section === "goals" ? (
      <Goals w={w} />
    ) : section === "markets" ? (
      (marketStatus ?? <Markets w={w} markets={values} symbol={symbol} />)
    ) : section === "portfolio" ? (
      <Portfolio w={w} markets={values} />
    ) : section === "simulator" ? (
      <Simulator entries={w.entries} />
    ) : section === "reports" ? (
      <Reports w={w} />
    ) : section === "profile" ? (
      <Panel title={t("Personal details", "Kişisel bilgiler")}>
        <p>{w.account.email}</p>
        <Form save={authService.updateProfile}>
          <Field name="name" label={t("Name", "Ad")} value={w.account.name} />
        </Form>
        <Link to="/forgot">{t("Reset password", "Şifreyi sıfırla")}</Link>
      </Panel>
    ) : section === "admin" ? (
      <Admin w={w} />
    ) : (
      <Overview w={w} markets={values} marketStatus={marketStatus} />
    );
  return (
    <div
      className={
        "grid min-h-[100svh] grid-cols-[220px_minmax(0,1fr)] bg-[var(--bg)] text-[color:var(--ink)] max-[1000px]:grid-cols-[176px_1fr] max-[760px]:block print:block print:!bg-white print:!text-[#111] " +
        // "workspace" is kept as a hook for server/tests/browser.mjs
        (light ? "workspace day" : "workspace night")
      }
    >
      <aside
        className={
          "sticky top-0 flex h-[100svh] flex-col gap-6 overflow-auto border-0 border-r border-solid border-[color:var(--line)] bg-[var(--panel)] px-4 py-[27px] max-[1000px]:px-2 max-[1000px]:py-[22px] print:!hidden " +
          (menu
            ? "max-[760px]:fixed max-[760px]:bottom-0 max-[760px]:left-0 max-[760px]:top-[58px] max-[760px]:z-10 max-[760px]:h-[calc(100svh-58px)] max-[760px]:w-[230px]"
            : "max-[760px]:hidden")
        }
      >
        <Brand className="mx-[9px] mb-[9px]" />
        <nav className="grid gap-[3px]">
          {nav
            .filter((x) => x[0] !== "admin" || w.account.role === "admin")
            .map(([slug, en, tr]) => (
              <NavLink
                end={slug === "overview"}
                key={slug}
                to={slug === "overview" ? "/app" : "/app/" + slug}
                className={({ isActive }) =>
                  sideItem +
                  (isActive
                    ? " bg-[#4169ff20] text-[color:var(--ink)]"
                    : " text-[color:var(--muted)]")
                }
              >
                <Icon name={slug} size={23} />
                {t(en, tr)}
              </NavLink>
            ))}
        </nav>
        <button
          className={sideItem + " mt-auto text-[color:var(--muted)]"}
          onClick={async () => {
            try {
              await authService.logout();
              query.clear();
              n("/");
            } catch (x) {
              setMsg(error(x));
            }
          }}
        >
          <Icon name="logout" size={22} />
          {t("Sign out", "Çıkış yap")}
        </button>
      </aside>
      <main className="mx-auto mb-auto mt-0 w-full max-w-[1650px] self-start px-[clamp(18px,3vw,56px)] pb-[55px] pt-0 print:block print:max-w-none print:!bg-white print:!text-[#111]">
        <header className="flex h-[68px] items-center justify-between gap-[18px] border-0 border-b border-solid border-[color:var(--line)] text-[color:var(--muted)] max-[760px]:h-[58px] print:!hidden">
          <button
            className="hidden max-[760px]:inline-flex"
            onClick={() => m(!menu)}
          >
            {menu ? t("Close", "Kapat") : t("Menu", "Menü")}
          </button>
          <small>{date(today())}</small>
          <div className="flex items-center gap-[18px]">
            <Lang />
            <button
              className="soft"
              onClick={() => {
                l(!light);
                localStorage.setItem("finora.theme", light ? "dark" : "light");
              }}
            >
              {light ? t("Dark", "Koyu") : t("Light", "Açık")}
            </button>
          </div>
        </header>
        <div className="mb-6 mt-8 flex items-center justify-between gap-[18px] max-[480px]:my-[22px]">
          <div>
            <small className="text-[color:var(--muted)]">
              {w.account.email.endsWith("@demo.invalid")
                ? t(
                    "Demo workspace · sample ledger",
                    "Demo çalışma alanı · örnek kayıtlar",
                  )
                : w.account.name}
            </small>
            <h1 className="mt-1 text-[length:clamp(34px,3.7vw,62px)]">
              {t(name[1], name[2])}
            </h1>
          </div>
          <Icon name={section} size={46} className="print:!hidden" />
        </div>
        {msg && <output>{msg}</output>}
        {content}
      </main>
    </div>
  );
}
