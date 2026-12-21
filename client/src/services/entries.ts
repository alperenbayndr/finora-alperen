import { request } from "./http";

type Values = Record<string, string>;

export const entryService = {
  create: (values: Values) => request("/entries", "POST", values),
  update: (id: string, values: Values) =>
    request("/entries/" + id, "PUT", values),
  remove: (id: string) => request("/entries/" + id, "DELETE"),
  importRows: (rows: unknown[]) =>
    request<{ imported: number; skipped: number }>(
      "/entries/import",
      "POST",
      rows,
    ),
  createRecurring: (values: Values) =>
    request("/recurring-entries", "POST", values),
  removeRecurring: (id: string) =>
    request("/recurring-entries/" + id, "DELETE"),
};
