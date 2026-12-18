/* ============================================================================
   calendar-worker.js: hands My board your calendars, and never expires.

   WHY THIS EXISTS
   Google Calendar gives every calendar a private iCal address that keeps
   working until you reset it. A web page can't read it directly, because
   Google doesn't send the header that lets browsers read it across sites.
   This Worker fetches those addresses on its side and passes the calendars on,
   so the board needs no Google sign-in and nothing on it ever times out.

   SETUP (Cloudflare dashboard -> Workers & Pages -> Create -> Worker)
   1. Paste this file in and deploy.
   2. Settings -> Variables and Secrets, add two *Secrets*:
        KEY        any long random string (it's the password for this feed)
        CALENDARS  one calendar per line:  Name | #color | private iCal URL
                   e.g.  Me | #3ee6a8 | https://calendar.google.com/calendar/ical/.../basic.ics
   3. On the board: ⚙ -> Calendar feed ->
        https://<your-worker>.workers.dev/?key=<KEY>

   Where to find a private iCal URL: Google Calendar on a computer -> ⚙ Settings
   -> pick the calendar on the left -> "Integrate calendar" -> "Secret address
   in iCal format". Anyone with that address can read the calendar, so it lives
   here as a secret and never in the board's code.
   ============================================================================ */

const CORS = {
  "Access-Control-Allow-Origin": "*",          // safe: every answer needs the key
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Max-Age": "86400",
};

function sameKey(a, b) {
  // Constant-time comparison so the key can't be guessed one character at a time.
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function parseCalendars(text) {
  return String(text || "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith("#!"))
    .map((line) => {
      const parts = line.split("|").map((p) => p.trim());
      const url = parts.pop();
      return { name: parts[0] || "Calendar", color: parts[1] || "#3ee6a8", url };
    })
    .filter((c) => /^https:\/\//.test(c.url));
}

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") return new Response(null, { headers: CORS });
    if (request.method !== "GET") return new Response("Method not allowed", { status: 405, headers: CORS });

    const key = new URL(request.url).searchParams.get("key") || "";
    const secret = env.KEY ?? env.Key ?? env.key;
    if (!secret || !sameKey(key, secret)) {
      return new Response("Forbidden", { status: 403, headers: CORS });
    }

    // Secret names are case-sensitive in Cloudflare; accept the common spellings.
    const cals = parseCalendars(env.CALENDARS ?? env.Calendars ?? env.calendars);
    const calendars = await Promise.all(
      cals.map(async (c) => {
        try {
          // Cloudflare caches each feed for 5 minutes, which is plenty for a wall
          // display and keeps Google from seeing a request every few seconds.
          const r = await fetch(c.url, { cf: { cacheTtl: 300, cacheEverything: true } });
          if (!r.ok) return { name: c.name, color: c.color, error: "HTTP " + r.status };
          return { name: c.name, color: c.color, ics: await r.text() };
        } catch (e) {
          return { name: c.name, color: c.color, error: "fetch failed" };
        }
      })
    );

    return new Response(JSON.stringify({ updated: new Date().toISOString(), calendars }), {
      headers: { ...CORS, "Content-Type": "application/json", "Cache-Control": "no-store" },
    });
  },
};
