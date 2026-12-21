import { request } from "./http";

export const marketService = {
  list: () => request("/markets"),
  get: (symbol: string) => request("/markets/" + symbol),
  watch: (symbol: string, enabled: boolean) =>
    request("/watch", "POST", { symbol, enabled }),
  trade: (order: unknown) => request("/trades", "POST", order),
  performance: () => request("/portfolio/performance"),
};

export const simulationService = {
  single: (values: unknown) => request("/simulations", "POST", values),
  fromEntries: (symbol: string, ids: string[]) =>
    request("/simulations/entries", "POST", { symbol, ids }),
  compare: (values: unknown) => request("/simulations/compare", "POST", values),
};
