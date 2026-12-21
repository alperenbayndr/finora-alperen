import { QueryClient } from "@tanstack/react-query";

// Shared TanStack Query cache for every server response in the app.
export const query = new QueryClient({
  defaultOptions: {
    queries: { retry: false, staleTime: 30000, refetchOnWindowFocus: false },
  },
});

// Single place that talks to the Express API. Sends the session cookie and the
// custom header the server requires for mutations, and turns error responses
// into Error objects whose message is the server's error code.
export async function request<T = any>(
  path: string,
  method = "GET",
  data?: unknown,
): Promise<T> {
  const res = await fetch("/api" + path, {
    method,
    credentials: "include",
    headers: { "Content-Type": "application/json", "x-finora-request": "1" },
    body: data === undefined ? undefined : JSON.stringify(data),
  });
  if (!res.ok) {
    let code = "server";
    try {
      code = (await res.json()).error;
    } catch {}
    throw Error(code);
  }
  return res.json();
}
