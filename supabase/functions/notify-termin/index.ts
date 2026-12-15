// Supabase Edge Function: Termin-E-Mails an Patienten (Resend) · SMS via seven.io + Google Kalender (nur Praxis-Inhaberin)
// Secrets: RESEND_API_KEY, MAIL_FROM (z. B. "PhysioPro <termine@physiopro.website>"), SEVEN_API_KEY, SMS_FROM, GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REFRESH_TOKEN, OWNER_UID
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


const SB = Deno.env.get("SUPABASE_URL")!, SKEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const OWNER = Deno.env.get("OWNER_UID") || "738d5b43-3fff-48e7-85ce-c3bc4d6bf710";
const esc = (x: unknown) => String(x == null ? "" : x).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
const WD = ["Sonntag", "Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag"];
function dLabel(d: string) { const x = new Date(d + "T12:00:00Z"); const p = d.split("-"); return WD[x.getUTCDay()] + ", " + p[2] + "." + p[1] + "." + p[0]; }
function icsTime(d: string, t: string, addMin = 0) {
  const [h, m] = t.split(":").map(Number); const x = new Date(Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10), h, m + addMin));
  const z = (n: number) => String(n).padStart(2, "0");
  return x.getUTCFullYear() + z(x.getUTCMonth() + 1) + z(x.getUTCDate()) + "T" + z(x.getUTCHours()) + z(x.getUTCMinutes()) + "00";
}
function icsEsc(s: string) { return String(s || "").replace(/\\/g, "\\\\").replace(/[,;]/g, (c) => "\\" + c).replace(/\r?\n/g, "\\n"); }
type T = { id: string; datum: string; uhrzeit: string; dauer: number; art: string; hausbesuch: boolean; online: boolean };
function buildIcs(ts: T[], praxis: Record<string, string>, cancel: boolean) {
  const now = icsTime(new Date().toISOString().slice(0, 10), new Date().toISOString().slice(11, 16));
  const L = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//PhysioPro//Termine//DE", "CALSCALE:GREGORIAN", "METHOD:" + (cancel ? "CANCEL" : "PUBLISH"),
    "BEGIN:VTIMEZONE", "TZID:Europe/Berlin",
    "BEGIN:DAYLIGHT", "TZOFFSETFROM:+0100", "TZOFFSETTO:+0200", "TZNAME:CEST", "DTSTART:19700329T020000", "RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU", "END:DAYLIGHT",
    "BEGIN:STANDARD", "TZOFFSETFROM:+0200", "TZOFFSETTO:+0100", "TZNAME:CET", "DTSTART:19701025T030000", "RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU", "END:STANDARD", "END:VTIMEZONE"];
  ts.forEach((t) => {
    L.push("BEGIN:VEVENT", "UID:physiopro-" + icsEsc(t.id || (t.datum + t.uhrzeit)) + "@physiopro.website", "DTSTAMP:" + now + "Z",
      "DTSTART;TZID=Europe/Berlin:" + icsTime(t.datum, t.uhrzeit), "DTEND;TZID=Europe/Berlin:" + icsTime(t.datum, t.uhrzeit, t.dauer || 40),
      "SUMMARY:" + icsEsc("Physiotherapie" + (praxis.name ? " – " + praxis.name : "")),
      "DESCRIPTION:" + icsEsc((t.art ? t.art + "\n" : "") + (praxis.telefon ? "Tel. " + praxis.telefon : "")),
      ...(t.hausbesuch ? ["LOCATION:" + icsEsc("Hausbesuch")] : praxis.adresse ? ["LOCATION:" + icsEsc(praxis.adresse)] : []),
      "STATUS:" + (cancel ? "CANCELLED" : "CONFIRMED"), "SEQUENCE:" + (cancel ? "2" : "1"), "END:VEVENT");
  });
  L.push("END:VCALENDAR");
  return L.join("\r\n");
}
async function sendMail(m: Record<string, unknown>) {
  const key = Deno.env.get("RESEND_API_KEY"); if (!key) return { ok: false, error: "not_configured" };
  const to = String(m.to || "").trim();
  if (!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(to)) return { ok: false, error: "bad_address" };
  const kind = ["neu", "geaendert", "abgesagt"].includes(String(m.kind)) ? String(m.kind) : "neu";
  const ts = ((Array.isArray(m.termine) ? m.termine : []) as T[]).slice(0, 30).filter((t) => /^\d{4}-\d{2}-\d{2}$/.test(String(t.datum)) && /^\d{1,2}:\d{2}$/.test(String(t.uhrzeit)));
  if (!ts.length) return { ok: false, error: "no_dates" };
  const pr = (m.praxis || {}) as Record<string, string>;
  const pname = String(pr.name || "").slice(0, 80);
  const one = ts.length === 1, t0 = ts[0];
  const subj = kind === "abgesagt" ? (one ? "Abgesagt: Ihr Termin am " + dLabel(t0.datum) + " um " + t0.uhrzeit + " Uhr" : "Abgesagt: " + ts.length + " Termine")
    : kind === "geaendert" ? "Geändert: Ihr Termin ist jetzt am " + dLabel(t0.datum) + " um " + t0.uhrzeit + " Uhr"
    : one ? "Ihr Termin am " + dLabel(t0.datum) + " um " + t0.uhrzeit + " Uhr" : "Ihre " + ts.length + " Termine" + (pname ? " bei " + pname : "");
  const intro = kind === "abgesagt" ? (one ? "Ihr folgender Termin wurde abgesagt:" : "Ihre folgenden Termine wurden abgesagt:")
    : kind === "geaendert" ? "Ihr Termin wurde geändert. Der neue Termin:" : one ? "hiermit bestätigen wir Ihren Termin:" : "hiermit bestätigen wir Ihre Termine:";
  const rows = ts.map((t) => "<tr><td style=\"padding:10px 12px;border-bottom:1px solid #E1E6EE\"><b>" + esc(dLabel(t.datum)) + "</b></td><td style=\"padding:10px 12px;border-bottom:1px solid #E1E6EE;font-size:18px;font-weight:700;white-space:nowrap\">" + esc(t.uhrzeit) + " Uhr</td><td style=\"padding:10px 12px;border-bottom:1px solid #E1E6EE;color:#4A5A72\">" + esc((t.dauer || 40) + " Min." + (t.art ? " · " + t.art : "") + (t.hausbesuch ? " · Hausbesuch" : t.online ? " · Online (Video)" : "")) + "</td></tr>").join("");
  const name = String(m.anrede || "").slice(0, 60);
  const html = "<div style=\"font-family:Arial,Helvetica,sans-serif;color:#0B2545;max-width:560px;margin:0 auto;padding:8px\">" +
    "<div style=\"background:#13315C;color:#fff;border-radius:14px 14px 0 0;padding:18px 20px\"><div style=\"font-size:12px;letter-spacing:.06em;text-transform:uppercase;opacity:.8\">" + esc(pname || "Physiotherapie") + "</div><div style=\"font-size:20px;font-weight:700;margin-top:4px\">" + esc(kind === "abgesagt" ? "Termin abgesagt" : kind === "geaendert" ? "Termin geändert" : one ? "Terminbestätigung" : "Ihre Termine") + "</div></div>" +
    "<div style=\"border:1px solid #E1E6EE;border-top:0;border-radius:0 0 14px 14px;padding:18px 20px\"><p style=\"margin:0 0 12px\">" + (name ? "Guten Tag " + esc(name) + "," : "Guten Tag,") + "<br>" + esc(intro) + "</p>" +
    "<table style=\"border-collapse:collapse;width:100%;font-size:14px\">" + rows + "</table>" +
    (kind !== "abgesagt" ? "<p style=\"margin:14px 0 0;font-size:13px;color:#4A5A72\">Im Anhang finden Sie die Termine für Ihren Kalender. Wenn Sie einen Termin nicht wahrnehmen können, sagen Sie ihn bitte rechtzeitig ab.</p>" : "<p style=\"margin:14px 0 0;font-size:13px;color:#4A5A72\">Für einen neuen Termin melden Sie sich gern.</p>") +
    "<p style=\"margin:14px 0 0;font-size:13px\">Viele Grüße<br>" + esc(pname) + (pr.telefon ? "<br>Tel. " + esc(pr.telefon) : "") + (pr.adresse ? "<br>" + esc(pr.adresse) : "") + "</p></div>" +
    "<p style=\"font-size:11px;color:#8A97AB;text-align:center;margin:10px 0 0\">Gesendet mit PhysioPro" + (pr.email ? " · Antworten gehen an " + esc(pr.email) : "") + "</p></div>";
  const text = (name ? "Guten Tag " + name + ",\n" : "Guten Tag,\n") + intro + "\n\n" + ts.map((t) => "- " + dLabel(t.datum) + ", " + t.uhrzeit + " Uhr (" + (t.dauer || 40) + " Min.)").join("\n") + "\n\nViele Grüße\n" + pname + (pr.telefon ? "\nTel. " + pr.telefon : "");
  const replyTo = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(String(pr.email || "")) ? String(pr.email) : undefined;
  const fromBase = Deno.env.get("MAIL_FROM") || "PhysioPro <termine@physiopro.website>";
  const addr = (fromBase.match(/<([^>]+)>/) || [, fromBase])[1];
  const from = (pname ? pname.replace(/["<>]/g, "") + " via PhysioPro" : "PhysioPro") + " <" + addr + ">";
  const ics = buildIcs(ts, pr, kind === "abgesagt");
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: "Bearer " + key, "Content-Type": "application/json" },
    body: JSON.stringify({ from, to: [to], reply_to: replyTo, subject: subj, html, text,
      attachments: [{ filename: kind === "abgesagt" ? "absage.ics" : "termin.ics", content: btoa(unescape(encodeURIComponent(ics))) }] }),
  });
  const j = await r.json().catch(() => ({}));
  return r.ok ? { ok: true, id: (j as { id?: string }).id } : { ok: false, error: (j as { message?: string }).message || String(r.status) };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    // Nur angemeldete Physios (nicht Patienten). SMS und Google Kalender nur für die Praxis-Inhaberin.
    const tok = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
    const ur = await fetch(SB + "/auth/v1/user", { headers: { apikey: SKEY, Authorization: "Bearer " + tok } });
    const u = ur.ok ? await ur.json() : null;
    if (!u || !u.id) return json({ error: "Nicht angemeldet" }, 401);
    const tr = await fetch(SB + "/rest/v1/therapists?select=id&id=eq." + u.id, { headers: { apikey: SKEY, Authorization: "Bearer " + SKEY } });
    const isPhysio = tr.ok && ((await tr.json()) || []).length > 0;
    if (!isPhysio && u.id !== OWNER) return json({ error: "Nur für Physiotherapeut:innen" }, 403);
    const { sms, event, mail } = await req.json();
    const out: Record<string, unknown> = {};
    if (mail) out.mail = await sendMail(mail);
    const owner = u.id === OWNER;

    if (owner && sms && sms.to && sms.text) {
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

    if (owner && event && event.start && event.end && Deno.env.get("GOOGLE_REFRESH_TOKEN")) {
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
