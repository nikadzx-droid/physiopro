// Online-Buchung (verify_jwt = false): öffentliche Seite /termin/ und PhysioPro-App (/app/), für jede freigegebene Physio.
// Aktionen: "slots", "book". Außerdem Stripe-Webhook (Header "stripe-signature").
// Secrets: SEVEN_API_KEY, SMS_FROM, OWNER_PHONE, GOOGLE_* (wie bisher)
// Optional: RESEND_API_KEY, MAIL_FROM, MAIL_REPLY_TO (Bestätigungs-E-Mail)
//           STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET, PLATFORM_FEE_PERCENT (Online-Zahlung)
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const json = (b: unknown, s = 200) =>
  new Response(JSON.stringify(b), { status: s, headers: { ...cors, "Content-Type": "application/json" } });

// ── Standard-Einstellungen (Praxis der Inhaberin, falls kein Profil angelegt ist) ──
type Ranges = Record<string, [string, string][]>;
const DEF_HOURS: Ranges = {
  "1": [["17:00", "19:00"]], "2": [["17:00", "19:00"]], "3": [["17:00", "19:00"]],
  "4": [["09:00", "10:00"]], "5": [["17:00", "19:00"]], "6": [["09:00", "12:00"]],
};
type Service = { name: string; min: number; price?: number; online?: boolean };
const DEF_SERVICES: Service[] = [
  { name: "Krankengymnastik (KG)", min: 40 }, { name: "Krankengymnastik am Gerät (KGG)", min: 40 },
  { name: "Klassische Massage", min: 20 }, { name: "Wärmetherapie", min: 20 },
  { name: "Elektrotherapie (TENS/EMS/Ultraschall)", min: 20 }, { name: "Online-Therapie (Video)", min: 30, online: true },
];
const STEP = 15, LEAD_MIN = 120, HORIZON = 60;
const VIDEO_BASE = "https://meet.ffmuc.net/";      // Jitsi-Server in Deutschland (Freifunk München), ohne Konto
// Name in der App (für Farbe/Auswertung)
const APP_ART: Record<string, string> = {
  "Krankengymnastik (KG)": "Krankengymnastik", "Krankengymnastik am Gerät (KGG)": "KGG", "Klassische Massage": "Massage",
  "Wärmetherapie": "Wärmetherapie", "Elektrotherapie (TENS/EMS/Ultraschall)": "Elektrotherapie", "Online-Therapie (Video)": "Online-Video",
};
const appArt = (n: string) => APP_ART[n] || n;

