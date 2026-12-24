// Baut index.json, die öffentlichen Seiten /wissen/… und die Sitemap aus wissen/daten/*.json
// Aufruf im Hauptordner: node wissen/build.mjs
import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
const D = path.dirname(new URL(import.meta.url).pathname), R = path.join(D, '..'), W = createRequire(import.meta.url)(path.join(R, 'pp-wissen.js'));
const J = f => JSON.parse(fs.readFileSync(path.join(D, f), 'utf8')), esc = W.esc, fail = [];
const kats = J('kategorien.json'), FO = J('fotos.json');
// Namen der Übungsbibliothek, damit keine erfundenen Übungen in Artikeln landen
globalThis.window = {}; new Function('window', fs.readFileSync(path.join(R, 'student/uebungen.js'), 'utf8'))(globalThis.window);
const namen = new Set([...globalThis.window.ST_UEBUNGEN.map(u => u.name), ...Object.keys(FO.fotos)]);
const arts = fs.readdirSync(path.join(D, 'daten')).filter(f => f.endsWith('.json') && f !== 'index.json').map(f => {
  const a = J('daten/' + f), e = m => fail.push(f + ': ' + m);
  if (a.slug + '.json' !== f) e('slug passt nicht zum Dateinamen');
  if (!kats.some(k => k.id === a.kat)) e('unbekannte Kategorie ' + a.kat);
  if (a.uebungen.length < 3 || a.uebungen.length > 4) e('3–4 Übungen nötig');
  a.uebungen.forEach(u => { if (!namen.has(u.name)) e('Übung nicht in der Bibliothek: ' + u.name); });
  if (a.bilder.length < 2) e('mindestens 2 Bilder nötig'); if (!a.quellen.length) e('Quellen fehlen');
  const refs = new Set([...JSON.stringify(a).matchAll(/\[(\d{1,2})\]/g)].map(m => +m[1]));
  refs.forEach(n => { if (!a.quellen[n - 1]) e('Quelle [' + n + '] fehlt'); }); a.quellen.forEach((q, i) => { if (!refs.has(i + 1)) e('Quelle ' + (i + 1) + ' wird nicht zitiert'); });
  a.srcs = a.bilder.map((b, i) => { const p = 'img/' + a.slug + '-' + (i + 1) + '.webp', ok = fs.existsSync(path.join(D, p)); if (!ok) console.log('Bild fehlt noch:', p); return ok ? '/wissen/' + p + '?v=' + fs.statSync(path.join(D, p)).size : ''; });
  return a;
}).sort((a, b) => b.datum.localeCompare(a.datum) || a.titel.localeCompare(b.titel, 'de'));
if (fail.length) { console.error(fail.join('\n')); process.exit(1); }
const fotos = {}; arts.forEach(a => a.uebungen.forEach(u => { if (FO.fotos[u.name]) fotos[u.name] = FO.basis + FO.fotos[u.name]; }));
const index = { kategorien: kats, artikel: arts.map(a => ({ slug: a.slug, titel: a.titel, kurz: a.kurz, kat: a.kat, stichworte: a.stichworte, datum: a.datum, bild: a.srcs.find(Boolean) || '', bilder: a.srcs })), fotos };
fs.writeFileSync(path.join(D, 'daten/index.json'), JSON.stringify(index)); W.setIndex(index);

