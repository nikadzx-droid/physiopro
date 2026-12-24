/* PhysioPro – Termine eines Patienten drucken (z. B. wenn er in der Praxis ist). */
(function () {
  function esc(x) { return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var NAMES = { de: 'Deutsch', en: 'English', es: 'Español', tr: 'Türkçe', uk: 'Українська', ru: 'Русский', pl: 'Polski', ka: 'ქართული', fr: 'Français', it: 'Italiano', ar: 'العربية' };
  var LOC = { de: 'de-DE', en: 'en-GB', es: 'es-ES', tr: 'tr-TR', uk: 'uk-UA', ru: 'ru-RU', pl: 'pl-PL', ka: 'ka-GE', fr: 'fr-FR', it: 'it-IT', ar: 'ar-u-nu-latn' };
  var L = {
    fr: { t: "Vos rendez-vous", for: "pour", date: "Date", time: "Heure", what: "Traitement", dur: "Durée", min: "min", home: "Visite à domicile", video: "En ligne (vidéo)", none: "Aucun rendez-vous prévu.", note: "Si vous ne pouvez pas venir à un rendez-vous, merci de l’annuler à temps.", printed: "Imprimé le", past: "terminé", tel: "Tél.", mail: "E-mail" },
    it: { t: "I Suoi appuntamenti", for: "per", date: "Data", time: "Ora", what: "Trattamento", dur: "Durata", min: "min", home: "Visita a domicilio", video: "Online (video)", none: "Nessun appuntamento previsto.", note: "Se non può venire a un appuntamento, La preghiamo di disdirlo per tempo.", printed: "Stampato il", past: "concluso", tel: "Tel.", mail: "E-mail" },
    ar: { t: "مواعيدكم", for: "لـ", date: "التاريخ", time: "الوقت", what: "العلاج", dur: "المدة", min: "دقيقة", home: "زيارة منزلية", video: "عبر الإنترنت (فيديو)", none: "لا توجد مواعيد محددة.", note: "إذا لم تتمكنوا من الحضور، يُرجى إلغاء الموعد في الوقت المناسب.", printed: "طُبع في", past: "منتهٍ", tel: "هاتف", mail: "البريد الإلكتروني" },
    de: { t: 'Ihre Termine', for: 'für', date: 'Datum', time: 'Uhrzeit', what: 'Behandlung', dur: 'Dauer', min: 'Min.', home: 'Hausbesuch', video: 'Online (Video)', none: 'Keine Termine geplant.', note: 'Wenn Sie einen Termin nicht wahrnehmen können, sagen Sie ihn bitte rechtzeitig ab.', printed: 'Gedruckt am', past: 'erledigt', tel: 'Tel.', mail: 'E-Mail' },
    en: { t: 'Your appointments', for: 'for', date: 'Date', time: 'Time', what: 'Treatment', dur: 'Duration', min: 'min', home: 'Home visit', video: 'Online (video)', none: 'No appointments planned.', note: 'If you cannot attend an appointment, please cancel it in good time.', printed: 'Printed on', past: 'done', tel: 'Phone', mail: 'Email' },
    es: { t: 'Tus citas', for: 'para', date: 'Fecha', time: 'Hora', what: 'Tratamiento', dur: 'Duración', min: 'min', home: 'Visita a domicilio', video: 'Online (vídeo)', none: 'No hay citas previstas.', note: 'Si no puedes venir a una cita, avísanos con tiempo, por favor.', printed: 'Impreso el', past: 'realizada', tel: 'Tel.', mail: 'E-mail' },
    tr: { t: 'Randevularınız', for: '', date: 'Tarih', time: 'Saat', what: 'Tedavi', dur: 'Süre', min: 'dk', home: 'Ev ziyareti', video: 'Online (video)', none: 'Planlanmış randevu yok.', note: 'Bir randevuya gelemeyecekseniz lütfen zamanında iptal edin.', printed: 'Yazdırma tarihi', past: 'tamamlandı', tel: 'Tel.', mail: 'E-posta' },
    uk: { t: 'Ваші записи', for: 'для', date: 'Дата', time: 'Час', what: 'Лікування', dur: 'Тривалість', min: 'хв', home: 'Візит додому', video: 'Онлайн (відео)', none: 'Записів немає.', note: 'Якщо не зможете прийти, скасуйте запис завчасно.', printed: 'Надруковано', past: 'проведено', tel: 'Тел.', mail: 'E-mail' },
    ru: { t: 'Ваши записи', for: 'для', date: 'Дата', time: 'Время', what: 'Лечение', dur: 'Длительность', min: 'мин', home: 'Визит на дом', video: 'Онлайн (видео)', none: 'Записей нет.', note: 'Если не сможете прийти, отмените запись заранее.', printed: 'Напечатано', past: 'проведено', tel: 'Тел.', mail: 'E-mail' },
    ka: { t: 'თქვენი ვიზიტები', for: '', date: 'თარიღი', time: 'დრო', what: 'მკურნალობა', dur: 'ხანგრძლივობა', min: 'წთ', home: 'ბინაზე ვიზიტი', video: 'ონლაინ (ვიდეო)', none: 'დაგეგმილი ვიზიტები არ არის.', note: 'თუ ვიზიტზე მოსვლას ვერ ახერხებთ, გთხოვთ, დროულად გააუქმოთ.', printed: 'დაბეჭდილია', past: 'ჩატარებული', tel: 'ტელ.', mail: 'ელფოსტა' },
    pl: { t: 'Twoje wizyty', for: 'dla', date: 'Data', time: 'Godzina', what: 'Zabieg', dur: 'Czas', min: 'min', home: 'Wizyta domowa', video: 'Online (wideo)', none: 'Brak zaplanowanych wizyt.', note: 'Jeśli nie możesz przyjść, odwołaj wizytę z wyprzedzeniem.', printed: 'Wydrukowano', past: 'odbyta', tel: 'Tel.', mail: 'E-mail' }
  };
  function arr(k) { try { var a = DB.get(k); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
  function pname(p) { return ((p.vorname || '') + ' ' + (p.nachname || '')).trim(); }
  function today() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function mins(t) { var p = String(t.uhrzeit || '0:0').split(':'); return (+p[0] || 0) * 60 + (+p[1] || 0); }

  function termineOf(name, withPast) {
    var d0 = today(), from = new Date(); from.setMonth(from.getMonth() - 3);
    var f0 = from.toISOString().slice(0, 10);
    return arr('termine').filter(function (t) {
      return t && t.patient === name && t.status !== 'abgesagt' && t.datum && (t.datum >= d0 || (withPast && t.datum >= f0));
    }).sort(function (a, b) { return a.datum < b.datum ? -1 : a.datum > b.datum ? 1 : mins(a) - mins(b); });
  }

  function translateArts(arts, lang) {
    if (lang === 'de' || !arts.length || !window.PhysioSB) return Promise.resolve({});
    return window.PhysioSB.functions.invoke('plattform', { body: { action: 'translate', kind: 'content', lang: lang, texts: arts } })
      .then(function (r) { var m = {}, out = r.data && r.data.texts; if (out) arts.forEach(function (a, i) { m[a] = out[i]; }); return m; })
      .catch(function () { return {}; });
  }

  function build(name, list, lang, artMap) {
    var T = L[lang] || L.de, loc = LOC[lang] || 'de-DE', d0 = today();
    var pr = {}; try { pr = getPraxisData() || {}; } catch (e) {}
    var pname2 = pr.name || '', addr = String(pr.adresse || '').replace(/\n+/g, ', ');
    var tel = pr.telefon || '', mail = pr.email || '';
    var rows = list.map(function (t) {
      var d = new Date(t.datum + 'T12:00:00'), past = t.datum < d0 || t.status === 'erledigt';
      var extra = t.hausbesuch ? ' · ' + T.home : ((window.ppIsVideo && ppIsVideo(t))) ? ' · ' + T.video : '';
      return '<tr' + (past ? ' class="past"' : '') + '><td><b>' + esc(d.toLocaleDateString(loc, { weekday: 'long' })) + '</b><br>' + esc(d.toLocaleDateString(loc, { day: '2-digit', month: '2-digit', year: 'numeric' })) + '</td>' +
        '<td class="tm">' + esc(t.uhrzeit || '') + '</td><td>' + esc(artMap[t.art] || t.art || '') + esc(extra) + (past ? ' <i>(' + T.past + ')</i>' : '') + '</td><td>' + esc((parseInt(t.dauer, 10) || 30) + ' ' + T.min) + '</td>' + '</tr>';
    }).join('');
    var css = '@page{size:A4;margin:16mm}body{font-family:Arial,Helvetica,sans-serif;color:#2459E6;margin:0;font-size:12pt}' +
      '.hd{display:flex;justify-content:space-between;gap:20px;border-bottom:3px solid #1B2230;padding-bottom:10px;margin-bottom:18px}' +
      '.hd b{font-size:15pt}.hd small{display:block;color:#4A5A72;font-size:10pt;line-height:1.5}' +
      'h1{font-size:20pt;margin:0 0 2px}.who{font-size:13pt;margin:0 0 16px;color:#344155}' +
      'table{width:100%;border-collapse:collapse}th{text-align:left;font-size:9.5pt;text-transform:uppercase;letter-spacing:.04em;color:#4A5A72;border-bottom:1.5px solid #1B2230;padding:6px 8px}' +
      'td{padding:9px 8px;border-bottom:1px solid #D6DEE9;vertical-align:top;line-height:1.35}td.tm{font-size:14pt;font-weight:700;white-space:nowrap}td.ck{width:22px}' +
      'td.ck:after{content:"";display:inline-block;width:14px;height:14px;border:1.5px solid #8A97AB;border-radius:3px}' +
      'tr.past td{color:#8A97AB}tr.past td.tm{font-weight:400}' +
      '.note{margin-top:18px;background:#F3F6FD;border-radius:8px;padding:10px 12px;font-size:10.5pt;line-height:1.45}.ft{margin-top:14px;font-size:9pt;color:#8A97AB}';
    return '<!doctype html><html lang="' + lang + '"><head><meta charset="utf-8"><title>' + esc(T.t + ' – ' + name) + '</title><style>' + css + '</style></head><body>' +
      '<div class="hd"><div><b>' + esc(pname2) + '</b><small>' + esc(addr) + '</small></div><div style="text-align:right"><small>' + (tel ? esc(T.tel + ' ' + tel) : '') + '</small><small>' + (mail ? esc(mail) : '') + '</small></div></div>' +
      '<h1>' + esc(T.t) + '</h1><p class="who">' + esc((T.for ? T.for + ' ' : '') + name) + '</p>' +
      (list.length ? '<table><thead><tr><th>' + T.date + '</th><th>' + T.time + '</th><th>' + T.what + '</th><th>' + T.dur + '</th></tr></thead><tbody>' + rows + '</tbody></table>' : '<p>' + T.none + '</p>') +
      '<div class="note">' + esc(T.note) + '</div><div class="ft">' + esc(T.printed + ' ' + new Date().toLocaleDateString(loc)) + '</div></body></html>';
  }

  function printHtml(html) {
    var f = document.createElement('iframe');
    f.setAttribute('aria-hidden', 'true');
    f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden';
    document.body.appendChild(f);
    var d = f.contentWindow.document; d.open(); d.write(html); d.close();
    setTimeout(function () {
      try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) {
        var w = window.open('', '_blank'); if (w) { w.document.write(html); w.document.close(); w.focus(); w.print(); }
      }
      setTimeout(function () { f.remove(); }, 60000);
    }, 300);
  }

  // ── Kleines Fenster: Sprache + vergangene Termine ──
  window.ppPrintTermine = function (idx) {
    if (idx == null) idx = typeof currentPatientDetailIdx !== 'undefined' ? currentPatientDetailIdx : null;
    var p = idx == null ? null : arr('patienten')[idx];
    if (!p) return;
    var name = pname(p);
    var last = 'de'; try { last = localStorage.getItem('pp_printlang') || ((window.ppLang && ppLang.lang) || 'de'); } catch (e) {}
    var o = document.getElementById('pp-printdlg');
    if (!o) {
      o = document.createElement('div'); o.id = 'pp-printdlg'; document.body.appendChild(o);
      var st = document.createElement('style');
      st.textContent = '#pp-printdlg{position:fixed;inset:0;z-index:100001;background:rgba(11,37,69,.5);display:none;align-items:center;justify-content:center;padding:16px}#pp-printdlg.show{display:flex}' +
        '.ppd-box{background:var(--white,#fff);color:var(--navy,#2459E6);border-radius:20px;width:100%;max-width:400px;padding:18px 20px;display:flex;flex-direction:column;gap:12px}' +
        '.ppd-h{display:flex;justify-content:space-between;align-items:center}.ppd-h b{font-size:1.1rem}.ppd-x{width:40px;height:40px;border:0;background:none;font-size:1.1rem;cursor:pointer;color:inherit}' +
        '.ppd-box label{display:flex;flex-direction:column;gap:4px;font-weight:800;font-size:.85rem}.ppd-box select{min-height:44px;border-radius:10px;border:1px solid var(--border,#D6DEE9);padding:0 10px;font:inherit;font-size:1rem;background:var(--white,#fff);color:inherit}' +
        '.ppd-box .ppd-ck{flex-direction:row;align-items:center;gap:8px;font-weight:700}.ppd-ck input{width:18px;height:18px}' +
        '.ppd-n{margin:0;font-size:.85rem;color:var(--muted,#5B6B82)}.ppd-f{display:flex;gap:8px;justify-content:flex-end}.ppd-f button{min-height:44px;border-radius:12px;padding:0 18px;font:inherit;font-weight:900;cursor:pointer}' +
        '.ppd-c{border:1px solid var(--border,#D6DEE9);background:none;color:inherit}.ppd-p{border:0;background:#1B2230;color:#fff}' +
        '@media(max-width:480px){#pp-printdlg{align-items:flex-end;padding:0}.ppd-box{border-radius:20px 20px 0 0;max-width:none;padding-bottom:calc(18px + env(safe-area-inset-bottom))}}';
      document.head.appendChild(st);
    }
    o.innerHTML = '<div class="ppd-box" role="dialog" aria-label="Termine drucken"><div class="ppd-h"><b>🖨 Termine drucken</b><button type="button" class="ppd-x" aria-label="Schließen">✕</button></div>' +
      '<p class="ppd-n">' + esc(name) + ' – <span id="ppd-cnt"></span></p>' +
      '<label>Sprache des Ausdrucks<select id="ppd-lang" data-notr="1">' + Object.keys(NAMES).map(function (k) { return '<option value="' + k + '"' + (k === last ? ' selected' : '') + '>' + NAMES[k] + '</option>'; }).join('') + '</select></label>' +
      '<label class="ppd-ck"><input type="checkbox" id="ppd-past"> Auch vergangene Termine (letzte 3 Monate)</label>' +
      '<div class="ppd-f"><button type="button" class="ppd-c">Abbrechen</button><button type="button" class="ppd-p">Drucken</button></div></div>';
    o.classList.add('show');
    function cnt() { var n = termineOf(name, o.querySelector('#ppd-past').checked).length; o.querySelector('#ppd-cnt').textContent = n === 1 ? '1 Termin' : n + ' Termine'; }
    cnt();
    o.querySelector('#ppd-past').onchange = cnt;
    o.onclick = function (e) {
      if (e.target === o || e.target.closest('.ppd-x') || e.target.closest('.ppd-c')) { o.classList.remove('show'); return; }
      var pb = e.target.closest('.ppd-p'); if (!pb) return;
      var lang = o.querySelector('#ppd-lang').value, list = termineOf(name, o.querySelector('#ppd-past').checked);
      try { localStorage.setItem('pp_printlang', lang); } catch (x) {}
      pb.disabled = true; pb.textContent = '…';
      var arts = []; list.forEach(function (t) { if (t.art && arts.indexOf(t.art) < 0) arts.push(t.art); });
      translateArts(arts, lang).then(function (m) {
        printHtml(build(name, list, lang, m));
        o.classList.remove('show');
      });
    };
  };

  // Knopf in der Patientenakte
  function addBtn() {
    var t = document.querySelector('#patient-detail-overlay .modal-header button[onclick="terminFromDetail()"]');
    if (!t || document.getElementById('pd-printbtn')) return;
    var b = document.createElement('button');
    b.id = 'pd-printbtn'; b.className = 'btn btn-outline btn-sm'; b.type = 'button';
    b.textContent = '🖨 Termine drucken';
    b.onclick = function () { window.ppPrintTermine(); };
    t.parentNode.insertBefore(b, t.nextSibling);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', addBtn); else addBtn();
})();