const SB = Deno.env.get("SUPABASE_URL")!, KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const H = { apikey: KEY, Authorization: "Bearer " + KEY, "Content-Type": "application/json" };
async function rest(path: string, init: RequestInit = {}) {
  const r = await fetch(SB + "/rest/v1/" + path, { ...init, headers: { ...H, ...(init.headers || {}) } });
  const t = await r.text();
  if (!r.ok) throw new Error("DB " + r.status + ": " + t.slice(0, 200));
  return t ? JSON.parse(t) : null;
}
const berlinNow = () => {
  const p = new Date().toLocaleString("sv-SE", { timeZone: "Europe/Berlin" });
  return { date: p.slice(0, 10), min: parseInt(p.slice(11, 13)) * 60 + parseInt(p.slice(14, 16)) };
};
const toMin = (t: string) => { const [h, m] = t.split(":"); return parseInt(h) * 60 + (parseInt(m) || 0); };
const fmt = (m: number) => ("0" + Math.floor(m / 60)).slice(-2) + ":" + ("0" + (m % 60)).slice(-2);
const addDays = (d: string, n: number) => { const x = new Date(d + "T12:00:00Z"); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
const dow = (d: string) => new Date(d + "T12:00:00Z").getUTCDay();
const deDate = (d: string) => d.slice(8) + "." + d.slice(5, 7) + "." + d.slice(0, 4);
const clean = (v: unknown, n: number) => String(v ?? "").replace(/[\u0000-\u001f<>]/g, " ").trim().slice(0, n);

let OWNER: string | null = null;
async function owner(): Promise<string> {
  if (OWNER) return OWNER;
  const e = Deno.env.get("OWNER_USER_ID"); if (e) return (OWNER = e);
  const r = await rest("kv?select=user_id&key=eq.termine&limit=1");
  if (!r || !r[0]) throw new Error("Kein Praxis-Konto gefunden");
  return (OWNER = r[0].user_id);
}
type Cfg = { uid: string; name: string; hours: Ranges; services: Service[]; stripe: string | null; ready: boolean; isOwner: boolean; addr: string };
async function config(uid: string): Promise<Cfg> {
  const own = uid === await owner();
  const t = (await rest(`therapists?select=name,status,hours,services,stripe_account,stripe_ready,street,zip,city&id=eq.${uid}`) || [])[0];
  if (!t && !own) throw new Error("Physio nicht gefunden");
  if (t && t.status !== "approved" && !own) throw new Error("Physio nicht freigegeben");
  const hours: Ranges = t && t.hours && Object.keys(t.hours).length ? t.hours : DEF_HOURS;
  const services: Service[] = t && Array.isArray(t.services) && t.services.length ? t.services : DEF_SERVICES;
  const addr = t && t.street ? `${t.street}, ${t.zip || ""} ${t.city || ""}`.trim() : "Physiostudio, Theaterplatz 4, 47798 Krefeld";
  return { uid, name: (t && t.name) || "PhysioNika", hours, services, stripe: t ? t.stripe_account : null, ready: !!(t && t.stripe_ready), isOwner: own, addr };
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
const free = (busy: Busy, d: string, s: number, dur: number) => !(busy[d] || []).some(([a, b]) => s < b && s + dur > a);
function slotsFor(cfg: Cfg, busy: Busy, from: string, to: string, dur: number) {
  const now = berlinNow(), out: Record<string, string[]> = {};
  for (let d = from; d <= to; d = addDays(d, 1)) {
    const ranges = cfg.hours[String(dow(d))] || [];
    if (!ranges.length || d < now.date) continue;
    const list: string[] = [];
    for (const [a, b] of ranges) {
      for (let s = toMin(a); s + dur <= toMin(b); s += STEP) {
        if (d === now.date && s < now.min + LEAD_MIN) continue;
        if (free(busy, d, s, dur)) list.push(fmt(s));
      }
    }
    if (list.length) out[d] = [...new Set(list)].sort();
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


// ── Bestätigungs-E-Mail (Resend) ──
const escH = (x: string) => x.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c] as string));
type Final = { name: string; mail: string; tel: string; notiz: string; datum: string; zeit: string; dur: number; art: string; haus: boolean; adr: string; room: string | null; link: string | null; price: number | null; paid: boolean };
async function confirmMail(cfg: Cfg, b: Final) {
  const key = Deno.env.get("RESEND_API_KEY"); if (!key || !b.mail) return;
  const ort = b.room ? "Online per Video" : b.haus ? "Hausbesuch: " + b.adr : cfg.addr;
  const html = `<div style="font-family:Arial,sans-serif;max-width:520px;color:#0F1B2D">
<h2 style="color:#1D3A6B;margin:0 0 12px">Ihr Termin ist bestätigt</h2>
<p>Hallo ${escH(b.name)},</p><p>vielen Dank für Ihre Buchung bei ${escH(cfg.name)}. Hier sind Ihre Termindaten:</p>
<table style="border-collapse:collapse;font-size:15px">
<tr><td style="padding:4px 12px 4px 0;color:#5B6676">Datum</td><td><b>${deDate(b.datum)}</b></td></tr>
<tr><td style="padding:4px 12px 4px 0;color:#5B6676">Uhrzeit</td><td><b>${b.zeit} Uhr</b> (${b.dur} Min.)</td></tr>
<tr><td style="padding:4px 12px 4px 0;color:#5B6676">Behandlung</td><td>${escH(b.art)}</td></tr>
<tr><td style="padding:4px 12px 4px 0;color:#5B6676">Ort</td><td>${escH(ort)}</td></tr>
${b.price ? `<tr><td style="padding:4px 12px 4px 0;color:#5B6676">Preis</td><td>${b.price.toFixed(2).replace(".", ",")} €${b.paid ? " (bezahlt)" : ""}</td></tr>` : ""}</table>
${b.room ? `<p style="margin-top:16px"><a href="${VIDEO_BASE + b.room}" style="background:#1D3A6B;color:#fff;padding:12px 18px;border-radius:10px;text-decoration:none;font-weight:bold">Zum Videoanruf</a></p><p style="font-size:13px;color:#5B6676">Der Link funktioniert im Browser, ohne Anmeldung. Bitte Kamera und Mikrofon erlauben.</p>` : ""}
${b.link ? `<p>Sie finden den Termin auch in Ihrer <a href="https://physiopro.website/app/">PhysioPro-App</a>.</p>` : ""}
<p style="font-size:13px;color:#5B6676">Absagen bitte mindestens 24 Stunden vorher.</p>
<p>Viele Grüße<br>${escH(cfg.name)} · PhysioPro</p></div>`;
  await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: "Bearer " + key, "Content-Type": "application/json" },
    body: JSON.stringify({ from: Deno.env.get("MAIL_FROM") || "PhysioPro <termine@physiopro.website>", to: [b.mail], reply_to: Deno.env.get("MAIL_REPLY_TO") || undefined, subject: `Terminbestätigung: ${deDate(b.datum)} um ${b.zeit} Uhr`, html }),
  }).catch(() => {});
}
function newRoom() { const a = new Uint8Array(12); crypto.getRandomValues(a); return "PhysioPro-" + Array.from(a, (x) => x.toString(36).padStart(2, "0")).join("").slice(0, 20); }

