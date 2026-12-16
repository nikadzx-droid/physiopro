// Supabase Edge Function "plattform" (Verify JWT aus): KI-Prüfung der Berufsurkunde, Stripe-Konto für Physios.
// Secrets: ANTHROPIC_API_KEY (KI-Prüfung, Befund-Vorschlag + Übersetzen), AI_MODEL / AI_MODEL_TRANSLATE (optional), STRIPE_SECRET_KEY (Zahlungen)
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const json = (b: unknown, s = 200) =>
  new Response(JSON.stringify(b), { status: s, headers: { ...cors, "Content-Type": "application/json" } });
const SB = Deno.env.get("SUPABASE_URL")!, KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const H = { apikey: KEY, Authorization: "Bearer " + KEY, "Content-Type": "application/json" };
async function rest(path: string, init: RequestInit = {}) {
  const r = await fetch(SB + "/rest/v1/" + path, { ...init, headers: { ...H, ...(init.headers || {}) } });
  const t = await r.text();
  if (!r.ok) throw new Error("DB " + r.status + ": " + t.slice(0, 200));
  return t ? JSON.parse(t) : null;
}
async function stripe(method: string, path: string, params?: Record<string, string>) {
  const r = await fetch("https://api.stripe.com/v1/" + path, {
    method, headers: { Authorization: "Bearer " + Deno.env.get("STRIPE_SECRET_KEY"), "Content-Type": "application/x-www-form-urlencoded" },
    body: params ? new URLSearchParams(params) : undefined,
  });
  const j = await r.json();
  if (!r.ok) throw new Error("Stripe: " + (j.error && j.error.message || r.status));
  return j;
}
// Stripe Accounts v2 (JSON + Stripe-Version)
async function stripe2(method: string, path: string, body?: unknown) {
  const r = await fetch("https://api.stripe.com/v2/" + path, {
    method, headers: { Authorization: "Bearer " + Deno.env.get("STRIPE_SECRET_KEY"), "Stripe-Version": Deno.env.get("STRIPE_V2_VERSION") || "2026-11-18.endive", "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const j = await r.json();
  if (!r.ok) throw new Error("Stripe: " + (j.error && j.error.message || r.status));
  return j;
}
function b64(buf: ArrayBuffer) { let s = ""; const a = new Uint8Array(buf); for (let i = 0; i < a.length; i += 0x8000) s += String.fromCharCode(...a.subarray(i, i + 0x8000)); return btoa(s); }


// ── Übersetzen (Oberfläche + Inhalte wie Übungen und Nachrichten) ──
const LANGS: Record<string, string> = { de: "German", en: "English", es: "Spanish (Spain)", tr: "Turkish", uk: "Ukrainian", ru: "Russian", pl: "Polish" };
async function sha(s: string) { const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)); return Array.from(new Uint8Array(d)).map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, 40); }
async function uiBundle(lang: string) {
  if (!LANGS[lang] || lang === "de") return { ok: true, map: {} };
  const map: Record<string, string> = {};
  for (let off = 0; off < 20000; off += 1000) {
    const rows = await rest(`tr_cache?select=src,dst&lang=eq.${lang}&kind=eq.ui&order=h&limit=1000&offset=${off}`);
    (rows || []).forEach((r: { src: string; dst: string }) => { map[r.src] = r.dst; });
    if (!rows || rows.length < 1000) break;
  }
  return { ok: true, map };
}
async function aiTranslate(texts: string[], lang: string, kind: string): Promise<string[]> {
  const key = Deno.env.get("ANTHROPIC_API_KEY"); if (!key) throw new Error("ANTHROPIC_API_KEY fehlt");
  const sys = kind === "ui"
    ? `You translate the user interface of "PhysioPro", a German app for physiotherapists (calendar, patients, invoices, exercises, chat). Translate each German UI string into ${LANGS[lang]}. Keep it as short and natural as a native app would. Use the informal "you" form where the language has one. Keep unchanged: placeholders like {0} {NAME} {PHYSIO} {PATIENT} {DATUM}, emojis, symbols, arrows, numbers, line breaks, leading/trailing punctuation, brand and product names (PhysioPro, Lexware, Stripe, ELSTER, Jitsi, Google, Doctolib), and German legal/insurance terms only when there is no common equivalent (you may add the translation in brackets, e.g. "GKV" stays "GKV"). If a string is not German or cannot be translated (codes, names), return it unchanged.`
    : `You translate texts written in a physiotherapy context (exercise names and instructions, therapist notes, chat messages) into ${LANGS[lang]}. The source language may be anything. Translate faithfully and clearly, medically accurate, natural and friendly. Keep numbers, units, emojis, line breaks, lists and formatting. If a text is already in ${LANGS[lang]}, return it unchanged.`;
  const r = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json" },
    body: JSON.stringify({
      model: Deno.env.get("AI_MODEL_TRANSLATE") || "claude-haiku-5-5", max_tokens: 16000, system: sys,
      messages: [{ role: "user", content: "Translate every item of this JSON array. Answer ONLY with a JSON array of strings with exactly " + texts.length + " items in the same order.\n\n" + JSON.stringify(texts) }],
    }),
  });
  const j = await r.json();
  if (!r.ok) throw new Error("KI: " + (j.error && j.error.message || r.status));
  const out = String((j.content || []).map((c: { text?: string }) => c.text || "").join(""));
  const arr = JSON.parse(out.slice(out.indexOf("["), out.lastIndexOf("]") + 1));
  if (!Array.isArray(arr) || arr.length !== texts.length) throw new Error("KI: falsche Anzahl");
  return arr.map((x: unknown, i: number) => (typeof x === "string" && x.trim() ? x : texts[i]));
}
async function translate(body: { texts?: unknown; lang?: string; kind?: string }) {
  const lang = String(body.lang || ""), kind = body.kind === "ui" ? "ui" : "content";
  if (!LANGS[lang]) return { error: "Sprache?" };
  const texts = (Array.isArray(body.texts) ? body.texts : []).map((x) => String(x == null ? "" : x)).slice(0, 300);
  if (texts.reduce((n, x) => n + x.length, 0) > 80000) return { error: "Zu viel Text" };
  const out: string[] = texts.slice();
  if (kind === "ui" && lang === "de") return { ok: true, texts: out };
  const hs = await Promise.all(texts.map((x) => sha(kind + "|" + x)));
  const have: Record<string, string> = {};
  const uniq = [...new Set(hs)];
  for (let i = 0; i < uniq.length; i += 60) {
    const rows = await rest(`tr_cache?select=h,dst&lang=eq.${lang}&kind=eq.${kind}&h=in.(${uniq.slice(i, i + 60).join(",")})`);
    (rows || []).forEach((r: { h: string; dst: string }) => { have[r.h] = r.dst; });
  }
  const miss: number[] = [];
  const seen = new Set<string>();
  texts.forEach((x, i) => { if (!x.trim() || x.length > 4000) return; if (have[hs[i]] != null) out[i] = have[hs[i]]; else if (!seen.has(hs[i])) { seen.add(hs[i]); miss.push(i); } });
  const per = kind === "ui" ? 60 : 20;
  for (let i = 0; i < miss.length; i += per) {
    const part = miss.slice(i, i + per);
    const tr = await aiTranslate(part.map((k) => texts[k]), lang, kind);
    const rows = part.map((k, n) => ({ lang, kind, h: hs[k], src: texts[k], dst: tr[n] }));
    part.forEach((k, n) => { have[hs[k]] = tr[n]; });
    await rest("tr_cache?on_conflict=lang,kind,h", { method: "POST", headers: { Prefer: "resolution=merge-duplicates,return=minimal" }, body: JSON.stringify(rows) });
  }
  texts.forEach((x, i) => { if (have[hs[i]] != null) out[i] = have[hs[i]]; });
  return { ok: true, texts: out };
}

