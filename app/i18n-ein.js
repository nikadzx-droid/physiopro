// PhysioPro Patienten-App – Texte der Seite „Ich“ (alle Sprachen)
(function (L) {
  if (!L) return;
  var N = {
    de: ['Ich', 'Übungen, Punkte und Schmerz', 'Artikel über Beschwerden', 'Andere Therapeuten und Angebote', 'Sprache, Benachrichtigungen, Datenschutz', 'Mein Standort'],
    en: ['Me', 'Exercises, points and pain', 'Articles about health problems', 'Other therapists and services', 'Language, notifications, privacy', 'My location'],
    es: ['Yo', 'Ejercicios, puntos y dolor', 'Artículos sobre dolencias', 'Otros terapeutas y servicios', 'Idioma, avisos y privacidad', 'Mi ubicación'],
    tr: ['Ben', 'Egzersizler, puanlar ve ağrı', 'Rahatsızlıklar hakkında yazılar', 'Diğer terapistler ve hizmetler', 'Dil, bildirimler, gizlilik', 'Konumum'],
    uk: ['Я', 'Вправи, бали та біль', 'Статті про захворювання', 'Інші терапевти та послуги', 'Мова, сповіщення, захист даних', 'Моє місцезнаходження'],
    ru: ['Я', 'Упражнения, баллы и боль', 'Статьи о заболеваниях', 'Другие терапевты и услуги', 'Язык, уведомления, защита данных', 'Моё местоположение'],
    pl: ['Ja', 'Ćwiczenia, punkty i ból', 'Artykuły o dolegliwościach', 'Inni terapeuci i usługi', 'Język, powiadomienia, prywatność', 'Moja lokalizacja'],
    ka: ['მე', 'ვარჯიშები, ქულები და ტკივილი', 'სტატიები დაავადებებზე', 'სხვა თერაპევტები და სერვისები', 'ენა, შეტყობინებები, კონფიდენციალურობა', 'ჩემი ადგილმდებარეობა'],
    fr: ['Moi', 'Exercices, points et douleur', 'Articles sur les troubles de santé', 'Autres thérapeutes et services', 'Langue, notifications, confidentialité', 'Ma position'],
    it: ['Io', 'Esercizi, punti e dolore', 'Articoli sui disturbi', 'Altri terapisti e servizi', 'Lingua, notifiche, privacy', 'La mia posizione'],
    ar: ['أنا', 'التمارين والنقاط والألم', 'مقالات عن المشكلات الصحية', 'معالجون وخدمات أخرى', 'اللغة والإشعارات والخصوصية', 'موقعي']
  };
  N['de-CH'] = N.de;
  Object.keys(N).forEach(function (l) { if (L[l]) ['navMe', 'ichProgS', 'ichWisS', 'ichFindS', 'ichSetS', 'meinOrt'].forEach(function (k, i) { L[l][k] = N[l][i]; }); });
})(window.LP_I18N);
