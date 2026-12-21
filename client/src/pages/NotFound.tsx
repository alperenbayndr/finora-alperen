import { Link, useLocation } from "react-router-dom";
import { Brand, Lang, useText } from "../components/ui";

// Shown for any address that does not match a route in main.tsx.
export default function NotFound() {
  const { t } = useText(),
    { pathname } = useLocation();
  return (
    <main className="flex min-h-screen flex-col bg-[#050609] px-6 py-5 text-[#f5f7fa] sm:px-10">
      <nav className="flex items-center justify-between">
        <Brand />
        <Lang />
      </nav>
      <section className="m-auto flex max-w-xl flex-col items-center py-16 text-center">
        <p className="m-0 bg-[linear-gradient(180deg,#f5f7fa_10%,#4169ff)] bg-clip-text text-[96px] font-extrabold leading-none tracking-[-0.07em] text-transparent sm:text-[140px]">
          404
        </p>
        <h1 className="mb-3 mt-6 text-2xl font-semibold tracking-[-0.04em] sm:text-3xl">
          {t("This page could not be found.", "Bu sayfa bulunamadı.")}
        </h1>
        <p className="m-0 break-all text-sm text-[#adb9ce]">
          <code className="rounded-md border border-solid border-[#899bbb3a] px-2 py-1">
            {pathname}
          </code>
        </p>
        <p className="mb-8 mt-5 text-[#adb9ce]">
          {t(
            "The link may be broken or the page may have been moved.",
            "Bağlantı hatalı olabilir ya da sayfa taşınmış olabilir.",
          )}
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <Link className="primary" to="/">
            {t("Back to home", "Ana sayfaya dön")}
          </Link>
          <Link className="soft" to="/app">
            {t("Open workspace", "Çalışma alanını aç")}
          </Link>
        </div>
      </section>
      <small className="text-center text-xs text-[#adb9ce]">© Finora</small>
    </main>
  );
}