const PROMPT = `Du prüfst für eine Plattform für Physiotherapie, ob dieses Dokument eine deutsche Erlaubnisurkunde zum Führen der Berufsbezeichnung "Physiotherapeutin/Physiotherapeut" (oder "Krankengymnastin/Krankengymnast") ist, ausgestellt von einer zuständigen Behörde (z. B. Bezirksregierung, Landesamt, Regierungspräsidium), oder eine vergleichbare staatliche Anerkennung.
Angegebener Name der Person: "{NAME}".
Antworte NUR mit JSON in genau dieser Form:
{"ist_berufsurkunde": true/false, "dokumentart": "...", "name_auf_dokument": "...", "name_passt": true/false, "behoerde": "...", "datum": "...", "auffaelligkeiten": ["..."], "empfehlung": "freigeben" | "manuell_pruefen" | "ablehnen", "vertrauen": 0.0-1.0, "zusammenfassung": "ein Satz auf Deutsch"}
Hinweise: Eine Echtheitsgarantie ist nicht möglich; achte auf typische Merkmale (Behördenkopf, Siegel/Stempel, Unterschrift, Rechtsgrundlage MPhG), Bearbeitungsspuren, unpassende Schriftarten, fehlende Angaben. Bei Zweifeln "manuell_pruefen".`;

