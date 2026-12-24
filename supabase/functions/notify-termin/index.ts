// Supabase Edge Function: Termin-E-Mails an Patienten (Resend) · Google Kalender (nur Praxis-Inhaberin)
// Secrets: RESEND_API_KEY, MAIL_FROM (z. B. "PhysioPro <termine@physiopros.de>"), GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REFRESH_TOKEN, OWNER_UID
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
    L.push("BEGIN:VEVENT", "UID:physiopro-" + icsEsc(t.id || (t.datum + t.uhrzeit)) + "@physiopros.de", "DTSTAMP:" + now + "Z",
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
  const one = ts.length === 1, t0 = ts[0], l = mlang(m.lang), T = ML[l];
  const clk = (x: string) => fillT(T.clock, { t: x }), v = { d: dayIn(t0.datum, l), t: clk(t0.uhrzeit), c: String(ts.length) };
  const subj = fillT(kind === "abgesagt" ? (one ? T.sCan : T.sCanN) : kind === "geaendert" ? T.sChg : one ? T.sNew : T.sNewN, v);
  const intro = kind === "abgesagt" ? (one ? T.can1 : T.canN) : kind === "geaendert" ? T.chg : one ? T.new1 : T.newN;
  const headT = kind === "abgesagt" ? T.hCan : kind === "geaendert" ? T.hChg : one ? T.hNew : T.hNewN;
  const info = (t: T) => [(t.dauer || 40) + " " + T.min, t.art ? artIn(t.art, l) : "", t.hausbesuch ? T.home : t.online ? T.video : ""].filter(Boolean).join(" · ");
  const rows = ts.map((t) => "<tr><td style=\"padding:12px;border-bottom:1px solid #E1E7F2\"><b>" + esc(dayIn(t.datum, l)) + "</b><div style=\"color:#4A5A72;font-size:13px;margin-top:3px\">" + esc(info(t)) + "</div></td><td style=\"padding:12px;border-bottom:1px solid #E1E7F2;font-size:18px;font-weight:700;white-space:nowrap;text-align:right\">" + esc(clk(t.uhrzeit)) + "</td></tr>").join("");
  const name = String(m.anrede || "").slice(0, 60), hello = name ? fillT(T.hi, { n: name }) : T.hi0;
  const html = "<div lang=\"" + l + "\" dir=\"" + (l === "ar" ? "rtl" : "ltr") + "\" style=\"font-family:Arial,Helvetica,sans-serif;color:#0F1B3D;max-width:560px;margin:0 auto;padding:8px\">" +
    "<div style=\"background:" + (kind === "abgesagt" ? "#B42318" : "#2459E6") + ";color:#fff;border-radius:16px 16px 0 0;padding:20px 22px\"><div style=\"font-size:13px;opacity:.9\">" + esc(pname || "Physiotherapie") + "</div><div style=\"font-size:21px;font-weight:700;margin-top:4px\">" + esc(headT) + "</div></div>" +
    "<div style=\"border:1px solid #E1E7F2;border-top:0;border-radius:0 0 16px 16px;padding:20px 22px\"><p style=\"margin:0 0 12px\">" + esc(hello) + "<br>" + esc(intro) + "</p>" +
    "<table style=\"border-collapse:collapse;width:100%;font-size:14px\">" + rows + "</table>" +
    "<p style=\"margin:14px 0 0;font-size:14px;color:#3A4663\">" + esc(kind !== "abgesagt" ? T.att : T.again) + "</p>" +
    "<p style=\"margin:16px 0 0\">" + esc(T.bye) + "<br>" + esc(pname) + (pr.telefon ? "<br>" + esc(T.tel) + " " + esc(pr.telefon) : "") + (pr.adresse ? "<br>" + esc(pr.adresse) : "") + "</p></div>" +
    "<p style=\"font-size:11px;color:#7A86A6;text-align:center;margin:10px 0 0\">" + esc(T.sent) + (pr.email ? " · " + esc(T.reply) + " " + esc(pr.email) : "") + "</p></div>";
  const text = hello + "\n" + intro + "\n\n" + ts.map((t) => "- " + dayIn(t.datum, l) + ", " + clk(t.uhrzeit) + " (" + info(t) + ")").join("\n") + "\n\n" + T.bye + "\n" + pname + (pr.telefon ? "\n" + T.tel + " " + pr.telefon : "");
  const replyTo = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(String(pr.email || "")) ? String(pr.email) : undefined;
  const fromBase = Deno.env.get("MAIL_FROM") || "PhysioPro <termine@physiopros.de>";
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
    const { event, mail } = await req.json();
    const out: Record<string, unknown> = {};
    if (mail) {
      // Sprache aus der Patienten-App: Verbindung dieser Physio (oder ihrer Praxis) mit genau dieser E-Mail-Adresse
      const to = String(mail.to || "").trim().toLowerCase(); mail.lang = "de";
      if (/^[^\s@<>]+@[^\s@<>]+$/.test(to)) {
        const hd = { headers: { apikey: SKEY, Authorization: "Bearer " + SKEY } };
        const own = [u.id];
        try { // Team-Mitglied: auch die Patienten der Praxis-Inhaberin
          const mr = await fetch(SB + "/rest/v1/praxis_mitglieder?select=praxen(owner)&status=eq.aktiv&user_id=eq." + u.id, hd);
          if (mr.ok) for (const x of await mr.json()) { const o = Array.isArray(x.praxen) ? x.praxen[0] : x.praxen; if (o && o.owner) own.push(o.owner); }
        } catch { /* ohne Praxis */ }
        const lr = await fetch(SB + "/rest/v1/pt_links?select=lang,patient_uid,active&physio_id=in.(" + own.join(",") + ")&email=ilike." + encodeURIComponent(to.replace(/([\\%_*])/g, "\\$1")), hd);
        const ls = lr.ok ? await lr.json() as { lang: string; patient_uid: string | null; active: boolean }[] : [];
        ls.sort((a, b) => (Number(!!b.patient_uid) - Number(!!a.patient_uid)) || (Number(b.active) - Number(a.active)));
        if (ls[0]) mail.lang = ls[0].lang;
      }
      out.mail = await sendMail(mail);
    }
    const owner = u.id === OWNER;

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