// Termin ist fest (direkt oder nach Zahlung): App, Benachrichtigungen, E-Mail
async function finalize(cfg: Cfg, b: Final) {
  if (b.link) await rest("pt_appts", { method: "POST", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ link_id: b.link, datum: b.datum, zeit: b.zeit, dauer: b.dur, art: appArt(b.art), hausbesuch: b.haus, video: !!b.room, room: b.room, source: "app", paid: b.paid, price: b.price }) }).catch(() => {});
  if (cfg.isOwner) {
    await notifyOwner({ name: b.name, tel: b.tel, mail: b.mail, notiz: b.notiz, datum: b.datum, zeit: b.zeit, dur: b.dur, art: b.art, haus: b.haus, adr: b.adr }).catch(() => {});
    const ownerTel = Deno.env.get("OWNER_PHONE");
    if (ownerTel) await sms(ownerTel, `Neue Online-Buchung: ${b.name}, ${deDate(b.datum)} ${b.zeit}, ${b.art}${b.haus ? " (HAUSBESUCH " + b.adr + ")" : ""}${b.paid ? " – bezahlt" : ""}. Tel ${b.tel}`);
  }
  if (b.tel) await sms(b.tel, `Ihr Termin ist bestätigt: ${deDate(b.datum)} um ${b.zeit} Uhr (${b.art}). ${b.room ? "Videoanruf: " + VIDEO_BASE + b.room : b.haus ? "Hausbesuch: " + b.adr : cfg.addr}. Zum Absagen bitte rechtzeitig melden. ${cfg.isOwner ? "PhysioNika" : "PhysioPro"}`);
  await confirmMail(cfg, b);
}

