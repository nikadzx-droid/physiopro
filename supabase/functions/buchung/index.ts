// Online-Buchung (verify_jwt = false): öffentliche Seite /termin/ und PhysioPro-App (/app/), für jede freigegebene Physio.
// Aktionen: "slots", "book". Außerdem Stripe-Webhook (Header "stripe-signature").
// Secrets: GOOGLE_* (wie bisher) – Benachrichtigungen nur per E-Mail (Resend), keine SMS mehr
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
type Service = { name: string; min: number; price?: number; online?: boolean; cur?: string; land?: string; tz?: string };
// Zeitzone der Praxis steht bei den Leistungen; ohne Angabe Deutschland
function tzOf(s: Service[]) { const z = s.find((x) => x && x.tz); try { new Intl.DateTimeFormat("en", { timeZone: z!.tz }); return z!.tz!; } catch { return "Europe/Berlin"; } }
// Ortszeit der Praxis → UTC für die Kalenderdatei
function utcStamp(d: string, t: string, tz: string, add = 0) {
  const w = Date.parse(d + "T" + t.slice(0, 5) + ":00Z"); let u = w;
  for (let i = 0; i < 2; i++) u = w - (Date.parse(new Date(u).toLocaleString("sv-SE", { timeZone: tz }).replace(" ", "T") + "Z") - u);
  return new Date(u + add * 60000).toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
}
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
const berlinNow = (tz = "Europe/Berlin") => {
  const p = new Date().toLocaleString("sv-SE", { timeZone: tz });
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
type Cfg = { uid: string; name: string; hours: Ranges; services: Service[]; stripe: string | null; ready: boolean; isOwner: boolean; addr: string; tz: string };
async function config(uid: string): Promise<Cfg> {
  const own = uid === await owner();
  const t = (await rest(`therapists?select=name,status,hours,services,stripe_account,stripe_ready,street,zip,city&id=eq.${uid}`) || [])[0];
  if (!t && !own) throw new Error("Physio nicht gefunden");
  if (t && t.status !== "approved" && !own) throw new Error("Physio nicht freigegeben");
  const hours: Ranges = t && t.hours && Object.keys(t.hours).length ? t.hours : DEF_HOURS;
  const services: Service[] = t && Array.isArray(t.services) && t.services.length ? t.services : DEF_SERVICES;
  const addr = t && t.street ? `${t.street}, ${t.zip || ""} ${t.city || ""}`.trim() : "Physiostudio, Theaterplatz 4, 47798 Krefeld";
  return { uid, name: (t && t.name) || "PhysioNika", hours, services, stripe: t ? t.stripe_account : null, ready: !!(t && t.stripe_ready), isOwner: own, addr, tz: tzOf(services) };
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
  const now = berlinNow(cfg.tz), out: Record<string, string[]> = {};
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


// ── E-Mails in der Sprache, die der Patient in der App eingestellt hat ──
type MT = Record<string, string>;
const ML: Record<string, MT> = {
  de: { loc: "de-DE", hi: "Guten Tag {n},", hi0: "Guten Tag,", new1: "hiermit bestätigen wir Ihren Termin:", newN: "hiermit bestätigen wir Ihre Termine:", chg: "Ihr Termin wurde geändert. Der neue Termin:", can1: "Ihr folgender Termin wurde abgesagt:", canN: "Ihre folgenden Termine wurden abgesagt:",
    sNew: "Ihr Termin am {d} um {t}", sNewN: "Ihre {c} Termine", sChg: "Geändert: Ihr Termin ist jetzt am {d} um {t}", sCan: "Abgesagt: Ihr Termin am {d} um {t}", sCanN: "Abgesagt: {c} Termine", hNew: "Terminbestätigung", hNewN: "Ihre Termine", hChg: "Termin geändert", hCan: "Termin abgesagt",
    clock: "{t} Uhr", min: "Min.", home: "Hausbesuch", video: "Online per Video", att: "Im Anhang finden Sie den Termin für Ihren Kalender. Wenn Sie nicht kommen können, sagen Sie bitte mindestens 24 Stunden vorher ab.", again: "Für einen neuen Termin melden Sie sich gern.", bye: "Viele Grüße", tel: "Tel.", sent: "Gesendet mit PhysioPro", reply: "Antworten gehen an",
    date: "Datum", time: "Uhrzeit", what: "Behandlung", where: "Ort", join: "Zum Videoanruf", joinS: "Der Link funktioniert im Browser, ohne Anmeldung. Bitte Kamera und Mikrofon erlauben.", app: "Sie finden den Termin auch in Ihrer PhysioPro-App.", open: "App öffnen" },
  en: { loc: "en-GB", hi: "Hello {n},", hi0: "Hello,", new1: "we confirm your appointment:", newN: "we confirm your appointments:", chg: "Your appointment has been changed. The new appointment:", can1: "Your following appointment has been cancelled:", canN: "Your following appointments have been cancelled:",
    sNew: "Your appointment on {d} at {t}", sNewN: "Your {c} appointments", sChg: "Changed: your appointment is now on {d} at {t}", sCan: "Cancelled: your appointment on {d} at {t}", sCanN: "Cancelled: {c} appointments", hNew: "Appointment confirmation", hNewN: "Your appointments", hChg: "Appointment changed", hCan: "Appointment cancelled",
    clock: "{t}", min: "min", home: "Home visit", video: "Online by video", att: "The appointment for your calendar is attached. If you cannot come, please cancel at least 24 hours in advance.", again: "Please contact us for a new appointment.", bye: "Kind regards", tel: "Phone", sent: "Sent with PhysioPro", reply: "Replies go to",
    date: "Date", time: "Time", what: "Treatment", where: "Place", join: "Join the video call", joinS: "The link works in your browser without signing in. Please allow camera and microphone.", app: "You will also find the appointment in your PhysioPro app.", open: "Open the app" },
  es: { loc: "es-ES", hi: "Hola, {n}:", hi0: "Hola:", new1: "le confirmamos su cita:", newN: "le confirmamos sus citas:", chg: "Su cita ha cambiado. La nueva cita:", can1: "La siguiente cita se ha cancelado:", canN: "Las siguientes citas se han cancelado:",
    sNew: "Su cita: {d}, {t}", sNewN: "Sus {c} citas", sChg: "Cambio: su cita es ahora el {d}, {t}", sCan: "Cancelada: su cita del {d}, {t}", sCanN: "Canceladas: {c} citas", hNew: "Confirmación de cita", hNewN: "Sus citas", hChg: "Cita modificada", hCan: "Cita cancelada",
    clock: "{t} h", min: "min", home: "Visita a domicilio", video: "Online por vídeo", att: "Adjuntamos la cita para su calendario. Si no puede venir, cancele por favor con al menos 24 horas de antelación.", again: "Para una nueva cita, póngase en contacto con nosotros.", bye: "Un saludo", tel: "Tel.", sent: "Enviado con PhysioPro", reply: "Las respuestas llegan a",
    date: "Fecha", time: "Hora", what: "Tratamiento", where: "Lugar", join: "Entrar en la videollamada", joinS: "El enlace funciona en el navegador sin iniciar sesión. Permita el uso de la cámara y el micrófono.", app: "También verá la cita en su app PhysioPro.", open: "Abrir la app" },
  tr: { loc: "tr-TR", hi: "Merhaba {n},", hi0: "Merhaba,", new1: "randevunuzu onaylıyoruz:", newN: "randevularınızı onaylıyoruz:", chg: "Randevunuz değişti. Yeni randevu:", can1: "Aşağıdaki randevunuz iptal edildi:", canN: "Aşağıdaki randevularınız iptal edildi:",
    sNew: "Randevunuz: {d}, {t}", sNewN: "{c} randevunuz", sChg: "Değişti: yeni randevunuz {d}, {t}", sCan: "İptal edildi: {d}, {t} randevunuz", sCanN: "İptal edildi: {c} randevu", hNew: "Randevu onayı", hNewN: "Randevularınız", hChg: "Randevu değişti", hCan: "Randevu iptal edildi",
    clock: "{t}", min: "dk", home: "Ev ziyareti", video: "Görüntülü (online)", att: "Takviminiz için randevu ektedir. Gelemeyecekseniz lütfen en az 24 saat önce iptal edin.", again: "Yeni bir randevu için bize ulaşabilirsiniz.", bye: "Saygılarımızla", tel: "Tel.", sent: "PhysioPro ile gönderildi", reply: "Yanıtlar şu adrese gider:",
    date: "Tarih", time: "Saat", what: "Tedavi", where: "Yer", join: "Görüntülü görüşmeye katıl", joinS: "Bağlantı tarayıcıda, oturum açmadan çalışır. Lütfen kamera ve mikrofona izin verin.", app: "Randevuyu PhysioPro uygulamanızda da bulabilirsiniz.", open: "Uygulamayı aç" },
  uk: { loc: "uk-UA", hi: "Вітаємо, {n}!", hi0: "Вітаємо!", new1: "Підтверджуємо ваш запис:", newN: "Підтверджуємо ваші записи:", chg: "Ваш запис змінено. Новий час:", can1: "Цей запис скасовано:", canN: "Ці записи скасовано:",
    sNew: "Ваш запис: {d}, {t}", sNewN: "Ваші записи: {c}", sChg: "Зміна: ваш запис тепер {d}, {t}", sCan: "Скасовано: ваш запис {d}, {t}", sCanN: "Скасовано записів: {c}", hNew: "Підтвердження запису", hNewN: "Ваші записи", hChg: "Запис змінено", hCan: "Запис скасовано",
    clock: "{t}", min: "хв", home: "Виїзд додому", video: "Онлайн-відео", att: "У вкладенні – запис для вашого календаря. Якщо не зможете прийти, скасуйте, будь ласка, щонайменше за 24 години.", again: "Щоб записатися знову, зв’яжіться з нами.", bye: "З повагою", tel: "Тел.", sent: "Надіслано через PhysioPro", reply: "Відповіді надходять на",
    date: "Дата", time: "Час", what: "Лікування", where: "Місце", join: "Приєднатися до відеодзвінка", joinS: "Посилання працює в браузері без входу. Дозвольте доступ до камери й мікрофона.", app: "Запис також є у вашому застосунку PhysioPro.", open: "Відкрити застосунок" },
  ru: { loc: "ru-RU", hi: "Здравствуйте, {n}!", hi0: "Здравствуйте!", new1: "Подтверждаем вашу запись:", newN: "Подтверждаем ваши записи:", chg: "Ваша запись изменена. Новое время:", can1: "Следующая запись отменена:", canN: "Следующие записи отменены:",
    sNew: "Ваша запись: {d}, {t}", sNewN: "Ваши записи: {c}", sChg: "Изменение: ваша запись теперь {d}, {t}", sCan: "Отменено: ваша запись {d}, {t}", sCanN: "Отменено записей: {c}", hNew: "Подтверждение записи", hNewN: "Ваши записи", hChg: "Запись изменена", hCan: "Запись отменена",
    clock: "{t}", min: "мин", home: "Выезд на дом", video: "Онлайн по видео", att: "Во вложении – запись для вашего календаря. Если не сможете прийти, отмените, пожалуйста, не позднее чем за 24 часа.", again: "Чтобы записаться снова, свяжитесь с нами.", bye: "С уважением", tel: "Тел.", sent: "Отправлено через PhysioPro", reply: "Ответы приходят на",
    date: "Дата", time: "Время", what: "Лечение", where: "Место", join: "Перейти к видеозвонку", joinS: "Ссылка работает в браузере без входа. Разрешите доступ к камере и микрофону.", app: "Запись также есть в вашем приложении PhysioPro.", open: "Открыть приложение" },
  pl: { loc: "pl-PL", hi: "Dzień dobry, {n},", hi0: "Dzień dobry,", new1: "potwierdzamy Państwa wizytę:", newN: "potwierdzamy Państwa wizyty:", chg: "Wizyta została zmieniona. Nowy termin:", can1: "Następująca wizyta została odwołana:", canN: "Następujące wizyty zostały odwołane:",
    sNew: "Wizyta: {d}, {t}", sNewN: "Wizyty: {c}", sChg: "Zmiana: wizyta jest teraz {d}, {t}", sCan: "Odwołano wizytę: {d}, {t}", sCanN: "Odwołano wizyty: {c}", hNew: "Potwierdzenie wizyty", hNewN: "Państwa wizyty", hChg: "Wizyta zmieniona", hCan: "Wizyta odwołana",
    clock: "{t}", min: "min", home: "Wizyta domowa", video: "Online (wideo)", att: "W załączniku jest wizyta do kalendarza. Jeśli nie mogą Państwo przyjść, prosimy o odwołanie co najmniej 24 godziny wcześniej.", again: "W sprawie nowej wizyty prosimy o kontakt.", bye: "Z pozdrowieniami", tel: "Tel.", sent: "Wysłano przez PhysioPro", reply: "Odpowiedzi trafiają na",
    date: "Data", time: "Godzina", what: "Zabieg", where: "Miejsce", join: "Dołącz do rozmowy wideo", joinS: "Link działa w przeglądarce bez logowania. Proszę zezwolić na kamerę i mikrofon.", app: "Wizytę znajdą Państwo także w aplikacji PhysioPro.", open: "Otwórz aplikację" },
  ka: { loc: "ka-GE", hi: "გამარჯობა, {n},", hi0: "გამარჯობა,", new1: "გიდასტურებთ ვიზიტს:", newN: "გიდასტურებთ ვიზიტებს:", chg: "თქვენი ვიზიტი შეიცვალა. ახალი დრო:", can1: "შემდეგი ვიზიტი გაუქმდა:", canN: "შემდეგი ვიზიტები გაუქმდა:",
    sNew: "თქვენი ვიზიტი: {d}, {t}", sNewN: "თქვენი ვიზიტები: {c}", sChg: "ცვლილება: თქვენი ვიზიტი ახლა არის {d}, {t}", sCan: "გაუქმდა ვიზიტი: {d}, {t}", sCanN: "გაუქმდა ვიზიტები: {c}", hNew: "ვიზიტის დადასტურება", hNewN: "თქვენი ვიზიტები", hChg: "ვიზიტი შეიცვალა", hCan: "ვიზიტი გაუქმდა",
    clock: "{t}", min: "წთ", home: "ვიზიტი სახლში", video: "ონლაინ ვიდეოთი", att: "დანართში არის ვიზიტი თქვენი კალენდრისთვის. თუ მოსვლას ვერ შეძლებთ, გთხოვთ გააუქმოთ მინიმუმ 24 საათით ადრე.", again: "ახალი ვიზიტისთვის დაგვიკავშირდით.", bye: "პატივისცემით", tel: "ტელ.", sent: "გაგზავნილია PhysioPro-დან", reply: "პასუხები მიდის მისამართზე",
    date: "თარიღი", time: "დრო", what: "მკურნალობა", where: "ადგილი", join: "ვიდეოზარზე გადასვლა", joinS: "ბმული მუშაობს ბრაუზერში, შესვლის გარეშე. გთხოვთ დაუშვათ კამერა და მიკროფონი.", app: "ვიზიტს ნახავთ PhysioPro აპშიც.", open: "აპის გახსნა" },
  fr: { loc: "fr-FR", hi: "Bonjour {n},", hi0: "Bonjour,", new1: "nous vous confirmons votre rendez-vous :", newN: "nous vous confirmons vos rendez-vous :", chg: "Votre rendez-vous a été modifié. Le nouveau rendez-vous :", can1: "Le rendez-vous suivant a été annulé :", canN: "Les rendez-vous suivants ont été annulés :", sNew: "Votre rendez-vous le {d} à {t}", sNewN: "Vos {c} rendez-vous", sChg: "Modifié : votre rendez-vous est maintenant le {d} à {t}", sCan: "Annulé : votre rendez-vous le {d} à {t}", sCanN: "Annulés : {c} rendez-vous", hNew: "Confirmation de rendez-vous", hNewN: "Vos rendez-vous", hChg: "Rendez-vous modifié", hCan: "Rendez-vous annulé", clock: "{t}", min: "min", home: "Visite à domicile", video: "En ligne par vidéo", att: "Vous trouverez le rendez-vous pour votre calendrier en pièce jointe. Si vous ne pouvez pas venir, merci d’annuler au moins 24 heures à l’avance.", again: "Pour un nouveau rendez-vous, n’hésitez pas à nous contacter.", bye: "Cordialement", tel: "Tél.", sent: "Envoyé avec PhysioPro", reply: "Les réponses vont à", date: "Date", time: "Heure", what: "Traitement", where: "Lieu", join: "Rejoindre l’appel vidéo", joinS: "Le lien fonctionne dans le navigateur, sans connexion. Autorisez la caméra et le micro.", app: "Vous trouvez aussi le rendez-vous dans votre app PhysioPro.", open: "Ouvrir l’app" },
  it: { loc: "it-IT", hi: "Buongiorno {n},", hi0: "Buongiorno,", new1: "Le confermiamo il Suo appuntamento:", newN: "Le confermiamo i Suoi appuntamenti:", chg: "Il Suo appuntamento è stato modificato. Il nuovo appuntamento:", can1: "Il seguente appuntamento è stato disdetto:", canN: "I seguenti appuntamenti sono stati disdetti:", sNew: "Il Suo appuntamento il {d} alle {t}", sNewN: "I Suoi {c} appuntamenti", sChg: "Modificato: il Suo appuntamento è ora il {d} alle {t}", sCan: "Disdetto: il Suo appuntamento il {d} alle {t}", sCanN: "Disdetti: {c} appuntamenti", hNew: "Conferma dell’appuntamento", hNewN: "I Suoi appuntamenti", hChg: "Appuntamento modificato", hCan: "Appuntamento disdetto", clock: "{t}", min: "min", home: "Visita a domicilio", video: "Online in video", att: "In allegato trova l’appuntamento per il Suo calendario. Se non può venire, La preghiamo di disdire almeno 24 ore prima.", again: "Per un nuovo appuntamento ci contatti pure.", bye: "Cordiali saluti", tel: "Tel.", sent: "Inviato con PhysioPro", reply: "Le risposte arrivano a", date: "Data", time: "Ora", what: "Trattamento", where: "Luogo", join: "Vai alla videochiamata", joinS: "Il link funziona nel browser senza accesso. Consenta l’uso di fotocamera e microfono.", app: "Trova l’appuntamento anche nella Sua app PhysioPro.", open: "Apri l’app" },
  ar: { loc: "ar", hi: "مرحبًا {n}،", hi0: "مرحبًا،", new1: "نؤكد لكم موعدكم:", newN: "نؤكد لكم مواعيدكم:", chg: "تم تغيير موعدكم. الموعد الجديد:", can1: "تم إلغاء الموعد التالي:", canN: "تم إلغاء المواعيد التالية:", sNew: "موعدكم يوم {d} الساعة {t}", sNewN: "مواعيدكم: {c}", sChg: "تغيير: أصبح موعدكم يوم {d} الساعة {t}", sCan: "أُلغي: موعدكم يوم {d} الساعة {t}", sCanN: "المواعيد الملغاة: {c}", hNew: "تأكيد الموعد", hNewN: "مواعيدكم", hChg: "تم تغيير الموعد", hCan: "تم إلغاء الموعد", clock: "{t}", min: "دقيقة", home: "زيارة منزلية", video: "عبر الإنترنت بالفيديو", att: "تجدون في المرفقات الموعد لإضافته إلى تقويمكم. إذا لم تتمكنوا من الحضور، يُرجى الإلغاء قبل 24 ساعة على الأقل.", again: "لحجز موعد جديد يسعدنا تواصلكم معنا.", bye: "مع أطيب التحيات", tel: "هاتف", sent: "أُرسل عبر PhysioPro", reply: "تصل الردود إلى", date: "التاريخ", time: "الوقت", what: "العلاج", where: "المكان", join: "الانضمام إلى مكالمة الفيديو", joinS: "يعمل الرابط في المتصفح دون تسجيل دخول. يُرجى السماح باستخدام الكاميرا والميكروفون.", app: "تجدون الموعد أيضًا في تطبيق PhysioPro.", open: "فتح التطبيق" },
};
// Häufige Behandlungen übersetzen; der deutsche Name bleibt in Klammern stehen (für Praxis und Verordnung)
const ART_TR: [RegExp, Record<string, string>][] = [
  [/ger(ä|ae)t|\bkgg\b/i, { fr: "Physiothérapie sur appareils", it: "Fisioterapia con attrezzi", ar: "علاج فيزيائي على الأجهزة", en: "Equipment-based physiotherapy", es: "Fisioterapia con aparatos", tr: "Aletli fizyoterapi", uk: "Фізіотерапія на тренажерах", ru: "Физиотерапия на тренажёрах", pl: "Fizjoterapia na przyrządach", ka: "ფიზიოთერაპია ტრენაჟორებზე" }],
  [/krankengymn|\bkg\b/i, { fr: "Physiothérapie", it: "Fisioterapia", ar: "علاج فيزيائي", en: "Physiotherapy", es: "Fisioterapia", tr: "Fizyoterapi", uk: "Лікувальна гімнастика", ru: "Лечебная гимнастика", pl: "Gimnastyka lecznicza", ka: "სამკურნალო ვარჯიში" }],
  [/lymph|\bmld\b/i, { fr: "Drainage lymphatique", it: "Linfodrenaggio", ar: "تصريف لمفاوي", en: "Lymphatic drainage", es: "Drenaje linfático", tr: "Lenf drenajı", uk: "Лімфодренаж", ru: "Лимфодренаж", pl: "Drenaż limfatyczny", ka: "ლიმფოდრენაჟი" }],
  [/massage/i, { fr: "Massage", it: "Massaggio", ar: "تدليك", en: "Massage", es: "Masaje", tr: "Masaj", uk: "Масаж", ru: "Массаж", pl: "Masaż", ka: "მასაჟი" }],
  [/manuelle/i, { fr: "Thérapie manuelle", it: "Terapia manuale", ar: "علاج يدوي", en: "Manual therapy", es: "Terapia manual", tr: "Manuel terapi", uk: "Мануальна терапія", ru: "Мануальная терапия", pl: "Terapia manualna", ka: "მანუალური თერაპია" }],
  [/w(ä|ae)rme/i, { fr: "Thermothérapie", it: "Termoterapia", ar: "علاج حراري", en: "Heat therapy", es: "Termoterapia", tr: "Isı tedavisi", uk: "Теплолікування", ru: "Теплолечение", pl: "Termoterapia", ka: "სითბოთერაპია" }],
  [/elektro/i, { fr: "Électrothérapie", it: "Elettroterapia", ar: "علاج كهربائي", en: "Electrotherapy", es: "Electroterapia", tr: "Elektroterapi", uk: "Електротерапія", ru: "Электротерапия", pl: "Elektroterapia", ka: "ელექტროთერაპია" }],
  [/video|online/i, { fr: "Thérapie en ligne (vidéo)", it: "Terapia online (video)", ar: "علاج عبر الإنترنت (فيديو)", en: "Online therapy (video)", es: "Terapia online (vídeo)", tr: "Online terapi (video)", uk: "Онлайн-терапія (відео)", ru: "Онлайн-терапия (видео)", pl: "Terapia online (wideo)", ka: "ონლაინ თერაპია (ვიდეო)" }],
];
const artIn = (a: string, l: string) => { if (l === "de" || !a) return a; const r = ART_TR.find((x) => x[0].test(a)); const x = r && r[1][l]; return !x || x.toLowerCase() === a.toLowerCase() ? a : x + " · " + a; };
const mlang = (l: unknown) => ML[String(l || "").toLowerCase().slice(0, 2)] ? String(l).toLowerCase().slice(0, 2) : "de";
const dayIn = (d: string, l: string) => { const x = new Date(d + "T12:00:00Z"); const s = x.toLocaleDateString(ML[l].loc, { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }); return l === "ka" ? s : s.charAt(0).toUpperCase() + s.slice(1); };
const fillT = (s: string, v: Record<string, string>) => s.replace(/\{(\w)\}/g, (_, k) => v[k] ?? "");

// ── Bestätigungs-E-Mail (Resend) ──
const escH = (x: string) => x.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c] as string));
type Final = { name: string; mail: string; tel: string; notiz: string; datum: string; zeit: string; dur: number; art: string; haus: boolean; adr: string; room: string | null; link: string | null; price: number | null; paid: boolean; lang?: string };
async function confirmMail(cfg: Cfg, b: Final) {
  const key = Deno.env.get("RESEND_API_KEY"); if (!key || !b.mail) return;
  const l = mlang(b.lang), T = ML[l], clock = fillT(T.clock, { t: b.zeit });
  const ort = b.room ? T.video : b.haus ? T.home + ": " + b.adr : cfg.addr;
  const row = (k: string, v: string) => `<tr><td style="padding:5px 14px 5px 0;color:#5B6676;vertical-align:top">${k}</td><td>${v}</td></tr>`;
  const html = `<div lang="${l}" dir="${l === "ar" ? "rtl" : "ltr"}" style="font-family:Arial,Helvetica,sans-serif;max-width:560px;margin:0 auto;padding:8px;color:#0F1B3D">
<div style="background:#2459E6;color:#fff;border-radius:16px 16px 0 0;padding:20px 22px"><div style="font-size:13px;opacity:.9">${escH(cfg.name)}</div><div style="font-size:21px;font-weight:700;margin-top:4px">${escH(T.hNew)}</div></div>
<div style="border:1px solid #E1E7F2;border-top:0;border-radius:0 0 16px 16px;padding:20px 22px"><p style="margin:0 0 14px">${escH(fillT(T.hi, { n: b.name }))}<br>${escH(T.new1)}</p>
<table style="border-collapse:collapse;font-size:15px">${row(T.date, `<b>${escH(dayIn(b.datum, l))}</b>`)}${row(T.time, `<b>${escH(clock)}</b> (${b.dur} ${escH(T.min)})`)}${row(T.what, escH(artIn(b.art, l)))}${row(T.where, escH(ort))}</table>
${b.room ? `<p style="margin:18px 0 6px"><a href="${VIDEO_BASE + b.room}" style="display:inline-block;background:#2459E6;color:#fff;padding:13px 20px;border-radius:12px;text-decoration:none;font-weight:bold">${escH(T.join)}</a></p><p style="font-size:13px;color:#5B6676;margin:0">${escH(T.joinS)}</p>` : ""}
<p style="font-size:14px;color:#3A4663;margin:16px 0 0">${escH(T.att)}</p>
${b.link ? `<p style="font-size:14px;margin:12px 0 0">${escH(T.app)} <a href="https://physiopros.de/app/" style="color:#2459E6;font-weight:bold">${escH(T.open)}</a></p>` : ""}
<p style="margin:16px 0 0">${escH(T.bye)}<br>${escH(cfg.name)}</p></div><p style="font-size:11px;color:#7A86A6;text-align:center;margin:10px 0 0">${escH(T.sent)}</p></div>`;
  const ics = makeIcs({ id: b.datum + b.zeit, datum: b.datum, zeit: b.zeit, dauer: b.dur, art: b.art, ort: b.room ? VIDEO_BASE + b.room : ort, tz: cfg.tz });
  await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: "Bearer " + key, "Content-Type": "application/json" },
    body: JSON.stringify({ from: Deno.env.get("MAIL_FROM") || "PhysioPro <termine@physiopros.de>", to: [b.mail], reply_to: Deno.env.get("MAIL_REPLY_TO") || undefined, subject: fillT(T.sNew, { d: dayIn(b.datum, l), t: clock }), html, attachments: [{ filename: "termin.ics", content: btoa(unescape(encodeURIComponent(ics))) }] }),
  }).catch(() => {});
}
// ── Kalenderdatei (.ics) ──
const icsE = (s: string) => String(s || "").replace(/\\/g, "\\\\").replace(/[,;]/g, (c) => "\\" + c).replace(/\r?\n/g, "\\n");
function makeIcs(a: { id: string; datum: string; zeit: string; dauer: number; art: string; ort: string; tz?: string }) {
  const z = (n: number) => String(n).padStart(2, "0"), z0 = String(a.zeit).slice(0, 5), end = toMin(z0) + (a.dauer || 30), d = a.datum.replace(/-/g, ""), d2 = (end >= 1440 ? addDays(a.datum, 1) : a.datum).replace(/-/g, "");
  const now = new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z", fremd = a.tz && a.tz !== "Europe/Berlin";
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//PhysioPro//Termine//DE", "CALSCALE:GREGORIAN", "METHOD:PUBLISH", "BEGIN:VTIMEZONE", "TZID:Europe/Berlin",
    "BEGIN:DAYLIGHT", "TZOFFSETFROM:+0100", "TZOFFSETTO:+0200", "TZNAME:CEST", "DTSTART:19700329T020000", "RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU", "END:DAYLIGHT",
    "BEGIN:STANDARD", "TZOFFSETFROM:+0200", "TZOFFSETTO:+0100", "TZNAME:CET", "DTSTART:19701025T030000", "RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU", "END:STANDARD", "END:VTIMEZONE",
    "BEGIN:VEVENT", "UID:physiopro-" + icsE(a.id) + "@physiopros.de", "DTSTAMP:" + now, fremd ? "DTSTART:" + utcStamp(a.datum, z0, a.tz!) : "DTSTART;TZID=Europe/Berlin:" + d + "T" + z0.replace(":", "") + "00", fremd ? "DTEND:" + utcStamp(a.datum, z0, a.tz!, a.dauer || 30) : "DTEND;TZID=Europe/Berlin:" + d2 + "T" + z(Math.floor(end / 60) % 24) + z(end % 60) + "00",
    "SUMMARY:" + icsE("Physiotherapie" + (a.art ? " – " + a.art : "")), "LOCATION:" + icsE(a.ort), "STATUS:CONFIRMED", "BEGIN:VALARM", "TRIGGER:-PT1H", "ACTION:DISPLAY", "DESCRIPTION:Physiotherapie", "END:VALARM", "END:VEVENT", "END:VCALENDAR", ""].join("\r\n");
}
// GET ?l=<Verbindung>&d=2026-12-22&t=17:00 öffnet sich auf dem iPhone direkt im Kalender.
// Die Verbindungs-ID ist zufällig (UUID) und nur Patient und Physio bekannt; Namen stehen nicht in der Datei.
async function icsGet(lid: string, d: string, z: string, dl: boolean) {
  const txt = (m: string, s: number) => new Response(m, { status: s, headers: { ...cors, "Content-Type": "text/plain; charset=utf-8" } });
  if (!/^[0-9a-f]{8}-[0-9a-f-]{27}$/i.test(lid) || !/^\d{4}-\d{2}-\d{2}$/.test(d) || !/^\d{2}:\d{2}$/.test(z)) return txt("Termin nicht gefunden.", 404);
  const a = (await rest(`pt_appts?select=id,link_id,datum,zeit,dauer,art,hausbesuch,room&link_id=eq.${lid}&datum=eq.${d}&zeit=like.${encodeURIComponent(z + "*")}&limit=1`).catch(() => null) || [])[0];
  if (!a) return txt("Der Termin wurde gerade aktualisiert. Bitte geh zurück in die App und tippe noch einmal auf „In Kalender“.", 404);
  const l = (await rest(`pt_links?select=physio_id&id=eq.${a.link_id}`) || [])[0];
  const cfg = l ? await config(l.physio_id).catch(() => null) : null;
  const vid = a.room && /video|online/i.test(a.art || "");
  const ics = makeIcs({ id: lid.slice(0, 8) + a.datum + String(a.zeit).slice(0, 5), datum: a.datum, zeit: a.zeit, dauer: a.dauer, art: a.art || "", ort: vid ? VIDEO_BASE + a.room : a.hausbesuch ? "Hausbesuch" : cfg ? cfg.addr : "", tz: cfg ? cfg.tz : undefined });
  return new Response(ics, { headers: { ...cors, "Content-Type": "text/calendar; charset=utf-8", "Content-Disposition": (dl ? "attachment" : "inline") + '; filename="PhysioPro-Termin.ics"', "Cache-Control": "no-store" } });
}
function newRoom() { const a = new Uint8Array(12); crypto.getRandomValues(a); return "PhysioPro-" + Array.from(a, (x) => x.toString(36).padStart(2, "0")).join("").slice(0, 20); }

