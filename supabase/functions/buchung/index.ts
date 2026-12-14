// Online-Buchung (verify_jwt = false): öffentliche Seite /termin/ und Patienten-App (/app/). Aktionen: "slots" und "book".
// Optional für E-Mails: RESEND_API_KEY, MAIL_FROM, MAIL_REPLY_TO
// Secrets: SEVEN_API_KEY (oder PhysioPro-Seven.io), SMS_FROM (optional), OWNER_PHONE (deine Handynummer für den SMS-Alarm)
// Automatisch vorhanden: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const json = (b: unknown, s = 200) =>
  new Response(JSON.stringify(b), { status: s, headers: { ...cors, "Content-Type": "application/json" } });

// ── Einstellungen ──
// Sprechzeiten je Wochentag (0 = So, 1 = Mo … 6 = Sa), in Minuten ab Mitternacht
const HOURS: Record<number, [number, number]> = {
  1: [17 * 60, 19 * 60], 2: [17 * 60, 19 * 60], 3: [17 * 60, 19 * 60], // Mo–Mi 17–19
  4: [9 * 60, 10 * 60],                                                 // Do 9–10
  5: [17 * 60, 19 * 60],                                                // Fr 17–19
  6: [9 * 60, 12 * 60],                                                 // Sa 9–12
};
const STEP = 20;                                // Raster in Minuten
const LEAD_MIN = 120;                           // frühestens in 2 Stunden
const HORIZON = 60;                             // Tage im Voraus
const ARTEN: Record<string, number> = {
  "Krankengymnastik (KG)": 40, "Krankengymnastik am Gerät (KGG)": 40, "Klassische Massage": 20,
  "Wärmetherapie": 20, "Elektrotherapie (TENS/EMS/Ultraschall)": 20, "Online-Therapie (Video)": 30,
};
const VIDEO_ART = "Online-Therapie (Video)";
const VIDEO_BASE = "https://meet.ffmuc.net/";      // Jitsi-Server in Deutschland (Freifunk München), ohne Konto
// Name in der App (für Farbe/Auswertung)
const APP_ART: Record<string, string> = {
  "Krankengymnastik (KG)": "Krankengymnastik", "Krankengymnastik am Gerät (KGG)": "KGG", "Klassische Massage": "Massage",
  "Wärmetherapie": "Wärmetherapie", "Elektrotherapie (TENS/EMS/Ultraschall)": "Elektrotherapie", "Online-Therapie (Video)": "Online-Video",
};

