# Wissen: Krankheitsbilder

Öffentlich unter `/wissen/`, in der Physio-App, Studierenden-App und Patienten-App über `/pp-wissen.js`.

## Neue Artikel (4 pro Tag)

1. Themen: die nächsten 4 aus `themen.json`, die weder in `daten/` noch auf einem Branch `wissen/*` liegen (`git ls-remote --heads origin 'wissen/*'`).
2. Quellen suchen und lesen: gelenk-klinik.de, flexikon.doccheck.com, kenhub.com, aok.de, ergänzend gesundheitsinformation.de und große deutsche Patientenorganisationen. In eigenen Worten schreiben, keine Sätze übernehmen. Zahlen und Fristen nur mit Quelle `[n]`. Widersprechen sich Quellen, vorsichtig formulieren.
3. Datei `daten/<slug>.json` nach dem Muster der vorhandenen Artikel (Aufbau von `hueft-tep.json` lesen). Deutsch, du-Form, kurze Sätze, keine Emojis. `geprueft` bleibt leer, bis Nika den Artikel ausdrücklich fachlich freigibt.
4. 3–4 Übungen mit exaktem Namen aus der Bibliothek, bevorzugt mit Foto (`fotos.json`). Dosis, Phase und Vorsicht passend zur Erkrankung, sichere Varianten wählen.
5. 3 Bilder je Artikel mit spanischem `prompt` für Gemini, `alt` und `text` auf Deutsch.
6. `node wissen/build.mjs` prüft alles und baut Seiten, `daten/index.json` und `sitemap.xml`. Danach committen.

Ohne Bilder geht ein neuer Artikel nicht auf `main`, sondern auf den Branch `wissen/JJJJ-MM-TT`.

## Bilder

Gemini-Bilder als `img/<slug>-1.webp` bis `-3.webp` speichern (1600 px breit, WebP Qualität 82), ansehen und fachlich prüfen, `node wissen/build.mjs`, dann auf `main` veröffentlichen.

Stil, an jeden Prompt anhängen:

> Ilustración médica realista y limpia, dibujo en tonos grises con la zona importante en rojo anaranjado, fondo blanco puro, luz suave, anatomía correcta, formato horizontal 16:9, alta resolución. Sin texto, sin letras, sin números, sin logotipos y sin marcas de agua.
