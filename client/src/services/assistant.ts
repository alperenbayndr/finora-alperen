import { request } from "./http";

export const assistantService = {
  ask: (body: {
    question: string;
    language: "tr" | "en";
    includeAccount?: boolean;
  }) => request("/assistant", "POST", body),
};
