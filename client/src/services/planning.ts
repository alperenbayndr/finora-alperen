import { request } from "./http";

type Values = Record<string, string>;

export const budgetService = {
  // Creates the limit, or replaces it if this category already has one that month.
  set: (month: string, values: Values) =>
    request("/budgets", "POST", { ...values, month }),
  update: (id: string, values: Values) =>
    request("/budgets/" + id, "PUT", values),
  remove: (id: string) => request("/budgets/" + id, "DELETE"),
};

export const goalService = {
  create: (values: Values) => request("/goals", "POST", values),
  update: (id: string, values: Values) =>
    request("/goals/" + id, "PUT", values),
  remove: (id: string) => request("/goals/" + id, "DELETE"),
  contribute: (id: string, values: Values) =>
    request("/goals/" + id + "/contributions", "POST", values),
};