// ── Stripe ──
async function stripe(path: string, params: Record<string, string>) {
  const r = await fetch("https://api.stripe.com/v1/" + path, {
    method: "POST",
    headers: { Authorization: "Bearer " + Deno.env.get("STRIPE_SECRET_KEY"), "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(params),
  });
  const j = await r.json();
  if (!r.ok) throw new Error("Stripe: " + (j.error && j.error.message || r.status));
  return j;
}
async function verifyStripe(payload: string, header: string) {
  const secret = Deno.env.get("STRIPE_WEBHOOK_SECRET"); if (!secret) return false;
  const parts = Object.fromEntries(header.split(",").map((p) => p.split("=")));
  const t = parts["t"], v1s = header.split(",").filter((p) => p.startsWith("v1=")).map((p) => p.slice(3));
  if (!t || !v1s.length || Math.abs(Date.now() / 1000 - parseInt(t)) > 600) return false;
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(t + "." + payload)));
  const hex = Array.from(sig, (x) => x.toString(16).padStart(2, "0")).join("");
  return v1s.includes(hex);
}
async function webhook(req: Request) {
  const payload = await req.text();
  if (!(await verifyStripe(payload, req.headers.get("stripe-signature") || ""))) return json({ error: "bad signature" }, 400);
  const ev = JSON.parse(payload);
  const s = ev.data && ev.data.object; const id = s && s.metadata && s.metadata.buchung_id;
  const tipLink = s && s.metadata && s.metadata.tip_link;
  if (tipLink && ev.type === "checkout.session.completed" && s.payment_status === "paid") {
    const amt = clean(s.metadata.tip_amount, 6);
    const dup = await rest(`pt_messages?select=id&link_id=eq.${clean(tipLink, 40)}&file_type=eq.tip&body=like.*${encodeURIComponent(s.id.slice(-10))}*`);
    if (!dup || !dup[0]) await rest("pt_messages", { method: "POST", body: JSON.stringify({ link_id: tipLink, from_physio: false, body: "💝 Trinkgeld von " + amt + " € – Danke! (Ref " + s.id.slice(-10) + ")", file_type: "tip", file_name: amt }) });
    return json({ ok: true });
  }
  if (!id) return json({ ok: true });
  if (ev.type === "checkout.session.completed") {
    const rows = await rest(`buchungen?id=eq.${id}&status=eq.awaiting_payment`, { method: "PATCH", headers: { Prefer: "return=representation" }, body: JSON.stringify({ status: "confirmed", paid: true, payment_id: s.payment_intent || s.id }) });
    const b = rows && rows[0]; if (!b) return json({ ok: true });
    const cfg = await config(b.user_id);
    await finalize(cfg, { name: b.name, mail: b.email || "", tel: b.telefon || "", notiz: b.notiz || "", datum: b.datum, zeit: b.zeit, dur: b.dauer, art: b.art_full || b.art, haus: !!b.hausbesuch, adr: b.adresse || "", room: b.video_room, link: b.link_id, price: b.price, paid: true });
  } else if (ev.type === "checkout.session.expired") {
    await rest(`buchungen?id=eq.${id}&status=eq.awaiting_payment`, { method: "DELETE" }).catch(() => {});
  }
  return json({ ok: true });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.headers.get("stripe-signature")) { try { return await webhook(req); } catch (e) { console.error("webhook", e); return json({ error: "webhook" }, 500); } }
  try {
    const body = await req.json().catch(() => ({}));
    const now = berlinNow();
    const from = now.date, to = addDays(now.date, HORIZON);
    // Welche Physio? (Patienten-App: aus der Verbindung; sonst Parameter; sonst die Praxis-Inhaberin)
    let link: { id: string; patient_name: string; email: string; physio_id: string; phone: string | null } | null = null;
    if (body.link_id) {
      const tok = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
      const ur = await fetch(SB + "/auth/v1/user", { headers: { apikey: KEY, Authorization: "Bearer " + tok } });
      const u = ur.ok ? await ur.json() : null;
      const l = u && u.id ? await rest(`pt_links?select=id,patient_name,email,physio_id,phone&id=eq.${clean(body.link_id, 40)}&patient_uid=eq.${u.id}&active=eq.true`) : null;
      if (!l || !l[0]) return json({ error: "Nicht angemeldet" }, 401);
      link = l[0];
    }
    const uid = link ? link.physio_id : (/^[0-9a-f-]{36}$/.test(String(body.therapist_id || "")) ? body.therapist_id : await owner());
    const cfg = await config(uid);
    const svc = (n: string) => cfg.services.find((s) => s.name === n);

    if (body.action === "slots") {
      const s = svc(body.art); const dur = s ? s.min : 40;
      const app = !!body.app; // Patienten-App ohne Verbindung (Vorschau): Online-Leistungen trotzdem zeigen
      const arten: Record<string, number> = {}; cfg.services.forEach((x) => { if (link || app || !x.online) arten[x.name] = x.min; });
      return json({ arten, services: cfg.services.filter((x) => link || app || !x.online), dauer: dur, pays_online: cfg.ready, slots: slotsFor(cfg, await loadBusy(uid, from, to), from, to, dur) });
    }

    if (body.action === "tip") {
      if (!link) return json({ error: "Nicht angemeldet" }, 401);
      if (!Deno.env.get("STRIPE_SECRET_KEY") || !cfg.ready || !cfg.stripe) return json({ error: "Trinkgeld ist bei dieser Physio noch nicht möglich." }, 400);
      const amt = Math.round(Number(body.amount));
      if (!(amt >= 1 && amt <= 200)) return json({ error: "Betrag zwischen 1 und 200 €" }, 400);
      // Stripe-Gebühr (1,5 % + 0,25 €) trägt der Empfänger, plus optional Plattform-Anteil
      const fee = Math.round(amt * 100 * 0.015 + 25) + Math.round(amt * 100 * (parseFloat(Deno.env.get("PLATFORM_FEE_PERCENT") || "0") / 100));
      const back = "https://physiopro.website/app/";
      const p: Record<string, string> = {
        mode: "payment", "success_url": back + "?tip=" + amt, "cancel_url": back + "?tip=0",
        "line_items[0][quantity]": "1", "line_items[0][price_data][currency]": "eur", "line_items[0][price_data][unit_amount]": String(amt * 100),
        "line_items[0][price_data][product_data][name]": "Trinkgeld für " + cfg.name,
        "payment_intent_data[transfer_data][destination]": cfg.stripe!, "metadata[tip_link]": link.id, "metadata[tip_amount]": String(amt),
        "submit_type": "donate", "locale": "auto",
      };
      if (link.email) p["customer_email"] = link.email;
      if (fee > 0) p["payment_intent_data[application_fee_amount]"] = String(fee);
      try { const sess = await stripe("checkout/sessions", p); return json({ ok: true, checkout_url: sess.url }); }
      catch (e) { console.error(e); return json({ error: "Zahlung konnte nicht gestartet werden." }, 502); }
    }

    if (body.action === "book") {
      if (body.website) return json({ ok: true }); // Honeypot
      if (!link && body.versicherung !== "privat") return json({ error: "Online-Termine sind nur für Privatversicherte und Selbstzahler möglich. Bitte rufen Sie uns an." }, 400);
      const art = clean(body.art, 80), s = svc(art); if (!s) return json({ error: "Behandlung ungültig" }, 400);
      const dur = s.min, isVideo = !!s.online;
      if (isVideo && !link) return json({ error: "Online-Therapie bitte über die PhysioPro-App buchen." }, 400);
      if (isVideo) {
        const c = await rest(`pt_consents?select=id&link_id=eq.${link!.id}&kind=eq.vertrag_online&limit=1`);
        if (!c || !c[0]) return json({ error: "consent_required" }, 412);
      }
      const haus = !isVideo && body.hausbesuch === true, adr = clean(body.adresse, 160);
      if (haus && !/^.{3,},\s*\d{5}\s+.{2,}$/.test(adr)) return json({ error: "Bitte Adresse für den Hausbesuch angeben (Straße Nr., PLZ Ort)" }, 400);
      const name = link ? link.patient_name : clean(body.name, 80), tel = clean(body.telefon, 30) || (link && link.phone) || "", mail = link ? link.email : clean(body.email, 120), notiz = clean(body.notiz, 300);
      const datum = clean(body.datum, 10), zeit = clean(body.zeit, 5);
      if (name.length < 3) return json({ error: "Bitte Namen angeben" }, 400);
      if (!link && tel.replace(/\D/g, "").length < 8) return json({ error: "Bitte gültige Telefonnummer angeben" }, 400);
      if (mail && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(mail)) return json({ error: "E-Mail ungültig" }, 400);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(datum) || !/^\d{2}:\d{2}$/.test(zeit) || datum > to) return json({ error: "Termin ungültig" }, 400);
      // Abgebrochene Zahlungen nach 30 Minuten freigeben
      await rest(`buchungen?user_id=eq.${uid}&status=eq.awaiting_payment&created_at=lt.${new Date(Date.now() - 30 * 60000).toISOString()}`, { method: "DELETE" }).catch(() => {});
      // Missbrauchsschutz
      const day = await rest(`buchungen?select=telefon,link_id&user_id=eq.${uid}&created_at=gte.${new Date(Date.now() - 864e5).toISOString()}`);
      if ((day || []).length >= 30 || (!link && tel && (day || []).filter((x: { telefon: string }) => x.telefon === tel).length >= 3) || (link && (day || []).filter((x: { link_id: string }) => x.link_id === link!.id).length >= 3))
        return json({ error: "Zu viele Anfragen. Bitte melden Sie sich direkt." }, 429);
      const busy = await loadBusy(uid, datum, datum);
      if (!slotsFor(cfg, busy, datum, datum, dur)[datum]?.includes(zeit)) return json({ error: "Dieser Termin ist leider nicht mehr frei. Bitte einen anderen wählen." }, 409);
      const room = isVideo ? newRoom() : null;
      const price = typeof s.price === "number" && s.price > 0 ? Math.round(s.price * 100) / 100 : null;
      const pay = !!(Deno.env.get("PAY_ON_BOOKING") === "1" && price && cfg.ready && cfg.stripe && Deno.env.get("STRIPE_SECRET_KEY") && link);
      let row;
      try {
        row = (await rest("buchungen", { method: "POST", headers: { Prefer: "return=representation" }, body: JSON.stringify({ user_id: uid, datum, zeit, dauer: dur, art: appArt(art), name, telefon: tel || null, email: mail || null, notiz: notiz || null, hausbesuch: haus, adresse: haus ? adr : null, video_room: room, link_id: link ? link.id : null, price, status: pay ? "awaiting_payment" : "confirmed" }) }))[0];
      } catch { return json({ error: "Dieser Termin ist leider nicht mehr frei." }, 409); }
      const fin: Final = { name, mail, tel, notiz, datum, zeit, dur, art, haus, adr, room, link: link ? link.id : null, price, paid: false };
      if (pay) {
        const fee = Math.round(price! * 100 * (parseFloat(Deno.env.get("PLATFORM_FEE_PERCENT") || "0") / 100));
        const back = "https://physiopro.website/app/";
        const p: Record<string, string> = {
          mode: "payment", "customer_email": mail, "success_url": back + "?paid=1#appts", "cancel_url": back + "?paid=0#appts",
          "line_items[0][quantity]": "1", "line_items[0][price_data][currency]": "eur", "line_items[0][price_data][unit_amount]": String(Math.round(price! * 100)),
          "line_items[0][price_data][product_data][name]": `${art} · ${deDate(datum)} ${zeit} Uhr · ${cfg.name}`,
          "payment_intent_data[transfer_data][destination]": cfg.stripe!, "metadata[buchung_id]": row.id,
          "expires_at": String(Math.floor(Date.now() / 1000) + 31 * 60), "locale": "auto",
        };
        if (fee > 0) p["payment_intent_data[application_fee_amount]"] = String(fee);
        try {
          const sess = await stripe("checkout/sessions", p);
          return json({ ok: true, checkout_url: sess.url });
        } catch (e) {
          await rest(`buchungen?id=eq.${row.id}`, { method: "DELETE" }).catch(() => {});
          console.error(e); return json({ error: "Zahlung konnte nicht gestartet werden." }, 502);
        }
      }
      await finalize(cfg, fin);
      return json({ ok: true, room, video_url: room ? VIDEO_BASE + room : null });
    }
    return json({ error: "Unbekannte Aktion" }, 400);
  } catch (e) {
    console.error("buchung", e);
    return json({ error: String((e as Error).message || "Serverfehler").slice(0, 120) }, 500);
  }
});
