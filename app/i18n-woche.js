// Texte: Wochenplan mit Ruhetagen
(function (L) {
  'use strict'; if (!L) return;
  var K = ['weekT', 'restT', 'restS', 'onDays'];
  var N = {
    de: ['Deine Woche', 'Ruhetag', 'Heute darf sich dein Körper erholen. Weiter geht es am {d}.', 'An diesen Tagen dran'],
    en: ['Your week', 'Rest day', 'Your body gets to recover today. Next exercises: {d}.', 'Scheduled for'],
    es: ['Tu semana', 'Día de descanso', 'Hoy tu cuerpo descansa. Sigues el {d}.', 'Te toca estos días'],
    tr: ['Haftan', 'Dinlenme günü', 'Bugün vücudun dinleniyor. Sıradaki egzersizler: {d}.', 'Yapılacağı günler'],
    uk: ['Твій тиждень', 'День відпочинку', 'Сьогодні твоє тіло відпочиває. Наступні вправи: {d}.', 'Заплановано на'],
    ru: ['Твоя неделя', 'День отдыха', 'Сегодня твоё тело отдыхает. Следующие упражнения: {d}.', 'Запланировано на'],
    pl: ['Twój tydzień', 'Dzień odpoczynku', 'Dziś twoje ciało odpoczywa. Następne ćwiczenia: {d}.', 'Zaplanowane na'],
    ka: ['შენი კვირა', 'დასვენების დღე', 'დღეს შენი სხეული ისვენებს. შემდეგი ვარჯიშები: {d}.', 'დაგეგმილი დღეები'],
    fr: ['Ta semaine', 'Jour de repos', 'Aujourd’hui, ton corps récupère. Prochains exercices : {d}.', 'Prévu ces jours'],
    it: ['La tua settimana', 'Giorno di riposo', 'Oggi il tuo corpo recupera. Prossimi esercizi: {d}.', 'In programma nei giorni'],
    ar: ['أسبوعك', 'يوم راحة', 'اليوم يستريح جسمك. التمارين التالية: {d}.', 'مقرر في هذه الأيام']
  };
  N['de-CH'] = N.de;
  Object.keys(N).forEach(function (l) { if (L[l]) K.forEach(function (k, i) { L[l][k] = N[l][i]; }); });
})(window.LP_I18N);