const SB = Deno.env.get("SUPABASE_URL")!, KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const H = { apikey: KEY, Authorization: "Bearer " + KEY, "Content-Type": "application/json" };
async function rest(path: string, init: RequestInit = {}) {
  const r = await fetch(SB + "/rest/v1/" + path, { ...init, headers: { ...H, ...(init.headers || {}) } });
  const t = await r.text();
  if (!r.ok) throw new Error("DB " + r.status + ": " + t.slice(0, 200));
  return t ? JSON.parse(t) : null;
}
const berlinNow = () => {
  const p = new Date().toLocaleString("sv-SE", { timeZone: "Europe/Berlin" }); // "2026-11-29 18:27:00"
  return { date: p.slice(0, 10), min: parseInt(p.slice(11, 13)) * 60 + parseInt(p.slice(14, 16)) };
};
const toMin = (t: string) => { const [h, m] = t.split(":"); return parseInt(h) * 60 + (parseInt(m) || 0); };
const fmt = (m: number) => ("0" + Math.floor(m / 60)).slice(-2) + ":" + ("0" + (m % 60)).slice(-2);
const addDays = (d: string, n: number) => { const x = new Date(d + "T12:00:00Z"); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
const dow = (d: string) => new Date(d + "T12:00:00Z").getUTCDay();

async function owner(): Promise<string> {
  const e = Deno.env.get("OWNER_USER_ID"); if (e) return e;
  const r = await rest("kv?select=user_id&key=eq.termine&limit=1");
  if (!r || !r[0]) throw new Error("Kein Praxis-Konto gefunden");
  return r[0].user_id;
}

type Busy = Record<string, [number, number][]>;
async function loadBusy(uid: string, from: string, to: string): Promise<Busy> {
  const busy: Busy = {}; const add = (d: string, s: number, e: number) => { (busy[d] ||= []).push([s, e]); };
  const kv = await rest(`kv?select=key,value&user_id=eq.${uid}&key=in.(termine,abwesenheit)`);
  for (const row of kv || []) {
    if (row.key === "termine" && Array.isArray(row.value)) {
      for (const t of row.value) {
        if (!t || !t.datum || t.status === "abgesagt" || t.datum < from || t.datum > to) continue;
        const s = toMin(t.uhrzeit || "0:0"); if (isNaN(s)) continue;
        add(t.datum, s, s + Math.max(parseInt(t.dauer) || 30, 15));
      }
    }
    if (row.key === "abwesenheit" && Array.isArray(row.value)) {
      for (const a of row.value) {
        if (!a || !a.von) continue;
        for (let d = a.von < from ? from : a.von; d <= (a.bis || a.von) && d <= to; d = addDays(d, 1)) add(d, toMin(a.start || "0:00"), toMin(a.ende || "24:00"));
      }
    }
  }
  const pend = await rest(`buchungen?select=datum,zeit,dauer&user_id=eq.${uid}&imported=eq.false&datum=gte.${from}&datum=lte.${to}`);
  for (const b of pend || []) { const s = toMin(b.zeit); add(b.datum, s, s + b.dauer); }
  return busy;
}
const free = (busy: Busy, d: string, s: number, dur: number) =>
  !(busy[d] || []).some(([a, b]) => s < b && s + dur > a);

function slotsFor(busy: Busy, from: string, to: string, dur: number) {
  const now = berlinNow(), out: Record<string, string[]> = {};
  for (let d = from; d <= to; d = addDays(d, 1)) {
    const oh = HOURS[dow(d)];
    if (!oh || d < now.date) continue;
    const list: string[] = [];
    for (let s = oh[0]; s + dur <= oh[1]; s += STEP) {
      if (d === now.date && s < now.min + LEAD_MIN) continue;
      if (free(busy, d, s, dur)) list.push(fmt(s));
    }
    if (list.length) out[d] = list;
  }
  return out;
}

async function sms(to: string, text: string) {
  const key = Deno.env.get("SEVEN_API_KEY") || Deno.env.get("PhysioPro-Seven.io"); if (!key) return;
  const num = to.replace(/[^\d]/g, ""); if (num.length < 8) return;
  await fetch("https://gateway.seven.io/api/sms", {
    method: "POST",
    headers: { "X-Api-Key": key, "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
    body: new URLSearchParams({ to: num, text, from: Deno.env.get("SMS_FROM") || "PhysioNika" }),
  }).catch(() => {});
}
const deDate = (d: string) => d.slice(8) + "." + d.slice(5, 7) + "." + d.slice(0, 4);
const clean = (v: unknown, n: number) => String(v ?? "").replace(/[\u0000-\u001f<>]/g, " ").trim().slice(0, n);

// ── Bestätigungs-E-Mail an den Patienten (Resend). Secrets: RESEND_API_KEY, MAIL_FROM (z. B. "PhysioPro <termine@physiopro.website>")
const escH = (x: string) => x.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c] as string));
async function confirmMail(to: string, b: { name: string; datum: string; zeit: string; dur: number; art: string; haus: boolean; adr: string; room: string | null; app: boolean }) {
  const key = Deno.env.get("RESEND_API_KEY"); if (!key || !to) return;
  const ort = b.room ? "Online per Video" : b.haus ? "Hausbesuch: " + b.adr : "Physiostudio, Theaterplatz 4, 47798 Krefeld";
  const html = `<div style="font-family:Arial,sans-serif;max-width:520px;color:#0F1B2D">
<h2 style="color:#1D3A6B;margin:0 0 12px">Ihr Termin ist bestätigt</h2>
<p>Hallo ${escH(b.name)},</p><p>vielen Dank für Ihre Buchung. Hier sind Ihre Termindaten:</p>
<table style="border-collapse:collapse;font-size:15px">
<tr><td style="padding:4px 12px 4px 0;color:#5B6676">Datum</td><td><b>${deDate(b.datum)}</b></td></tr>
<tr><td style="padding:4px 12px 4px 0;color:#5B6676">Uhrzeit</td><td><b>${b.zeit} Uhr</b> (${b.dur} Min.)</td></tr>
<tr><td style="padding:4px 12px 4px 0;color:#5B6676">Behandlung</td><td>${escH(b.art)}</td></tr>
<tr><td style="padding:4px 12px 4px 0;color:#5B6676">Ort</td><td>${escH(ort)}</td></tr></table>
${b.room ? `<p style="margin-top:16px"><a href="${VIDEO_BASE + b.room}" style="background:#1D3A6B;color:#fff;padding:12px 18px;border-radius:10px;text-decoration:none;font-weight:bold">Zum Videoanruf</a></p><p style="font-size:13px;color:#5B6676">Der Link funktioniert im Browser, ohne Anmeldung. Bitte Kamera und Mikrofon erlauben.</p>` : ""}
${b.app ? `<p>Sie finden den Termin auch in Ihrer <a href="https://physiopro.website/app/">PhysioPro-App</a>.</p>` : ""}
<p style="font-size:13px;color:#5B6676">Absagen bitte mindestens 24 Stunden vorher. Bei Fragen antworten Sie einfach auf diese E-Mail.</p>
<p>Viele Grüße<br>Nika Dzebisashvili · PhysioNika</p></div>`;
  await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: "Bearer " + key, "Content-Type": "application/json" },
    body: JSON.stringify({ from: Deno.env.get("MAIL_FROM") || "PhysioPro <termine@physiopro.website>", to: [to], reply_to: Deno.env.get("MAIL_REPLY_TO") || undefined, subject: `Terminbestätigung: ${deDate(b.datum)} um ${b.zeit} Uhr`, html }),
  }).catch(() => {});
}
function newRoom() { const a = new Uint8Array(12); crypto.getRandomValues(a); return "PhysioPro-" + Array.from(a, (x) => x.toString(36).padStart(2, "0")).join("").slice(0, 20); }


