import i18n from "i18next";
import { initReactI18next, useTranslation } from "react-i18next";
import type { FormEvent, ReactNode } from "react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { query } from "../services/http";
void i18n.use(initReactI18next).init({
  lng: localStorage.getItem("finora.lang") === "tr" ? "tr" : "en",
  fallbackLng: "en",
  resources: { en: { translation: {} }, tr: { translation: {} } },
  keySeparator: false,
  nsSeparator: false,
  interpolation: { escapeValue: false },
});
document.documentElement.lang = i18n.language;
i18n.on("languageChanged", (l) => {
  localStorage.setItem("finora.lang", l);
  document.documentElement.lang = l;
});
export function useText() {
  const { i18n: i } = useTranslation();
  const tr = i.language === "tr";
  function t(en: string, turkish: string) {
    if (!i.exists(en, { lng: "tr" }))
      i.addResource("tr", "translation", en, turkish);
    return i.t(en, { defaultValue: en });
  }
  return {
    t,
    tr,
    locale: tr ? "tr-TR" : "en-GB",
    money: (v: unknown) =>
      new Intl.NumberFormat(tr ? "tr-TR" : "en-GB", {
        style: "currency",
        currency: "TRY",
        currencyDisplay: "narrowSymbol",
        maximumFractionDigits: 2,
      }).format(Number(v)),
    num: (v: unknown) =>
      new Intl.NumberFormat(tr ? "tr-TR" : "en-GB", {
        maximumFractionDigits: 8,
      }).format(Number(v)),
    date: (v: string) =>
      new Date(v).toLocaleDateString(tr ? "tr-TR" : "en-GB", {
        timeZone: "UTC",
        day: "numeric",
        month: "short",
        year: "numeric",
      }),
  };
}
export { query };
const messages: Record<string, [string, string]> = {
  invalid: ["Check the highlighted values.", "Alanları kontrol edin."],
  conflict: [
    "This record already exists or is in use.",
    "Bu kayıt zaten var veya kullanımda.",
  ],
  credentials: [
    "Email or password is incorrect.",
    "E-posta veya şifre hatalı.",
  ],
  session: ["Please sign in again.", "Lütfen tekrar giriş yapın."],
  forbidden: ["This action is restricted.", "Bu işlem için yetkiniz yok."],
  cash: ["Insufficient virtual cash.", "Sanal bakiye yetersiz."],
  units: ["Quantity exceeds your holding.", "Miktar, varlığınızı aşıyor."],
  staleQuote: [
    "A fresh price is required to trade.",
    "İşlem için güncel fiyat gerekli.",
  ],
  marketUnavailable: [
    "The provider is currently unavailable.",
    "Veri sağlayıcıya şu anda ulaşılamıyor.",
  ],
  assistantUnavailable: [
    "The assistant is currently unavailable. Try again later.",
    "Asistan şu anda kullanılamıyor. Daha sonra tekrar dene.",
  ],
  history: [
    "No price observation covers this date.",
    "Bu tarih için fiyat verisi yok.",
  ],
  reset: [
    "This reset link expired or was already used.",
    "Bu bağlantının süresi dolmuş veya bağlantı kullanılmış.",
  ],
  rate: [
    "Too many requests. Try again shortly.",
    "Çok fazla istek gönderildi. Biraz sonra tekrar deneyin.",
  ],
  self: [
    "You cannot change your own admin access.",
    "Kendi yönetici erişiminizi değiştiremezsiniz.",
  ],
  mail: [
    "Password reset email is unavailable.",
    "Şifre sıfırlama e-postası kullanılamıyor.",
  ],
  tiny: ["Trade amount is too small.", "İşlem tutarı çok düşük."],
  missing: ["Record not found.", "Kayıt bulunamadı."],
  noEntries: ["Choose at least one transaction.", "En az bir işlem seçin."],
  comparisonAssets: ["Choose at least two assets.", "En az iki varlık seç."],
  quota: ["Market data quota reached.", "Piyasa veri kotası doldu."],
};
export function useError() {
  const { t } = useText();
  return (e: unknown) =>
    t(
      ...(messages[e instanceof Error ? e.message : String(e)] ??
        ([
          "Request failed. Please try again.",
          "İstek başarısız. Lütfen tekrar deneyin.",
        ] as [string, string])),
    );
}
export function Lang({ className = "" }: { className?: string }) {
  const { tr } = useText();
  return (
    <button
      className={("lang " + className).trim()}
      onClick={() => i18n.changeLanguage(tr ? "en" : "tr")}
      aria-label={tr ? "Switch to English" : "Türkçeye geç"}
    >
      <b className={!tr ? "selected" : ""}>EN</b>
      <span>/</span>
      <b className={tr ? "selected" : ""}>TR</b>
    </button>
  );
}
export function Brand({ className = "" }: { className?: string }) {
  return (
    <Link to="/" className={("brand " + className).trim()}>
      <img alt="" src="/finora-48.png" />
      Finora
    </Link>
  );
}
export function Icon({
  name,
  size = 26,
  className = "",
}: {
  name: string;
  size?: number;
  className?: string;
}) {
  return (
    <img
      className={("fin-icon " + className).trim()}
      width={size}
      height={size}
      alt=""
      src={"/media/icons/" + name + ".webp"}
    />
  );
}
export function Field({
  label,
  name,
  type = "text",
  value,
  children,
  required = true,
  ...rest
}: {
  label: string;
  name: string;
  type?: string;
  value?: string | number;
  children?: ReactNode;
  required?: boolean;
  min?: string;
  max?: string;
  step?: string;
  maxLength?: number;
  minLength?: number;
}) {
  return (
    <label>
      {label}
      {children ? (
        <select
          aria-label={label}
          name={name}
          defaultValue={value}
          required={required}
        >
          {children}
        </select>
      ) : (
        <input
          aria-label={label}
          type={type}
          name={name}
          defaultValue={value}
          required={required}
          {...rest}
        />
      )}
    </label>
  );
}
export function Form({
  children,
  save,
  label,
  after,
}: {
  children: ReactNode;
  save: (v: Record<string, string>) => Promise<unknown>;
  label?: string;
  after?: () => void;
}) {
  const { t } = useText(),
    err = useError();
  const [busy, b] = useState(false),
    [status, s] = useState("");
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    b(true);
    s("");
    try {
      await save(
        Object.fromEntries(new FormData(form)) as Record<string, string>,
      );
      await query.invalidateQueries();
      form.reset();
      s(t("Saved.", "Kaydedildi."));
      after?.();
    } catch (e) {
      s(err(e));
    } finally {
      b(false);
    }
  }
  return (
    <form className="form" onSubmit={submit}>
      {children}
      <button className="primary" disabled={busy}>
        {busy ? "…" : (label ?? t("Save", "Kaydet"))}
      </button>
      <output role="status">{status}</output>
    </form>
  );
}
export function Empty() {
  const { t } = useText();
  return (
    <p className="py-[17px] text-[14px] text-[color:var(--muted)]">
      {t("No records yet.", "Henüz kayıt yok.")}
    </p>
  );
}
export const today = () => new Date().toISOString().slice(0, 10);

export function entryNote(note: string, demo: boolean, tr: boolean) {
  if (!demo || !tr) return note;
  return (
    (
      {
        Salary: "Maaş",
        Rent: "Kira",
        Groceries: "Market alışverişi",
        Transit: "Ulaşım",
        Coffee: "Kahve",
        Cinema: "Sinema",
      } as Record<string, string>
    )[note] ?? note
  );
}
