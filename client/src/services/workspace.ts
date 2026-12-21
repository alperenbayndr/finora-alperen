import { request } from "./http";

// One call returns the signed-in user's ledger, budgets, goals and portfolio.
export const workspaceService = {
  get: () => request("/workspace"),
};
