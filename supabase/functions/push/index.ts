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

const CALL: Record<string, string> = {
  de: "📞 Deine Physiotherapeutin ruft an", en: "📞 Your physiotherapist is calling", es: "📞 Tu fisioterapeuta te está llamando",
  tr: "📞 Fizyoterapistin arıyor", ru: "📞 Вам звонит физиотерапевт", pl: "📞 Dzwoni Twój fizjoterapeuta", uk: "📞 Вам телефонує фізіотерапевт",
  fr: "📞 Ton kiné t’appelle", it: "📞 Il tuo fisioterapista ti sta chiamando", ar: "📞 معالجك الفيزيائي يتصل بك", ka: "📞 გირეკავს ფიზიოთერაპევტი",
};
const TITLE: Record<string, string> = {
  de: "Neue Nachricht von deiner Physiotherapie",
  en: "New message from your physiotherapist",
  es: "Nuevo mensaje de tu fisioterapeuta",
  tr: "Fizyoterapistinizden yeni mesaj",
  ru: "Новое сообщение от физиотерапевта",
  pl: "Nowa wiadomość od fizjoterapeuty",
  uk: "Нове повідомлення від фізіотерапевта",
  fr: "Nouveau message de ton kiné",
  it: "Nuovo messaggio dal tuo fisioterapista",
  ar: "رسالة جديدة من معالجك الفيزيائي",
  ka: "ახალი შეტყობინება ფიზიოთერაპევტისგან",
};

// Für Therapeut:innen: Nachricht von …, Videoanruf von …, Tippen zum Annehmen, Patienten-App (Sprache aus dem Konto, kv „uilang“)
const TH: Record<string, string[]> = {
  de: ["Nachricht von {n}", "📞 Videoanruf von {n}", "Tippen zum Annehmen", "Patienten-App"],
  en: ["Message from {n}", "📞 Video call from {n}", "Tap to answer", "Patient app"],
  es: ["Mensaje de {n}", "📞 Videollamada de {n}", "Toca para contestar", "App de pacientes"],
  fr: ["Message de {n}", "📞 Appel vidéo de {n}", "Touche pour répondre", "App patients"],
  it: ["Messaggio da {n}", "📞 Videochiamata da {n}", "Tocca per rispondere", "App pazienti"],
  tr: ["{n} mesaj gönderdi", "📞 {n} görüntülü arıyor", "Yanıtlamak için dokun", "Hasta uygulaması"],
  uk: ["Повідомлення від {n}", "📞 Відеодзвінок від {n}", "Торкнись, щоб відповісти", "Застосунок для пацієнтів"],
  ru: ["Сообщение от {n}", "📞 Видеозвонок от {n}", "Нажми, чтобы ответить", "Приложение для пациентов"],
  pl: ["Wiadomość od: {n}", "📞 Rozmowa wideo: {n}", "Dotknij, aby odebrać", "Aplikacja pacjenta"],
  ka: ["შეტყობინება: {n}", "📞 ვიდეოზარი: {n}", "შეეხე პასუხისთვის", "პაციენტის აპი"],
  ar: ["رسالة من {n}", "📞 مكالمة فيديو من {n}", "اضغط للرد", "تطبيق المرضى"],
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const pub = Deno.env.get("VAPID_PUBLIC_KEY") || "";
  if (req.method === "GET") return json({ publicKey: pub });
  try {
    const url = Deno.env.get("SUPABASE_URL")!;
    const svc = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
    const admin = createClient(url, svc, { auth: { persistSession: false } });
    const { data: u } = await admin.auth.getUser(token);
    if (!u || !u.user) return json({ error: "nicht angemeldet" }, 401);

    const { message_id } = await req.json();
    const { data: m } = await admin.from("pt_messages").select("id, link_id, from_physio, body, created_at").eq("id", message_id).single();
    if (!m) return json({ error: "Nachricht nicht gefunden" }, 404);
    const { data: l } = await admin.from("pt_links").select("physio_id, patient_uid, patient_name, patient_key, lang, active").eq("id", m.link_id).single();
    if (!l || !l.active) return json({ ok: true, sent: 0 });
    // Praxis: zugewiesene:r Therapeut:in dieser Patientin / dieses Patienten
    let ther: string | null = null;
    const { data: pr } = await admin.from("praxen").select("id").eq("owner", l.physio_id).maybeSingle();
    if (pr) {
      const { data: it } = await admin.from("praxis_items").select("therapeut_id").eq("praxis_id", pr.id).eq("kind", "patient").eq("patient_key", l.patient_key).eq("deleted", false).not("therapeut_id", "is", null).maybeSingle();
      if (it && it.therapeut_id) {
        const { data: mem } = await admin.from("praxis_mitglieder").select("status").eq("praxis_id", pr.id).eq("user_id", it.therapeut_id).maybeSingle();
        if (mem && mem.status === "aktiv") ther = it.therapeut_id;
      }
    }
    const okSender = m.from_physio ? (u.user.id === l.physio_id || u.user.id === ther) : u.user.id === l.patient_uid;
    if (!okSender) return json({ error: "nicht erlaubt" }, 403);
    if (Date.now() - new Date(m.created_at).getTime() > 5 * 60 * 1000) return json({ error: "zu alt" }, 400);
    // Nachricht von Patient:in → Praxisleitung und zugewiesene:r Therapeut:in
    const targets = (m.from_physio ? [l.patient_uid] : [l.physio_id, ther]).filter((x): x is string => !!x);
    if (!targets.length || !pub) return json({ ok: true, sent: 0 });

    webpush.setVapidDetails(Deno.env.get("VAPID_SUBJECT") || "mailto:info@physiopro.website", pub, Deno.env.get("VAPID_PRIVATE_KEY")!);
    // Bewusst ohne Nachrichtentext (Datenschutz auf dem Sperrbildschirm)
    const vurl = (String(m.body || "").match(/https:\/\/meet\.ffmuc\.net\/[A-Za-z0-9-]+/) || [""])[0];
    let tl = "de";
    if (!m.from_physio) { const { data: kv } = await admin.from("kv").select("value").eq("user_id", l.physio_id).eq("key", "uilang").maybeSingle(); tl = String((kv && kv.value) || "de").slice(0, 2); }
    const P = (TH[tl] || TH.de).map((x) => x.replace("{n}", l.patient_name));
    const isCall = String(m.body || "").startsWith("📹") && !!vurl;
    const payload = isCall
      ? (m.from_physio
        ? { title: CALL[l.lang] || CALL.de, body: "Videoanruf · PhysioPro", url: vurl, call: true }
        : { title: P[1], body: P[2], url: vurl, call: true })
      : m.from_physio
        ? { title: TITLE[l.lang] || TITLE.de, body: "PhysioPro", url: "/app/#chat" }
        : { title: P[0], body: P[3], url: "/?chat=" + m.link_id };

    // Zahl ungelesener Nachrichten → roter Zähler auf dem App-Symbol des Patienten
    if (m.from_physio && !isCall) {
      const { count } = await admin.from("pt_messages").select("id", { count: "exact", head: true }).eq("link_id", m.link_id).eq("from_physio", true).is("read_at", null);
      if (count) (payload as Record<string, unknown>).unread = count;
    }
    const { data: subs } = await admin.from("push_subs").select("endpoint, sub").in("user_id", targets);
    let sent = 0;
    for (const s of subs || []) {
      try { await webpush.sendNotification(s.sub, JSON.stringify(payload), { TTL: isCall ? 120 : 86400, urgency: isCall ? "high" : "normal" }); sent++; }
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
