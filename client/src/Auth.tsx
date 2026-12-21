import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { Brand, Lang, query, useText, useError } from "./ui";
import { authService } from "./services/auth";
export default function Auth({
  mode,
}: {
  mode: "login" | "register" | "forgot" | "reset";
}) {
  const locationState = useLocation().state;
  const { t } = useText(),
    err = useError(),
    n = useNavigate(),
    [msg, set] = useState("");
  const title =
    mode === "login"
      ? t("Welcome back.", "Tekrar hoş geldin.")
      : mode === "register"
        ? t("Create your account.", "Hesabını oluştur.")
        : t("Reset your password.", "Şifreni sıfırla.");
  const schema = z.object({
    email: mode === "reset" ? z.string().optional() : z.string().email(),
    password:
      mode === "forgot"
        ? z.string().optional()
        : z
            .string()
            .min(mode === "login" ? 1 : 10)
            .max(72),
    name:
      mode === "register"
        ? z.string().trim().min(1).max(70)
        : z.string().optional(),
  });
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(schema) });
  return (
    <main className="authpage">
      <div className="authnav">
        <Brand />
        <Lang />
      </div>
      <div className="authart">
        <img alt="" src="/media/guide.webp" />
        <div>Finora</div>
      </div>
      <div className="authbox">
        <h1>{title}</h1>
        {mode === "register" && (
          <p>
            {t(
              "Start with ₺100,000 in virtual funds.",
              "₺100.000 sanal bakiye ile başla.",
            )}
          </p>
        )}
        <form
          className="form"
          onSubmit={handleSubmit(async (v) => {
            set("");
            try {
              await authService.submit(
                mode,
                mode === "reset" ? { ...v, token: location.hash.slice(1) } : v,
              );
              if (mode === "forgot")
                set(
                  t(
                    "If an account exists, a reset link has been sent.",
                    "Hesap varsa sıfırlama bağlantısı gönderildi.",
                  ),
                );
              else if (mode === "reset") n("/login");
              else {
                query.clear();
                n(
                  typeof locationState?.returnTo === "string" &&
                    /^\/app(?:\/|$)/.test(locationState.returnTo)
                    ? locationState.returnTo
                    : "/app",
                );
              }
            } catch (x) {
              set(err(x));
            }
          })}
        >
          {mode === "register" && (
            <label>
              {t("Name", "Ad")}
              <input {...register("name")} autoComplete="name" required />
            </label>
          )}
          {mode !== "reset" && (
            <label>
              {t("Email", "E-posta")}
              <input
                type="email"
                {...register("email")}
                autoComplete="email"
                required
              />
            </label>
          )}
          {mode !== "forgot" && (
            <label>
              {t("Password", "Şifre")}
              <input
                type="password"
                {...register("password")}
                autoComplete={
                  mode === "login" ? "current-password" : "new-password"
                }
                minLength={mode === "login" ? 1 : 10}
                required
              />
              {mode !== "login" && (
                <small>
                  {t("At least 10 characters", "En az 10 karakter")}
                </small>
              )}
            </label>
          )}
          {Object.keys(errors).length > 0 && (
            <output>{err(new Error("invalid"))}</output>
          )}
          <button className="primary" disabled={isSubmitting}>
            {isSubmitting
              ? "…"
              : mode === "login"
                ? t("Sign in", "Giriş yap")
                : mode === "register"
                  ? t("Create account", "Hesap oluştur")
                  : mode === "forgot"
                    ? t("Send reset link", "Bağlantı gönder")
                    : t("Save password", "Şifreyi kaydet")}{" "}
            ↗
          </button>
          <output role="status">{msg}</output>
        </form>
        <div className="authlinks">
          {mode === "login" ? (
            <>
              <Link to="/forgot">
                {t("Forgot password?", "Şifreni mi unuttun?")}
              </Link>
              <Link to="/register">
                {t("Create an account", "Hesap oluştur")}
              </Link>
            </>
          ) : (
            <Link to="/login">{t("Back to sign in", "Girişe dön")}</Link>
          )}
        </div>
      </div>
    </main>
  );
}
