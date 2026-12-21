import { isAdmin, passwordMatches, startSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

// A standalone document and native POST also work after an old tab outlives a deployment.
const headers = {
  "Cache-Control": "private, no-store",
  "Content-Type": "text/html; charset=utf-8",
  "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; img-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
  "X-Robots-Tag": "noindex, nofollow",
};

function go(path: string) {
  return new Response(null, { status: 303, headers: { ...headers, Location: path } });
}

export async function GET(request: Request) {
  if (await isAdmin()) return go("/admin");
  const error = new URL(request.url).searchParams.get("error");
  const message = error === "password" ? "That password isn’t right. Please try again."
    : error === "unavailable" ? "Sign-in is temporarily unavailable. Please try again shortly."
    : error === "retry" ? "Please sign in again from this page." : "";

  return new Response(`<!doctype html>
<html lang="en-IN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>Team sign in — FREKVNCY</title>
  <style>
    *{box-sizing:border-box}
    body{margin:0;background:#fffaf6;color:#2b2026;font:14px/1.55 system-ui,sans-serif}
    main{display:grid;grid-template-columns:1.15fr 1fr;min-height:100vh;min-height:100svh}
    header{padding:48px;background:linear-gradient(135deg,#250512bb,#44082526),url("/media/trip-kumaon.webp") center/cover}
    form{margin:auto;width:min(380px,85%);display:grid;gap:14px}
    span{color:#831d3a;font-size:10px;letter-spacing:.18em;font-weight:700;text-transform:uppercase}
    h1{font:normal 52px/1.06 Georgia,serif;letter-spacing:-.035em;margin:0 0 18px}
    input,button{padding:14px;border:1px solid #ded6d8;border-radius:12px;font:inherit;font-size:16px;min-width:0}
    :focus-visible{outline:2px solid #831d3a;outline-offset:2px}
    button{background:#831d3a;color:white;cursor:pointer;font-weight:650}
    button:hover{background:#68132d}
    p{color:#af353b;margin:0}
    @media(max-width:760px){main{display:flex;flex-direction:column}header{padding:24px;height:28svh}form{padding:32px 0 64px}}
  </style>
</head>
<body>
  <main>
    <header><img width="174" src="/brand/logo-word.png" alt="FREKVNCY"></header>
    <form method="post" action="/admin/login">
      <span>FREKVNCY / Admin</span>
      <h1>Team sign in</h1>
      <label for="pw">Admin password</label>
      <input id="pw" name="password" type="password" autocomplete="current-password" required autofocus>
      ${message ? '<p role="alert">' + message + '</p>' : ''}
      <button type="submit">Sign in</button>
    </form>
  </main>
</body>
</html>`, { headers });
}

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  if (!host || (origin !== "https://" + host && origin !== "http://" + host) ||
      request.headers.get("sec-fetch-site") === "cross-site") {
    return new Response("Please sign in from the admin page.", { status: 403, headers });
  }
  if (!request.headers.get("content-type")?.startsWith("application/x-www-form-urlencoded")) {
    return go("/admin/login?error=retry");
  }
  const form = await request.formData().catch(() => null);
  const password = form?.get("password");
  if (!process.env.ADMIN_PASSWORD) return go("/admin/login?error=unavailable");
  if (typeof password !== "string" || !passwordMatches(password.trim())) {
    return go("/admin/login?error=password");
  }
  await startSession();
  return go("/admin");
}
