import { request } from "./http";

export type AuthMode = "login" | "register" | "forgot" | "reset";
type Values = Record<string, string>;

export const authService = {
  me: () => request("/auth/me"),
  submit: (mode: AuthMode, values: object) =>
    request("/auth/" + mode, "POST", values),
  demo: () => request("/auth/demo", "POST"),
  updateProfile: (values: Values) => request("/auth/me", "PATCH", values),
  logout: () => request("/auth/logout", "POST"),
};
