import { request } from "./http";

export const adminService = {
  overview: () => request("/admin"),
  // path is "users/<id>" or "assets/<symbol>"
  patch: (path: string, values: unknown) =>
    request("/admin/" + path, "PATCH", values),
  createCategory: (values: Record<string, string>) =>
    request("/admin/categories", "POST", values),
};
