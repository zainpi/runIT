// 1-click unsubscribe for The Last Echo update / win-back emails.
// Link used in the email footer: https://runs-it.com/the-last-echo/unsubscribe/?token=<unsubscribe_token>
//
//   GET  ?token=...  shows a confirmation page with an "Unsubscribe" button (a mail
//                    scanner prefetching the link never unsubscribes anyone).
//   POST ?token=...  unsubscribes. Accepts the RFC 8058 one-click body
//                    (List-Unsubscribe=One-Click) sent by Gmail/Yahoo, and the
//                    confirmation form on the GET page.
//
// The unguessable token from public.email_subscriptions is the only credential. The
// server calls public.unsubscribe_email_by_token(uuid) with the PUBLIC anon key (same
// key the redeem page ships); that SECURITY DEFINER function only flips opted_in to
// false and never returns an address or whether the token exists.

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const SUPABASE_URL = "https://tkkuncbgyslnaukzhlgr.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRra3VuY2JneXNsbmF1a3pobGdyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODEyMDMwMjAsImV4cCI6MjA5Njc3OTAyMH0.M2fADneTmoeSD0URAg_RiogUHtI5TRiA7pX6JlIS04M";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function tokenFrom(request: Request): string | null {
  const token = new URL(request.url).searchParams.get("token")?.trim() ?? "";
  return UUID.test(token) ? token.toLowerCase() : null;
}

function page(title: string, body: string, status = 200): Response {
  const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow"><title>${title} — The Last Echo</title>
<style>
body{margin:0;background:#070b14;color:#f6ebd6;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;display:flex;min-height:100vh;align-items:center;justify-content:center;padding:20px}
.card{width:100%;max-width:460px;background:#111a2e;border:2px solid #8a643d;border-radius:14px;padding:32px 26px;text-align:center}
img{width:72px;height:72px;border-radius:16px;border:1px solid #8a643d;margin-bottom:16px}
h1{margin:0 0 12px;font-size:26px;color:#ffd154;text-transform:uppercase}
p{margin:0 0 22px;font-size:16px;line-height:24px;color:#d4dfee}
button{background:#36b93d;border:2px solid #63e269;border-bottom:5px solid #1f7d24;border-radius:12px;color:#fff;font-weight:900;font-size:18px;letter-spacing:1px;text-transform:uppercase;padding:14px 36px;cursor:pointer}
a{color:#edc47b}
</style></head><body><main class="card">
<img src="/the-last-echo/img/email/app-icon-09.png" width="72" height="72" alt="The Last Echo">
${body}
<p style="margin:22px 0 0;font-size:13px"><a href="/the-last-echo/">The Last Echo</a></p>
</main></body></html>`;
  return new Response(html, {
    status,
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" },
  });
}

async function unsubscribe(token: string): Promise<boolean> {
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/unsubscribe_email_by_token`, {
      method: "POST",
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ p_token: token }),
      cache: "no-store",
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function GET(request: Request) {
  const token = tokenFrom(request);
  if (!token) {
    return page("Unsubscribe", `<h1>Link not valid</h1><p>This unsubscribe link is missing or incomplete. Use the Unsubscribe link at the bottom of the email.</p>`, 400);
  }
  return page(
    "Unsubscribe",
    `<h1>Unsubscribe?</h1><p>Stop getting update and reward emails from The Last Echo.</p>
<form method="post" action="/the-last-echo/unsubscribe/?token=${token}"><button type="submit">Unsubscribe</button></form>`,
  );
}

export async function POST(request: Request) {
  const token = tokenFrom(request);
  const oneClick = (request.headers.get("content-type") ?? "").includes("application/x-www-form-urlencoded");
  if (!token) {
    return oneClick
      ? new Response("invalid token", { status: 400 })
      : page("Unsubscribe", `<h1>Link not valid</h1><p>This unsubscribe link is missing or incomplete.</p>`, 400);
  }
  const ok = await unsubscribe(token);
  if (!ok) {
    return oneClick
      ? new Response("unsubscribe failed", { status: 502 })
      : page("Unsubscribe", `<h1>Something went wrong</h1><p>We couldn't unsubscribe you right now. Please try again in a bit.</p>`, 502);
  }
  // RFC 8058 one-click clients only need a 2xx.
  const accept = request.headers.get("accept") ?? "";
  if (!accept.includes("text/html")) return new Response("unsubscribed", { status: 200 });
  return page("Unsubscribed", `<h1>You're unsubscribed</h1><p>You won't get update or reward emails from The Last Echo anymore.</p>`);
}
