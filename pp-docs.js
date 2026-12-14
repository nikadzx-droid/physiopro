// PhysioPro – Dokumente, die Patienten in der App mit dem Finger unterschreiben
// Gemeinsam genutzt von der Physio-Seite (/) und der Patienten-App (/app/).
(function () {
  var D = [
    {
      key: 'vertrag_online', title: 'Behandlungsvertrag',
      body:
'Zwischen {PHYSIO} (Physiotherapeut/in, im Folgenden „Therapeut/in“) und {PATIENT} (im Folgenden „Patient/in“) wird folgender Behandlungsvertrag geschlossen:\n\n' +
'1. Leistungen\nDie Therapeutin / der Therapeut erbringt physiotherapeutische Leistungen nach gemeinsamer Absprache – in der Praxis, als Hausbesuch oder online per Videoanruf. Dazu gehören auch Übungsprogramme für zu Hause über die PhysioPro-App.\n\n' +
'2. Mitwirkung\nDie Patientin / der Patient informiert vor Beginn und während der Behandlung über Beschwerden, Vorerkrankungen, Medikamente und Veränderungen des Gesundheitszustands. Übungen werden nur im besprochenen Umfang ausgeführt; bei starken Schmerzen wird die Übung abgebrochen und die Therapeutin / der Therapeut informiert.\n\n' +
'3. Online-Behandlung\nVideoanrufe laufen über einen Server in Deutschland und werden nicht aufgezeichnet. Die Patientin / der Patient sorgt für einen ruhigen Ort und genug Platz für die Übungen. Ist eine Behandlung online nicht sinnvoll, wird ein Termin vor Ort empfohlen.\n\n' +
'4. Vergütung\nDie Vergütung richtet sich nach der gesonderten Honorarvereinbarung.\n\n' +
'5. Dauer und Beendigung\nDer Vertrag gilt ab Unterschrift. Beide Seiten können die Behandlung jederzeit ohne Angabe von Gründen beenden. Bereits erbrachte Leistungen und nicht rechtzeitig abgesagte Termine werden nach der Honorar- und Terminvereinbarung abgerechnet.\n\n' +
'6. Hinweis\nPhysiotherapie ersetzt keine ärztliche Untersuchung. Bei neuen oder starken Beschwerden wendet sich die Patientin / der Patient an eine Ärztin oder einen Arzt.'
    },
    {
      key: 'honorar', title: 'Honorarvereinbarung',
      body:
'Vereinbarung zwischen {PHYSIO} und {PATIENT}:\n\n' +
'1. Die Behandlung erfolgt als Privatleistung. Die Höhe der Vergütung je Behandlung wird vor der ersten Behandlung mitgeteilt bzw. abgesprochen.\n\n' +
'2. Die Abrechnung erfolgt per Rechnung nach der Behandlung bzw. gesammelt. Rechnungen sind innerhalb von 14 Tagen ohne Abzug zu zahlen.\n\n' +
'3. Die Patientin / der Patient zahlt die Vergütung unabhängig davon, ob und in welcher Höhe eine private Krankenversicherung, Beihilfe oder Zusatzversicherung die Kosten erstattet. Eine Erstattung kann nicht zugesagt werden.\n\n' +
'4. Liegt eine ärztliche Verordnung zulasten der gesetzlichen Krankenversicherung vor und behandelt die Therapeutin / der Therapeut gesetzlich Versicherte, wird darüber vor Behandlungsbeginn gesondert gesprochen. Ohne eine solche Absprache gilt diese Honorarvereinbarung.\n\n' +
'5. Änderungen der Vergütung werden rechtzeitig vorher mitgeteilt.'
    },
    {
      key: 'termin', title: 'Terminvereinbarung & Ausfallregelung',
      body:
'Vereinbarung zwischen {PHYSIO} und {PATIENT}:\n\n' +
'1. Termine sind fest für die Patientin / den Patienten reserviert.\n\n' +
'2. Kann ein Termin nicht wahrgenommen werden, wird er spätestens 24 Stunden vorher abgesagt – per Nachricht in der App, telefonisch oder per E-Mail.\n\n' +
'3. Wird ein Termin nicht oder später als 24 Stunden vorher abgesagt und kann der Termin nicht anderweitig vergeben werden, kann ein Ausfallhonorar in Höhe der vereinbarten Vergütung berechnet werden. Dies gilt nicht, wenn die Patientin / der Patient das Versäumnis nicht zu vertreten hat (z. B. plötzliche Erkrankung, Unfall).\n\n' +
'4. Bei Verspätung verkürzt sich die Behandlungszeit entsprechend; die volle Vergütung bleibt bestehen.\n\n' +
'5. Bei Online-Terminen startet die Patientin / der Patient den Videoanruf pünktlich über die App.'
    },
    {
      key: 'datenschutz', title: 'Datenschutzinformation & Einwilligung',
      body:
'Verantwortlich für die Verarbeitung deiner Daten ist {PHYSIO}.\n\n' +
'1. Welche Daten?\nName, Kontaktdaten, Termine, Angaben zu Beschwerden und Behandlung (Gesundheitsdaten), Übungen, Schmerzangaben und Nachrichten aus der App.\n\n' +
'2. Wofür?\nFür die Behandlung, die Terminplanung, die Kommunikation, die Abrechnung und die gesetzlich vorgeschriebene Behandlungsdokumentation.\n\n' +
'3. Rechtsgrundlage\nBehandlungsvertrag (Art. 6 Abs. 1 lit. b DSGVO), gesetzliche Pflichten (Art. 6 Abs. 1 lit. c DSGVO) und für Gesundheitsdaten diese Einwilligung bzw. Art. 9 Abs. 2 lit. h DSGVO.\n\n' +
'4. Wo werden die Daten gespeichert?\nIn der PhysioPro-App bei technischen Dienstleistern, mit denen Verträge zur Auftragsverarbeitung bestehen. Videoanrufe laufen über einen Server in Deutschland und werden nicht gespeichert. Eine Weitergabe an Dritte erfolgt nur, wenn du zustimmst oder ein Gesetz es verlangt (z. B. an Ärzte nur mit deiner Zustimmung).\n\n' +
'5. Wie lange?\nDie Behandlungsdokumentation wird 10 Jahre nach Abschluss der Behandlung aufbewahrt (§ 630f BGB), Rechnungen nach Steuerrecht. Andere Daten werden gelöscht, wenn sie nicht mehr gebraucht werden.\n\n' +
'6. Deine Rechte\nDu hast das Recht auf Auskunft, Berichtigung, Löschung, Einschränkung, Datenübertragbarkeit und Widerspruch sowie das Recht auf Beschwerde bei einer Datenschutz-Aufsichtsbehörde.\n\n' +
'7. Einwilligung\nIch willige ein, dass meine Gesundheitsdaten wie oben beschrieben für meine Behandlung verarbeitet werden, auch über die App und per Videoanruf. Ich kann diese Einwilligung jederzeit für die Zukunft widerrufen, z. B. per Nachricht in der App.'
    }
  ];

  function hash(s) { var h = 5381; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return 'h' + (h >>> 0).toString(36); }
  function today() { return new Date().toLocaleDateString('de-DE'); }

  // Liste aus dem Physio-Profil (oder Standard), jeweils mit Version
  function raw(ti) {
    var src = ti && Array.isArray(ti.docs) && ti.docs.length ? ti.docs : D;
    return src.map(function (d) {
      var def = D.filter(function (x) { return x.key === d.key; })[0] || {};
      var title = d.title || def.title || 'Dokument', body = d.body != null ? d.body : def.body || '';
      return { key: d.key, title: title, body: body, on: d.on !== false, v: hash(title + '\n' + body) };
    });
  }
  function fill(s, vars) {
    return String(s || '').replace(/\{PHYSIO\}/g, vars.physio || 'deine Physiotherapeutin / dein Physiotherapeut')
      .replace(/\{PATIENT\}/g, vars.patient || 'Patient/in').replace(/\{DATUM\}/g, today());
  }
  window.PP_DOCS = {
    defaults: function () { return JSON.parse(JSON.stringify(D)); },
    raw: raw,
    forTherapist: function (ti, vars) {
      vars = vars || {}; vars.physio = vars.physio || (ti && ti.name) || '';
      return raw(ti).filter(function (d) { return d.on; }).map(function (d) { return { key: d.key, title: fill(d.title, vars), body: fill(d.body, vars), v: d.v }; });
    }
  };
})();