// Termin ist fest (direkt oder nach Zahlung): App, Benachrichtigungen, E-Mail
// ── Neue Patient:innen aus der App: Konto gerade angelegt, E-Mail noch nicht bestätigt ──
// Der Termin wird sofort gebucht. Die Verbindung bleibt ohne patient_uid; erst pt_claim() ordnet sie nach bestätigter E-Mail zu.
// So kann niemand mit einer fremden E-Mail-Adresse Daten sehen.
type NeuLink = { id: string; patient_name: string; email: string; physio_id: string; phone: string | null; lang?: string };
async function neuPerson(uid: string, body: Record<string, unknown>): Promise<NeuLink | null> {
  const id = String(body.neu || ""); if (!/^[0-9a-f-]{36}$/.test(id)) return null;
  const r = await fetch(SB + "/auth/v1/admin/users/" + id, { headers: H }); if (!r.ok) return null;
  const u = await r.json(), em = String(u.email || "").toLowerCase();
  const sent = Date.parse(u.confirmation_sent_at || "");
  if (!em || em !== String(body.email || "").trim().toLowerCase() || u.email_confirmed_at || !(Date.now() - sent < 2 * 36e5)) return null;
  return { id: "", patient_name: clean(body.name, 80), email: em, physio_id: uid, phone: clean(body.telefon, 30) || null, lang: clean(body.lang, 5) || "de" };
}
async function neuVerbinden(l: NeuLink): Promise<{ id: string; created: boolean }> {
  const q = "physio_id=eq." + l.physio_id;
  const old = (await rest(`pt_links?select=id,active&${q}&email=eq.${encodeURIComponent(l.email)}&order=active.desc&limit=1`) || [])[0];
  if (old) { if (!old.active) await rest(`pt_links?id=eq.${old.id}`, { method: "PATCH", body: JSON.stringify({ active: true }) }); return { id: old.id, created: false }; }
  const same = await rest(`pt_links?select=id&${q}&patient_key=eq.${encodeURIComponent(l.patient_name)}&limit=1`);
  const key = same && same[0] ? `${l.patient_name} (${l.email.split("@")[0]})` : l.patient_name;
  const row = (await rest("pt_links", { method: "POST", headers: { Prefer: "return=representation" }, body: JSON.stringify({ physio_id: l.physio_id, patient_key: key, patient_name: l.patient_name, email: l.email, patient_uid: null, self_signup: true, phone: l.phone, lang: l.lang, anfrage: false }) }))[0];
  return { id: row.id, created: true };
}

