// Supabase Edge Function "plattform" (Verify JWT aus): KI-Prüfung der Berufsurkunde, Stripe-Konto für Physios.
// Secrets: ANTHROPIC_API_KEY (KI-Prüfung), AI_MODEL (optional), STRIPE_SECRET_KEY (Zahlungen)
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

const PROMPT = `Du prüfst für eine Plattform für Physiotherapie, ob dieses Dokument eine deutsche Erlaubnisurkunde zum Führen der Berufsbezeichnung "Physiotherapeutin/Physiotherapeut" (oder "Krankengymnastin/Krankengymnast") ist, ausgestellt von einer zuständigen Behörde (z. B. Bezirksregierung, Landesamt, Regierungspräsidium), oder eine vergleichbare staatliche Anerkennung.
Angegebener Name der Person: "{NAME}".
Antworte NUR mit JSON in genau dieser Form:
{"ist_berufsurkunde": true/false, "dokumentart": "...", "name_auf_dokument": "...", "name_passt": true/false, "behoerde": "...", "datum": "...", "auffaelligkeiten": ["..."], "empfehlung": "freigeben" | "manuell_pruefen" | "ablehnen", "vertrauen": 0.0-1.0, "zusammenfassung": "ein Satz auf Deutsch"}
Hinweise: Eine Echtheitsgarantie ist nicht möglich; achte auf typische Merkmale (Behördenkopf, Siegel/Stempel, Unterschrift, Rechtsgrundlage MPhG), Bearbeitungsspuren, unpassende Schriftarten, fehlende Angaben. Bei Zweifeln "manuell_pruefen".`;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    const tok = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
    const ur = await fetch(SB + "/auth/v1/user", { headers: { apikey: KEY, Authorization: "Bearer " + tok } });
    const u = ur.ok ? await ur.json() : null;
    if (!u || !u.id) return json({ error: "Nicht angemeldet" }, 401);
    const body = await req.json().catch(() => ({}));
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
      const l = await stripe2("POST", "core/account_links", { account: acct, use_case: { type: "account_onboarding", account_onboarding: { configurations: ["recipient"], refresh_url: back + "?stripe=refresh", return_url: back + "?stripe=done" } } });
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
