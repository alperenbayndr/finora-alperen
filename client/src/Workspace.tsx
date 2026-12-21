import Simulator from "./Simulator";
import { Panel } from "./workspace/shared";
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
} from "./ui";
import { authService } from "./services/auth";
import { marketService } from "./services/markets";
import { workspaceService } from "./services/workspace";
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
      <main className="loading">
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
    <div className={"workspace " + (light ? "day" : "night")}>
      <aside className={menu ? "open" : ""}>
        <Brand />
        <nav>
          {nav
            .filter((x) => x[0] !== "admin" || w.account.role === "admin")
            .map(([slug, en, tr]) => (
              <NavLink
                end={slug === "overview"}
                key={slug}
                to={slug === "overview" ? "/app" : "/app/" + slug}
              >
                <Icon name={slug} size={23} />
                {t(en, tr)}
              </NavLink>
            ))}
        </nav>
        <button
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
      <main>
        <header className="worktop">
          <button className="mobilemenu" onClick={() => m(!menu)}>
            {menu ? t("Close", "Kapat") : t("Menu", "Menü")}
          </button>
          <small>{date(today())}</small>
          <div>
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
        <div className="worktitle">
          <div>
            <small>
              {w.account.email.endsWith("@demo.invalid")
                ? t(
                    "Demo workspace · sample ledger",
                    "Demo çalışma alanı · örnek kayıtlar",
                  )
                : w.account.name}
            </small>
            <h1>{t(name[1], name[2])}</h1>
          </div>
          <Icon name={section} size={46} />
        </div>
        {msg && <output>{msg}</output>}
        {content}
      </main>
    </div>
  );
}
