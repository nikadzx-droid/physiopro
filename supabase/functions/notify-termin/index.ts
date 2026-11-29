// Supabase Edge Function: SMS via seven.io + Termin in Google Kalender
// Secrets: SEVEN_API_KEY, SMS_FROM (optional), GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REFRESH_TOKEN
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const json = (b: unknown, s = 200) =>
  new Response(JSON.stringify(b), { status: s, headers: { ...cors, "Content-Type": "application/json" } });

async function googleToken(): Promise<string> {
  const r = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: Deno.env.get("GOOGLE_CLIENT_ID")!,
      client_secret: Deno.env.get("GOOGLE_CLIENT_SECRET")!,
      refresh_token: Deno.env.get("GOOGLE_REFRESH_TOKEN")!,
      grant_type: "refresh_token",
    }),
  });
  const j = await r.json();
  if (!j.access_token) throw new Error("Google-Token: " + (j.error_description || j.error));
  return j.access_token;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    // Nur eingeloggte Nutzer (JWT wird von Supabase geprüft: verify_jwt = true)
    const { sms, event } = await req.json();
    const out: Record<string, unknown> = {};

    if (sms && sms.to && sms.text) {
      const to = String(sms.to).replace(/[^\d]/g, "");
      if (to.length < 8 || String(sms.text).length > 600) throw new Error("SMS: ungültige Daten");
      const body = new URLSearchParams({ to, text: String(sms.text), from: Deno.env.get("SMS_FROM") || "PhysioNika" });
      const r = await fetch("https://gateway.seven.io/api/sms", {
        method: "POST",
        headers: { "X-Api-Key": (Deno.env.get("SEVEN_API_KEY") || Deno.env.get("PhysioPro-Seven.io"))!, "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
        body,
      });
      const t = await r.text();
      out.sms = { ok: r.ok, response: t.slice(0, 300) };
    }

    if (event && event.start && event.end && Deno.env.get("GOOGLE_REFRESH_TOKEN")) {
      const tok = await googleToken();
      const r = await fetch("https://www.googleapis.com/calendar/v3/calendars/primary/events", {
        method: "POST",
        headers: { Authorization: "Bearer " + tok, "Content-Type": "application/json" },
        body: JSON.stringify({
          summary: event.summary,
          location: event.location || undefined,
          description: event.description || undefined,
          start: { dateTime: event.start, timeZone: "Europe/Berlin" },
          end: { dateTime: event.end, timeZone: "Europe/Berlin" },
        }),
      });
      const j = await r.json();
      out.calendar = { ok: r.ok, id: j.id, error: j.error?.message };
    }
    return json(out);
  } catch (e) {
    return json({ error: String((e as Error).message || e) }, 500);
  }
});