// ── Benachrichtigung an die Praxis: Google Kalender + E-Mail (über dasselbe Google-Konto wie notify-termin) ──
async function googleToken(): Promise<string | null> {
  if (!Deno.env.get("GOOGLE_REFRESH_TOKEN")) return null;
  const r = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: Deno.env.get("GOOGLE_CLIENT_ID")!, client_secret: Deno.env.get("GOOGLE_CLIENT_SECRET")!,
      refresh_token: Deno.env.get("GOOGLE_REFRESH_TOKEN")!, grant_type: "refresh_token",
    }),
  });
  const j = await r.json();
  return j.access_token || null;
}
const addMin = (t: string, m: number) => fmt(toMin(t) + m);
async function notifyOwner(b: { name: string; tel: string; mail: string; notiz: string; datum: string; zeit: string; dur: number; art: string; haus: boolean; adr: string }) {
  const tok = await googleToken().catch(() => null);
  if (!tok) return;
  const auth = { Authorization: "Bearer " + tok, "Content-Type": "application/json" };
  const title = `Online-Buchung: ${b.name} (${b.art}${b.haus ? ", Hausbesuch" : ""})`;
  const details = `Tel: ${b.tel}${b.mail ? "\nE-Mail: " + b.mail : ""}${b.haus ? "\nAdresse: " + b.adr : ""}${b.notiz ? "\nAnmerkung: " + b.notiz : ""}`;
  await Promise.allSettled([
    fetch("https://www.googleapis.com/calendar/v3/calendars/primary/events", {
      method: "POST", headers: auth,
      body: JSON.stringify({
        summary: title, location: b.haus ? b.adr : undefined, description: details,
        start: { dateTime: `${b.datum}T${b.zeit}:00`, timeZone: "Europe/Berlin" },
        end: { dateTime: `${b.datum}T${addMin(b.zeit, b.dur)}:00`, timeZone: "Europe/Berlin" },
        reminders: { useDefault: false, overrides: [{ method: "popup", minutes: 30 }] },
      }),
    }),
    (async () => { // E-Mail an dich selbst (klappt nur, wenn das Google-Token Gmail-Senden erlaubt)
      const me = await fetch("https://gmail.googleapis.com/gmail/v1/users/me/profile", { headers: auth }).then((r) => r.json());
      if (!me.emailAddress) return;
      const subj = "=?UTF-8?B?" + btoa(unescape(encodeURIComponent("Neue Online-Buchung: " + b.name + ", " + deDate(b.datum) + " " + b.zeit))) + "?=";
      const raw = `To: ${me.emailAddress}\r\nSubject: ${subj}\r\nContent-Type: text/plain; charset=UTF-8\r\n\r\n${title}\r\n${deDate(b.datum)} um ${b.zeit} Uhr\r\n\r\n${details}\r\n`;
      const enc = btoa(unescape(encodeURIComponent(raw))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
      await fetch("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", { method: "POST", headers: auth, body: JSON.stringify({ raw: enc }) });
    })(),
  ]);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    const body = await req.json().catch(() => ({}));
    const uid = await owner(), now = berlinNow();
    const from = now.date, to = addDays(now.date, HORIZON);

    if (body.action === "slots") {
      const dur = ARTEN[body.art] ?? 40;
      return json({ arten: ARTEN, dauer: dur, slots: slotsFor(await loadBusy(uid, from, to), from, to, dur) });
    }

    if (body.action === "book") {
      if (body.website) return json({ ok: true }); // Honeypot
      // Buchung aus der Patienten-App: angemeldeter, verbundener Patient
      let link: { id: string; patient_name: string; email: string } | null = null;
      if (body.link_id) {
        const tok = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
        const ur = await fetch(SB + "/auth/v1/user", { headers: { apikey: KEY, Authorization: "Bearer " + tok } });
        const u = ur.ok ? await ur.json() : null;
        const l = u && u.id ? await rest(`pt_links?select=id,patient_name,email,physio_id&id=eq.${clean(body.link_id, 40)}&patient_uid=eq.${u.id}&active=eq.true`) : null;
        if (!l || !l[0] || l[0].physio_id !== uid) return json({ error: "Nicht angemeldet" }, 401);
        link = l[0];
      }
      if (!link && body.versicherung !== "privat") return json({ error: "Online-Termine sind nur für Privatversicherte und Selbstzahler möglich. Bitte rufen Sie uns an." }, 400);
      const art = clean(body.art, 60), dur = ARTEN[art]; const isVideo = art === VIDEO_ART;
      const haus = !isVideo && body.hausbesuch === true, adr = clean(body.adresse, 160);
      if (haus && !/^.{3,},\s*\d{5}\s+.{2,}$/.test(adr)) return json({ error: "Bitte Adresse für den Hausbesuch angeben" }, 400); if (!dur) return json({ error: "Behandlung ungültig" }, 400);
      const name = link ? link.patient_name : clean(body.name, 80), tel = clean(body.telefon, 30), mail = link ? link.email : clean(body.email, 120), notiz = clean(body.notiz, 300);
      const datum = clean(body.datum, 10), zeit = clean(body.zeit, 5);
      if (name.length < 3) return json({ error: "Bitte Namen angeben" }, 400);
      if (!link && tel.replace(/\D/g, "").length < 8) return json({ error: "Bitte gültige Telefonnummer angeben" }, 400);
      if (mail && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(mail)) return json({ error: "E-Mail ungültig" }, 400);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(datum) || !/^\d{2}:\d{2}$/.test(zeit) || datum > to) return json({ error: "Termin ungültig" }, 400);
      // Missbrauchsschutz
      const day = await rest(`buchungen?select=telefon,link_id&user_id=eq.${uid}&created_at=gte.${new Date(Date.now() - 864e5).toISOString()}`);
      if ((day || []).length >= 30 || (tel && (day || []).filter((x: { telefon: string }) => x.telefon === tel).length >= 3) || (link && (day || []).filter((x: { link_id: string }) => x.link_id === link!.id).length >= 3))
        return json({ error: "Zu viele Anfragen. Bitte rufen Sie uns an." }, 429);
      const busy = await loadBusy(uid, datum, datum);
      const ok = slotsFor(busy, datum, datum, dur)[datum]?.includes(zeit);
      if (!ok) return json({ error: "Dieser Termin ist leider nicht mehr frei. Bitte einen anderen wählen." }, 409);
      const room = isVideo ? newRoom() : null;
      try {
        await rest("buchungen", { method: "POST", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ user_id: uid, datum, zeit, dauer: dur, art: APP_ART[art], name, telefon: tel || null, email: mail || null, notiz: notiz || null, hausbesuch: haus, adresse: haus ? adr : null, video_room: room, link_id: link ? link.id : null }) });
      } catch { return json({ error: "Dieser Termin ist leider nicht mehr frei." }, 409); }
      if (link) await rest("pt_appts", { method: "POST", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ link_id: link.id, datum, zeit, dauer: dur, art: APP_ART[art], hausbesuch: haus, video: isVideo, room, source: "app" }) }).catch(() => {});
      await notifyOwner({ name, tel, mail, notiz, datum, zeit, dur, art, haus, adr });
      const ownerTel = Deno.env.get("OWNER_PHONE");
      if (ownerTel) await sms(ownerTel, `Neue Online-Buchung: ${name}, ${deDate(datum)} ${zeit}, ${art}${haus ? " (HAUSBESUCH " + adr + ")" : ""}. Tel ${tel}`);
      if (tel) await sms(tel, `Ihr Termin ist bestätigt: ${deDate(datum)} um ${zeit} Uhr (${art}). ${room ? "Videoanruf: " + VIDEO_BASE + room : haus ? "Hausbesuch: " + adr : "Physiostudio, Theaterplatz 4, 47798 Krefeld"}. Zum Absagen bitte rechtzeitig anrufen. PhysioNika`);
      if (mail) await confirmMail(mail, { name, datum, zeit, dur, art, haus, adr, room, app: !!link });
      return json({ ok: true, room, video_url: room ? VIDEO_BASE + room : null });
    }
    return json({ error: "Unbekannte Aktion" }, 400);
  } catch (e) {
    console.error("buchung", e);
    return json({ error: "Serverfehler" }, 500);
  }
});