async function finalize(cfg: Cfg, b: Final) {
  if (b.link) await rest("pt_appts", { method: "POST", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ link_id: b.link, datum: b.datum, zeit: b.zeit, dauer: b.dur, art: appArt(b.art), hausbesuch: b.haus, video: !!b.room, room: b.room, source: "app", paid: b.paid, price: b.price }) }).catch(() => {});
  if (cfg.isOwner) {
    await notifyOwner({ name: b.name, tel: b.tel, mail: b.mail, notiz: b.notiz, datum: b.datum, zeit: b.zeit, dur: b.dur, art: b.art, haus: b.haus, adr: b.adr }).catch(() => {});
  }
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
    const wl = b.link_id ? (await rest(`pt_links?select=lang&id=eq.${b.link_id}`) || [])[0] : null;
    await finalize(cfg, { lang: wl ? wl.lang : "de", name: b.name, mail: b.email || "", tel: b.telefon || "", notiz: b.notiz || "", datum: b.datum, zeit: b.zeit, dur: b.dauer, art: b.art_full || b.art, haus: !!b.hausbesuch, adr: b.adresse || "", room: b.video_room, link: b.link_id, price: b.price, paid: true });
  } else if (ev.type === "checkout.session.expired") {
    await rest(`buchungen?id=eq.${id}&status=eq.awaiting_payment`, { method: "DELETE" }).catch(() => {});
  }
  return json({ ok: true });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method === "GET") { const q = new URL(req.url).searchParams; return await icsGet(q.get("l") || "", q.get("d") || "", q.get("t") || "", q.get("dl") === "1"); }
  if (req.headers.get("stripe-signature")) { try { return await webhook(req); } catch (e) { console.error("webhook", e); return json({ error: "webhook" }, 500); } }
  try {
    const body = await req.json().catch(() => ({}));
    const now = berlinNow();
    const from = now.date, to = addDays(now.date, HORIZON);
    // Welche Physio? (Patienten-App: aus der Verbindung; sonst Parameter; sonst die Praxis-Inhaberin)
    let link: { id: string; patient_name: string; email: string; physio_id: string; phone: string | null; lang?: string } | null = null;
    if (body.link_id) {
      const tok = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
      const ur = await fetch(SB + "/auth/v1/user", { headers: { apikey: KEY, Authorization: "Bearer " + tok } });
      const u = ur.ok ? await ur.json() : null;
      const l = u && u.id ? await rest(`pt_links?select=id,patient_name,email,physio_id,phone,lang&id=eq.${clean(body.link_id, 40)}&patient_uid=eq.${u.id}&active=eq.true`) : null;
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
      const back = "https://physiopros.de/app/";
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
      const neu = !link && !!body.neu;
      if (neu) { link = await neuPerson(uid, body); if (!link) return json({ error: "Konto nicht gefunden. Bitte noch einmal versuchen.", code: "konto" }, 401); }
      if (!link && body.versicherung !== "privat") return json({ error: "Online-Termine sind nur für Privatversicherte und Selbstzahler möglich. Bitte rufen Sie uns an." }, 400);
      const art = clean(body.art, 80), s = svc(art); if (!s) return json({ error: "Behandlung ungültig" }, 400);
      const dur = s.min, isVideo = !!s.online && /video|online/i.test(s.name); // Video nur bei der Leistung „Video“, nicht bei KG, Massage usw.
      if (isVideo && !link) return json({ error: "Online-Therapie bitte über die PhysioPro-App buchen." }, 400);
      if (isVideo && neu) { if (body.vertrag !== true) return json({ error: "consent_required" }, 412); }
      else if (isVideo) {
        const c = await rest(`pt_consents?select=id&link_id=eq.${link!.id}&kind=eq.vertrag_online&limit=1`);
        if (!c || !c[0]) return json({ error: "consent_required" }, 412);
      }
      const haus = !isVideo && body.hausbesuch === true, adr = clean(body.adresse, 160);
      if (haus && !(adr.length >= 8 && /\d/.test(adr))) return json({ error: "Bitte Adresse für den Hausbesuch angeben (Straße Nr., PLZ Ort)", code: "adresse" }, 400);
      const name = link ? link.patient_name : clean(body.name, 80), tel = clean(body.telefon, 30) || (link && link.phone) || "", mail = link ? link.email : clean(body.email, 120), notiz = clean(body.notiz, 300);
      const datum = clean(body.datum, 10), zeit = clean(body.zeit, 5);
      if (name.length < 3) return json({ error: "Bitte Namen angeben" }, 400);
      if ((!link || neu) && tel.replace(/\D/g, "").length < 8) return json({ error: "Bitte gültige Telefonnummer angeben" }, 400);
      if (mail && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(mail)) return json({ error: "E-Mail ungültig" }, 400);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(datum) || !/^\d{2}:\d{2}$/.test(zeit) || datum > to) return json({ error: "Termin ungültig" }, 400);
      // Abgebrochene Zahlungen nach 30 Minuten freigeben
      await rest(`buchungen?user_id=eq.${uid}&status=eq.awaiting_payment&created_at=lt.${new Date(Date.now() - 30 * 60000).toISOString()}`, { method: "DELETE" }).catch(() => {});
      // Missbrauchsschutz
      const day = await rest(`buchungen?select=telefon,link_id,email&user_id=eq.${uid}&created_at=gte.${new Date(Date.now() - 864e5).toISOString()}`);
      if ((day || []).length >= 30 || (!link && tel && (day || []).filter((x: { telefon: string }) => x.telefon === tel).length >= 3) || (neu && (day || []).filter((x: { telefon: string; email: string }) => x.telefon === tel || String(x.email || "").toLowerCase() === mail).length >= 3) || (link && !neu && (day || []).filter((x: { link_id: string }) => x.link_id === link!.id).length >= 3))
        return json({ error: "Zu viele Anfragen. Bitte melden Sie sich direkt." }, 429);
      const busy = await loadBusy(uid, datum, datum);
      if (!slotsFor(cfg, busy, datum, datum, dur)[datum]?.includes(zeit)) return json({ error: "Dieser Termin ist leider nicht mehr frei. Bitte einen anderen wählen.", code: "slot" }, 409);
      const room = isVideo ? newRoom() : null;
      const price = typeof s.price === "number" && s.price > 0 ? Math.round(s.price * 100) / 100 : null;
      const pay = !!((!s.cur || s.cur === "EUR") && Deno.env.get("PAY_ON_BOOKING") === "1" && price && cfg.ready && cfg.stripe && Deno.env.get("STRIPE_SECRET_KEY") && link);
      let row, frisch = false;
      if (neu) { const v = await neuVerbinden(link!); link!.id = v.id; frisch = v.created; }
      try {
        row = (await rest("buchungen", { method: "POST", headers: { Prefer: "return=representation" }, body: JSON.stringify({ user_id: uid, datum, zeit, dauer: dur, art: appArt(art), name, telefon: tel || null, email: mail || null, notiz: notiz || null, hausbesuch: haus, adresse: haus ? adr : null, video_room: room, link_id: link ? link.id : null, price, status: pay ? "awaiting_payment" : "confirmed" }) }))[0];
      } catch {
        if (frisch) await rest(`pt_links?id=eq.${link!.id}`, { method: "DELETE" }).catch(() => {});
        return json({ error: "Dieser Termin ist leider nicht mehr frei.", code: "slot" }, 409);
      }
      if (neu && isVideo) await rest("pt_consents", { method: "POST", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ link_id: link!.id, kind: "vertrag_online", version: "2026-12", signed_name: name, user_agent: clean(req.headers.get("user-agent"), 200) }) });
      const fin: Final = { name, mail, tel, notiz, datum, zeit, dur, art, haus, adr, room, link: link ? link.id : null, price, paid: false, lang: mlang(body.lang || (link && link.lang)) };
      if (pay) {
        const fee = Math.round(price! * 100 * (parseFloat(Deno.env.get("PLATFORM_FEE_PERCENT") || "0") / 100));
        const back = "https://physiopros.de/app/";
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
