// PhysioPro – App-weite Feinschliffe (Physio-App)
// • Zurück-Pfeil in jedem Fenster und auf jeder Seite (führt dorthin zurück, wo man herkam – auch ins Menü)
// • Hintergrund bewegt sich nicht mehr, wenn ein Fenster offen ist
// • Rechnungen werden nur in Lexware geschrieben (keine Rechnungen in der App)
// • Dunkelmodus: Statusleiste oben, Menü/Einstellungen, Übungsbilder
// • Dokumente der Patientenakte: saubere Liste mit Lösch-Symbol
(function () {
  'use strict';
  var LEX = 'https://app.lexware.de/dashboard';
  var D = document, H = D.documentElement;
  var BACK = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>';
  var EXT = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 4h6v6"/><path d="M20 4l-9 9"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>';

  /* ───────────── Stile ───────────── */
  var css = D.createElement('style'); css.id = 'pp-fix-css';
  css.textContent = [
    // Kein dunkler „Punkt“ mehr oben rechts auf Übungskarten/-bildern
    '.uebung-card::after{display:none!important;content:none!important}',
    // Fenster: Scrollen bleibt im Fenster, der Hintergrund bewegt sich nicht
    'html.ppf-lock,html.ppf-lock body{overflow:hidden!important;overscroll-behavior:none!important}',
    'html.ppf-lock body{position:fixed!important;left:0;right:0;width:100%}',
    'html.ppf-lock #ppc-bub{display:none!important}',
    '.ppf-ov,.ppf-ov .modal,#pph,.pph-in{overscroll-behavior:contain;-webkit-overflow-scrolling:touch}',
    // Zurück-Pfeil (Fenster + Kopfzeile)
    '.ppf-back{width:42px;height:42px;min-width:42px;border-radius:14px;border:1px solid var(--border,#DDE1E7);background:var(--white,#fff);color:var(--text,#1B2230);display:inline-flex;align-items:center;justify-content:center;padding:0;cursor:pointer;flex:none;box-shadow:0 4px 12px rgba(27,34,48,.06);margin-right:10px;vertical-align:middle;-webkit-tap-highlight-color:transparent}',
    '.ppf-back:active{transform:scale(.94)}',
    '.ppf-back.ppf-float{position:fixed;left:max(12px,env(safe-area-inset-left));top:calc(10px + env(safe-area-inset-top));z-index:2147483000;margin:0;box-shadow:0 8px 20px rgba(27,34,48,.18)}',
    '#ppf-tback{display:none}#ppf-tback.on{display:inline-flex}.topbar-left:has(#ppf-tback.on) .logo-mark{display:none!important}',
    '.prx-h{display:flex;align-items:center;gap:8px}.prx-h b{flex:1}',
    '.modal-header .ppf-back+h3,.modal-header .ppf-back+*{min-width:0}',
    // Schließen-Knopf der Patientenakte: rund und ruhig
    '.pda-x{display:inline-flex!important;align-items:center;justify-content:center;width:42px!important;height:42px!important;border-radius:14px!important;font-size:0!important;padding:0!important}',
    '.pda-x::before{content:"";width:18px;height:18px;background:currentColor;-webkit-mask:url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 24 24%27 fill=%27none%27 stroke=%27black%27 stroke-width=%272.4%27 stroke-linecap=%27round%27%3E%3Cpath d=%27M6 6l12 12M18 6L6 18%27/%3E%3C/svg%3E") center/contain no-repeat;mask:url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 24 24%27 fill=%27none%27 stroke=%27black%27 stroke-width=%272.4%27 stroke-linecap=%27round%27%3E%3Cpath d=%27M6 6l12 12M18 6L6 18%27/%3E%3C/svg%3E") center/contain no-repeat}',
    '.pda-top .ppf-back{margin-right:0}',
    // Dokumente
    '.ppd-list{display:flex;flex-direction:column}',
    '.ppd-row{display:flex;align-items:center;gap:12px;padding:12px 0;border-bottom:1px solid var(--border,#DDE1E7)}.ppd-row:last-child{border-bottom:0}',
    '.ppd-open{border:0;padding:0;background:none;cursor:pointer;flex:none;border-radius:14px}',
    '.ppd-th{width:56px;height:56px;border-radius:14px;object-fit:cover;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;flex:none;border:1px solid var(--border,#DDE1E7);background:var(--silver,#EEF2FB)}',
    '.ppd-pdf{color:#C2410C;background:#FFF1E8;border-color:#FAD7C3;font-size:.62rem;font-weight:900;letter-spacing:.04em}',
    '.ppd-spin{position:relative;background:var(--silver,#EEF2FB)}.ppd-spin::after{content:"";width:22px;height:22px;border-radius:50%;border:3px solid rgba(47,102,240,.25);border-top-color:#2F66F0;animation:ppdSpin .8s linear infinite}',
    '@keyframes ppdSpin{to{transform:rotate(360deg)}}',
    '.ppd-tx{flex:1;min-width:0}.ppd-tx b{display:block;font-size:.95rem;font-weight:800;color:var(--navy,#1B2230);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ppd-tx small{display:block;font-size:.78rem;color:var(--muted,#4A5363);margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.is-pending .ppd-tx small{color:#2F66F0;font-weight:700}',
    '.ppd-btn{height:42px;padding:0 16px;border-radius:14px;border:1px solid var(--border,#DDE1E7);background:var(--white,#fff);color:#2459E6;font:inherit;font-size:.88rem;font-weight:800;cursor:pointer;flex:none}',
    '.ppd-del{width:42px;height:42px;border-radius:14px;border:1px solid #F6D3D3;background:#FDF0F0;color:#C62828;display:inline-flex;align-items:center;justify-content:center;padding:0;cursor:pointer;flex:none}',
    '.ppd-del:active,.ppd-btn:active{transform:scale(.95)}',
    '.ppd-empty{font-size:.88rem;color:var(--muted,#4A5363);padding:10px 0;line-height:1.45}',
    '@media(max-width:430px){.ppd-row{gap:10px}.ppd-btn{padding:0 12px;font-size:.85rem}.ppd-th{width:50px;height:50px}}',
    '#ppd-view{position:fixed;inset:0;z-index:12000;background:#0B1226;display:none;flex-direction:column}#ppd-view.show{display:flex}',
    '.ppd-vhd{display:flex;align-items:center;gap:12px;padding:calc(10px + env(safe-area-inset-top)) 14px 10px;color:#fff}.ppd-vhd b{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.ppd-vx{width:44px;height:44px;border-radius:14px;border:0;background:rgba(255,255,255,.14);color:#fff;display:inline-flex;align-items:center;justify-content:center;cursor:pointer}',
    '.ppd-vdl{height:44px;padding:0 16px;border-radius:14px;background:rgba(255,255,255,.14);color:#fff;font-weight:800;display:inline-flex;align-items:center;text-decoration:none}',
    '.ppd-vimg{flex:1;min-height:0;display:flex;align-items:center;justify-content:center;padding:8px 8px calc(16px + env(safe-area-inset-bottom));overflow:auto}.ppd-vimg img{max-width:100%;max-height:100%;object-fit:contain;border-radius:8px}',
    // App & Chat in der Patientenakte: Hinweise + normales Chatfenster
    '.pta{background:transparent!important;padding:0!important;gap:12px!important}',
    '.pta-note{display:flex;gap:10px;align-items:flex-start;padding:10px 12px;border-radius:14px;font-size:.85rem;line-height:1.4;margin-bottom:8px}.pta-note svg{flex:none;margin-top:1px}.pta-note b{display:block;font-weight:800}.pta-note div{flex:1;min-width:0}',
    '.pta-note.warn{background:#FFF4E0;color:#7A4100}.pta-note.ok{background:#E3F4EC;color:#11603A}',
    '.pta-note button{border:0;background:rgba(255,255,255,.75);color:inherit;font:inherit;font-size:.8rem;font-weight:800;border-radius:10px;padding:6px 10px;cursor:pointer;flex:none}',
    '.pta-chatbox{display:flex;flex-direction:column;border:1px solid var(--border,#DDE1E7);border-radius:20px;overflow:hidden;background:var(--white,#fff)}',
    '.pta-chathd{display:flex;align-items:center;gap:10px;padding:10px 12px;border-bottom:1px solid var(--border,#DDE1E7)}.pta-chathd b{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.pta-cav{width:36px;height:36px;border-radius:50%;background:#E6EEFF;color:#2F66F0;font-weight:800;font-size:.8rem;display:inline-flex;align-items:center;justify-content:center;flex:none}',
    '.pta-ib{width:42px;height:42px;border-radius:14px;border:0;background:#E6EEFF;color:#2F66F0;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;flex:none}',
    '.pta-chatbox .pta-chat{max-height:none!important;height:min(52vh,460px);border-radius:0!important;background:var(--silver,#EEF2FB)!important;padding:12px!important;gap:8px!important}',
    '.pta-chatbox .pta-b{border-radius:18px;padding:9px 13px;box-shadow:0 2px 6px rgba(27,34,48,.05)}.pta-chatbox .pta-b.me{border-bottom-right-radius:6px}.pta-chatbox .pta-b.them{background:var(--white,#fff)!important;border-bottom-left-radius:6px}',
    '.pta-compose{display:flex;gap:8px;align-items:flex-end;padding:8px;border-top:1px solid var(--border,#DDE1E7);background:var(--white,#fff)}',
    '.pta-compose textarea{flex:1;min-width:0;min-height:44px!important;max-height:140px;resize:none!important;border-radius:22px!important;padding:11px 14px!important;font:inherit;border:1px solid var(--border,#DDE1E7);background:var(--silver,#EEF2FB);color:inherit}',
    '.pta-send{width:44px;height:44px;border-radius:50%;border:0;background:linear-gradient(135deg,#4A86FF,#2652D9);color:#fff;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;flex:none;box-shadow:0 6px 14px rgba(47,102,240,.35)}',
    'details.pta-plan{border:1px solid var(--border,#DDE1E7);border-radius:16px;padding:0 14px;background:var(--white,#fff)}details.pta-plan[open]{padding-bottom:14px}',
    'details.pta-plan summary{cursor:pointer;font-weight:800;padding:12px 0;list-style:none;display:flex;justify-content:space-between;align-items:center}details.pta-plan summary::-webkit-details-marker{display:none}details.pta-plan summary::after{content:"›";font-size:1.4rem;color:var(--muted);transition:transform .2s}details.pta-plan[open] summary::after{transform:rotate(90deg)}',
    'details.pta-plan textarea{width:100%;box-sizing:border-box;margin-bottom:8px}',
    'html[data-theme="dark"] .pta-note.warn{background:#3A2C10;color:#FDBA74}html[data-theme="dark"] .pta-note.ok{background:#123A2A;color:#6EE7A8}html[data-theme="dark"] .pta-note button{background:rgba(255,255,255,.1)}',
    'html[data-theme="dark"] .pta-chatbox,html[data-theme="dark"] .pta-compose,html[data-theme="dark"] details.pta-plan{background:var(--pd-card,#1E2438);border-color:var(--pd-line,#2D3348)}',
    'html[data-theme="dark"] .pta-chathd{border-color:var(--pd-line,#2D3348)}html[data-theme="dark"] .pta-chatbox .pta-chat{background:var(--pd-bg,#111622)!important}',
    'html[data-theme="dark"] .pta-chatbox .pta-b.them{background:var(--pd-raised,#252D42)!important;color:var(--pd-text,#E8EAF0)}',
    'html[data-theme="dark"] .pta-compose textarea{background:var(--pd-raised,#252D42);border-color:var(--pd-line,#2D3348)}',
    'html[data-theme="dark"] .pta-cav,html[data-theme="dark"] .pta-ib{background:#1B2B47;color:#A9C3FF}',
    // Neue Patienten aus der App: Name/E-Mail ganz sichtbar, Knopf darunter
    '#pp-start-extra .st-h{margin:6px 0 12px!important}#pp-start-extra>div>.pp-card+.pp-card{margin-top:10px}',
    '.pp-card.pp-newpat{flex-direction:column!important;align-items:stretch!important;gap:12px!important;padding:16px!important}',
    '.pp-np-top{display:flex;align-items:center;gap:12px;min-width:0}.pp-np-top .av{width:48px!important;height:48px!important;flex:none}',
    '.pp-np-tx{flex:1;min-width:0}.pp-np-tx b{display:block;font-size:1.02rem;font-weight:800;overflow-wrap:anywhere}.pp-np-tx span{display:block;color:var(--muted);font-size:.86rem;overflow-wrap:anywhere;line-height:1.35}',
    '.pp-newpat .btn{width:100%;min-height:48px;border-radius:14px;font-weight:800;justify-content:center}',
    '@media(min-width:700px){.pp-card.pp-newpat{flex-direction:row!important;align-items:center!important}.pp-newpat .btn{width:auto;padding:0 20px}}',
    // Dunkelmodus: Logo blau wie im Hellmodus, ruhigerer Begrüßungsbereich
    'html[data-theme="dark"] .logo-mark{background:linear-gradient(135deg,#4A86FF,#2652D9)!important;border-color:transparent!important}html[data-theme="dark"] .logo-mark svg{stroke:#fff!important;color:#fff!important}',
    'html[data-theme="dark"] .db-hero{background:linear-gradient(135deg,#22345F 0%,#1B2A4E 100%)!important;box-shadow:0 10px 24px rgba(0,0,0,.35)!important;border:1px solid #2D3F6B}',
    'html[data-theme="dark"] .db-hero .db-date,html[data-theme="dark"] .db-hero p{color:#AFC2E8!important}html[data-theme="dark"] .db-hero h1{color:#F1F4FA!important}',
    'html[data-theme="dark"] .db-hero .db-qa button{background:rgba(255,255,255,.07)!important;border:1px solid rgba(255,255,255,.14)!important;color:#E8EAF0!important}',
    'html[data-theme="dark"] .db-hero .db-qa button.pri{background:#3F6FE8!important;border-color:#3F6FE8!important;color:#fff!important}',
    // Kalender: Terminstatus sichtbar; doppeltes Feld „Status“ ausblenden (die Knöpfe „Terminstatus“ reichen)
    '#quick-modal.in-tk div:has(> #qm-status){display:none!important}',
    '.dw-ev.st-done{background:#DCFCE7!important;border-left-color:#16A34A!important;color:#14532D!important}.dw-ev.st-done b,.dw-ev.st-done .dc-l1{color:#14532D!important}',
    '.dw-ev.st-off{opacity:.55;background:repeating-linear-gradient(45deg,rgba(148,163,184,.18) 0 6px,rgba(148,163,184,.06) 6px 12px)!important}.dw-ev.st-off .dc-l1,.dw-ev.st-off .dc-m1,.dw-ev.st-off .dw-art{text-decoration:line-through}',
    '.dc-ok{font-style:normal;display:inline-flex;align-items:center;justify-content:center;width:14px;height:14px;border-radius:50%;background:#16A34A;color:#fff;font-size:9px;font-weight:900;margin-right:3px;vertical-align:1px}',
    'html[data-theme="dark"] .dw-ev.st-done{background:#123A2A!important;border-left-color:#3DD598!important;color:#C9F5DD!important}html[data-theme="dark"] .dw-ev.st-done b,html[data-theme="dark"] .dw-ev.st-done .dc-l1{color:#C9F5DD!important}',
    '.ppd-acts{display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end}.ppd-acts .btn{display:inline-flex;align-items:center;gap:6px;margin:0}',
    '.pda-pane[data-pane="dok"] .card-header{flex-wrap:wrap;gap:10px}',
    '#pda-signed div{flex-wrap:wrap}#pda-signed button{white-space:nowrap}',
    'html[data-theme="dark"] #pda-signed>div{background:#1B2B47!important;color:#E8EAF0!important}html[data-theme="dark"] #pda-signed>div div{border-color:rgba(255,255,255,.1)!important}',
    // Anmeldung: Tablet = Karte schwebt auf Blau; Laptop = zweigeteilt (links Marke, rechts Formular)
    '@media(min-width:700px){#sy-ov{background:radial-gradient(120% 80% at 80% 0%,#3B6FD8 0%,#1F4FB0 45%,#163A86 100%)!important}#sy-ov .syh{background:none!important;padding-bottom:70px!important}#sy-ov .sycard{flex:none!important;border-radius:30px!important;margin:-40px auto 40px!important;max-width:480px!important;padding:30px 30px 26px!important;box-shadow:0 30px 60px rgba(8,24,70,.35)}}',
    '@media(min-width:1000px){#sy-ov{flex-direction:row!important;align-items:stretch!important}#sy-ov .syh{flex:1 1 55%;display:flex;flex-direction:column;justify-content:center;text-align:left!important;padding:48px 6vw!important}',
    '#sy-ov .syorb{display:none!important}#sy-ov .sytop{position:fixed!important;top:24px;left:6vw;right:32px;max-width:none!important;margin:0!important;z-index:3}#sy-ov .sybrand{justify-content:flex-start!important}#sy-ov .syh h2{font-size:2.3rem!important;max-width:16ch}#sy-ov .syh p{font-size:1.1rem}',
    '#sy-ov .sycard{align-self:center;margin:0 6vw 0 0!important;width:440px!important;max-width:440px!important}#sy-ov .syfeat{display:flex!important}}',
    '@media(min-width:700px) and (max-width:999px){#sy-ov{justify-content:center!important}}',
    // Patientenakte auf Tablet/Laptop: großes Fenster mit fester Höhe, Inhalt scrollt
    '@media(min-width:700px){#patient-detail-overlay .modal{width:min(900px,94vw)!important;max-width:900px!important;height:min(88vh,980px)!important;max-height:88vh!important}}',
    '#sy-ov .syfeat{display:none;position:relative;flex-direction:column;gap:12px;margin:30px 0 0;padding:0;list-style:none}#sy-ov .syfeat li{display:flex;align-items:center;gap:12px;color:#E6EEFF;font-weight:700;font-size:1rem}#sy-ov .syfeat i{width:36px;height:36px;border-radius:12px;background:rgba(255,255,255,.14);border:1px solid rgba(255,255,255,.18);color:#fff;display:inline-flex;align-items:center;justify-content:center;font-style:normal;flex:none}',
    // Patientenliste
    '#page-patienten .pl-head{display:flex;gap:10px;align-items:center;margin-bottom:8px}',
    '.pl-search{flex:1;display:flex;align-items:center;gap:10px;height:50px;padding:0 16px;border-radius:16px;background:var(--white,#fff);box-shadow:0 8px 20px rgba(31,64,140,.07);color:var(--muted)}',
    '.pl-search input{flex:1;min-width:0;border:0!important;background:transparent!important;box-shadow:none!important;font:inherit;font-size:16px;color:var(--text);outline:none;padding:0!important;height:auto!important}',
    '.pl-add{height:50px;border-radius:16px!important;display:inline-flex!important;align-items:center;gap:6px;padding:0 18px!important;white-space:nowrap;font-weight:800}',
    '.pl-count{font-size:.82rem;font-weight:700;color:var(--muted);margin:4px 4px 10px}',
    '.pl-list{display:grid;grid-template-columns:minmax(0,1fr);gap:10px}@media(min-width:900px){.pl-list{grid-template-columns:repeat(2,minmax(0,1fr))}.pl-letter{display:none}}@media(min-width:1400px){.pl-list{grid-template-columns:repeat(3,minmax(0,1fr))}}',
    '.pl-letter{font-size:.78rem;font-weight:900;letter-spacing:.08em;color:var(--primary,#2F66F0);margin:8px 6px -2px}',
    '.pl-card{display:flex;flex-direction:column;gap:10px;padding:14px;border-radius:22px;background:var(--white,#fff);box-shadow:0 10px 24px rgba(31,64,140,.07);border:1px solid transparent;transition:border-color .15s}.pl-card:hover{border-color:#C9D7F7}',
    '.pl-main{display:flex;align-items:center;gap:12px;border:0;background:none;padding:0;text-align:left;font:inherit;color:inherit;cursor:pointer;min-width:0}',
    '.pl-av{width:48px;height:48px;border-radius:16px;display:inline-flex;align-items:center;justify-content:center;font-weight:800;font-size:1rem;flex:none}',
    '.pl-tx{flex:1;min-width:0}.pl-tx b{display:block;font-size:1.02rem;font-weight:800;color:var(--navy,#1B2230);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.pl-meta{display:flex;flex-wrap:wrap;align-items:center;gap:4px 8px;margin-top:3px}.pl-meta small{font-size:.8rem;color:var(--muted)}',
    '.pl-chip{font-style:normal;font-size:.74rem;font-weight:700;background:#EEF2FB;color:#3A4A6B;border-radius:999px;padding:2px 9px;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '.pl-acts{display:flex;gap:8px}.pl-btn{flex:1;display:inline-flex;align-items:center;justify-content:center;gap:6px;height:40px;border-radius:12px;border:1px solid var(--border,#DDE1E7);background:var(--white,#fff);color:var(--text);font:inherit;font-size:.85rem;font-weight:700;cursor:pointer;text-decoration:none}',
    '.pl-btn svg{width:16px;height:16px}.pl-btn.pl-ic{flex:0 0 40px;padding:0!important;display:flex!important;align-items:center!important;justify-content:center!important;line-height:0}.pl-btn.pl-ic svg{display:block;margin:0!important}.pl-btn.pl-del{color:#C62828;border-color:#F6D3D3;background:#FDF0F0}',
    '.pl-empty{flex-direction:column;align-items:center;text-align:center;gap:8px;padding:40px 20px;border-radius:24px;background:var(--white,#fff)}.pl-empty p{margin:0;color:var(--muted)}.pl-eic{width:64px;height:64px;border-radius:20px;background:#E6EEFF;color:#2F66F0;display:flex;align-items:center;justify-content:center}',
    '.pl-none{padding:30px;text-align:center;color:var(--muted);background:var(--white,#fff);border-radius:20px}',
    'html[data-theme="dark"] .pl-search,html[data-theme="dark"] .pl-card,html[data-theme="dark"] .pl-empty,html[data-theme="dark"] .pl-none{background:var(--pd-card,#1E2438);box-shadow:none;border-color:var(--pd-line,#2D3348)}',
    'html[data-theme="dark"] .pl-tx b{color:var(--pd-text,#E8EAF0)}html[data-theme="dark"] .pl-chip{background:var(--pd-raised,#252D42);color:var(--pd-soft,#C9D3E3)}',
    'html[data-theme="dark"] .pl-btn{background:var(--pd-raised,#252D42);border-color:var(--pd-line,#2D3348);color:var(--pd-text,#E8EAF0)}html[data-theme="dark"] .pl-btn.pl-del{background:#3A1E22;border-color:#5A2A30;color:#FF8A80}',
    'html[data-theme="dark"] .pl-av{filter:saturate(.9) brightness(.95)}html[data-theme="dark"] .pl-eic{background:#1B2B47;color:#A9C3FF}',
    // Rechnungen → Lexware
    '.pda-tabs button[data-t="rech"]::after{content:" ↗";font-weight:800}',
    '.pda-pane[data-pane="rech"]>*:not(.ppf-lex){display:none!important}',
    '.ppf-lex{display:flex;flex-direction:column;align-items:flex-start;gap:10px;padding:20px;border-radius:24px;background:linear-gradient(135deg,#5B8DFF 0%,#2F66F0 55%,#2450CF 100%);color:#fff;box-shadow:0 14px 30px rgba(47,102,240,.3)}',
    '.ppf-lex b{font-size:1.15rem;font-weight:800}.ppf-lex p{margin:0;font-size:.9rem;line-height:1.45;color:#E6EEFF}',
    '.ppf-lex a{display:inline-flex;align-items:center;gap:8px;height:46px;padding:0 18px;border-radius:14px;background:#fff;color:#2459E6!important;font-weight:800;text-decoration:none;margin-top:4px}',
    // Menü (Kachel-Ansicht): ganzes Fenster sichtbar, auch ganz unten
    '@media(max-width:600px){#pph{display:none;padding:0!important}#pph.show{display:block!important}#pph .pph-in{min-height:100%;min-height:100dvh;box-sizing:border-box;padding-top:calc(14px + env(safe-area-inset-top))!important;padding-bottom:calc(110px + env(safe-area-inset-bottom))!important}}',
    '.pph-hd h2{display:flex;align-items:center;gap:10px}',
    '.pph-back{display:inline-flex!important;align-items:center;justify-content:center;font-size:0!important;padding:0!important;width:42px!important;height:42px!important;border-radius:14px!important}',
    '.pph-back::before{content:"";width:22px;height:22px;background:currentColor;-webkit-mask:url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 24 24%27 fill=%27none%27 stroke=%27black%27 stroke-width=%272.4%27 stroke-linecap=%27round%27 stroke-linejoin=%27round%27%3E%3Cpath d=%27M15 18l-6-6 6-6%27/%3E%3C/svg%3E") center/contain no-repeat;mask:url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 24 24%27 fill=%27none%27 stroke=%27black%27 stroke-width=%272.4%27 stroke-linecap=%27round%27 stroke-linejoin=%27round%27%3E%3Cpath d=%27M15 18l-6-6 6-6%27/%3E%3C/svg%3E") center/contain no-repeat}',
    '.ppf-back svg{display:block;margin:0 auto}',
    '#ppc .hd .ppf-back{width:34px;height:34px;min-width:34px;margin:0;background:rgba(255,255,255,.14);border:0;color:#fff;box-shadow:none}',
    // ── Dunkelmodus ──
    'html[data-theme="dark"]{background:#111622;color-scheme:dark}',
    'html[data-theme="dark"] .ppf-back,html[data-theme="dark"] .ppd-btn{background:var(--pd-raised,#252D42);border-color:var(--pd-line,#2D3348);color:var(--pd-text,#E8EAF0)}',
    'html[data-theme="dark"] .ppd-btn{color:#A9C3FF}',
    'html[data-theme="dark"] .ppd-del{background:#3A1E22;border-color:#5A2A30;color:#FF8A80}',
    'html[data-theme="dark"] .ppd-th{background:var(--pd-raised,#252D42);border-color:var(--pd-line,#2D3348)}html[data-theme="dark"] .ppd-pdf{background:#3A2614;border-color:#5A3A1E;color:#FDBA74}',
    'html[data-theme="dark"] .ppd-tx b{color:var(--pd-text,#E8EAF0)}html[data-theme="dark"] .ppd-tx small,html[data-theme="dark"] .ppd-empty{color:var(--pd-mute,#9AA5B5)}',
    'html[data-theme="dark"] .ppd-row{border-color:var(--pd-line,#2D3348)}',
    'html[data-theme="dark"] #pph{background:rgba(0,0,0,.55)}',
    'html[data-theme="dark"] .pph-in{background:var(--pd-panel,#161B2B)!important;color:var(--pd-text,#E8EAF0)}',
    'html[data-theme="dark"] .pph-card{background:var(--pd-card,#1E2438)!important;border-color:var(--pd-line,#2D3348)!important}',
    'html[data-theme="dark"] .pph-card h3,html[data-theme="dark"] .pph-gt small,html[data-theme="dark"] .pph-gt .ar{color:var(--pd-mute,#9AA5B5)!important}',
    'html[data-theme="dark"] .pph-tile,html[data-theme="dark"] .pph-gt,html[data-theme="dark"] .pph-it.big{background:var(--pd-raised,#252D42)!important;border-color:var(--pd-line,#2D3348)!important;color:var(--pd-text,#E8EAF0)!important}',
    'html[data-theme="dark"] .pph-it{color:var(--pd-text,#E8EAF0)!important}html[data-theme="dark"] .pph-it:hover{background:var(--pd-raised,#252D42)!important}',
    'html[data-theme="dark"] .pph-it *:not(svg):not(path),html[data-theme="dark"] .pph-tile *:not(svg):not(path),html[data-theme="dark"] .pph-gt b{color:inherit!important}',
    'html[data-theme="dark"] .pph-it .ppl-badge{color:#3A2A00!important;background:#FFC857!important}',
    'html[data-theme="dark"] .pph-gt .ic{background:#1B2B47!important;color:#A9C3FF!important}',
    'html[data-theme="dark"] .pph-x,html[data-theme="dark"] .pph-back{background:var(--pd-raised,#252D42)!important;border-color:var(--pd-line,#2D3348)!important;color:var(--pd-text,#E8EAF0)!important}',
    'html[data-theme="dark"] .pph-hd h2{color:var(--pd-text,#E8EAF0)}',
    'html[data-theme="dark"] .pph-foot .pph-it{background:#3A1E22!important;border-color:#5A2A30!important;color:#FF8A80!important}',
    'html[data-theme="dark"] .ppf-lex{background:linear-gradient(135deg,#2A3F73,#1E2F5C)}'
  ].join('\n');
  D.head.appendChild(css);

  D.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && !e.shiftKey && e.target && e.target.id === 'pta-in' && window.matchMedia('(hover:hover)').matches) { e.preventDefault(); if (window.ptMsg) ptMsg(); }
  });
  D.addEventListener('input', function (e) { if (e.target && e.target.id === 'pta-in') { e.target.style.height = 'auto'; e.target.style.height = Math.min(140, e.target.scrollHeight + 2) + 'px'; } });

  /* ───────────── Statusleiste im Dunkelmodus ───────────── */
  function syncThemeColor() {
    var dark = H.getAttribute('data-theme') === 'dark';
    var c = dark ? '#111622' : '#EEF2FB';
    var metas = D.querySelectorAll('meta[name="theme-color"]');
    if (!metas.length) { var m = D.createElement('meta'); m.name = 'theme-color'; D.head.appendChild(m); metas = [m]; }
    [].forEach.call(metas, function (m) { m.setAttribute('content', c); });
    H.style.backgroundColor = c === '#111622' ? '#111622' : '';
  }
  syncThemeColor();
  try { new MutationObserver(syncThemeColor).observe(H, { attributes: true, attributeFilter: ['data-theme'] }); } catch (e) {}

  /* ───────────── Fenster erkennen ───────────── */
  var SEL = '[id$="overlay"],[id$="-ov"],[id$="Overlay"],[role="dialog"],[class*="overlay"],.modal-overlay,#pph,#ppst,#pps,#dc-sheet,#pp-printdlg,#ppd-view';
  function covers(el) {
    if (!el || el.nodeType !== 1 || el.id === 'ppf-tback') return false;
    var cs = getComputedStyle(el);
    if (cs.position !== 'fixed' || cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) < 0.05) return false;
    if (cs.pointerEvents === 'none') return false;
    var bg = cs.backgroundColor.match(/[\d.]+/g), alpha = bg ? (bg.length > 3 ? parseFloat(bg[3]) : 1) : 0;
    if (alpha < 0.03 && cs.backdropFilter === 'none' && !el.querySelector('.modal,[role="dialog"],.prx-box')) return false;
    var r = el.getBoundingClientRect();
    return r.width >= innerWidth * 0.9 && r.height >= innerHeight * 0.7;
  }
  function openOverlays() {
    var set = [], seen = new Set();
    [].slice.call(D.body.children).concat([].slice.call(D.querySelectorAll(SEL))).forEach(function (el) {
      if (seen.has(el)) return; seen.add(el);
      if (/^(SCRIPT|STYLE|NAV|HEADER)$/.test(el.tagName) || el.id === 'main' || el.classList.contains('topbar')) return;
      if (covers(el)) set.push(el);
    });
    // innerste zuerst entfernen (Fenster in Fenstern), oberstes = höchster z-index, dann spätestes im DOM
    set.sort(function (a, b) {
      var za = parseInt(getComputedStyle(a).zIndex, 10) || 0, zb = parseInt(getComputedStyle(b).zIndex, 10) || 0;
      if (za !== zb) return za - zb;
      return a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
    });
    return set;
  }

  /* ───────────── Hintergrund festhalten ───────────── */
  var lockedY = null;
  function lock(on) {
    if (on && lockedY === null) {
      lockedY = window.scrollY || 0;
      D.body.style.top = -lockedY + 'px';
      H.classList.add('ppf-lock');
    } else if (!on && lockedY !== null) {
      var y = lockedY; lockedY = null;
      H.classList.remove('ppf-lock'); D.body.style.top = '';
      window.scrollTo(0, y);
    }
  }

  /* ───────────── Wohin führt „Zurück“? ───────────── */
  var fromHub = new WeakMap();      // Fenster → Menü-Gruppe, aus der es geöffnet wurde
  var pageFromHub = {};             // Seite  → Menü-Gruppe
  var pageHist = [];                // vorherige Seiten
  var curPage = 'start', goingBack = false, pendingHub = null;

  function hubTitle() {
    var hd = D.querySelector('#pph .pph-hd h2');
    if (!hd || !D.querySelector('#pph .pph-hd .pph-back')) return '';   // Hauptmenü
    return hd.textContent.replace(/^‹/, '').trim();
  }
  function reopenHub(title) {
    if (!window.ppHubOpen) return;
    ppHubOpen();
    if (title) {
      var t = [].filter.call(D.querySelectorAll('#pph .pph-gt'), function (b) { var x = b.querySelector('b'); return x && x.textContent.trim() === title; })[0];
      if (t) t.click();
    }
  }
  function closeOverlay(el) {
    if (el.id === 'pph') { if (window.ppHubClose) ppHubClose(); return; }
    if (el.id === 'ppd-view') { if (window.ppDocViewClose) ppDocViewClose(); return; }
    var btn = el.querySelector('.modal-close,.pph-x,.pda-x,.pps-x,.tk-x,.tn-x,[data-close],[aria-label="Schließen"],[aria-label="schließen"],[aria-label="Close"],[title="Schließen"]');
    if (!btn) btn = [].filter.call(el.querySelectorAll('button,a'), function (b) {
      if (b.classList.contains('ppf-back')) return false;
      var t = (b.textContent || '').trim();
      return /^(×|✕|✖|x|X|Schließen|Abbrechen|Fertig|Zurück)$/.test(t) || /schließen/i.test(b.getAttribute('aria-label') || '');
    })[0];
    if (btn) { btn.click(); }
    if (covers(el)) { el.classList.remove('show', 'open', 'on', 'active'); if (covers(el)) el.style.display = 'none'; }
    D.body.style.overflow = '';
  }
  function back() {
    var ovs = openOverlays();
    if (ovs.length) {
      var top = ovs[ovs.length - 1], hub = fromHub.get(top);
      closeOverlay(top);
      if (hub !== undefined && top.id !== 'pph') setTimeout(function () { reopenHub(hub); }, 30);
      setTimeout(refresh, 60);
      return;
    }
    pageBack();
  }
  function pageBack() {
    var hub = pageFromHub[curPage];
    var prev = pageHist.length ? pageHist.pop() : 'start';
    goingBack = true;
    try { showPage(prev); } catch (e) {}
    goingBack = false;
    if (hub !== undefined) { delete pageFromHub[curPage === prev ? '' : prev]; setTimeout(function () { reopenHub(hub); }, 30); }
    setTimeout(refresh, 60);
  }
  window.ppBack = back;

  /* ───────────── Zurück-Pfeile einsetzen ───────────── */
  function headerOf(el) {
    var cand = el.querySelector(':scope > .hd,:scope > .top,:scope > div > .hd,.modal-header,.pph-hd,.pda-top,.ppst-top,.pps-top,.prx-h,.tk-hd,.tn-hd,.ppr-hd,.rzk-hd,header,[class$="-hd"],[class*="-hd "],[class$="-h"],[class$="-head"],[class$="header"]');
    if (!cand) return null;
    var r = cand.getBoundingClientRect(); if (r.height === 0 || r.top > innerHeight * 0.5) return null;
    return cand;
  }
  function addBack(el) {
    if (el.id === 'ppd-view') return;            // hat schon einen Zurück-Knopf
    if (el.querySelector('.pph-back') ) { var f0 = el.querySelector(':scope > .ppf-back'); if (f0) f0.remove(); var o0 = el.querySelector('.ppf-back'); if (o0) o0.remove(); return; }
    if (el.querySelector('.ppf-back')) return;
    var hd0 = headerOf(el);
    if (hd0 && [].some.call(hd0.querySelectorAll('button,a'), function (x) { var t = (x.textContent || '').trim(); return /^(‹|←|<|❮)$/.test(t) || /zurück/i.test((x.getAttribute('aria-label') || '') + ' ' + (x.title || '')); })) return;
    var b = D.createElement('button'); b.type = 'button'; b.className = 'ppf-back'; b.setAttribute('aria-label', 'Zurück'); b.title = 'Zurück'; b.innerHTML = BACK;
    b.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); back(); });
    var hd = headerOf(el);
    if (!hd) return;                                   // ohne passende Kopfzeile kein Pfeil (nichts darf überdeckt werden)
    if (hd.classList.contains('pph-hd')) { var h2 = hd.querySelector('h2'); if (h2) { h2.insertBefore(b, h2.firstChild); } return; }
    var isRow = function (x) { var c = getComputedStyle(x); return /flex/.test(c.display) && !/column/.test(c.flexDirection); };
    if (!isRow(hd)) {
      // Kopf ist kein Zeilen-Layout: die Zeile mit dem Schließen-Knopf darin nehmen
      var x = [].filter.call(hd.querySelectorAll('.pda-x,.modal-close,.pph-x,.prx-x,[aria-label="Schließen"]'), function (e) { return e.offsetParent !== null; })[0];
      var row = x && x.parentElement;
      while (row && row !== hd.parentElement && !isRow(row)) row = row.parentElement;
      if (!row || !hd.contains(row) && row !== hd) return;
      hd = row;
    }
    // nur einsetzen, wenn links nichts absolut Positioniertes liegt
    if ([].some.call(hd.children, function (c) { var p = getComputedStyle(c).position; return p === 'absolute' || p === 'fixed'; })) return;
    hd.insertBefore(b, hd.firstChild);
  }

  // Zurück-Pfeil in der Kopfzeile der Seiten (Rechnungsverwaltung, Übungen, …)
  function topBack() {
    var b = D.getElementById('ppf-tback'); if (b) return b;
    var left = D.querySelector('.topbar .topbar-left'); if (!left) return null;
    b = D.createElement('button'); b.type = 'button'; b.id = 'ppf-tback'; b.className = 'ppf-back'; b.setAttribute('aria-label', 'Zurück'); b.title = 'Zurück'; b.innerHTML = BACK;
    b.addEventListener('click', function (e) { e.preventDefault(); pageBack(); });
    left.insertBefore(b, left.firstChild);
    return b;
  }

  var raf = 0;
  function refresh() {
    raf = 0;
    [].forEach.call(D.querySelectorAll('.ppf-back.ppf-float'), function (x) { x.remove(); });
    var ovs = openOverlays();
    lock(ovs.length > 0);
    ovs.forEach(function (el) { if (el.style.overscrollBehavior !== 'contain') el.style.overscrollBehavior = 'contain'; addBack(el); });
    // Patientenakte: Pfeil neu setzen, wenn der Kopf neu gezeichnet wurde
    var tb = topBack();
    if (tb) tb.classList.toggle('on', curPage !== 'start');
  }
  function schedule() { if (!raf) raf = requestAnimationFrame(refresh); }
  try { new MutationObserver(schedule).observe(D.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'style', 'hidden', 'open'] }); } catch (e) {}
  window.addEventListener('resize', schedule);

  // Woher kam ein Fenster / eine Seite? (Klick im Menü merken)
  D.addEventListener('click', function (e) {
    var it = e.target.closest && e.target.closest('#pph .pph-it,#pph .pph-tile');
    if (!it) return;
    var title = hubTitle(), before = openOverlays().filter(function (o) { return o.id !== 'pph'; });
    pendingHub = title;
    setTimeout(function () {
      var now = openOverlays().filter(function (o) { return o.id !== 'pph' && before.indexOf(o) < 0; });
      if (now.length) fromHub.set(now[now.length - 1], title);
      else if (curPage !== 'start') pageFromHub[curPage] = title;
      pendingHub = null; schedule();
    }, 350);
  }, true);

  /* ───────────── Seitenwechsel merken + Rechnungen → Lexware ───────────── */
  // Echter Link statt Pop-up: Ist die Lexware-App auf dem Handy installiert, kann das Handy den Link direkt dort öffnen
  function lex() { var a = D.createElement('a'); a.href = LEX; a.target = '_blank'; a.rel = 'noopener'; a.setAttribute('data-ppf-lex', '1'); D.body.appendChild(a); a.click(); a.remove(); }
  window.ppLexware = lex;
  function wrapNav() {
    var sp = window.showPage;
    if (typeof sp !== 'function' || sp.__ppf) return;
    var w = function (id) {
      if (id === 'rechnungen') { lex(); try { closeDropdown(); } catch (e) {} return; }
      var from = curPage;
      var r = sp.apply(this, arguments);
      var act = D.querySelector('.page.active'); var now = act ? act.id.replace(/^page-/, '') : id;
      if (!goingBack && now !== from) { pageHist.push(from); if (pageHist.length > 30) pageHist.shift(); if (pendingHub === null) delete pageFromHub[now]; }
      if (now === 'start') { pageHist = []; pageFromHub = {}; }
      curPage = now; schedule();
      return r;
    };
    w.__ppf = true;
    window.showPage = w; try { showPage = w; } catch (e) {}
    ['openRechnungModal', 'createRechnungFromDetail'].forEach(function (n) { if (typeof window[n] === 'function') { window[n] = lex; } });
    var act = D.querySelector('.page.active'); if (act) curPage = act.id.replace(/^page-/, '');
  }

  // Alle Lexware-Knöpfe (Start, Menü, Kopfzeile) über denselben echten Link öffnen
  D.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[onclick*="lexware.de"],a[href*="lexware.de"]');
    if (!b || b.hasAttribute('data-ppf-lex') || b.classList.contains('ppf-lexa')) return; e.preventDefault(); e.stopPropagation(); lex(); try { closeDropdown(); } catch (x) {}
  }, true);
  // Patientenakte: Reiter „Rechnungen“ öffnet Lexware
  D.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('.pda-tabs button[data-t="rech"]');
    if (t) { e.preventDefault(); e.stopPropagation(); lex(); }
  }, true);
  function lexCard() {
    var pane = D.querySelector('.pda-pane[data-pane="rech"]');
    if (!pane || pane.querySelector('.ppf-lex')) return;
    var c = D.createElement('div'); c.className = 'ppf-lex';
    c.innerHTML = '<b>Rechnungen in Lexware</b><p>Rechnungen schreibst und verwaltest du rechtssicher in Lexware – nicht in der App.</p><a class="ppf-lexa" href="' + LEX + '" target="_blank" rel="noopener">Lexware öffnen ' + EXT + '</a>';
    pane.insertBefore(c, pane.firstChild);
  }


  /* ───────────── Empfangsbestätigung direkt drucken / als PDF speichern ───────────── */
  window.ppEmpfang = function () {
    var form = function () {
      var rows = ''; for (var i = 1; i <= 10; i++) rows += '<tr><td class="n">' + i + '.</td><td></td><td></td><td></td></tr>';
      return '<div class="f"><h1>Empfangsbestätigung</h1><div class="top"><p>Ich bestätige als Versicherter, die im Folgenden<br>aufgeführten Behandlungen erhalten zu haben.</p><div class="nm"><span></span><small>Vorname, Nachname des Versicherten</small></div></div>' +
        '<table><thead><tr><th class="n"></th><th class="d">Datum</th><th>Maßnahme/n<small>(erhaltene Hilfsmittel, ggf. auch Hausbesuche)</small></th><th class="u">Unterschrift</th></tr></thead><tbody>' + rows + '</tbody></table></div>';
    };
    var html = '<!DOCTYPE html><html lang="de"><head><meta charset="utf-8"><title>Empfangsbestätigung</title><style>' +
      '@page{size:A4 landscape;margin:8mm}*{box-sizing:border-box}html,body{margin:0;font-family:Arial,Helvetica,sans-serif;color:#000;-webkit-print-color-adjust:exact;print-color-adjust:exact}' +
      '.pg{display:grid;grid-template-columns:1fr 1fr;grid-template-rows:1fr 1fr;width:281mm;height:194mm}' +
      '.f{padding:4mm 6mm;border-right:1px dotted #555;border-bottom:1px dotted #555}.f:nth-child(2n){border-right:0}.f:nth-child(n+3){border-bottom:0}' +
      'h1{font-size:17pt;margin:0 0 2mm}.top{display:flex;justify-content:space-between;align-items:flex-end;gap:6mm;font-size:7pt;margin-bottom:2.5mm}.top p{margin:0;line-height:1.35}' +
      '.nm{flex:1;max-width:48%;text-align:center}.nm span{display:block;border-bottom:1px solid #000;height:5mm}.nm small{font-size:6pt}' +
      'table{width:100%;border-collapse:collapse;font-size:6.5pt}th,td{border:1px solid #000;height:5.6mm;padding:0 1.5mm}th{font-size:7pt;text-align:center;height:7mm}th small{display:block;font-weight:normal;font-size:5.5pt}' +
      '.n{width:6mm;text-align:left}.d{width:19mm}.u{width:28mm}' +
      '</style></head><body><div class="pg">' + form() + form() + form() + form() + '</div></body></html>';
    var f = D.createElement('iframe'); f.setAttribute('aria-hidden', 'true');
    f.style.cssText = 'position:fixed;right:0;bottom:0;width:1px;height:1px;border:0;opacity:0';
    D.body.appendChild(f);
    var d = f.contentDocument; d.open(); d.write(html); d.close();
    var go = function () { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) { var w = window.open('', '_blank'); if (w) { w.document.write(html); w.document.close(); w.print(); } } setTimeout(function () { f.remove(); }, 60000); };
    setTimeout(go, 300);
  };

  /* ───────────── Menü: Bewegungsanalyse ───────────── */
  function addAnalyseLink() {
    var dd = D.getElementById('main-dropdown'); if (!dd || D.getElementById('ppf-ba')) return;
    var firstGroup = dd.querySelector('.dd-group'); if (!firstGroup) return;
    var b = D.createElement('button'); b.className = 'dropdown-item'; b.id = 'ppf-ba'; b.type = 'button';
    b.setAttribute('onclick', "location.href='/bewegungsanalyse/?r=physio'");
    b.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>Bewegungs&shy;analyse';
    dd.insertBefore(b, firstGroup);
  }

  function loginFeatures() {
    var h = D.querySelector('#sy-ov .syh'); if (!h || h.querySelector('.syfeat')) return;
    var ul = D.createElement('ul'); ul.className = 'syfeat';
    var sv = function (p) { return '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>'; };
    ul.innerHTML = [[sv('<rect x="3" y="4" width="18" height="18" rx="3"/><path d="M16 2v4M8 2v4M3 10h18"/>'), 'Termine & Kalender'],
      [sv('<path d="M4 5h6l2 2h8v12H4z"/><path d="M9 13h6M9 16h4"/>'), 'Patientenakte, Befund & Dokumente'],
      [sv('<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>'), 'Übungspläne & Bewegungsanalyse'],
      [sv('<path d="M21 12a8 8 0 0 1-11.6 7.1L3 21l1.9-6.4A8 8 0 1 1 21 12z"/>'), 'Patienten-App mit Chat & Videoanruf']].map(function (f) { return '<li><i>' + f[0] + '</i>' + f[1] + '</li>'; }).join('');
    h.appendChild(ul);
  }

  function init() {
    loginFeatures();
    wrapNav(); lexCard(); addAnalyseLink(); refresh();
    // andere Module setzen showPage evtl. später neu → nochmal einhängen
    setTimeout(wrapNav, 800); setTimeout(wrapNav, 2500); setTimeout(lexCard, 1500);
  }
  if (D.readyState === 'complete') init(); else window.addEventListener('load', init);
  // Akte neu gezeichnet → Lexware-Karte sicherstellen
  (function hook() {
    if (typeof window.renderPatientDetail !== 'function') return setTimeout(hook, 400);
    var o = window.renderPatientDetail;
    window.renderPatientDetail = function () { var r = o.apply(this, arguments); try { lexCard(); schedule(); } catch (e) {} return r; };
    try { renderPatientDetail = window.renderPatientDetail; } catch (e) {}
  })();
})();
