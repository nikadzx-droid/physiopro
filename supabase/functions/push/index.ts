// Supabase Edge Function "push": Push-Benachrichtigung bei neuer Chat-Nachricht (PhysioPro)
// Secrets: VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT (z. B. mailto:deine@adresse.de)
// GET  -> liefert den öffentlichen VAPID-Schlüssel (für das Abonnieren im Browser)
// POST {message_id} -> benachrichtigt den Empfänger (nur der Absender darf das auslösen)
import webpush from "npm:web-push@3.6.7";
import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};
const json = (b: unknown, s = 200) =>
  new Response(JSON.stringify(b), { status: s, headers: { ...cors, "Content-Type": "application/json" } });

const TITLE: Record<string, string> = {
  de: "Neue Nachricht von deiner Physiotherapie",
  en: "New message from your physiotherapist",
  es: "Nuevo mensaje de tu fisioterapeuta",
  tr: "Fizyoterapistinizden yeni mesaj",
  ru: "Новое сообщение от физиотерапевта",
  pl: "Nowa wiadomość od fizjoterapeuty",
  uk: "Нове повідомлення від фізіотерапевта",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const pub = Deno.env.get("VAPID_PUBLIC_KEY") || "";
  if (req.method === "GET") return json({ publicKey: pub });
  try {
    const url = Deno.env.get("SUPABASE_URL")!;
    const anon = Deno.env.get("SUPABASE_ANON_KEY")!;
    const svc = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const auth = req.headers.get("Authorization") || "";
    const userClient = createClient(url, anon, { global: { headers: { Authorization: auth } } });
    const { data: u } = await userClient.auth.getUser();
    if (!u || !u.user) return json({ error: "nicht angemeldet" }, 401);

    const { message_id } = await req.json();
    const admin = createClient(url, svc);
    const { data: m } = await admin.from("pt_messages").select("id, link_id, from_physio, created_at").eq("id", message_id).single();
    if (!m) return json({ error: "Nachricht nicht gefunden" }, 404);
    const { data: l } = await admin.from("pt_links").select("physio_id, patient_uid, patient_name, lang, active").eq("id", m.link_id).single();
    if (!l || !l.active) return json({ ok: true, sent: 0 });
    const sender = m.from_physio ? l.physio_id : l.patient_uid;
    if (sender !== u.user.id) return json({ error: "nicht erlaubt" }, 403);
    if (Date.now() - new Date(m.created_at).getTime() > 5 * 60 * 1000) return json({ error: "zu alt" }, 400);
    const to = m.from_physio ? l.patient_uid : l.physio_id;
    if (!to || !pub) return json({ ok: true, sent: 0 });

    webpush.setVapidDetails(Deno.env.get("VAPID_SUBJECT") || "mailto:info@physiopro.website", pub, Deno.env.get("VAPID_PRIVATE_KEY")!);
    // Bewusst ohne Nachrichtentext (Datenschutz auf dem Sperrbildschirm)
    const payload = m.from_physio
      ? { title: TITLE[l.lang] || TITLE.de, body: "PhysioPro", url: "/app/#chat" }
      : { title: "Nachricht von " + l.patient_name, body: "Patienten-App", url: "/beta/?chat=" + m.link_id };

    const { data: subs } = await admin.from("push_subs").select("endpoint, sub").eq("user_id", to);
    let sent = 0;
    for (const s of subs || []) {
      try { await webpush.sendNotification(s.sub, JSON.stringify(payload), { TTL: 86400 }); sent++; }
      catch (e) {
        const code = (e as { statusCode?: number }).statusCode;
        if (code === 404 || code === 410) await admin.from("push_subs").delete().eq("endpoint", s.endpoint);
      }
    }
    return json({ ok: true, sent });
  } catch (e) {
    return json({ error: String((e as Error).message || e) }, 500);
  }
});