// ── KI-Vorschlag aus Befund und Bildgebung (nur Pro/Praxis; Vorschlag für die Physio, keine Diagnose) ──
const BEFUND_PROMPT = `Du unterstützt eine Physiotherapeutin in Deutschland. Du bekommst Fotos eines radiologischen Befundberichts und/oder von Aufnahmen ({ART}) sowie die Übungsbibliothek der Physio.
Regeln:
- Stütze dich in erster Linie auf den SCHRIFTLICHEN Befund. Aus Fotos von Aufnahmen selbst ziehst du keine eigenen Diagnosen; beschreibe höchstens, ob sie lesbar sind.
- Ist kein lesbarer Befundtext dabei, sag das klar in "zusammenfassung" und gib bei "ziele", "massnahmen" und "uebungen" leere Listen zurück.
- Erfinde nichts. Unklares als unklar benennen.
- Warnzeichen (Red Flags), die vor Physiotherapie ärztlich abgeklärt werden müssen, immer auflisten – passend zur Körperregion.
- Übungen NUR aus der Bibliothek wählen, exakt mit dem Namen aus der Liste, höchstens 5.
- Kurz, klar, auf Deutsch. Du ersetzt keine ärztliche Diagnose.
Zusatzinfo der Physio (kann leer sein): {INFO}
Übungsbibliothek: {LIB}
Antworte NUR mit JSON:
{"befund_lesbar": true|false, "region": "z. B. LWS", "zusammenfassung": "2–4 Sätze in einfachen Worten, nur was im Befund steht", "befund_zitat": "die wichtigsten Befundaussagen wörtlich, kurz", "warnzeichen": ["Frage an die Patientin …"], "auffaellig_im_befund": ["Befundaussagen, die vor Therapie ärztlich geklärt werden sollten"], "ziele": ["…"], "massnahmen": ["…"], "uebungen": [{"name": "exakt aus Bibliothek", "dosierung": "z. B. 3 × 10", "warum": "kurz"}], "hinweis": "Grenzen dieser Auswertung in einem Satz"}`;
async function befund(uid: string, b: { images?: unknown; art?: string; info?: string; lib?: unknown }) {
  const key = Deno.env.get("ANTHROPIC_API_KEY"); if (!key) return { ok: false, error: "KI ist noch nicht eingerichtet (ANTHROPIC_API_KEY fehlt)." };
  const plan = await rest("rpc/plan_for", { method: "POST", body: JSON.stringify({ uid }) });
  if (!plan || (plan.plan !== "pro" && plan.plan !== "praxis")) return { ok: false, error: "Die KI-Auswertung gibt es ab dem Pro-Plan." };
  const imgs = (Array.isArray(b.images) ? b.images : []).slice(0, 6).map((x) => String(x || ""));
  if (!imgs.length) return { ok: false, error: "Bitte mindestens ein Foto hinzufügen." };
  const parts: unknown[] = [];
  for (const d of imgs) {
    const m = d.match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/);
    if (!m) return { ok: false, error: "Ein Bild hat ein unbekanntes Format." };
    if (m[2].length > 7_000_000) return { ok: false, error: "Ein Bild ist zu groß." };
    parts.push({ type: "image", source: { type: "base64", media_type: m[1], data: m[2] } });
  }
  const ART: Record<string, string> = { mrt: "MRT", roentgen: "Röntgen", ct: "CT", us: "Ultraschall", befund: "Befundbericht" };
  const lib = (Array.isArray(b.lib) ? b.lib : []).slice(0, 300).map((x) => {
    const o = (x && typeof x === "object" ? x : { name: x }) as Record<string, unknown>;
    return { name: String(o.name || "").slice(0, 80), kategorie: String(o.cat || "").slice(0, 40), kontra: String(o.kontra || "").slice(0, 80) };
  }).filter((x) => x.name);
  const text = BEFUND_PROMPT.replace("{ART}", ART[String(b.art)] || "Bildgebung")
    .replace("{INFO}", String(b.info || "").slice(0, 600).replace(/[{}]/g, ""))
    .replace("{LIB}", JSON.stringify(lib));
  const r = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json" },
    body: JSON.stringify({ model: Deno.env.get("AI_MODEL") || "claude-sonnet-5-5", max_tokens: 3000, messages: [{ role: "user", content: [...parts, { type: "text", text }] }] }),
  });
  const j = await r.json();
  if (!r.ok) return { ok: false, error: "KI: " + (j.error && j.error.message || r.status) };
  const out = (j.content || []).map((c: { text?: string }) => c.text || "").join("").replace(/```(?:json)?/gi, "");
  let res: Record<string, unknown> | null = null;
  try { res = JSON.parse(out.slice(out.indexOf("{"), out.lastIndexOf("}") + 1)); } catch { res = null; }
  if (!res) return { ok: false, error: "Die Antwort der KI konnte nicht gelesen werden. Bitte erneut versuchen." };
  const names = new Set(lib.map((x) => x.name));
  res.uebungen = (Array.isArray(res.uebungen) ? res.uebungen : []).filter((x: { name?: string }) => x && names.has(String(x.name))).slice(0, 5);
  return { ok: true, result: res };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    const tok = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
    const body0 = await req.clone().json().catch(() => ({}));
    // Übersetzungen der Oberfläche: öffentlich (nur UI-Texte, keine persönlichen Daten)
    if (body0.action === "ui_bundle") return json(await uiBundle(String(body0.lang || "")));
    const ur = await fetch(SB + "/auth/v1/user", { headers: { apikey: KEY, Authorization: "Bearer " + tok } });
    const u = ur.ok ? await ur.json() : null;
    if (!u || !u.id) return json({ error: "Nicht angemeldet" }, 401);
    const body = await req.json().catch(() => ({}));
    if (body.action === "translate") {
      // Oberflächen-Texte landen im öffentlichen Paket: nur Admins dürfen sie erzeugen
      if (body.kind === "ui") { const adm = await rest(`app_admins?select=user_id&user_id=eq.${u.id}`); if (!adm || !adm[0]) return json({ error: "Nur für Admins" }, 403); }
      return json(await translate(body));
    }
    if (body.action === "befund") return json(await befund(u.id, body));
    let t = (await rest(`therapists?select=*&id=eq.${u.id}`) || [])[0];
    // Admin darf die KI-Prüfung für andere Physios starten
    if (body.action === "verify_diploma" && body.therapist_id && body.therapist_id !== u.id) {
      const adm = await rest(`app_admins?select=user_id&user_id=eq.${u.id}`);
      if (!adm || !adm[0]) return json({ error: "Nur für Admins" }, 403);
      t = (await rest(`therapists?select=*&id=eq.${encodeURIComponent(body.therapist_id)}`) || [])[0];
    }
    if (!t) return json({ error: "Kein Profil" }, 404);

    if (body.action === "verify_diploma") {
      const key = Deno.env.get("ANTHROPIC_API_KEY");
      if (!key) return json({ ok: false, error: "KI-Prüfung ist noch nicht eingerichtet (ANTHROPIC_API_KEY fehlt)." });
      if (!t.diploma_path) return json({ error: "Keine Urkunde hochgeladen" }, 400);
      const f = await fetch(SB + "/storage/v1/object/diplomas/" + t.diploma_path, { headers: { apikey: KEY, Authorization: "Bearer " + KEY } });
      if (!f.ok) return json({ error: "Urkunde nicht gefunden" }, 404);
      const buf = await f.arrayBuffer();
      if (buf.byteLength > 8 * 1024 * 1024) return json({ error: "Datei zu groß (max. 8 MB)" }, 400);
      const ext = t.diploma_path.split(".").pop().toLowerCase();
      const media = ext === "pdf" ? "application/pdf" : ext === "png" ? "image/png" : ext === "webp" ? "image/webp" : "image/jpeg";
      const part = media === "application/pdf"
        ? { type: "document", source: { type: "base64", media_type: media, data: b64(buf) } }
        : { type: "image", source: { type: "base64", media_type: media, data: b64(buf) } };
      const r = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json" },
        body: JSON.stringify({ model: Deno.env.get("AI_MODEL") || "claude-sonnet-5-5", max_tokens: 2000, messages: [{ role: "user", content: [part, { type: "text", text: PROMPT.replace("{NAME}", String(t.name).replace(/"/g, "")) }] }] }),
      });
      const j = await r.json();
      if (!r.ok) return json({ ok: false, error: "KI: " + (j.error && j.error.message || r.status) });
      const text = (j.content || []).map((c: { text?: string }) => c.text || "").join("");
      let res: Record<string, unknown>;
      const clean = text.replace(/```(?:json)?/gi, "").trim();
      const tryParse = (x: string) => { try { return JSON.parse(x); } catch { return null; } };
      res = tryParse(clean) || tryParse(clean.slice(clean.indexOf("{"), clean.lastIndexOf("}") + 1));
      if (!res) {
        // Fallback: ersten vollständigen JSON-Block suchen
        let depth = 0, start = -1, inStr = false, esc = false;
        for (let i = 0; i < clean.length && !res; i++) {
          const ch = clean[i];
          if (inStr) { if (esc) esc = false; else if (ch === "\\") esc = true; else if (ch === '"') inStr = false; continue; }
          if (ch === '"') inStr = true; else if (ch === "{") { if (depth++ === 0) start = i; } else if (ch === "}" && --depth === 0 && start >= 0) res = tryParse(clean.slice(start, i + 1));
        }
      }
      if (!res) res = { empfehlung: "manuell_pruefen", zusammenfassung: "Antwort der KI konnte nicht gelesen werden: " + clean.slice(0, 300) };
      res.geprueft_am = new Date().toISOString();
      await rest(`therapists?id=eq.${t.id}`, { method: "PATCH", body: JSON.stringify({ ai_check: res }) });
      return json({ ok: true, result: res });
    }

    if (body.action === "stripe_onboard") {
      if (!Deno.env.get("STRIPE_SECRET_KEY")) return json({ ok: false, error: "Online-Zahlung ist noch nicht eingerichtet (STRIPE_SECRET_KEY fehlt)." });
      let acct = t.stripe_account;
      if (!acct) {
        const a = await stripe2("POST", "core/accounts", {
          contact_email: t.email || u.email, display_name: t.name, dashboard: "express",
          identity: { country: "de", entity_type: "individual" },
          configuration: { recipient: { capabilities: { stripe_balance: { stripe_transfers: { requested: true } } } } },
          defaults: { currency: "eur", locales: ["de-DE"], responsibilities: { fees_collector: "application", losses_collector: "application" } },
        });
        acct = a.id;
        await rest(`therapists?id=eq.${u.id}`, { method: "PATCH", body: JSON.stringify({ stripe_account: acct }) });
      }
      const back = body.return_url && /^https:\/\/physiopro\.website\//.test(body.return_url) ? body.return_url : "https://physiopro.website/";
      const l = await stripe2("POST", "core/account_links", { account: acct, use_case: { type: "account_onboarding", account_onboarding: { refresh_url: back + "?stripe=refresh", return_url: back + "?stripe=done" } } });
      return json({ ok: true, url: l.url });
    }

    if (body.action === "stripe_status") {
      if (!t.stripe_account || !Deno.env.get("STRIPE_SECRET_KEY")) return json({ ok: true, ready: false, connected: false });
      const a = await stripe2("GET", "core/accounts/" + t.stripe_account + "?include=configuration.recipient&include=requirements");
      const cap = a && a.configuration && a.configuration.recipient && a.configuration.recipient.capabilities && a.configuration.recipient.capabilities.stripe_balance && a.configuration.recipient.capabilities.stripe_balance.stripe_transfers;
      const ready = !!(cap && cap.status === "active");
      if (ready !== t.stripe_ready) await rest(`therapists?id=eq.${u.id}`, { method: "PATCH", body: JSON.stringify({ stripe_ready: ready }) });
      return json({ ok: true, ready, connected: true, status: cap ? cap.status : null });
    }
    return json({ error: "Unbekannte Aktion" }, 400);
  } catch (e) {
    console.error("plattform", e);
    return json({ error: String((e as Error).message || e).slice(0, 160) }, 500);
  }
});
