# Wissen: Krankheitsbilder

Öffentlich unter `/wissen/`, in der Physio-App, Studierenden-App und Patienten-App über `/pp-wissen.js`.

## Neue Artikel (10 pro Tag)

1. Themen: die nächsten 10 aus `themen.json`, die noch nicht in `daten/` liegen.
2. Quellen suchen und lesen: gelenk-klinik.de, flexikon.doccheck.com, kenhub.com, aok.de, ergänzend gesundheitsinformation.de und große deutsche Patientenorganisationen. In eigenen Worten schreiben, keine Sätze übernehmen. Zahlen und Fristen nur mit Quelle `[n]`. Widersprechen sich Quellen, vorsichtig formulieren.
3. Datei `daten/<slug>.json` nach dem Muster der vorhandenen Artikel (Aufbau von `hueft-tep.json` lesen). Deutsch, du-Form, kurze Sätze, keine Emojis. `geprueft` bleibt leer, bis Nika den Artikel ausdrücklich fachlich freigibt.
4. 3–4 Übungen mit exaktem Namen aus der Bibliothek, bevorzugt mit Foto (`fotos.json`). Dosis, Phase und Vorsicht passend zur Erkrankung, sichere Varianten wählen.
5. 3 Einträge in `bilder` mit spanischem `prompt` für Gemini: der erste für das Titelbild, der zweite und dritte für die Abschnitte mit `"bild":2` und `"bild":3`. Nika sieht sie in der App unter „Fotos bearbeiten“ und kann sie dort kopieren (den Stilsatz hängt `pp-wissen.js` an).
6. `node wissen/build.mjs` prüft alles und baut Seiten, `daten/index.json` und `sitemap.xml`. Danach committen und direkt auf `main` veröffentlichen. Artikel ohne Fotos sind in Ordnung.

## Fotos

Nika fügt Titelbild und Fotos selbst hinzu: Physio-App, Wissen, Artikel öffnen, „Fotos bearbeiten“. Sie liegen im Supabase-Speicher (`avatars/<Admin>/wissen/`, Zuordnung in `bilder.json`), nicht im Repository. Der Schlüssel eines Fotos ist die Abschnittsüberschrift: Überschriften veröffentlichter Artikel deshalb nicht ändern, sonst verschwindet das Foto.

## Sprachen

Artikel werden nur auf Deutsch geschrieben. In den Apps übersetzt `pp-wissen.js` sie beim ersten Öffnen in die eingestellte Sprache (Edge Function `plattform`, Aktion `translate`), das Ergebnis wird für alle gespeichert. Zahlen dürfen dabei nicht verändert werden, deshalb im Text Zahlen möglichst als Ziffern schreiben. Übersetzt wird Zeile für Zeile ohne Zusammenhang: Jede Zeile und jeder Listenpunkt muss für sich allein eindeutig sein (nicht „Mittel:“, sondern „Mittlere Reizbarkeit:“). Neue feste Texte oder Fachgebiete in `sprachen.json` in allen 10 Sprachen (en, es, fr, it, ar, tr, uk, ru, pl, ka) ergänzen. Deutsch (Schweiz) entsteht automatisch aus dem deutschen Text.

Neue feste Texte der Physio- und Studierenden-App: in `i18n/quelltexte.json` ergänzen, übersetzen lassen und `PAKET` in `pp-i18n.js` erhöhen.
