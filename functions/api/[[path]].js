// Keep the session cookie on the Pages origin. Never forward unrelated cookies.
export async function onRequest({ request }) {
  const url = new URL(request.url);
  const headers = new Headers();
  for (const key of ["accept", "content-type", "origin", "x-finora-request"]) {
    const value = request.headers.get(key);
    if (value) headers.set(key, value);
  }
  const session = request.headers
    .get("cookie")
    ?.match(/(?:^|;\s*)(finora=[^;]+)/);
  if (session) headers.set("cookie", session[1]);
  const api =
    "https://yfqcbjpcwlvtkkbxicqm.supabase.co/functions/v1/finora-api";
  const res = await fetch(api + url.pathname + url.search, {
    headers,
    method: request.method,
    body: request.body,
    redirect: "manual",
  });
  const out = new Headers({
    "Cache-Control": "private, no-store",
    "X-Content-Type-Options": "nosniff",
  });
  for (const key of ["content-type", "retry-after", "content-disposition"]) {
    const v = res.headers.get(key);
    if (v) out.set(key, v);
  }
  for (const value of res.headers.getAll("Set-Cookie")) {
    if (value.startsWith("finora=")) out.append("Set-Cookie", value);
  }
  return new Response(res.body, { status: res.status, headers: out });
}