const page = (t, d, url, body, ld, ogimg) => `<!DOCTYPE html>
<html lang="de">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(t)} | PhysioPro</title>
<meta name="description" content="${esc(d)}">
<link rel="canonical" href="https://physiopros.de${url}">
<meta name="robots" content="index,follow,max-image-preview:large">
<meta property="og:type" content="article"><meta property="og:site_name" content="PhysioPro"><meta property="og:locale" content="de_DE">
<meta property="og:title" content="${esc(t)}"><meta property="og:description" content="${esc(d)}"><meta property="og:url" content="https://physiopros.de${url}">
<meta property="og:image" content="https://physiopros.de${ogimg || '/og-image.jpg'}">
<meta name="theme-color" content="#1E3A5F">
<link rel="icon" type="image/png" href="/favicon.png"><link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;600;700;800&display=swap">
<link rel="stylesheet" href="/physiotherapie/seo.css?v=3"><link rel="stylesheet" href="/pp-wissen.css?v=1">
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>
</head>
<body>
<header class="top"><div class="top-in">
  <a class="brand" href="/app/"><img src="/icon-192.png" alt="" width="36" height="36">PhysioPro</a>
  <nav><a class="hide-m" href="/wissen/">Wissen</a><a class="hide-m" href="/?physio=1">Für Physios</a><a class="btn sm" href="/app/">Physio finden</a></nav>
</div></header>
<main style="padding-top:26px;padding-bottom:40px">${body}</main>
<footer><div class="foot">
  <a class="brand" href="/app/"><img src="/icon-192.png" alt="" width="28" height="28" style="width:28px;height:28px">PhysioPro</a>
  <a href="/app/">App für Patient:innen</a><a href="/?physio=1">Für Physiotherapeut:innen</a><a href="/student/">Für Studierende</a><a href="/wissen/">Wissen</a><a href="/physiotherapie/ratgeber/">Ratgeber</a><a href="/datenschutz/">Datenschutz</a><a href="/impressum/">Impressum</a>
</div></footer>
</body>
</html>
`;
const org = { '@type': 'Organization', name: 'PhysioPro', url: 'https://physiopros.de/' };
arts.forEach(a => {
  a.bilder.forEach((b, i) => { b.src = a.srcs[i]; });
  const url = `/wissen/${a.slug}/`, k = kats.find(x => x.id === a.kat);
  const ld = { '@context': 'https://schema.org', '@type': 'MedicalWebPage', headline: a.titel, description: a.kurz, url: 'https://physiopros.de' + url, inLanguage: 'de', datePublished: a.datum, dateModified: a.datum, publisher: org, citation: a.quellen.map(q => q.url), image: a.srcs.filter(Boolean).map(s => 'https://physiopros.de' + s) };
  fs.mkdirSync(path.join(D, a.slug), { recursive: true });
  fs.writeFileSync(path.join(D, a.slug, 'index.html'), page(a.titel, a.kurz, url, `<div class="kbw kbw-art"><div class="crumbs"><a href="/wissen/">Wissen</a> › <a href="/wissen/#${a.kat}">${esc(k.name)}</a></div>${W.artikelHtml(a, { rolle: 'web', fotos })}</div>`, ld, a.srcs.find(Boolean)));
});
const da = kats.filter(k => arts.some(a => a.kat === k.id)), kurz = 'Krankheitsbilder verständlich erklärt, mit passenden Übungen für zu Hause und Quellen.';
fs.writeFileSync(path.join(D, 'index.html'), page('Wissen: Krankheitsbilder und Übungen', kurz, '/wissen/', `<div class="kbw"><h1>Wissen</h1><p class="kbw-intro">${kurz}</p>${da.map(k => `<h2 id="${k.id}" style="scroll-margin-top:80px">${esc(k.name)}</h2><div class="kbw-grid">${index.artikel.filter(a => a.kat === k.id).map(W.card).join('')}</div>`).join('')}</div>`, { '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'Wissen', url: 'https://physiopros.de/wissen/', inLanguage: 'de', publisher: org }));
const sm = path.join(R, 'sitemap.xml'); let x = fs.readFileSync(sm, 'utf8').replace(/\s*<url><loc>https:\/\/physiopros\.de\/wissen\/[^\n]*<\/url>/g, '');
const neu = arts[0].datum; x = x.replace('\n</urlset>', [['', neu], ...arts.map(a => [a.slug + '/', a.datum])].map(([p, d]) => `\n  <url><loc>https://physiopros.de/wissen/${p}</loc><lastmod>${d}</lastmod></url>`).join('') + '\n</urlset>');
fs.writeFileSync(sm, x); console.log(arts.length, 'Artikel gebaut');
