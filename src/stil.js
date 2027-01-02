import { F } from "./farben.js";
import { umbruch } from "./quiz.jsx";
import { AUSBLEND_MS } from "./speicher.js";


export let CSS = "";
export function setzeCSS(wert) { CSS = wert; }   // die Komponente setzt den Wert neu
export const CSS_BASIS = `
  *,*::before,*::after{box-sizing:border-box;margin:0;padding:0;}
  body{background:var(--hintergrund);font-family:system-ui,sans-serif;color:var(--text-stark);}
  /* Kein Text-Markieren per Lang-Druck (kollidiert mit den Info-Texten); Eingabefelder bleiben markierbar */
  body{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent;}   /* 489: kein rechteckiges Aufblitzen beim Antippen (passt nicht zur Knopfform) */
  input,textarea,[contenteditable="true"]{-webkit-user-select:text;user-select:text;-webkit-touch-callout:default;}
  .app{max-width:600px;margin:0 auto;padding:0 0 80px;}

  .topbar{background:var(--app-kopf);color:var(--app-kopf-schrift);border-bottom:1px solid var(--rahmen);padding:14px 16px;display:flex;align-items:center;gap:12px;}
  .topbar-title{font-size:1.05rem;font-weight:700;flex:1;text-align:left;}   /* 583: ganz links (ohne ⓘ) */
  .kopf-bereiche{display:flex;align-items:center;gap:6px;margin:-6px -6px -6px auto;flex-shrink:0;}   /* 583: Statistik · Einstellungen oben rechts */
  .topbar .tab.kopf-bereich{flex:none;display:inline-flex;align-items:center;justify-content:center;width:38px;height:34px;padding:0;border-radius:17px;background:transparent;color:var(--app-kopf-schrift);}
  .topbar .tab.kopf-bereich.aktiv{background:var(--tab-aktiv-flaeche);color:var(--tab-aktiv);box-shadow:inset 0 0 0 1.5px var(--tab-flaeche);}
  .topbar .tab.kopf-bereich svg.nsym{width:20px;height:20px;}
  .topbar .tab.kopf-bereich .bereich-name{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);}
  .tab.bereich-knopf .bereich-flagge{font-size:15px;line-height:1;margin-left:-1px;}   /* 583: gesetzter Sprachfilter */
  .klammer-hinweis{font-size:0.7em;font-weight:500;color:var(--text3);}
  .mc-raster{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-top:10px;}
  .mc-raster > button{min-height:72px;width:100%;overflow-wrap:anywhere;line-height:1.25;}
  .kopf-balken{display:block;height:5px;margin:5px auto 0;width:min(150px,80%);background:var(--flaeche);border-radius:3px;overflow:hidden;}
  .kopf-balken > span{display:block;height:100%;background:var(--haupt-hell);border-radius:3px;transition:width .3s;}
  /* 365: Pakete – je Paket ein Rechteck (Breite = Vokabelzahl), gefüllt = abgefragt; das laufende höher, füllt sich mit */
  .paket-leiste{display:flex;align-items:center;gap:12px;padding:7px 16px 8px;background:var(--app-kopf);border-bottom:1px solid var(--rahmen);}
  .paket-teile{flex:1;min-width:0;display:flex;align-items:center;gap:4px;height:14px;}
  .paket-leiste[data-eng="1"] .paket-teile{gap:3px;}
  .paket-leiste[data-eng="2"] .paket-teile{gap:2px;}
  .paket-leiste[data-eng="3"] .paket-teile{gap:1px;}
  .paket-teil{flex-basis:0;min-width:1px;height:8px;box-sizing:border-box;border:1.5px solid var(--haupt-hell);border-radius:3px;overflow:hidden;position:relative;}
  .paket-leiste[data-eng] .paket-teil{border-width:1px;border-radius:2px;}
  .paket-teil.voll{background:var(--haupt-hell);}
  .paket-teil.aktuell{height:14px;border-color:var(--haupt);}
  .paket-teil.aktuell.voll{background:var(--haupt);}
  .paket-teil > span{position:absolute;left:0;top:0;bottom:0;background:var(--haupt);transition:width .3s;}
  .paket-gesamt{flex:0 0 auto;}
  /* 374: Langzeit-Knopf – Gesamtzahl immer, etwas leiser; „insgesamt“ fällt auf sehr schmalen Bildschirmen weg */
  .langzeit-gesamt{font-size:0.8em;font-weight:600;opacity:0.85;white-space:nowrap;}
  @media (max-width:360px){.langzeit-wort{display:none;}}
  .info-schalter{position:absolute;left:10px;top:50%;transform:translateY(-50%);width:30px;height:30px;border-radius:50%;border:1.5px solid var(--haupt);background:var(--app-kopf);color:var(--haupt);font-size:1rem;font-weight:700;cursor:pointer;display:flex;align-items:center;justify-content:center;padding:0;font-family:inherit;}
  body.info-modus .info-schalter{background:var(--bestaetigen);color:var(--auf-bestaetigen);border-color:var(--bestaetigen);}   /* 371: an = Hervorhebungsfarbe */
  body.info-modus [data-info]{outline:1.5px dashed var(--haupt-hell) !important;outline-offset:2px;}
  @media (max-width:480px){.sprach-chip-name{display:none;}}
  .topbar-back{background:var(--haupt);color:var(--auf-haupt);font-size:0.88rem;font-weight:600;cursor:pointer;border:none;padding:8px 12px;border-radius:10px;font-family:inherit;transition:opacity .15s;flex-shrink:0;display:inline-flex;align-items:center;justify-content:center;}
  .topbar-back:active{opacity:.8;}
  .tabs{display:flex;background:var(--app-kopf);border-bottom:1px solid var(--rahmen);}
  .statistik-listen-header{background:var(--kopfzeile);color:var(--kopf-schrift);border-bottom:1px solid var(--rahmen);padding:10px 16px;display:flex;align-items:center;gap:8px;position:sticky;z-index:8;}
  :root{--liste-ecke:0px;}   /* 221/263: alles, was Listen betrifft, ganz eckig (auch Auswahlrahmen); Quiz abgerundet */
  .eckig{border-radius:var(--liste-ecke) !important;}
  .listen-raster .karte-zeile > .auswahl-nr, .eckig > .auswahl-nr{border-radius:var(--liste-ecke);}   /* 263: Nummer der Listen-Auswahl eckig */
  .liste-detail-header{background:var(--kopfzeile);color:var(--kopf-schrift);border-bottom:1px solid var(--rahmen);padding:12px 16px;display:flex;align-items:center;gap:10px;position:sticky;z-index:9;}
  .tab{flex:1;padding:12px 4px;font-size:0.82rem;font-weight:600;color:var(--tab-schrift);background:var(--tab-flaeche);border:none;cursor:pointer;}
  .tab.aktiv{color:var(--tab-aktiv);background:var(--tab-aktiv-flaeche);}   /* 369: gewählter Tab hell, die anderen farbig hinterlegt */
  /* 582: Bereichsleiste – der aktive Bereich als Streifen genau in der Mitte, die anderen als Symbole daneben; die Reihe gleitet */
  .tabs.bereich-leiste{display:block;padding:0;}
  .bereich-fenster{overflow:hidden;padding:6px 0;-webkit-mask-image:linear-gradient(90deg,transparent,#000 16px,#000 calc(100% - 16px),transparent);mask-image:linear-gradient(90deg,transparent,#000 16px,#000 calc(100% - 16px),transparent);}
  .bereich-reihe{display:flex;align-items:center;gap:4px;width:max-content;transition:transform .25s ease;}
  .bereich-reihe.ohne-gleiten{transition:none;}
  .tab.bereich-knopf{position:relative;flex:none;display:inline-flex;align-items:center;justify-content:center;gap:6px;width:40px;height:36px;padding:0;border-radius:18px;white-space:nowrap;}
  .tab.bereich-knopf svg.nsym{width:20px;height:20px;flex-shrink:0;}
  .tab.bereich-knopf .bereich-name{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);}
  .tab.bereich-knopf.aktiv{width:auto;padding:0 18px 0 14px;box-shadow:inset 0 0 0 1.5px var(--tab-flaeche);}
  .tab.bereich-knopf.aktiv .bereich-name{position:static;width:auto;height:auto;overflow:visible;clip-path:none;}
  .bereich-leiste.ruhend .tab.bereich-knopf.aktiv{background:var(--tab-flaeche);color:var(--tab-schrift);box-shadow:none;}   /* 593: Einstellungen offen – wie inaktiv */
  .bereich-leiste.ruhend.bezug .tab.bereich-knopf.aktiv{background:color-mix(in srgb,var(--tab-aktiv-flaeche) 16%,var(--tab-flaeche));box-shadow:inset 0 0 0 1.5px color-mix(in srgb,var(--tab-aktiv-flaeche) 75%,var(--tab-schrift));}   /* 607: Statistik offen – Umriss: zu diesem Bereich gehört sie */
  @media (prefers-reduced-motion: reduce){.bereich-reihe{transition:none;}}
  .sektion{padding:20px 16px 0;}
  .sektion-header{display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;}
  .sektion-label{font-size:0.72rem;font-weight:700;letter-spacing:.07em;text-transform:uppercase;color:var(--text2);}
  .karte{background:var(--karte);border:1px solid var(--rahmen);border-radius:12px;overflow:hidden;margin-bottom:16px;}
  .karte-zeile{display:flex;align-items:center;padding:14px 16px;border-bottom:1px solid var(--rahmen);gap:12px;}
  .karte-zeile:last-child{border-bottom:none;}
  .karte-zeile-info{flex:1;min-width:0;}
  .karte-zeile-name{font-weight:600;font-size:0.95rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
  .karte-zeile-sub{font-size:0.78rem;color:var(--text2);margin-top:2px;}
  .btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;padding:10px 18px;border-radius:10px;font-size:0.88rem;font-weight:600;cursor:pointer;border:none;font-family:inherit;transition:opacity .15s;}
  .btn:active{opacity:.8;}
  .btn-primary{background:var(--haupt);color:var(--auf-haupt);border:1.5px solid transparent;}
  .btn-primary.start-knopf{background:var(--bestaetigen);color:var(--auf-bestaetigen);border-color:var(--bestaetigen);}
  .btn-ghost{background:transparent;color:var(--haupt);border:1.5px solid var(--haupt);}
  .btn-ghost-filled{background:var(--knopf);color:var(--haupt);border:1.5px solid var(--haupt);}
  .btn-sm{padding:6px 12px;font-size:0.8rem;min-height:30px;}
  .btn-danger{background:transparent;color:var(--falsch);border:1.5px solid var(--falsch);}
  .btn-icon{background:none;border:none;cursor:pointer;padding:4px 8px;border-radius:6px;color:var(--text2);font-size:0.82rem;font-weight:600;}
  .btn-icon:hover{background:var(--flaeche);}
  .inp{width:100%;background:var(--knopf);border:1.5px solid var(--rahmen);border-radius:10px;padding:11px 14px;font-size:0.95rem;color:var(--text-stark);outline:none;font-family:inherit;}
  .inp:focus{border-color:var(--haupt);background:var(--karte);}
  .inp::placeholder{color:var(--text4);}
  @media (pointer:coarse){input,textarea,select{font-size:16px !important;}}
  textarea.inp{resize:vertical;font-family:monospace;font-size:0.82rem;line-height:1.5;}
  select.inp{cursor:pointer;}
  .inp-label{font-size:0.8rem;font-weight:600;color:var(--text2);margin-bottom:6px;display:block;}
  /* Fenster oben anzeigen, damit die Bildschirmtastatur sie nicht verdeckt */
  .overlay{position:fixed;inset:0;background:rgba(0,0,0,.35);display:flex;align-items:flex-start;justify-content:center;z-index:100;padding:max(16px, env(safe-area-inset-top)) 16px 16px;overflow-y:auto;}
  .modal{background:var(--dialog);color:var(--dialog-schrift);border-radius:16px;width:100%;max-width:500px;padding:24px;margin-top:4vh;box-sizing:border-box;}
  .modal-titel{font-size:1.1rem;font-weight:700;margin-bottom:16px;}
  .modal-liste{font-size:1.05rem;font-weight:700;padding:10px 12px;margin:-6px 0 10px;border-radius:10px;background:var(--haupt-zart);border-left:4px solid var(--haupt);color:var(--text-stark);overflow-wrap:anywhere;}   /* 343: Ziel-Liste im Sätze-/Synonyme-Fenster */
  .modal-actions{display:flex;gap:10px;margin-top:20px;justify-content:flex-end;}
  .leer{text-align:center;padding:48px 24px;color:var(--text2);}
  .leer-text{font-size:0.9rem;line-height:1.5;margin-top:8px;}
  .jubel{text-align:center;padding:4px 0 18px;}
  .jubel-titel{font-size:2rem;font-weight:800;color:var(--haupt);line-height:1.2;animation:jubelPop .55s cubic-bezier(.2,1.6,.4,1) both;}
  .jubel-emoji{font-size:2.2rem;display:block;animation:jubelPop .55s .1s cubic-bezier(.2,1.6,.4,1) both;}
  .jubel-sub{font-size:0.9rem;color:var(--text2);margin-top:4px;}
  @keyframes jubelPop{0%{transform:scale(.3);opacity:0;}100%{transform:scale(1);opacity:1;}}
  .spalten-badge{font-size:0.68rem;font-weight:700;padding:1px 6px;border-radius:4px;background:var(--flaeche);color:var(--text3);margin-right:3px;}
  .spalten-badge.aktiv{background:var(--haupt-flaeche);color:var(--haupt);}
  .typ-btn{font-size:0.78rem;font-weight:600;padding:5px 10px;border-radius:6px;border:1.5px solid var(--rahmen);background:var(--knopf);color:var(--text2);cursor:pointer;font-family:inherit;}
  .typ-btn.aktiv{background:var(--haupt);color:var(--auf-haupt);border-color:var(--haupt);}
  .typ-btn:disabled{opacity:0.3;cursor:not-allowed;}
  .toggle-row{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:14px 16px;}
  .toggle-row > :first-child:not(.toggle-btn){flex:1 1 auto;min-width:0;}
  .toggle-row > .toggle-btn{flex-shrink:0;}
  .toggle-row > .toggle-btn .toggle-opt{min-height:40px;padding:8px 16px;font-size:0.9rem;}
  .toggle-label{font-weight:600;font-size:0.9rem;}
  .toggle-sub{font-size:0.78rem;color:var(--text2);margin-top:2px;}
  .toggle-btn{display:flex;border-radius:8px;overflow:hidden;border:1.5px solid var(--rahmen);}
  .toggle-opt{padding:6px 14px;font-size:0.82rem;font-weight:600;background:none;border:none;cursor:pointer;color:var(--text2);font-family:inherit;}
  .toggle-opt.aktiv{background:var(--haupt);color:var(--auf-haupt);}
  /* Rechte Spalte der Kopfzeilen (Quiz/Statistik): alle Knöpfe so breit und hoch wie der Alle/Bereich-Schalter */
  .zeile-rechts{width:124px;height:31px;box-sizing:border-box;flex-shrink:0;}
  button.zeile-rechts{display:inline-block;padding:0 8px;line-height:31px;font-size:0.82rem;border-radius:8px;text-align:center;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
  .toggle-btn.zeile-rechts .toggle-opt{flex:1 1 0;padding:0 4px;min-width:0;}
  .meldung-info{background:var(--info-flaeche);color:var(--info);border:1px solid var(--info-flaeche);padding:12px 16px;border-radius:10px;font-size:0.85rem;margin-bottom:16px;line-height:1.6;}
  .fehler{color:var(--falsch);font-size:0.82rem;margin-top:8px;margin-bottom:8px;}
  .fab{position:fixed;bottom:24px;right:24px;width:56px;height:56px;border-radius:28px;background:var(--haupt);color:var(--auf-haupt);font-size:1.6rem;border:none;cursor:pointer;display:flex;align-items:center;justify-content:center;box-shadow:0 4px 16px rgba(0,0,0,.2);z-index:20;}
  .spalten-zuweisung{padding:14px 16px;border-bottom:1px solid var(--rahmen);}
  .spalten-zuweisung:last-child{border-bottom:none;}
  .typ-buttons{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px;}
  .import-kompakt{display:flex;align-items:center;gap:8px;margin-top:6px;}
  .import-beispiel{font-size:0.78rem;color:var(--text2);margin-top:3px;}
  .import-zaehler{font-size:0.82rem;color:var(--text2);margin-bottom:12px;}
  .import-zaehler strong{color:var(--haupt);}
  .slot-chip{padding:7px 13px;border-radius:8px;border:1.5px solid var(--rahmen);background:var(--knopf);font-size:0.78rem;font-weight:600;color:var(--text2);cursor:pointer;font-family:inherit;white-space:nowrap;}
  .slot-chip.belegt{background:var(--haupt-flaeche);border-color:var(--haupt);color:var(--haupt);}
  .slot-chip.verlauf{background:var(--karte);border-style:dashed;border-color:var(--text4);color:var(--text2);font-weight:500;}
  .slot-chip.zuletzt{background:var(--gelb-flaeche);border-color:var(--gelb);color:var(--orange);}
  .slot-chip.leer{opacity:0.35;cursor:default;}
  .slot-raster{display:grid;gap:6px;}
  .quiz-zeile{position:sticky;z-index:7;display:flex;gap:8px;background:var(--karte);border-bottom:1px solid var(--rahmen);padding:10px 16px;margin:0 -16px;}
  .quiz-zeile-zelle{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px;}
  .quiz-zeile-zelle.schmal{flex:0 0 auto;}
  .quiz-zeile-label{font-size:0.66rem;font-weight:600;color:var(--text3);padding-left:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;letter-spacing:0.2px;}
  .quiz-zeile-knopf{flex:1 1 auto;min-height:40px;width:100%;min-width:0;padding:9px 6px;border-radius:10px;border:1.5px solid var(--haupt);background:var(--haupt);color:var(--auf-haupt);font-family:inherit;font-size:0.85rem;font-weight:700;cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
  .quiz-zeile-knopf.zweizeilig{padding:4px 6px;line-height:1.2;}
  .quiz-zeile-knopf.umbruch{white-space:normal;line-height:1.2;padding:4px 6px;}
  .quiz-zeile-knopf .zeile1,.quiz-zeile-knopf .zeile2{display:block;overflow:hidden;text-overflow:ellipsis;}
  .quiz-zeile-knopf .zeile2{font-size:0.72rem;font-weight:600;opacity:0.85;}
  .quiz-zeile-knopf .zeile2[data-lern-filter-text]{font-size:0.64rem;}   /* 424 */
  .quiz-zeile-knopf.offen{background:var(--bestaetigen);color:var(--auf-bestaetigen);border-color:var(--bestaetigen);font-weight:800;box-shadow:0 2px 8px rgba(0,0,0,0.22);}
  .bestaetigen-knopf,.toggle-opt.bestaetigen-knopf,.quiz-zeile-knopf.bestaetigen-knopf{background:var(--bestaetigen);color:var(--auf-bestaetigen);border-color:var(--bestaetigen);font-weight:800;box-shadow:0 2px 8px rgba(0,0,0,0.22);}
  .bestaetigen-knopf::before{content:"✓ ";}
  .bestaetigen-knopf.ohne-haken::before{content:none;}   /* 289: „Liste oder Quiz wählen“ – noch nichts zu bestätigen */
  .leuchten,.toggle-opt.leuchten,.quiz-zeile-knopf.leuchten,.slot-chip.leuchten{background:var(--bestaetigen) !important;color:var(--auf-bestaetigen) !important;border-color:var(--bestaetigen) !important;}
  /* 486: nach dem Aufleuchten weich in den neuen Zustand überblenden (Dauer zentral: AUSBLEND_MS in speicher.js) */
  .verblassen,.verblassen::before,.verblassen::after{transition:background-color ${AUSBLEND_MS}ms ease-out,color ${AUSBLEND_MS}ms ease-out,border-color ${AUSBLEND_MS}ms ease-out,box-shadow ${AUSBLEND_MS}ms ease-out !important;}
  @media (prefers-reduced-motion: reduce){.verblassen,.verblassen::before,.verblassen::after{transition:none !important;}}
  /* 486: das Leuchten als eigene helle Fläche über dem Knopf (Schatten nach innen liegt über Hintergrund und Verläufen) plus Schein nach außen;
     beim Überblenden wird nur diese Fläche durchsichtig – darunter steht schon der neue Zustand */
  html body .leuchten{box-shadow:inset 0 0 0 400px color-mix(in srgb,var(--bestaetigen) 55%,#fff),0 0 18px 3px color-mix(in srgb,var(--bestaetigen) 85%,transparent) !important;}
  html body .verblassen{box-shadow:inset 0 0 0 400px transparent,0 0 18px 3px transparent !important;}
  .leuchten .raster-name,.quiz-setup-check.leuchten > div > div,.leuchten .karte-zeile-name,.leuchten .karte-zeile-sub{color:inherit !important;}
  .quiz-zeile-knopf.zweizeilig.bestaetigen-knopf::before{content:none;}
  [data-modus-gruppen].mehrfach .spalten-modus-btn,.spalten-rolle-btn.mehrfach{border-style:dashed;}
  .wahl-hinweis{display:inline-block;padding:2px 6px;margin-left:-6px;border-radius:6px;}
  .nach-oben{position:fixed;right:max(16px, calc(50vw - 284px));bottom:calc(20px + env(safe-area-inset-bottom, 0px));z-index:30;width:46px;height:46px;border-radius:50%;border:none;background:var(--haupt);color:var(--auf-haupt);font-size:1.3rem;font-weight:800;font-family:inherit;cursor:pointer;box-shadow:0 3px 12px rgba(0,0,0,0.25);opacity:0.92;}
  .schalter-zeile .quiz-zeile-label{text-align:center;}
  .schalter-zeile .quiz-zeile-zelle .quiz-zeile-knopf{padding-left:2px;padding-right:2px;}
  .schalter-zeile[data-schalter-zeile]{background:var(--kopfzeile);padding:2px 16px 8px;margin-bottom:10px;}   /* 351: Filter gehören zum Kopf, danach Abstand */
  .schalter-zeile[data-schalter-zeile] .quiz-zeile-knopf{min-height:30px;padding-top:3px;padding-bottom:3px;line-height:1.2;height:calc(1.788rem + 9px);}   /* 426: immer Platz für die zweite Zeile (Filter-Text) – alle Knöpfe gleich hoch, kein Springen */
  .quiz-zeile-knopf[data-schalter][data-gesperrt]{cursor:default;}   /* 279/283: nicht verfügbar – nicht ausgegraut, nur gesperrt (Antippen: kurzes Aufleuchten) */
  .start-titel-zeile{position:relative;}
  .start-titel-zeile .start-titel{padding:0 34px;}
  .schalter-klapp{position:absolute;right:0;top:50%;transform:translateY(-50%);width:30px;height:30px;border-radius:50%;border:1.5px solid var(--rahmen);background:var(--karte);color:var(--text2);font-size:0.85rem;cursor:pointer;padding:0;line-height:1;}   /* 278 */
  .quiz-zeile-knopf[data-schalter],.quiz-zeile-knopf[data-gelernte],.quiz-zeile-knopf[data-heute],.quiz-zeile-knopf[data-faellig]{background:var(--haupt-flaeche);color:var(--haupt);border-color:var(--haupt);flex:0 0 auto;padding-left:12px;padding-right:12px;}
  .quiz-zeile-knopf[data-schalter].an,.quiz-zeile-knopf[data-gelernte].an,.quiz-zeile-knopf[data-heute].an,.quiz-zeile-knopf[data-faellig].an{background:var(--haupt);color:var(--auf-haupt);}
  .quiz-zeile-knopf[data-schalter].bestaetigen-knopf{background:var(--bestaetigen);color:var(--auf-bestaetigen);border-color:var(--bestaetigen);}   /* 407: „Zu lernen“ aufgeklappt – Bestätigen hervorgehoben wie Lern-Modus */
  .quiz-zeile-hinweis{font-size:0.75rem;color:var(--text3);text-align:center;padding:6px 0 0;}
  .umfang-raster{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;padding:12px;}
  .umfang-raster .typ-btn{min-height:48px;font-size:1.1rem;font-weight:800;}
  .start-arten{display:flex;justify-content:center;align-items:flex-start;gap:20px;margin:0 0 12px;}
  .start-art{background:none;border:none;padding:0;display:flex;flex-direction:column;align-items:center;gap:4px;cursor:pointer;font-family:inherit;border-radius:50%;}
  .start-art:not(.aktiv){margin-top:19px;}
  .start-art.aktiv{cursor:default;border-radius:12px;}
  .start-art-name{font-size:0.75rem;font-weight:600;color:var(--text2);white-space:nowrap;}
  .start-titel{font-size:1.25rem;font-weight:800;color:var(--text-stark);text-align:center;margin:0 0 10px;}
  .start-bereich{background:var(--karte);padding:14px 16px;margin:0 -16px 8px;border-bottom:1px solid var(--rahmen);}
  .start-balken{position:relative;height:6px;background:var(--rahmen);border-radius:3px;margin-bottom:10px;overflow:hidden;}   /* 300/302 */
  .start-balken-fuellung{height:100%;background:var(--haupt);border-radius:8px;transition:width 0.3s;}
  .start-balken-text{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:0.68rem;font-weight:700;color:var(--text-stark);white-space:nowrap;}
  .slot-kopf-anzahl{flex:0 0 26%;min-width:0;display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:1.05;padding:2px 8px;border-radius:12px;font-size:0.7rem;cursor:pointer;overflow:hidden;white-space:nowrap;}   /* 301/303 */
  .slot-kopf-anzahl b{font-size:0.95rem;}
  :root{--filter-flaeche:color-mix(in srgb, var(--haupt) 16%, var(--karte));--faellig-hell:color-mix(in srgb, var(--gelernt) 30%, var(--karte));}   /* 432: fällige (zu wiederholen) – aufgehelltes Gelernt */   /* 306: aufgeklappte Filter – abgestufter Hintergrund */
  .schalter-zeile{background:var(--filter-flaeche);}
  .kopf-filter{position:static;margin:10px -16px -10px;padding:8px 16px 10px;border-top:1px solid var(--rahmen);border-bottom:none;}   /* 305/306: Filter unter dem Kopf, ganze Breite */
  .slot-kopf-anzahl.toggle-opt.aktiv{background:var(--start);color:var(--auf-start);}
  .slot-kopf.gruen .slot-kopf-anzahl{border:1.5px solid rgba(255,255,255,0.45);}
  .info-umschalter{display:flex;align-items:baseline;gap:4px;overflow:hidden;white-space:nowrap;padding:4px 0;cursor:pointer;}   /* 427 */
  .info-umschalter-teil{font-weight:600;font-size:0.75rem;color:var(--text3);padding:0 4px;}   /* 448: die anderen Stufen – klein, leise */
  .info-umschalter-teil.aktuell{font-weight:800;font-size:0.95rem;color:var(--text-stark);}
  .info-umschalter-teil + .info-umschalter-teil::before{content:"·";color:var(--text3);font-weight:400;margin-right:8px;}
  .start-fortschritt{flex:0 0 auto;min-width:86px;border-radius:12px;border:1.5px solid var(--haupt-zart);background:var(--haupt-flaeche);color:var(--haupt);font-family:inherit;font-weight:800;font-size:1rem;cursor:pointer;}
  .start-fortschritt:disabled{cursor:default;opacity:0.7;}
  .start-fortschritt{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;line-height:1.15;}   /* 271: Fällige in eigener Zeile */
  .sym{display:inline-block;vertical-align:-0.14em;flex-shrink:0;overflow:visible;}   /* 270: eigene Zeichen in Schriftfarbe */
  .start-fortschritt-faellig{font-size:0.85rem;font-weight:700;white-space:nowrap;}
  .btn-primary.start-knopf.leer{background:var(--haupt-flaeche);color:var(--haupt);border:1.5px solid var(--haupt-zart);box-shadow:none;}   /* 188: nichts abzufragen */
  .start-hinweis{display:flex;align-items:center;gap:8px;flex-wrap:wrap;min-height:31px;font-size:0.82rem;margin-top:10px;color:var(--text);}
  .start-knopf{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;padding:10px 12px;min-height:58px;}
  .start-knopf b{font-size:1.1rem;font-weight:800;}
  .start-knopf span{font-size:0.85rem;font-weight:400;opacity:0.95;}
  /* 488: runder Lernen-Knopf links vom Start; Ring zeigt den Lernstand */
  .lernen-knopf{position:relative;flex:none;align-self:center;width:52px;height:52px;padding:0;border-radius:50%;border:1.5px solid var(--haupt);background:var(--karte);color:var(--haupt);
    font-size:1.4rem;display:flex;align-items:center;justify-content:center;cursor:pointer;font-family:inherit;}
  .lernen-knopf:disabled{opacity:.4;cursor:default;}
  .lernen-knopf-stand{position:absolute;inset:-5px;border-radius:50%;pointer-events:none;background:conic-gradient(var(--haupt) var(--p),transparent 0);
    -webkit-mask:radial-gradient(farthest-side,transparent calc(100% - 3px),#000 calc(100% - 2.5px));mask:radial-gradient(farthest-side,transparent calc(100% - 3px),#000 calc(100% - 2.5px));}
  .slot-kopf{position:sticky;z-index:9;background:var(--kopfzeile);color:var(--kopf-schrift);border-bottom:1px solid var(--rahmen);padding:10px 16px;}
  .slot-kopf.gruen{background:var(--haupt);border-bottom-color:var(--haupt);}
  .slot-kopf-name{flex:1;min-width:0;padding:7px 12px;font-size:0.95rem;border-radius:12px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;cursor:pointer;}
  .slot-kopf-name.toggle-opt.aktiv{background:var(--start);color:var(--auf-start);}
  .slot-kopf.gruen .slot-kopf-name{border:1.5px solid rgba(255,255,255,0.45);}
  .slot-kopf-name.toggle-opt.aktiv.bestaetigen-knopf{background:var(--bestaetigen);color:var(--auf-bestaetigen);}
  .slot-kopf-info{font-size:0.75rem;color:var(--kopf-schrift-leise);text-align:center;margin-top:6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
  .slot-kopf.gruen .slot-kopf-info{color:var(--auf-haupt);opacity:0.85;}
  .farbmodus-leiste{position:fixed;right:12px;bottom:12px;z-index:10002;display:flex;gap:6px;padding:6px 8px;background:var(--karte);border:1.5px solid var(--rahmen);border-radius:14px;box-shadow:0 4px 16px rgba(0,0,0,0.2);font-family:system-ui,sans-serif;}
  .farbfeld-hintergrund{position:fixed;inset:0;z-index:10003;background:rgba(0,0,0,0.15);display:flex;align-items:flex-end;justify-content:center;}
  .farbfeld-hintergrund.oben{align-items:flex-start;}
  .farbfeld-hintergrund.oben .farbfeld{border-radius:0 0 16px 16px;padding:14px 16px 16px;box-shadow:0 6px 24px rgba(0,0,0,0.25);}
  .farbfeld{width:100%;max-width:520px;max-height:48vh;overflow-y:auto;background:var(--karte);border-radius:16px 16px 0 0;padding:14px 16px 70px;box-shadow:0 -6px 24px rgba(0,0,0,0.25);font-family:system-ui,sans-serif;box-sizing:border-box;}
  .farb-raster{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;}
  .einst-kopf{display:flex;width:100%;align-items:center;justify-content:space-between;gap:10px;padding:14px 16px;margin:0 0 8px;background:var(--kopfzeile);border:1px solid var(--rahmen);border-radius:12px;font-family:inherit;font-size:0.95rem;font-weight:700;color:var(--kopf-schrift);cursor:pointer;text-align:left;}
  .einst-kopf.offen{background:var(--kopf-offen);border-color:var(--haupt-zart);color:var(--kopf-offen-schrift);}
  .einst-kopf-text{display:flex;flex-direction:column;gap:2px;min-width:0;}
  .einst-kopf-sub{font-size:0.75rem;font-weight:400;color:var(--kopf-schrift-leise);}
  .einst-kopf-pfeil{font-size:0.9rem;color:var(--kopf-schrift-leise);flex:0 0 auto;}
  .einst-kopf.offen .einst-kopf-pfeil{color:var(--kopf-offen-schrift);}
  .einst-kopf.offen .einst-kopf-sub{color:var(--kopf-offen-schrift);opacity:0.8;}
  .einst-inhalt{margin-bottom:14px;}
  .ordner-kachel{border-width:2px;border-style:solid;margin:0 8px 8px 0;box-shadow:4px 4px 0 -2px var(--haupt-flaeche), 4px 4px 0 0 var(--haupt), 8px 8px 0 -2px var(--haupt-flaeche), 8px 8px 0 0 color-mix(in srgb, var(--haupt) 55%, transparent);}
  /* Ring über der Kachel (nicht unter dem Finger) */
  .gruppen-ring{position:absolute;left:50%;bottom:calc(100% + 4px);transform:translateX(-50%);width:46px;height:46px;display:flex;align-items:center;justify-content:center;pointer-events:none;z-index:5;filter:drop-shadow(0 2px 6px rgba(0,0,0,0.3));}
  /* 232/234: Anheben (lang halten = verschieben) deutlich – hebt sich spürbar ab, sinkt sanft zurück */
  [data-kachel-geste]{transition:transform 0.2s ease-out, box-shadow 0.2s ease-out;}
  [data-rueckt]{transform:translateY(12px);opacity:0.7;transition:transform 0.15s ease-out, opacity 0.15s;}
  .zug-geist{position:fixed;left:0;top:0;z-index:10003;pointer-events:none;opacity:0.92;box-shadow:0 14px 28px rgba(0,0,0,0.35);border-radius:12px;margin:0;}
  .zug-geist-anz{position:absolute;top:-8px;right:-8px;min-width:22px;height:22px;border-radius:11px;background:var(--haupt);color:var(--auf-haupt);font:700 0.75rem system-ui,sans-serif;display:flex;align-items:center;justify-content:center;padding:0 5px;box-shadow:0 2px 6px rgba(0,0,0,0.3);}
  [data-angehoben]{transform:translateY(-4px) scale(1.1);box-shadow:0 14px 28px rgba(0,0,0,0.35);z-index:4;transition:transform 0.16s cubic-bezier(.3,1.5,.6,1), box-shadow 0.16s;}
  .gruppen-ring svg{width:46px;height:46px;transform:rotate(-90deg);}
  .gruppen-ring circle{fill:var(--karte);stroke:var(--haupt);stroke-width:3;stroke-dasharray:94.25;stroke-dashoffset:94.25;animation:gruppenRing 1.2s linear forwards;}
  .gruppen-ring.fertig circle{animation:none;stroke-dashoffset:0;fill:var(--haupt-flaeche);}
  .gruppen-ring span{position:absolute;font-size:1.05rem;opacity:0.35;}
  .gruppen-ring.fertig span{opacity:1;}
  @keyframes gruppenRing{to{stroke-dashoffset:0;}}
  .ordner-kachel.ordner-aktiv{outline:2px solid var(--haupt);outline-offset:1px;}
  .ordner-anzahl{font-weight:500;opacity:0.7;}
  .neue-session-knopf{width:100%;display:flex;align-items:center;justify-content:center;gap:6px;margin-bottom:12px;}
  .neue-session-wahl{display:flex;flex-direction:column;align-items:flex-start;gap:2px;width:100%;text-align:left;padding:12px 14px;margin-bottom:8px;border:1.5px solid var(--rahmen);border-radius:12px;background:var(--knopf);color:var(--text-stark);font-family:inherit;cursor:pointer;}
  .neue-session-wahl b{font-size:0.98rem;}
  .neue-session-wahl span{font-size:0.78rem;color:var(--text2);}
  .neue-session-wahl:hover{border-color:var(--haupt);}
  .neue-session-wahl.gewaehlt{border-color:var(--haupt);background:var(--haupt-flaeche);}   /* 359: aktuelle Anordnung */
  [data-anordnen-dialog] .neue-session-wahl{padding:8px 12px;margin-bottom:2px;}
  .einst-unterkopf{margin:18px 0 8px;}
  .einst-inhalt > .einst-unterkopf:first-child{margin-top:4px;}
  .einst-titel-knopf{background:none;border:none;padding:0;font-family:inherit;font-weight:700;font-size:0.88rem;color:var(--haupt);cursor:pointer;}
  .farb-kachel{display:flex;flex-direction:column;gap:6px;padding:6px;border:1.5px solid var(--rahmen);border-radius:10px;background:var(--karte);cursor:pointer;font-family:inherit;min-width:0;}
  .farb-kachel.aktiv{border-color:var(--haupt);box-shadow:0 0 0 2px var(--haupt);}
  .farb-streifen{display:flex;gap:3px;padding:5px;border-radius:7px;height:30px;box-sizing:border-box;}
  .farb-streifen > span{flex:1;border-radius:4px;border:1px solid rgba(0,0,0,0.08);}
  .farb-name{font-size:0.78rem;font-weight:700;color:var(--text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
  .farb-zeile{display:flex;align-items:center;gap:12px;padding:6px 0;border-bottom:1px solid var(--flaeche);cursor:pointer;}
  .farb-tupfer{width:42px;height:32px;border:1px solid var(--rahmen);border-radius:8px;flex-shrink:0;box-shadow:inset 0 0 0 2px var(--karte);}
  /* Farb-Werkzeuge (Farbmodus-Leiste, Farbfeld, Farbwähler, Namensfenster): feste Farben, unabhängig vom Schema – immer lesbar */
  [data-farbmodus-ui]{--karte:#ffffff;--dialog:#ffffff;--hintergrund:#f6f6f4;--flaeche:#eeeeec;--flaeche-hell:#f6f6f4;--knopf:#f4f4f2;--rahmen:#d2d2cc;--text-stark:#1a1a1a;--text:#2b2b2b;--text2:#5c5c58;--text3:#8a8a85;--text4:#b0b0aa;--dialog-schrift:#1a1a1a;--kopf-schrift:#1a1a1a;--haupt:#2d6a4f;--haupt-hell:#52b788;--auf-haupt:#ffffff;--haupt-flaeche:#e6f2ec;--haupt-zart:#a9d6c0;--falsch:#c0392b;--auf-falsch:#ffffff;--gelb:#f9a825;--gelb-flaeche:#fdf3d8;--info:#6a1b9a;color:#1a1a1a;}
  [data-farbmodus-ui] .btn.btn-primary{background:#2d6a4f !important;color:#fff !important;border-color:transparent !important;}
  [data-farbmodus-ui] .btn.btn-ghost{background:#fff !important;color:#2d6a4f !important;border-color:#2d6a4f !important;}
  [data-farbmodus-ui] .btn.btn-ghost-filled{background:#f4f4f2 !important;color:#2d6a4f !important;border-color:#2d6a4f !important;}
  [data-farbmodus-ui] .farbmodus-leiste,[data-farbmodus-ui] .farbfeld,[data-farbmodus-ui] .farbrad{background:#fff !important;color:#1a1a1a !important;}
  [data-farbmodus-ui] .farbmodus-leiste,[data-farbmodus-ui] .farbfeld,[data-farbmodus-ui] .farbrad{--text-stark:#1a1a1a !important;--text:#2a2622 !important;--text2:#5f5953 !important;--text3:#857e76 !important;--text4:#a39d95 !important;}   /* 265: Werkzeuge immer lesbar, unabhängig von der bearbeiteten Fläche */
  .farbrad-rahmen{position:fixed;left:0;right:0;bottom:0;z-index:10006;display:flex;justify-content:center;pointer-events:none;}
  .farbrad-rahmen.oben{bottom:auto;top:0;}
  .farbrad{pointer-events:auto;width:100%;max-width:520px;background:var(--karte);border-radius:16px 16px 0 0;padding:10px 14px 12px;box-shadow:0 -4px 22px rgba(0,0,0,0.28);font-family:system-ui,sans-serif;box-sizing:border-box;}
  .farbrad-rahmen.oben .farbrad{border-radius:0 0 16px 16px;box-shadow:0 4px 22px rgba(0,0,0,0.28);}
  .fv-karte{border:1px solid #d8d4cc;border-radius:10px;padding:8px 10px;margin-bottom:8px;display:flex;flex-direction:column;align-items:flex-start;gap:1px;}
  .fv-probe{background:none;border:none;padding:1px 4px;margin-left:-4px;font-family:inherit;text-align:left;cursor:pointer;border-radius:4px;color:inherit;}
  .fv-probe.aktiv{outline:2px dashed currentColor;outline-offset:1px;}
  .fv-kraeftig{font-weight:800;font-size:0.95rem;} .fv-normal{font-size:0.88rem;} .fv-leise{font-size:0.8rem;} .fv-sehrleise{font-size:0.74rem;}
  .st-titel{font-size:0.78rem;font-weight:800;color:var(--text);margin:2px 2px 6px;}
  .st-reihe{display:flex;justify-content:space-around;align-items:flex-start;gap:6px;}
  .st-spalte{flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;gap:3px;}
  .st-balken{position:relative;width:min(64px, 100%);height:140px;border:1.5px solid var(--rahmen);border-radius:6px;background:var(--karte);overflow:hidden;padding:0;cursor:pointer;}
  [data-st-langzeit] .st-balken,[data-ausw-langzeit-balken] .st-balken{height:90px;}   /* 293 */
  [data-session-auswertung] [data-auswertung-balken] .st-balken{height:64px;}   /* 348: Auswertung kompakt */
  [data-session-auswertung] [data-ausw-langzeit-balken] .st-balken{height:36px;}
  [data-session-auswertung] .st-name{white-space:nowrap;font-size:0.7rem;}
  [data-session-auswertung] .st-spalte{gap:1px;}
  .st-teil{position:absolute;left:0;right:0;}
  .st-teil.ausw-wachsen{animation:auswWachsen 1s cubic-bezier(.33,1,.68,1) .3s both;}   /* 355: vom alten Stand (--b0/--h0) zum neuen */
  @keyframes auswWachsen{from{bottom:var(--b0);height:var(--h0);}}
  @media (prefers-reduced-motion: reduce){.st-teil.ausw-wachsen{animation:none;}}
  /* 395: Kontextmenü als Panel – fährt von unten herein, Knöpfe im festen Raster */
  .info-panel{animation:panelRein .22s cubic-bezier(.33,1,.68,1);}
  @keyframes panelRein{from{transform:translateY(100%);opacity:.6;}to{transform:translateY(0);opacity:1;}}
  @media (prefers-reduced-motion: reduce){.info-panel{animation:none;}}
  .panel-knopf{min-height:36px;padding:5px 8px;border-radius:10px;border:1.5px solid var(--haupt-zart);background:var(--knopf);color:var(--haupt);font-weight:700;font-size:.88rem;font-family:inherit;line-height:1.2;text-align:center;white-space:normal;overflow-wrap:anywhere;cursor:pointer;display:flex;align-items:center;justify-content:center;box-sizing:border-box;}
  .panel-knopf.klein{min-height:30px;padding:3px 6px;font-size:.8rem;}
  .panel-knopf.gefahr{color:var(--falsch);border-color:var(--falsch-zart);}
  .panel-knopf.haupt{background:var(--haupt);color:var(--auf-haupt);border-color:var(--haupt);grid-column:1 / -1;font-size:.95rem;}
  .panel-rand{min-height:30px;min-width:30px;padding:3px 9px;border-radius:15px;border:1.5px solid var(--rahmen);background:var(--knopf);color:var(--text2);font-weight:700;font-size:.85rem;font-family:inherit;cursor:pointer;flex-shrink:0;}
  .st-hohl{box-sizing:border-box;border:3px solid var(--gelernt);min-height:6px;}   /* 285: fällige hohl – Rand in Balkenfarbe */
  .st-abgefragt{flex:3;min-width:0;display:flex;flex-direction:column;}   /* 286: die drei abgefragten Balken mit Klammer */
  [data-st-lernstand] > .st-spalte{flex:1;margin-right:14px;padding-right:8px;border-right:1px dashed var(--rahmen);}   /* Nie abgesetzt */
  .st-klammer{margin:4px 6px 18px;height:8px;border:1.5px solid var(--text4);border-top:none;border-radius:0 0 6px 6px;text-align:center;}
  .st-klammer span{display:block;position:relative;top:9px;font-size:0.72rem;color:var(--text2);}
  .st-titel-knopf{background:none;border:none;padding:0;font:inherit;color:inherit;cursor:pointer;}
  .st-vorher{position:absolute;left:-2px;right:-2px;height:0;border-top:2px dashed var(--text);z-index:1;}   /* 268: Stand vor der Runde */
  .ergebnis-zahlen{display:flex;justify-content:center;gap:22px;font-size:1.5rem;font-weight:800;}
  .ergebnis-zahlen small{font-size:0.78rem;font-weight:600;}
  .ergebnis-richtig{color:var(--haupt);} .ergebnis-falsch{color:var(--falsch);}
  .st-name{font-size:0.74rem;font-weight:800;text-align:center;line-height:1.15;cursor:pointer;}
  .st-zahl{font-size:0.72rem;color:var(--text2);text-align:center;}
  .st-kacheln{display:grid;grid-template-columns:repeat(auto-fit, minmax(70px, 1fr));gap:6px;}
  .st-kachel{display:flex;flex-direction:column;align-items:center;padding:6px 4px;border:1px solid var(--rahmen);border-radius:8px;background:var(--karte);font-family:inherit;color:var(--text);}
  .st-kachel b{font-size:1.05rem;} .st-kachel span{font-size:0.68rem;color:var(--text2);}
  .st-schalter{display:flex;align-items:center;gap:8px;margin-top:10px;font-size:0.82rem;font-weight:600;color:var(--text);cursor:pointer;}
  .fv-zeile{display:flex;align-items:center;justify-content:space-between;gap:8px;width:100%;}
  .fv-ampel{flex-shrink:0;font-size:0.68rem;font-weight:700;padding:1px 6px;border-radius:8px;background:#fff;color:#1a1a1a;border:1px solid #d8d4cc;white-space:nowrap;}
  .fv-ampel.warn{background:#fff3cd;color:#7a4b00;border-color:#e0a800;}
  .fv-frage{margin-top:10px;padding:10px;border-radius:10px;background:#fff3cd;color:#4a3500;font-size:0.85rem;border:1px solid #e0a800;}
  .fv-akzente{display:flex;gap:10px;font-size:0.76rem;font-weight:700;margin-top:2px;}
  .fv-teile{display:flex;flex-wrap:wrap;gap:5px;margin-bottom:8px;}
  .fv-teile .typ-btn{padding:4px 9px;font-size:0.78rem;}
  .fv-knopf{width:30px;height:28px;font-size:1rem;flex-shrink:0;color:#1a1a1a;}
  .fv-knopf:disabled{opacity:0.3;}
  .farbrad input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:22px;height:22px;border-radius:50%;background:#fff;border:2px solid rgba(0,0,0,0.5);box-shadow:0 1px 4px rgba(0,0,0,0.3);}
  .farb-zeile input[type=color]{width:42px;height:32px;border:1px solid var(--rahmen);border-radius:8px;padding:2px;background:var(--karte);flex-shrink:0;}
  .gelernt-blitz{animation:gelerntBlitz .4s ease-out;position:relative;}
  @keyframes gelerntBlitz{0%,40%{background:var(--gelernt-effekt);border-color:var(--gelernt-effekt);box-shadow:0 0 0 4px var(--gelernt-effekt),0 0 22px var(--gelernt-effekt);}100%{box-shadow:0 0 0 0 transparent;}}
  .gelernt-sterne{position:absolute;inset:0;pointer-events:none;z-index:3;}
  .score-symbole[data-welle]{position:relative;}   /* 353: Sterne um die Punkte */
  .sektion:has(.gelernt-sterne){overflow-x:clip;}   /* 353: Sterne am Rand ohne seitliches Scrollen */
  .gelernt-sterne .stern{position:absolute;left:50%;top:50%;color:var(--gelb);font-size:1.2rem;line-height:1;opacity:0;text-shadow:0 0 6px var(--gelernt-effekt);animation:sternFlug .75s ease-out forwards;animation-delay:var(--v);}
  @keyframes sternFlug{0%{opacity:1;transform:translate(-50%,-50%) rotate(var(--w)) translateX(12px) rotate(calc(-1 * var(--w))) scale(.5);}65%{opacity:1;}100%{opacity:0;transform:translate(-50%,-50%) rotate(var(--w)) translateX(var(--r)) rotate(calc(-1 * var(--w))) scale(1.15);}}
  .lernen-karte{position:relative;display:flex;flex-direction:column;justify-content:center;min-height:280px;padding:24px 16px;cursor:pointer;}
  .lernen-inhalt{display:flex;flex-direction:column;gap:8px;}
  .lernen-teil{opacity:0;transition:opacity .5s ease-out;}
  .lernen-teil.sichtbar{opacity:1;}
  .lernen-ein{animation:lernEin .5s ease-out;}
  @keyframes lernEin{from{opacity:0;}to{opacity:1;}}
  .lernen-pausiert{position:absolute;top:10px;right:14px;color:var(--text3);font-size:1.1rem;}
  .lernen-nochmal{position:absolute;top:10px;right:10px;width:38px;height:38px;border-radius:9px;border:1.5px solid var(--rahmen);background:var(--karte);font-size:1.15rem;line-height:1;cursor:pointer;display:flex;align-items:center;justify-content:center;padding:0;}
  .lernen-tippen{position:absolute;left:0;right:0;bottom:8px;text-align:center;font-size:0.72rem;color:var(--text3);}
  .lernen-einst-knopf{display:block;margin:12px auto 0;padding:6px 14px;border:none;background:none;font-family:inherit;font-size:0.82rem;font-weight:700;color:var(--text2);cursor:pointer;}
  .lernen-vorlesen{display:flex;gap:6px;flex-wrap:wrap;}
  .lernen-vorlesen .typ-btn{padding:5px 10px;font-size:0.8rem;}
  .lernen-label{display:block;font-size:0.7rem;font-weight:700;color:var(--text3);text-transform:uppercase;letter-spacing:0.05em;text-align:center;}
  .lernen-wort{font-size:1.9rem;font-weight:800;color:var(--text);text-align:center;line-height:1.25;overflow-wrap:anywhere;}
  .lernen-uebersetzung .lernen-wort{color:var(--haupt);}
  .lernen-info{font-size:0.95rem;color:var(--text2);text-align:center;line-height:1.4;}
  .lernen-info .lernen-label{margin-bottom:2px;}
  .lernen-trenner{height:1px;background:var(--rahmen);margin:8px 0;}
  .lernen-trenner.duenn{margin:8px 32px;opacity:.7;}
  .lernen-warte{text-align:center;color:var(--text3);font-size:1.6rem;letter-spacing:0.2em;min-height:2.4rem;}
  .lernen-steuerung{display:flex;gap:10px;margin-top:14px;}
  .lernen-steuerung .btn{flex:1;min-height:56px;font-size:1.4rem;}
  .lernen-regler{margin-top:14px;display:flex;flex-direction:column;gap:10px;}
  .lernen-regler-zeile{display:flex;align-items:center;gap:10px;font-size:0.85rem;font-weight:600;color:var(--text2);}
  .lernen-regler-zeile > span{min-width:96px;}
  .lernen-regler-zeile input[type=range]{flex:1;accent-color:var(--haupt);}
  .lernen-regler-zeile b{min-width:52px;text-align:right;color:var(--haupt);}
  .auswahl-nr{position:absolute;top:-7px;right:-7px;min-width:20px;height:20px;border-radius:10px;background:var(--bestaetigen);color:var(--auf-bestaetigen);font-size:0.72rem;font-weight:800;display:flex;align-items:center;justify-content:center;padding:0 4px;box-sizing:border-box;z-index:2;}
  .listen-raster{display:grid;gap:6px;margin-bottom:16px;}
  .listen-raster .karte-zeile{background:var(--karte);border:1px solid var(--rahmen);border-radius:var(--liste-ecke);min-width:0;}
  .listen-raster .karte-zeile:last-child{border-bottom:1px solid var(--rahmen);}
  .listen-raster.eng .karte-zeile{padding:10px 12px;gap:8px;}
  .listen-raster .raster-leer{min-height:56px;}
  .listen-raster.auswahl .quiz-setup-check{background:var(--karte);border:1px solid var(--rahmen);border-radius:var(--liste-ecke);min-width:0;}
  .listen-raster.auswahl .quiz-setup-check:last-child{border-bottom:1px solid var(--rahmen);}
  .listen-raster.auswahl.eng .quiz-setup-check{padding:8px 10px !important;gap:8px;}
  .listen-raster.auswahl .quiz-setup-check > div:last-child{min-width:0;}
  .listen-raster.auswahl .raster-leer{min-height:0;}
  .raster-chip{display:flex;flex-direction:column;align-items:flex-start;justify-content:center;gap:1px;min-height:44px;min-width:0;text-align:left;padding:6px 10px;}
  .slot-raster.schmal .raster-chip{padding:6px 6px;font-size:0.78rem;}   /* 196: 4–5 Spalten */
  .listen-raster.schmal .karte-zeile{padding:8px 6px !important;font-size:0.8rem;}
  .listen-raster.schmal .karte-zeile-name{font-size:0.8rem;}
  .listen-raster.schmal .karte-zeile-info{min-width:0;width:100%;}
  .listen-raster.schmal .karte-zeile-sub{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:0.72rem;}
  .listen-raster.schmal .mini-kreise{gap:2px !important;}
  .raster-name{display:block;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
  .raster-kopf{display:flex;align-items:baseline;gap:6px;width:100%;min-width:0;}
  .raster-kopf .raster-name{flex:1;min-width:0;}
  .raster-anz{flex-shrink:0;font-size:0.72em;font-weight:500;opacity:0.7;white-space:nowrap;}   /* 210 */
  .raster-fortschritt{font-size:0.68rem;font-weight:600;opacity:0.8;}
  .raster-fuss{display:flex;align-items:center;gap:6px;width:100%;margin-top:6px;min-height:14px;}
  /* 503: Schulordner – Zeitleiste (eine Spalte, neueste oben) mit Linie und Punkten links; Wortauswahl „＋ Aufgegeben“ */
  .schul-aktionen{display:flex;gap:8px;margin-bottom:10px;}
  .schul-neu{flex:1;padding:10px 12px;border-radius:12px;border:1.5px dashed var(--haupt);background:transparent;color:var(--haupt);font:700 0.95rem system-ui,sans-serif;cursor:pointer;}
  .slot-raster.zeitleiste{position:relative;padding-left:24px;}
  .slot-raster.zeitleiste::before{content:"";position:absolute;left:8px;top:10px;bottom:24px;width:2px;background:color-mix(in srgb, var(--haupt) 45%, transparent);border-radius:1px;}
  .slot-raster.zeitleiste > .raster-chip{position:relative;overflow:visible;}
  .slot-raster.zeitleiste > .raster-chip::before{content:"";position:absolute;left:-21px;top:14px;width:10px;height:10px;border-radius:50%;background:var(--haupt);box-shadow:0 0 0 3px color-mix(in srgb, var(--haupt) 22%, transparent);}
  .slot-raster.zeitleiste > .ordner-kachel::before{background:var(--text3);}
  .schul-eintrag .raster-name b{font-weight:800;}
  .schul-relativ{font-size:0.78em;font-weight:500;opacity:0.7;}
  .schul-unter{display:block;max-width:100%;font-size:0.8em;opacity:0.8;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;margin-top:1px;}
  .schul-fenster{display:flex;flex-direction:column;max-height:calc(100vh - 32px);margin-top:0;padding:16px;}
  .schul-fenster-kopf{display:flex;align-items:center;gap:10px;margin-bottom:8px;}
  .schul-liste{max-width:55%;padding:6px 8px;font-size:0.85rem;}
  .schul-datum{display:flex;align-items:center;gap:8px;margin-bottom:8px;}
  .schul-datum .typ-btn{min-width:40px;font-size:1.1rem;padding:2px 10px;}
  .schul-woerter{flex:1;min-height:120px;overflow-y:auto;border:1px solid var(--rahmen);border-radius:10px;}
  .schul-wort{display:flex;align-items:center;gap:10px;width:100%;padding:9px 10px;border:none;border-bottom:1px solid var(--rahmen);background:transparent;color:inherit;font:inherit;text-align:left;cursor:pointer;}
  .schul-wort:last-child{border-bottom:none;}
  .schul-wort.an{background:color-mix(in srgb, var(--haupt) 14%, transparent);}
  .schul-wort.start{outline:2px dashed var(--haupt);outline-offset:-2px;}
  .schul-haken{flex:none;width:22px;height:22px;border-radius:6px;border:2px solid var(--haupt);display:grid;place-items:center;font-weight:800;font-size:0.85rem;color:var(--karte);}
  .schul-wort.an .schul-haken{background:var(--haupt);}
  .schul-w{font-weight:600;}
  .schul-u{flex:1;min-width:0;font-size:0.85em;opacity:0.7;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
  .schul-frueher{flex:none;font-size:0.72rem;padding:1px 6px;border-radius:8px;border:1px solid var(--text3);opacity:0.8;}
  .schul-fenster-fuss{display:flex;align-items:center;gap:8px;padding-top:10px;}
  .schul-neu-test{border-color:var(--haupt-hell);color:var(--haupt-hell);}   /* 543: alles zur Schulaufgabe im Blau von „heute geübt“ */
  .raster-chip.schul-test{border-color:var(--haupt-hell) !important;background:color-mix(in srgb, var(--haupt-hell) 16%, var(--karte)) !important;}
  .slot-raster.zeitleiste > .schul-test::before{background:var(--haupt-hell);box-shadow:0 0 0 3px color-mix(in srgb, var(--haupt-hell) 25%, transparent);}
  .schul-test .raster-name b{color:var(--haupt-hell);}
  .schul-test-inhalt{flex:1;overflow-y:auto;display:flex;flex-direction:column;gap:10px;}
  .schul-feld{border:1px solid var(--rahmen);border-radius:12px;padding:10px;}
  .schul-feld-name{font-size:0.78rem;opacity:0.75;margin-bottom:6px;}
  .schul-chips{display:flex;flex-wrap:wrap;gap:6px;}
  .schul-chips .typ-btn{font-size:0.85rem;padding:5px 10px;}
  .schul-schwerpunkt{display:block;width:100%;background:none;border:none;color:inherit;font:inherit;text-align:left;cursor:pointer;padding:0;}
  .schul-aufgaben{margin-top:8px;border:1px solid var(--rahmen);border-radius:10px;max-height:40vh;overflow-y:auto;}
  /* 505: eigene Tastatur – unten fest, schiebt nichts; Puzzle: Buchstaben des Worts eingefärbt */
  .tastatur{display:flex;flex-direction:column;gap:6px;box-sizing:border-box;width:min(100vw,560px);margin:10px 0 0 calc(50% - min(50vw,280px));padding:8px 4px;   /* 697: über die volle Bildschirmbreite, auch wenn der Kasten schmaler ist */
    background:var(--flaeche);border:1px solid var(--rahmen);border-radius:10px;touch-action:manipulation;user-select:none;-webkit-user-select:none;}
  .tast-reihe{display:flex;justify-content:center;gap:4px;}
  .tast-taste{position:relative;flex:1 1 0;max-width:calc((100% - 36px)/10);min-width:0;height:50px;padding:0;border:none;border-radius:8px;background:var(--karte);color:var(--text-stark);font:600 1.35rem system-ui,sans-serif;box-shadow:0 1px 0 var(--rahmen);cursor:pointer;-webkit-tap-highlight-color:transparent;}
  .tast-taste:active{background:var(--haupt-zart);}
  .tast-taste.breit{flex:1.5 1 0;max-width:62px;font-size:1.05rem;background:var(--rahmen);}
  .tast-taste.aktiv{background:var(--haupt);color:var(--auf-haupt);}
  .tast-leer{flex:5 1 0;max-width:none;font-size:0.85rem;font-weight:500;color:var(--text2);}
  .tast-enter{flex:2.5 1 0;max-width:none;background:var(--haupt);color:var(--auf-haupt);font-size:0.95rem;}
  .tast-sonder .tast-taste{height:44px;font-size:1.25rem;max-width:46px;}
  .tast-puzzle .tast-taste.aus{opacity:0.28;box-shadow:none;}
  .tast-puzzle .tast-taste.puzzle-an{background:var(--haupt);color:var(--auf-haupt);}
  .tast-puzzle .tast-taste.breit:not(.aus){background:var(--rahmen);color:var(--text-stark);}
  .tast-zahl{position:absolute;top:1px;right:3px;font-size:0.62rem;font-weight:800;opacity:0.9;}
  /* 503 Schritt 3: Tagesplan – Heute-Karte und Säulen der Tage (erledigt = gelernt, lernen = haupt, wiederholen = langzeit) */
  /* 587 Reise: Flugansicht über die ganze Seite (Weltraum-Szene im Canvas, Bedienelemente in den Farbrollen) */
  .reise{position:fixed;inset:0;z-index:60;background:var(--hintergrund);overflow:hidden;touch-action:none;}
  .reise-buehne{position:absolute;inset:0;width:100%;height:100%;display:block;}
  .reise-nebel{position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none;}
  .reise-kopf{position:absolute;left:0;right:0;top:0;display:flex;align-items:center;gap:8px;padding:calc(10px + env(safe-area-inset-top)) 14px 10px;color:var(--text-stark);font-size:17px;pointer-events:none;}
  .reise-kopf button{pointer-events:auto;}
  /* 696 Knöpfe der Reise: was die App steuert, ist rund (Kreis nur mit Symbol, sonst runde Enden), alle gleich hoch; was zum Spiel gehört, hat abgerundete Ecken. Die Bühnen sind immer dunkel, daher feste Farben */
  .app-rund{flex:none;width:46px;height:46px;padding:0;border:none;border-radius:50%;display:grid;place-items:center;font:800 16px/1 system-ui,sans-serif;color:rgba(240,243,255,.92);background:var(--rk-flaeche);-webkit-tap-highlight-color:transparent;}
  .app-rund:active,.app-weiter:active{transform:scale(.95);}
  .app-rund:disabled{opacity:.4;}
  .app-rund.an{color:#8ff5ec;background:var(--rk-an);}
  .app-rund.aus{color:rgba(225,230,255,.55);}
  :root{--rk-flaeche:rgba(190,200,255,.17);--rk-an:rgba(64,222,212,.3);--rk-gold:rgba(255,205,96,.26);}   /* 719 (Wahl 145): was die App steuert, ist eine flache, durchscheinende Fläche ohne Linie, Glanz und Schatten */
  .app-weiter{height:46px;min-width:150px;padding:0 26px;border:none;border-radius:23px;display:inline-flex;align-items:center;justify-content:center;gap:9px;font:800 18px/1 system-ui,sans-serif;white-space:nowrap;color:#fff;background:var(--rk-an);animation:malKnopf .22s ease-out;}
  .app-weiter.bunt{color:#fff;padding:0 18px 0 12px;background:rgba(190,110,245,.36);}
  .app-weiter.ruhig{background:var(--rk-flaeche);}
  .reise-stand{color:var(--text2);font-size:14px;}
  .reise-zurueck-unten{position:absolute;left:14px;bottom:calc(16px + env(safe-area-inset-bottom));z-index:2;}   /* 678 */
  body:has([data-reise-idx]) [data-testleiste]{left:auto !important;right:116px;top:calc(12px + env(safe-area-inset-top));bottom:auto !important;}
  .reise-ziel{position:absolute;left:16px;right:16px;bottom:calc(24px + env(safe-area-inset-bottom));display:flex;flex-direction:column;align-items:center;gap:14px;color:var(--text-stark);animation:reiseZielAuf .6s ease-out both;}
  .reise-ziel-titel{font-size:26px;font-weight:800;}
  .reise-ziel-zahlen{display:flex;gap:10px;flex-wrap:wrap;justify-content:center;}
  .reise-ziel-zahlen div{display:flex;flex-direction:column;align-items:center;min-width:84px;padding:10px 12px;border-radius:14px;background:color-mix(in srgb,var(--karte) 85%,transparent);border:1.5px solid var(--rahmen);}
  .reise-ziel-zahlen b{font-size:24px;}
  .reise-ziel-zahlen b.gut{color:var(--haupt);}
  .reise-ziel-zahlen span{font-size:12px;color:var(--text2);}
  .reise-ziel .app-weiter{min-width:180px;}
  .reise-ziel-zeile{font-size:13px;color:var(--text2);text-align:center;}
  /* 674 Malfläche: immer dunkler Himmel, daher feste Farben wie auf den Bühnen; Flächen ohne Rand */
  .mal-werkzeug{position:absolute;right:24px;display:flex;gap:10px;}
  .mal-fuss{position:absolute;left:0;right:0;bottom:0;max-width:640px;margin:0 auto;padding:0 14px calc(16px + env(safe-area-inset-bottom));pointer-events:none;}
  .mal-fuss button,.mal-kopf input{pointer-events:auto;}
  .mal-kopf{position:absolute;left:0;right:0;top:0;max-width:640px;margin:0 auto;box-sizing:border-box;padding:calc(12px + env(safe-area-inset-top)) 14px 0;display:flex;align-items:center;gap:6px;pointer-events:none;}
  .mal-kopf>canvas{flex:none;}
  .mal-kopf>div{flex:1;min-width:0;display:flex;flex-direction:column;gap:9px;}
  .mal-blase{position:relative;display:block;align-self:stretch;background:#eef1ff;color:#15123f;font-weight:800;font-size:18px;line-height:1.3;padding:11px 18px;border-radius:12px;}
  .mal-blase::before{content:"";position:absolute;left:-9px;top:17px;border:7px solid transparent;border-left:0;border-right:13px solid #eef1ff;transform:rotate(-14deg);}
  .mal-kopf .mal-name{padding:0 18px !important;font-size:18px !important;border-radius:14px !important;}
  .mal-name{width:100%;height:46px;box-sizing:border-box;border:none;border-radius:14px;padding:0 18px;font:700 18px/1.2 system-ui,sans-serif;color:#fff;background:rgba(150,160,255,.24);box-shadow:none;}
  .mal-name::placeholder{color:#b4b9f2;opacity:1;}
  .mal-name:focus{outline:none;background:rgba(150,160,255,.36);}
  .mal-knoepfe{display:flex;align-items:center;justify-content:space-between;gap:10px;}
  .mal-oder{font:800 min(27px,6.6vw)/1 system-ui,-apple-system,'Segoe UI',sans-serif;color:#cdd6ff;opacity:.8;}
  @keyframes malKnopf{from{opacity:0;transform:scale(.92);}to{opacity:1;transform:none;}}
  body:has([data-reise-malen]) [data-testleiste]{left:auto !important;right:70px;top:calc(10px + env(safe-area-inset-top));bottom:auto !important;}
  .reise-frag-knoepfe{position:absolute;right:12px;bottom:calc(14px + env(safe-area-inset-bottom));display:flex;gap:10px;}
  .reise-malflaeche{cursor:crosshair;}
  /* 605/608: Anleitung zur Spielstation – freier Text im Himmel */
  .reise-anleitung{position:absolute;left:0;right:0;top:0;box-sizing:border-box;padding:calc(58px + env(safe-area-inset-top)) 28px 0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;text-align:center;pointer-events:none;color:var(--text-stark);animation:reiseAnleitungAuf .5s ease-out .1s both;}
  .reise-anleitung.geht{animation:reiseAnleitungWeg .22s ease-in both;}
  @keyframes reiseAnleitungAuf{from{opacity:0;transform:translateY(14px);}to{opacity:1;transform:none;}}
  @keyframes reiseAnleitungWeg{from{opacity:1;}to{opacity:0;transform:translateY(-10px);}}
  .reise-anleitung b{font-size:24px;font-weight:800;line-height:1.2;}
  .reise-anleitung-text{text-wrap:balance;max-width:330px;font-size:17px;line-height:1.38;color:var(--text);}
  .reise-wort{animation:reiseWortAuf .3s ease-out both;}
  @keyframes reiseWortAuf{from{opacity:0;}to{opacity:1;}}
  .reise-geste{flex:none;overflow:visible;}
  .geste-finger{fill:color-mix(in srgb,var(--text-stark) 88%,transparent);stroke:var(--haupt);stroke-width:2.5;}
  .geste-ziel{fill:color-mix(in srgb,var(--haupt) 45%,transparent);stroke:var(--haupt);stroke-width:2;}
  .geste-feld{fill:none;stroke:var(--text3);stroke-width:2;stroke-dasharray:4 4;}
  .geste-spur,.geste-pfeil,.geste-rubbel{fill:none;stroke:var(--haupt);stroke-width:3;stroke-linecap:round;stroke-linejoin:round;}
  .geste-spur{stroke-dasharray:40;animation:gesteSpur 1.8s ease-in-out infinite;}
  .geste-pfeil{animation:gestePfeil 1.8s ease-in-out infinite;}
  .geste-wischt{animation:gesteWischt 1.8s ease-in-out infinite;}
  @keyframes gesteSpur{0%,15%{stroke-dashoffset:40;}60%,85%{stroke-dashoffset:0;opacity:1;}100%{stroke-dashoffset:0;opacity:0;}}
  @keyframes gestePfeil{0%,45%{opacity:0;}65%,85%{opacity:1;}100%{opacity:0;}}
  @keyframes gesteWischt{0%,15%{transform:none;opacity:1;}60%{transform:translateX(38px);opacity:1;}80%,100%{transform:translateX(38px);opacity:0;}}
  .geste-tippt{transform-box:fill-box;transform-origin:center;animation:gesteTippt 1.6s ease-in-out infinite;}
  .geste-ring{fill:none;stroke:var(--haupt);stroke-width:2.5;transform-box:fill-box;transform-origin:center;animation:gesteRing 1.6s ease-out infinite;}
  .geste-platzt{transform-box:fill-box;transform-origin:center;animation:gestePlatzt 1.6s ease-in-out infinite;}
  @keyframes gesteTippt{0%,100%{transform:translate(9px,14px) scale(1.15);}38%,52%{transform:none;}45%{transform:scale(.82);}}
  @keyframes gesteRing{0%,45%{opacity:0;transform:scale(.8);}50%{opacity:1;}85%,100%{opacity:0;transform:scale(2.4);}}
  @keyframes gestePlatzt{0%,45%{opacity:1;transform:none;}58%,85%{opacity:0;transform:scale(1.35);}86%{opacity:0;transform:scale(.6);}100%{opacity:1;transform:none;}}
  .geste-legt{animation:gesteLegt 1.9s cubic-bezier(.5,0,.3,1) infinite;}
  @keyframes gesteLegt{0%,15%{transform:none;opacity:1;}55%,85%{transform:translateY(-30px);opacity:1;}100%{transform:translateY(-30px);opacity:0;}}
  .geste-tauschA{animation:gesteTauschA 2.2s ease-in-out infinite;}.geste-tauschB{animation:gesteTauschB 2.2s ease-in-out infinite;}.geste-tauschF{animation:gesteTauschF 2.2s ease-in-out infinite;}.geste-ziel.zwei{opacity:.6;}
  @keyframes gesteTauschA{0%,48%{transform:none;}75%,100%{transform:translateX(32px);}}
  @keyframes gesteTauschB{0%,48%{transform:none;}75%,100%{transform:translateX(-32px);}}
  @keyframes gesteTauschF{0%{transform:translateY(10px);opacity:0;}10%{opacity:1;}16%{transform:scale(.8);}22%{transform:none;}36%{transform:translateX(32px);}42%{transform:translateX(32px) scale(.8);}50%,70%{transform:translateX(32px);opacity:1;}85%,100%{transform:translateX(32px);opacity:0;}}
  .geste-kabel{offset-path:path("M20 19H36V53H50");offset-rotate:0deg;animation:gesteRubbelt 1.8s ease-in-out infinite;}
  body[data-spiel] [data-testleiste]{display:none;}
  /* 649 Spielhalle (nur Testversion) */
  .reise.halle{overflow:auto;touch-action:pan-y;padding:calc(12px + env(safe-area-inset-top)) 16px calc(24px + env(safe-area-inset-bottom));box-sizing:border-box;color:var(--text);background:radial-gradient(480px 340px at 0 0,color-mix(in srgb,var(--verlauf-1) 40%,transparent),transparent),radial-gradient(480px 420px at 100% 100%,color-mix(in srgb,var(--verlauf-2) 32%,transparent),transparent),var(--hintergrund);}
  .halle>*{max-width:560px;margin-left:auto;margin-right:auto;box-sizing:border-box;}
  .halle header{display:flex;align-items:center;gap:14px;width:100%;}.halle header>button{flex:none;position:static;}.halle h1{margin:0;font-size:26px;color:var(--text-stark);}.halle small{color:var(--text2);}
  .halle-alle{display:block;width:100%;margin:16px auto;min-height:50px;border:none;border-radius:25px;background:var(--haupt);color:var(--auf-haupt);font:750 17px system-ui,sans-serif;}.halle-alle:disabled{opacity:.35;}
  .halle-spiele{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;}
  .halle-spiele button{display:flex;flex-direction:column;align-items:center;gap:7px;min-width:0;padding:14px 4px 11px;border:none;border-radius:20px;background:color-mix(in srgb,var(--karte) 78%,transparent);color:var(--text-stark);font:inherit;}.halle-spiele button:disabled{opacity:.35;}
  .halle-spiele i{width:54px;height:54px;border-radius:50%;}.halle-spiele b{font-size:min(13px,3.3vw);max-width:100%;overflow:hidden;text-overflow:ellipsis;}.halle-spiele small{font-size:12px;min-height:15px;}
  .sprech{display:flex;flex-direction:column;}.sprech-hinweis{margin-top:14px;color:var(--text2);font-size:14px;}.sprech-wort{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;text-align:center;min-height:210px;}.sprech-wort strong{font-size:38px;color:var(--text-stark);}.sprech-wort span{font-size:24px;font-weight:750;}.sprech-wort .gut{color:var(--haupt);}.sprech-wort .schwer{color:var(--arbeit);}.sprech-wort em{font-style:normal;color:var(--text2);}
  .sprech-wort.satz strong{font-size:25px;line-height:1.3;}.sprech-wort.satz>span{font-size:22px;line-height:1.4;}.sprech-wort .sprech-luecke{color:var(--text2);}.sprech-wort span span{font-size:inherit;}
  .sprech-mikro{width:108px;height:108px;border:none;border-radius:50%;background:var(--haupt);color:var(--auf-haupt);display:grid;place-items:center;flex:none;}.sprech-mikro.an{animation:sprechPuls 1.2s ease-in-out infinite;background:var(--arbeit);}@keyframes sprechPuls{50%{box-shadow:0 0 0 20px color-mix(in srgb,var(--arbeit) 28%,transparent);}}
  .sprech-fuss{display:flex;gap:10px;width:100%;}
  .geste-rubbel{stroke-width:9;stroke-dasharray:170;animation:gesteRubbel 2.4s linear infinite;}
  .geste-rubbelt{offset-path:path("M16 26L56 30L16 37L56 42L18 47");offset-rotate:0deg;animation:gesteRubbelt 2.4s linear infinite;}
  @keyframes gesteRubbel{0%,8%{stroke-dashoffset:170;opacity:.55;}70%,85%{stroke-dashoffset:0;opacity:.55;}100%{stroke-dashoffset:0;opacity:0;}}
  @keyframes gesteRubbelt{0%,8%{offset-distance:0%;opacity:1;}70%,85%{offset-distance:100%;opacity:1;}100%{offset-distance:100%;opacity:0;}}
  @media (prefers-reduced-motion:reduce){.reise-anleitung,.reise-wort,.reise-geste *{animation:none!important;}}
  /* 591 Sternenhimmel: Bühne wie die Reise; Name/Datum/Sterne unten, Lücken-Quiz als Karte unten, Auswertung (langer Druck) in der Mitte */
  /* 630 Startrampe */
  .rampe{color:var(--text-stark);user-select:none;-webkit-user-select:none;}
  .rampe-sym{background:none;border:none;color:var(--haupt);padding:8px;line-height:0;}
  .rampe-ziel{position:absolute;transform:translate(-50%,-50%);background:none;border:none;padding:0;border-radius:40%;-webkit-tap-highlight-color:transparent;}
  .rampe-ziel:focus-visible{outline:2px solid var(--haupt);}
  .reise-fehler{position:absolute;z-index:9;left:20px;right:20px;top:50%;transform:translateY(-50%);max-width:420px;margin:auto;display:flex;flex-direction:column;gap:10px;align-items:center;text-align:center;padding:20px;border-radius:22px;background:var(--karte);border:1.5px solid var(--rahmen);color:var(--text);}
  .reise-fehler b{color:var(--text-stark);font-size:1.15rem;}.reise-fehler code{font-size:.8rem;color:var(--text2);}
  .ts-legende u{width:10px;height:10px;border-radius:3px;text-decoration:none;}
  .rampe-test{color:var(--gelb);}
  .rt-neu{background:var(--arbeit);}.rt-ueben{background:var(--haupt);}.rt-wdh{background:var(--langzeit);}.rt-nur{background:var(--haupt-hell);}
  .rampe-tage{flex:1;min-height:0;position:relative;display:flex;align-items:flex-end;overflow-x:auto;overflow-y:hidden;scrollbar-width:none;touch-action:pan-x;}
  .rampe-tage::-webkit-scrollbar{display:none;}
  .rampe-tage>button{flex:0 0 46px;height:100%;padding:0 0 4px;box-sizing:border-box;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;border:none;background:none;border-radius:13px;position:relative;z-index:1;color:var(--text);}
  .rampe-tage>.an{background:color-mix(in srgb,var(--text-stark) 11%,transparent);}
  .rampe-tage>.jetzt{background:color-mix(in srgb,var(--haupt) 17%,transparent);}
  .rampe-tage>.jetzt.an{background:color-mix(in srgb,var(--haupt) 25%,transparent);}
  .rampe-tage em{position:relative;z-index:1;font-style:normal;font-weight:800;font-size:13px;line-height:17px;color:var(--text-stark);margin-bottom:3px;display:flex;flex-direction:column;align-items:center;}
  .rampe-tage b{font-size:13px;line-height:16px;color:var(--text-stark);margin-top:3px;}
  .rampe-tage small{font-size:11.5px;line-height:15px;color:var(--text2);}
  .rampe-turm{width:20px;flex:none;transition:height .7s cubic-bezier(.3,1.3,.5,1);display:flex;flex-direction:column;gap:2px;position:relative;}
  .rampe-turm u{display:block;min-height:2px;text-decoration:none;}
  .rampe-turm u:first-child{border-radius:4px 4px 0 0;}
  .rampe-turm i{position:absolute;left:-5px;bottom:0;width:3px;border-radius:2px;background:var(--haupt-hell);}   /* 697: heute schon abgefragt – blau wie die Balken der vergangenen Tage */
  .rampe-tage .plan .rampe-turm{opacity:.62;}
  .rampe-punkt{width:7px;height:7px;flex:none;border-radius:50%;background:var(--rahmen);margin-bottom:3px;}
  .rampe-frei{flex:none;color:var(--text2);margin-bottom:2px;}
  .rampe-linie{position:absolute;left:0;border-top:1px solid color-mix(in srgb,var(--text) 34%,transparent);pointer-events:none;}
  /* 698 Tage als kleine Welten (Variante B): Mitte = gewählter Tag; --gr = Größe, --nah = 1 in der Mitte */
  .tage-balken{position:relative;}.tage-balken .rampe-tage{flex:none;}.tage-balken .hoch{-webkit-mask:linear-gradient(#000,#000) top/100% 9px no-repeat,linear-gradient(#000,#000) bottom/100% calc(100% - 13px) no-repeat;mask:linear-gradient(#000,#000) top/100% 9px no-repeat,linear-gradient(#000,#000) bottom/100% calc(100% - 13px) no-repeat;}
  .tage-balken-heute{visibility:hidden;position:absolute;right:0;top:-4px;height:30px;padding:0 14px;border-radius:16px;border:1.5px solid var(--haupt);background:none;color:var(--text-stark);font:700 13px system-ui,sans-serif;}.tage-balken-heute.da{visibility:visible;}
  body:has([data-rampe]) [data-testleiste]{top:calc(12px + env(safe-area-inset-top));bottom:auto !important;}
  /* 700 Startbild und Tagesansicht */
  .rampe-ziel,.rampe-rede,.rampe-feld,.rampe-leiste,.rampe-name{transition:opacity .25s;}
  .rampe.flug .rampe-ziel:not(.rampe-rakete),.rampe.flug .rampe-rede,.rampe.flug .rampe-feld,.rampe.flug .rampe-leiste,.rampe.flug .rampe-name{opacity:0;pointer-events:none;}
  .rampe-rede{position:absolute;z-index:2;box-sizing:border-box;display:grid;gap:.4em;padding:.75em .8em .8em;border-radius:18px;background:color-mix(in srgb,var(--text-stark) 94%,transparent);color:var(--hintergrund);font-weight:600;line-height:1.28;text-align:center;box-shadow:0 8px 26px rgba(4,6,40,.35);cursor:pointer;overflow-wrap:break-word;hyphens:auto;}
  .rampe-rede>span:first-child{font-weight:800;}
  .rampe-rede::after{content:"";position:absolute;left:var(--spitze,40px);bottom:-9px;margin-left:-9px;border:9px solid transparent;border-bottom:0;border-top:11px solid color-mix(in srgb,var(--text-stark) 94%,transparent);}
  .rampe-rede button{border:none;border-radius:16px;background:var(--haupt);color:var(--auf-haupt);font:750 .95em/1.15 system-ui,sans-serif;padding:.6em .5em;margin-top:.15em;min-height:38px;}
  /* 711: Sternbild am Himmel (HimmelBild in SternAhnung.jsx) – im Startbild und in der Planetenansicht derselbe Baustein */
  .himmel-bild{position:absolute;z-index:1;border:none;padding:0;background:none;color:var(--text-stark);-webkit-tap-highlight-color:transparent;}.himmel-bild>svg{position:absolute;display:block;max-width:none;overflow:visible;}
  .himmel-bild>b{position:absolute;width:max-content;top:calc(8px + clamp(16px,4.6vw,20px)*.84 - 13px);text-align:right;font:650 14px/1.2 system-ui,sans-serif;color:rgba(211,219,255,.72);display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;overflow-wrap:anywhere;hyphens:auto;}
  .himmel-bild>span{position:absolute;}.himmel-bild>span>*{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);}
  .rampe-leiste{position:absolute;left:0;right:0;bottom:0;z-index:5;box-sizing:content-box;padding-bottom:env(safe-area-inset-bottom);display:flex;flex-direction:column;justify-content:flex-end;overflow:hidden;border-radius:24px 24px 0 0;background:color-mix(in srgb,var(--hintergrund) 78%,transparent);transition:height .35s,background .35s,opacity .25s;}
  .rampe.auf .rampe-leiste{background:transparent;}
  .rampe-name{position:absolute;left:50%;z-index:6;transform:translate(-50%,-50%);font-weight:650;line-height:1.4;color:#c3cbf0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;pointer-events:none;transition:top .35s,font-size .35s,opacity .25s;}
  .rampe-tag{position:absolute;inset:0;z-index:4;transform:translateY(100%);transition:transform .35s;visibility:hidden;}
  .rampe.auf .rampe-tag{transform:none;visibility:visible;}
  /* 707: Kamerafahrt statt hochfahrendem Fenster (KAMERAFAHRT in RampeAnsicht.jsx, dort läuft auch die Bewegung): die Tagesansicht liegt an ihrem Platz und wird über das Startbild geblendet */
  .rampe.kam .rampe-tag{transform:none;transition:none;}.rampe.geht .rampe-tag{visibility:visible;pointer-events:none;}.rampe.kam .rampe-leiste{transition:background .4s,opacity .25s;overflow:visible;}.rampe.kam .rampe-name{transition:opacity .25s;}
  .tl{flex:none;display:flex;align-items:center;overflow-x:auto;overflow-y:hidden;scrollbar-width:none;touch-action:pan-x;height:100%;box-sizing:border-box;}.tl::-webkit-scrollbar{display:none;}
  .rampe-leiste>.tl{height:calc(100% - 26px);}.rampe.auf .rampe-leiste>.tl{height:100%;}
  .tl-tag{flex:none;height:96%;box-sizing:border-box;padding:0;border:none;border-radius:16px;background:none;color:var(--text-stark);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;font:inherit;-webkit-tap-highlight-color:transparent;}
  .tl-tag.an{background:color-mix(in srgb,var(--text-stark) 13%,transparent);}.tl-tag b{font-weight:550;white-space:nowrap;line-height:1.2;}.tl-tag.heute b{font-weight:800;}
  .tl-ding{position:relative;display:grid;place-items:center;flex:none;}.tl-ding>*{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);}
  .tl-ding em{font-style:normal;line-height:1;}.planet-klein{max-width:none;pointer-events:none;}.planet-ring{display:block;pointer-events:none;max-width:none;overflow:visible;}
  .tl-punkt{border-radius:50%;background:color-mix(in srgb,var(--text-stark) 22%,transparent);}
  .tl-termin{width:100%;height:100%;border-radius:50%;display:grid;place-items:center;font-style:normal;line-height:1;background:color-mix(in srgb,var(--text-stark) 14%,transparent);}.tl-termin.test{background:var(--gelb);color:var(--auf-gelb,#2a1800);}
  .tl-rakete{line-height:0;}.raketen-zeichen{display:block;filter:drop-shadow(0 0 2px rgba(10,12,60,.85));}.tl-rakete .raketen-zeichen{transform:rotate(90deg);}
  @keyframes umlaufen{to{transform:rotate(360deg);}}
  .tl-ding>.umlauf,.ta-planet>.umlauf{position:absolute;left:50%;top:50%;width:0;height:0;transform:none;pointer-events:none;}.umlauf>i{position:absolute;display:block;width:0;height:0;z-index:2;animation:umlaufen 16s linear infinite;}.umlauf u{position:absolute;display:block;width:0;height:0;text-decoration:none;}.tl-ding{z-index:0;}.planet-klein,.planet-halter{z-index:1;}.tl-rakete,.ta-rakete{z-index:2;}.umlauf u>*{position:absolute;transform:translate(-50%,-50%);}
  .ta{position:absolute;inset:0;overflow:hidden;touch-action:none;background:radial-gradient(420px 340px at 12% 4%,color-mix(in srgb,var(--verlauf-1) 34%,transparent),transparent),radial-gradient(460px 420px at 100% 82%,color-mix(in srgb,var(--verlauf-2) 30%,transparent),transparent),var(--hintergrund);color:var(--text-stark);}
  .ta-sterne{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;}
  .ta-mitte{position:absolute;top:0;bottom:0;left:50%;transform:translateX(-50%);}
  .ta-kopf{position:absolute;left:3.5%;right:3.5%;transform:translateY(-50%);display:flex;gap:9px;}.ta-kopf>span{flex:1;}
  .ta-rund{width:48px;height:48px;flex:none;box-sizing:border-box;padding:0;border:none;border-radius:50%;display:grid;place-items:center;line-height:0;background:var(--rk-flaeche);color:rgba(240,243,255,.86);}.ta-rund:has(canvas){overflow:hidden;}.ta-rund canvas{width:52px;height:41px;}
  .ta-titel{position:absolute;left:4.5%;display:grid;gap:7px;font-size:clamp(16px,4.6vw,20px);line-height:1;}.ta-titel b{font-weight:750;}.ta-titel span{font-size:13px;color:var(--text);display:flex;align-items:baseline;gap:5px;}.ta-titel i{font-style:normal;font-weight:800;font-size:19px;color:var(--gelernt);}
  .ta-zahl{position:absolute;left:50%;transform:translateX(-50%);border:none;background:none;padding:0 14px;color:var(--text-stark);font-family:system-ui,sans-serif;font-weight:800;line-height:.74;margin-top:0;padding-bottom:12px;}.ta-zahl.gruen{color:var(--gelernt);}.ta-zahl:disabled{opacity:1;}
  .ta-planet{position:absolute;left:50%;transform:translate(-50%,-50%);border:none;background:none;padding:0;display:grid;place-items:center;border-radius:50%;color:inherit;font:inherit;-webkit-tap-highlight-color:transparent;}
  .ta-planet>*{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);pointer-events:none;}
  .ta-planet .ta-frage{top:auto;transform:translateX(-50%);white-space:nowrap;font-size:17px;font-weight:650;color:#d5dcfa;}.ta-raetsel{font-weight:750;line-height:1;color:#c8d0f0;}
  .ta-planet .ta-rakete{top:auto;transform:translateX(-50%);line-height:0;}.rakete-klein{display:block;overflow:visible;}@keyframes feuer{50%{transform:scaleY(.72)}}.rakete-klein .feuer{animation:feuer .22s ease-in-out infinite;transform-origin:0 0;}
  .ta-vorschau{overflow:visible;fill:none;stroke:#bfd1ff;stroke-width:1.1;opacity:.55;}.planet-glitz{position:absolute;left:0;top:0;width:0;height:0;opacity:0;}.planet-glitz::before{content:"";position:absolute;left:-26px;top:-26px;width:52px;height:52px;border-radius:50%;background:radial-gradient(rgba(215,245,255,.6),rgba(170,225,255,.18) 38%,transparent 68%);}.planet-glitz svg{position:absolute;left:-20px;top:-20px;width:40px;height:40px;fill:#fff;}
  .planet-halter{width:0;height:0;}.planet-live{pointer-events:none;position:absolute;left:0;top:0;transform:translate(-50%,-50%);max-width:none;display:block;}
  .ta-misch{flex:1;min-width:0;min-height:46px;padding:0 6px;display:flex;align-items:center;justify-content:space-evenly;white-space:nowrap;border:none;border-radius:16px;background:color-mix(in srgb,var(--text-stark) 9%,transparent);color:var(--text-stark);font:500 clamp(13px,3.7vw,16px) system-ui,sans-serif;}.ta-misch:disabled{opacity:1;color:var(--text-stark);}
  .ta-misch span{display:flex;align-items:center;gap:7px;}.ta-misch b{font-size:1.5em;line-height:1;font-weight:800;}.ta-misch .neu{color:var(--arbeit);}.ta-misch .wdh{color:var(--langzeit);}
  .ta-buch{position:absolute;left:3.5%;}.ta-punkte{position:absolute;left:50%;top:calc(100% + 34px);transform:translateX(-50%);display:flex;gap:9px;z-index:3;pointer-events:none;animation:taPunkte 2.4s ease-out forwards;}.ta-punkte i{width:7px;height:7px;border-radius:50%;background:#fff;opacity:.3;}.ta-punkte i.an{opacity:1;transform:scale(1.35);}@keyframes taPunkte{0%,65%{opacity:1;}100%{opacity:0;}}.ta-planet>.ta-griff{pointer-events:auto;border-radius:22px;z-index:2;}.ta-fuss{position:absolute;left:7%;right:7%;transform:translateY(-50%);min-height:46px;display:flex;gap:10px;justify-content:flex-end;}
  .ta-worte,.ta-termin,.ta-ok{border:none;border-radius:16px;font:650 clamp(13px,3.7vw,16px)/1.15 system-ui,sans-serif;min-height:46px;padding:0 12px;}.ta-worte,.ta-termin{flex:1;min-width:0;background:color-mix(in srgb,var(--haupt-hell) 26%,var(--flaeche));color:var(--text-stark);}.ta-termin{position:absolute;left:7%;right:7%;transform:translateY(-50%);background:color-mix(in srgb,var(--gelb) 22%,var(--flaeche));}
  .heute-knopf{position:absolute;right:14px;bottom:calc(16px + env(safe-area-inset-bottom));z-index:3;min-height:46px;box-shadow:0 6px 20px rgba(3,5,34,.4);}.reise.ts>.heute-knopf{position:sticky;display:block;margin:14px 0 0 auto;right:0;bottom:8px;}
  .ta-ok{flex:none;min-width:76px;background:var(--rk-an);color:var(--text-stark);font-weight:800;}
  .rampe-tag:has(.ta-liste){z-index:9;}   /* 706: liegt auch über Leiste und Ordnername */
  .ta-liste{position:absolute;inset:0;z-index:9;box-sizing:border-box;display:flex;align-items:center;justify-content:center;padding:20px;background:rgba(4,5,24,.66);}.ta-liste>div{width:min(100%,440px);max-height:78%;box-sizing:border-box;display:flex;flex-direction:column;gap:10px;padding:16px;border-radius:24px;background:var(--karte);}.ta-liste h2{margin:0;font-size:20px;}.ta-liste>div>div{flex:0 1 auto;min-height:0;overflow:auto;overscroll-behavior:contain;touch-action:pan-y;}.ta-liste h2,.ta-liste .ta-ok{flex:none;}
  .ta-liste p{margin:0;padding:9px 2px;display:flex;align-items:center;justify-content:space-between;gap:10px;border-bottom:1px solid var(--rahmen);font-size:15px;}.ta-liste p span{display:grid;}.ta-liste p b{font-weight:700;}.ta-liste em{font-style:normal;font-size:13px;color:var(--text2);white-space:nowrap;}.ta-liste em.gut{color:var(--gelernt);}.ta-liste em.schwer{color:var(--falsch);}
  .flug-schleier{position:absolute;inset:0;z-index:7;}
  .flug-feld{position:absolute;z-index:8;box-sizing:border-box;display:grid;gap:7px;padding:13px 14px;border-radius:20px;background:color-mix(in srgb,var(--karte) 78%,#5a68c8);box-shadow:0 10px 34px rgba(3,5,34,.55);color:var(--text-stark);font-size:16px;}
  .flug-feld p{margin:0;display:flex;justify-content:space-between;gap:10px;}.flug-feld p.klein{font-size:13px;color:var(--text);}.flug-feld>div{display:flex;align-items:center;gap:10px;}
  .flug-feld>div>button{flex:none;width:46px;height:46px;border:none;border-radius:14px;background:color-mix(in srgb,var(--text-stark) 17%,transparent);color:inherit;font:700 24px/1 system-ui,sans-serif;}.flug-feld>div>button:disabled{opacity:.35;}
  .flug-feld input[type=range]{flex:1;min-width:0;height:40px;margin:0;accent-color:var(--haupt);}
  .flug-feld .wahl2>button{flex:1;width:auto;font:650 15px system-ui,sans-serif;}.flug-feld .wahl2 .an{background:var(--haupt);color:var(--auf-haupt);}
  .flug-feld .balken{display:block;height:9px;border-radius:5px;overflow:hidden;background:color-mix(in srgb,var(--text-stark) 16%,transparent);}.flug-feld .balken i{display:block;height:100%;background:var(--gelernt);}
  .staub,.ahnung{display:block;pointer-events:none;}.ahnung{position:relative;}.ahnung>*{position:absolute;inset:0;}
  .planet-ring.geht{animation:ringWeg .5s .9s ease-out forwards;}@keyframes ringWeg{to{opacity:0;}}.ta-landung{z-index:3;line-height:0;}.besucher{position:absolute;left:0;top:0;width:64px;height:64px;margin:-32px 0 0 -32px;padding:0;border:none;background:none;z-index:2;cursor:pointer;-webkit-tap-highlight-color:transparent;will-change:transform;}.besucher>i{position:absolute;left:50%;top:50%;line-height:0;filter:hue-rotate(var(--ton));}.besucher-rede{position:absolute;left:50%;top:-34px;transform:translate(-50%,-50%);z-index:1;padding:6px 14px;border-radius:12px;background:#eef1ff;color:#15123f;font:800 1.02rem/1.15 system-ui,sans-serif;white-space:nowrap;}.besucher-rede.l{left:0;transform:translate(0,-50%);}.besucher-rede.r{left:auto;right:0;transform:translate(0,-50%);}.besucher-rede small,.rampe-rede small{display:block;font-size:.72em;font-weight:650;opacity:.62;}.ta-staub{position:absolute;left:50%;width:0;height:0;z-index:3;pointer-events:none;}.ta-staub i{position:absolute;left:0;top:0;width:var(--g);height:var(--g);border-radius:50%;opacity:0;background:radial-gradient(rgba(236,226,255,.9),rgba(236,226,255,0) 70%);}
  @keyframes blinken{0%,19%,100%{opacity:.42;transform:none}6%{opacity:1;transform:scale(1.75)}}@keyframes gleiten{0%{transform:translateY(calc(var(--r)*-.25)) rotate(-17deg)}38%,100%{transform:translateY(calc(var(--r)*1.25)) rotate(-17deg)}}
  .hb{position:absolute;display:block;pointer-events:none;}.hb>*{position:absolute;inset:0;}.hb-stern{animation:hbFunkeln 8s infinite ease-in-out;}@keyframes hbFunkeln{0%,70%,100%{opacity:.5}82%{opacity:.95}}
  .ahnung circle{fill:#e8fbff;opacity:.42;animation:blinken 9s infinite ease-in-out;transform-box:fill-box;transform-origin:center;}
  .glas{overflow:hidden;}.glas b{position:absolute;left:-50%;width:200%;top:calc(var(--r)*-.24);height:calc(var(--r)*.48);background:linear-gradient(180deg,#d8fffb00,#d8fffb14 25%,#e6fffc78 50%,#d8fffb14 75%,#d8fffb00);transform:translateY(calc(var(--r)*1.25)) rotate(-17deg);animation:gleiten 16s infinite linear;}
  @media (prefers-reduced-motion:reduce){.hb-stern{animation:none;}.ahnung circle{animation:none;opacity:.7;}.glas b,.rakete-klein .feuer{animation:none;}.umlauf>i{animation:none;transform:rotate(50deg);}.rampe-tag,.rampe-name,.rampe-leiste{transition:none;}}
  .rampe-schleier{position:absolute;inset:0;z-index:5;background:rgba(4,5,24,.6);}
  .rampe-blatt{position:absolute;left:0;right:0;bottom:0;z-index:6;max-width:560px;max-height:76%;margin:auto;box-sizing:border-box;overflow:auto;touch-action:pan-y;padding:16px 18px calc(24px + env(safe-area-inset-bottom));border-radius:28px 28px 0 0;background:var(--karte);animation:reiseZielAuf .3s ease-out both;}
  .rampe-blatt h2{margin:4px 0 14px;font-size:23px;color:var(--text-stark);}
  .rampe-welten{display:grid;grid-template-columns:1fr 1fr;gap:10px;}
  .rampe-welten button{background:var(--flaeche);border:2px solid transparent;border-radius:22px;padding:6px 6px 13px;text-align:center;color:var(--text-stark);min-width:0;}
  .rampe-welten .an{border-color:var(--haupt);}
  .rampe-welten canvas{width:110px;height:88px;display:block;margin:auto;}
  .rampe-welten b{display:block;font-size:15.5px;overflow:hidden;text-overflow:ellipsis;}
  .rampe-leerplanet{display:grid;place-items:center;width:52px;height:52px;margin:18px auto;border-radius:50%;border:2px dashed var(--rahmen);color:var(--haupt);font-size:24px;}
  .schul-zur-rampe{flex:0 0 46px;border-style:solid;font-size:1.3rem;padding:4px 0;}
  /* 630 Statistik je Tag */
  .reise.ts{overflow:auto;touch-action:pan-y;padding:calc(10px + env(safe-area-inset-top)) 14px calc(56px + env(safe-area-inset-bottom));color:var(--text);background:radial-gradient(420px 300px at 0 0,color-mix(in srgb,var(--verlauf-1) 34%,transparent),transparent),radial-gradient(420px 380px at 100% 100%,color-mix(in srgb,var(--verlauf-2) 26%,transparent),transparent),var(--hintergrund);}
  .ts>*{max-width:560px;margin-left:auto;margin-right:auto;box-sizing:border-box;}
  .ts header{display:flex;align-items:center;gap:10px;}
  .ts h1{flex:1;margin:0;font-size:27px;color:var(--text-stark);}
  .ts-katze{width:60px;height:52px;}
  .ts section{background:var(--karte);border:1.5px solid var(--rahmen);border-radius:24px;padding:14px;margin-bottom:12px;}
  .ts-blaettern{display:flex;align-items:center;gap:8px;text-align:center;}
  .ts-blaettern div{flex:1;}
  .ts-blaettern b{display:block;color:var(--text-stark);font-size:17px;}
  .ts-blaettern small{color:var(--text2);font-size:13.5px;}
  .ts-blaettern button{width:42px;height:42px;flex:none;border-radius:50%;border:1.5px solid var(--rahmen);background:none;color:var(--text-stark);font-size:22px;line-height:1;}
  .ts-blaettern button:disabled{opacity:.25;}
  .ts-legende{display:flex;flex-wrap:wrap;gap:6px 16px;justify-content:center;margin-top:12px;font-size:13px;color:var(--text2);font-weight:600;}
  .ts-legende span{display:flex;align-items:center;gap:6px;}
  .ts-kacheln{display:flex;gap:8px;margin-top:12px;}
  .ts-kacheln div{flex:1;background:var(--flaeche);border-radius:16px;padding:11px 4px;text-align:center;}
  .ts-kacheln b{display:block;font-size:21px;color:var(--text-stark);}
  .ts-kacheln span{font-size:12.5px;color:var(--text2);}
  .ts-held{display:flex;align-items:center;justify-content:space-between;min-height:84px;padding:6px 6px 0;}
  .ts-held>div{display:flex;align-items:center;gap:12px;}
  .ts-held strong{font-size:58px;line-height:1;color:var(--text-stark);font-weight:850;}
  .ts-held span{font-size:17px;font-weight:700;line-height:1.3;}
  .ts-held em{display:block;font-style:normal;font-size:13.5px;color:var(--haupt);}
  .ts-bild{width:132px;height:106px;}
  .ts-schaetze{display:flex;justify-content:space-around;align-items:flex-end;margin:2px 0 4px;}.ts-schaetze figure{margin:0;display:grid;justify-items:center;gap:2px;}.ts-schaetze figcaption{font-size:13px;font-weight:700;color:var(--text2);}   /* 698: Welt und Sternbild des Tages */
  .ts-welt{width:132px;height:112px;display:grid;place-items:center;overflow:visible;}.ts-welt canvas{width:176px;height:176px;margin:-32px 0;}
  .ts-kommt{display:flex;align-items:center;justify-content:center;gap:26px;padding:14px 0 8px;}.ts-kommt strong{font-size:44px;line-height:1;color:var(--text-stark);font-weight:850;margin-right:8px;}.ts-kommt span{font-size:16px;font-weight:700;}.ts-kommt i{display:flex;align-items:center;gap:7px;font-style:normal;font-size:14px;font-weight:650;margin-top:5px;}.ts-kommt u{width:10px;height:10px;border-radius:50%;text-decoration:none;}
  .rt-doppelt{background:color-mix(in srgb,var(--haupt-hell) 55%,var(--karte));}
  .ts-teil{display:flex;gap:2px;height:28px;margin-top:12px;}
  .ts-teil u{display:block;text-decoration:none;border-radius:4px;font-size:14px;line-height:28px;color:var(--auf-haupt);font-weight:800;padding-left:9px;min-width:4px;box-sizing:border-box;}
  .ts-teil .rt-wdh{color:var(--text-stark);}
  .ts-mehr{width:100%;margin-top:12px;padding:12px;border-radius:18px;border:1.5px solid var(--rahmen);background:none;color:var(--text);font:700 15px system-ui,sans-serif;}
  .ts-woerter div{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px 4px;border-bottom:1px solid var(--rahmen);}
  .ts-woerter b{color:var(--text-stark);display:block;}
  .ts-woerter span{font-size:14px;color:var(--text2);}
  .ts-woerter em{flex:none;font-style:normal;font-size:13px;color:var(--text2);}
  .ts-woerter .gut{color:var(--gelb);}.ts-woerter .schwer{color:var(--orange);}
  .ts-frei{text-align:center;color:var(--text2);padding:22px 0;margin:0;}
  .himmel-weiter{position:absolute;left:50%;margin-left:-95px;width:190px;bottom:calc(20px + env(safe-area-inset-bottom));z-index:2;font-size:20px;}
  .himmel-zurueck{position:absolute;left:50%;width:150px;margin-left:-75px;bottom:calc(18px + env(safe-area-inset-bottom));z-index:2;}
  .himmel-titel{display:flex;align-items:center;justify-content:center;gap:2px;}
  .himmel-haken{flex:none;width:25px;height:25px;border-radius:50%;display:grid;place-items:center;color:#04303a;background:linear-gradient(#7ff5e6,#22bfc4);box-shadow:0 0 16px rgba(60,230,220,.55);animation:malKnopf .4s ease-out;}
  body:has([data-himmel]) [data-testleiste]{left:auto !important;right:14px;top:calc(60px + env(safe-area-inset-top));bottom:auto !important;}
  .himmel-schild{position:absolute;left:12px;right:12px;bottom:calc(80px + env(safe-area-inset-bottom));display:flex;flex-direction:column;align-items:center;gap:2px;color:var(--text-stark);text-align:center;animation:reiseZielAuf .35s ease-out both;pointer-events:none;}
  .himmel-schild button,.himmel-schild input{pointer-events:auto;}
  .himmel-name{background:transparent;border:none;color:var(--text-stark);font-weight:800;font-size:20px;padding:4px 12px;border-radius:12px;}
  .himmel-name-feld{font:inherit;font-weight:800;font-size:18px;text-align:center;padding:6px 10px;border-radius:12px;border:2px solid var(--haupt);background:var(--karte);color:var(--text);width:min(280px,80vw);}
  .himmel-datum{font-size:13px;color:var(--text2);}button.himmel-datum{border:none;background:none;font-family:inherit;padding:7px 16px;margin:-6px 0;-webkit-tap-highlight-color:transparent;}
  .himmel-zahlen{display:flex;gap:12px;font-size:13px;margin-top:4px;}
  .himmel-zahlen .schwach{color:var(--text2);}
  .himmel-zahlen .offen{color:var(--orange);}
  .himmel-nachholen{margin-top:10px;font-size:15px;height:42px;}
  .himmel-karte{position:absolute;left:0;right:0;top:0;bottom:0;margin:auto;height:fit-content;width:min(320px,88vw);display:flex;flex-direction:column;align-items:center;gap:10px;padding:16px;border-radius:18px;background:color-mix(in srgb,var(--karte) 92%,transparent);border:1.5px solid var(--rahmen);color:var(--text-stark);animation:reiseZielAuf .25s ease-out both;}
  .himmel-karte > b{font-size:18px;}
  .himmel-quiz{position:absolute;left:0;right:0;margin:0 auto;bottom:calc(16px + env(safe-area-inset-bottom));width:min(360px,92vw);box-sizing:border-box;padding:12px 14px 10px;border-radius:20px;background:color-mix(in srgb,var(--karte) 92%,transparent);border:1.5px solid var(--rahmen);color:var(--text-stark);text-align:center;animation:reiseZielAuf .3s ease-out both;}
  .himmel-quiz-stand{font-size:12.5px;color:var(--text2);}
  .himmel-quiz-frage{font-size:22px;font-weight:800;margin:4px 0 10px;}
  .himmel-quiz-wahl{display:grid;gap:8px;}
  .himmel-wahl{padding:11px;border-radius:14px;border:1.5px solid var(--rahmen);background:var(--flaeche);color:var(--text);font-weight:700;font-size:16px;}
  .himmel-wahl.ok{background:var(--richtig);border-color:var(--richtig);color:var(--auf-bestaetigen);}
  .himmel-wahl.falsch{background:var(--falsch);border-color:var(--falsch);color:var(--auf-bestaetigen);}
  .himmel-spaeter{margin-top:6px;background:transparent;border:none;color:var(--text2);font-size:13px;padding:6px;}
  .plan-himmel{background:transparent;border:none;padding:0 4px;color:var(--gelb);font-size:1.05rem;line-height:1;cursor:pointer;}
  @keyframes reiseZielAuf{from{opacity:0;transform:translateY(16px);}to{opacity:1;transform:none;}}
  .plan-karte{border:1.5px solid var(--haupt);border-radius:14px;padding:10px 12px;margin-bottom:10px;background:color-mix(in srgb, var(--haupt) 7%, var(--karte));}
  .plan-kopf{display:flex;align-items:center;gap:8px;margin-bottom:4px;font-size:1rem;}
  .plan-zeile2{display:flex;align-items:center;gap:8px;min-height:1.4rem;margin-bottom:6px;}   /* 544: Zeile 2 – Phase bzw. Aufteilung, rechts die nächste Schulaufgabe */
  .plan-phase{font-size:0.72rem;font-weight:700;padding:1px 8px;border-radius:9px;background:var(--haupt-hell);color:var(--karte);}
  .plan-test{font-size:0.78rem;font-weight:700;color:var(--haupt-hell);white-space:nowrap;}
  span.plan-menge{cursor:default;}   /* 522: Statistik – nur ansehen */
  .plan-menge{font-size:0.78rem;font-weight:700;padding:1px 8px;border:1.5px solid var(--haupt);border-radius:9px;background:transparent;color:inherit;white-space:nowrap;cursor:pointer;}   /* 518: Wunschmenge */
  .plan-tag.ueber .plan-zahl{color:var(--orange);opacity:1;}
  .plan-fortschritt{display:flex;align-items:center;gap:10px;}
  .plan-balken{height:10px;border-radius:5px;}
  .plan-balken > span{background:var(--gelernt);border-radius:5px;}
  .plan-teile{font-size:0.82rem;opacity:0.8;}
  .plan-los-zeile{display:flex;align-items:center;gap:10px;margin-top:8px;}   /* 557: Lernen links neben Los */
  .plan-los-zeile .start-knopf{margin:0;}   /* 564: wie der Start im Quiz */
  .lernen-knopf.mit-text{flex-direction:column;gap:2px;width:62px;height:62px;font-size:1.15rem;}   /* 572: „N neu“ im Lernknopf */
  .sammlung-knopf{font-size:0.75rem;padding:4px 10px;background:transparent;color:var(--text);border:1.5px solid var(--ordner);font-weight:700;white-space:nowrap;}   /* 575: wie die Pfad-Knöpfe – aus: gelber Umriss */
  .sammlung-knopf.an{background:var(--ordner);color:var(--auf-ordner);border-color:color-mix(in srgb,var(--ordner) 70%,var(--text-stark));}
  .sammlung-knopf b{margin-left:4px;}
  svg.schul-sym{margin-right:.3em;vertical-align:-0.14em;}   /* 573 */
  .ziffern-feld{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:10px;}   /* 561 */
  .ziffern-feld .ziffer{min-height:46px;font-size:1.2rem;font-weight:800;justify-content:center;}
  .ziffern-feld .ziffer.ok{background:var(--bestaetigen);color:var(--auf-bestaetigen);border-color:var(--bestaetigen);}
  .lernen-nur-neu{text-align:center;padding:10px 16px 0;font-weight:800;font-size:0.95rem;color:var(--haupt);}   /* 570 */
  .lernen-knopf-text{font-size:0.66rem;font-weight:800;line-height:1;white-space:nowrap;font-family:system-ui,sans-serif;}
  .plan-min{font-size:0.78rem;font-weight:600;opacity:0.85;}
  .plan-geschafft{margin-top:6px;font-weight:800;color:var(--gelernt);}
  .plan-zeile{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-top:6px;}
  .plan-zeile .typ-btn{font-size:0.85rem;padding:5px 10px;}
  .plan-frei-text{display:inline-flex;align-items:center;gap:4px;font-weight:700;}
  .plan-zzz{color:var(--orange);}   /* 540: freier Tag */
  .plan-heute-teil[data-plan-verdeckt]{visibility:hidden;}   /* 552: Platz bleibt, die Balken springen nicht */
  .plan-tage-rahmen{position:relative;margin-top:10px;}
  .plan-tage{position:relative;display:flex;gap:2px;overflow-x:auto;padding-bottom:2px;scrollbar-width:none;}   /* 541: rollbar – Vergangenheit links, bis 45 Tage voraus */
  .plan-tage::-webkit-scrollbar{display:none;}
  .plan-heute-knopf{display:none;position:absolute;top:0;z-index:2;padding:2px 8px;border:1.5px solid var(--haupt);border-radius:9px;background:var(--karte);color:var(--text);font:700 0.72rem system-ui,sans-serif;cursor:pointer;}
  .plan-heute-knopf.links{left:0;}.plan-heute-knopf.rechts{right:0;}
  [data-heute-weg=links] > .plan-heute-knopf.links,[data-heute-weg=rechts] > .plan-heute-knopf.rechts{display:block;}
  .plan-tag{position:relative;flex:0 0 calc((100% - 26px) / 14);display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:1px;min-width:20px;padding:2px 0;border:none;border-radius:8px;background:transparent;color:inherit;font:inherit;cursor:pointer;}
  .plan-tag.heute{background:color-mix(in srgb, var(--haupt) 16%, transparent);}
  .plan-tag.markiert{outline:2px solid var(--haupt);outline-offset:-1px;}
  .plan-oben{display:flex;justify-content:center;font-size:0.7rem;line-height:1;min-height:0.8rem;color:var(--haupt-hell);}
  .plan-zahl{font-size:0.66rem;font-weight:700;opacity:0.75;min-height:0.8rem;line-height:1.1;}
  .plan-saeule{position:relative;display:block;width:14px;border-radius:4px;overflow:hidden;background:var(--rahmen);}
  .plan-tag.frei .plan-saeule{background:transparent;border:1.5px dashed var(--text3);opacity:0.6;}
  .plan-teil{position:absolute;left:0;right:0;display:block;}.plan-saeule-platz{position:relative;align-self:stretch;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;}.plan-deckel{position:absolute;left:0;right:0;height:0;border-top:1.5px dashed var(--text3);pointer-events:none;}.plan-braucht{color:var(--haupt-hell);}
  /* 549: Kopf im Schulordner – links der Umschalter Tagesansicht/Aufgabenliste (durch feinen Strich abgetrennt), rechts die Gesamtzahl */
  .schul-ansicht-knopf{flex:0 0 auto;display:flex;align-items:center;justify-content:center;padding:0 12px 0 4px;margin-right:2px;background:none;border:none;border-left:1px solid var(--rahmen);color:var(--text);cursor:pointer;font-family:inherit;order:3;padding:0 4px 0 12px;margin:0 0 0 2px;}
  .schul-ansicht-knopf svg{width:30px;height:30px;}
  .plan-erledigt,.plan-vorgelernt{background:var(--haupt-hell);}   /* 510: heute erledigt bzw. schon vorgelernt – wie der Heute-Schalter */
  .plan-neu{background:var(--arbeit);}   /* 537: neue Wörter in „Gewusst“ */
  .plan-ueben{background:var(--haupt);}
  .plan-tag.vergangen{cursor:default;}   /* 541: vergangene Tage nur blau */
  .plan-wdh{background:var(--langzeit);}
  .plan-wt{font-size:0.66rem;font-weight:700;line-height:1.1;margin-top:2px;}
  .plan-dt{font-size:0.62rem;opacity:0.7;line-height:1;}
  .plan-tag.testtag{box-shadow:inset 0 0 0 2px var(--haupt-hell);}   /* 543: Termin-Tag umrahmt, Stern größer, Zahl und Wochentag blau */
  .plan-tag.testtag .plan-oben{font-size:0.95rem;min-height:0.95rem;}
  .plan-tag.testtag .plan-wt,.plan-tag.testtag .plan-zahl{color:var(--haupt-hell);opacity:1;}
  .plan-einstellen{margin-top:8px;padding-top:8px;border-top:1px solid var(--rahmen);}   /* 530: Tag einstellen direkt unter den Säulen */
  .plan-anteil-wert{min-width:3.6em;text-align:center;}.plan-menge-zeile + .plan-menge-zeile{margin-top:6px;}
  .plan-menge-zeile{display:flex;align-items:center;gap:6px;}
  .plan-menge-eingabe{width:3.6em;padding:5px 4px;border:1.5px solid var(--haupt);border-radius:9px;background:transparent;color:var(--text-stark);font:800 1rem system-ui,sans-serif;text-align:center;}
  .plan-einstellen-fuss{display:flex;align-items:center;gap:8px;margin-top:8px;}
  /* 507/509: Säulen wachsen bzw. schrumpfen vom alten zum neuen Stand (wie die Auswertung); geänderte Mengen kurz als +n / −n */
  .plan-anim .plan-saeule{animation:planSaeule 1.1s cubic-bezier(.33,1,.68,1) .6s both;}
  .plan-anim .plan-teil{animation:planTeil 1.1s cubic-bezier(.33,1,.68,1) .6s both;}
  @keyframes planSaeule{from{height:var(--s0);}}
  @keyframes planTeil{from{bottom:var(--b0);height:var(--h0);}}
  .plan-anim .plan-tag.geaendert .plan-saeule{animation-name:planSaeule,planGlanz;animation-duration:1.1s,3.2s;}
  @keyframes planGlanz{0%,20%{box-shadow:0 0 0 0 transparent;}35%,75%{box-shadow:0 0 0 2px color-mix(in srgb,var(--haupt-hell) 70%,transparent);}100%{box-shadow:0 0 0 0 transparent;}}
  @media (prefers-reduced-motion: reduce){.plan-anim .plan-saeule,.plan-anim .plan-teil{animation:none;}.plan-anim .plan-tag.geaendert .plan-saeule{animation:none;}}
  .kachel-balken{flex:1;height:6px;border-radius:3px;background:var(--rahmen);overflow:hidden;}
  .kachel-balken > span{display:block;height:100%;background:var(--haupt);border-radius:3px;}   /* 181: Fortschritt immer dunkel */
  .kachel-balken.voll > span:not(.kachel-faellig){background:var(--gelernt);}   /* 565: Fällige bleiben sichtbar */
  .kachel-balken > .kachel-faellig{display:none;}   /* 491: sichtbar über die Nebula-Regeln */
  .kachel-voll{font-size:0.7rem;font-weight:900;color:var(--auf-gelernt);background:var(--gelernt);border-radius:50%;width:16px;height:16px;display:flex;align-items:center;justify-content:center;flex-shrink:0;}
  [data-kachel-geste="liste"]{--heute-farbe:color-mix(in srgb, var(--haupt) 26%, transparent);}   /* 412: Listen-Kacheln wie die Quiz */
  .raster-chip{--heute-farbe:color-mix(in srgb, var(--haupt) 26%, transparent);}   /* 181/183: heute geübt – abgeschwächte Füllung */
  .mini-kreise{display:flex;gap:3px;}
  .mini-kreise > span{border-radius:50%;}
  .kopf-kreise{position:absolute;right:12px;gap:4px;}
  .raster-leer{min-height:44px;border:1.5px solid var(--rahmen);border-radius:8px;display:flex;align-items:center;justify-content:center;box-sizing:border-box;}
  .slot-kopf-knoepfe .slot-chip{padding:2px 9px;font-size:0.7rem;}
  .score-badge{font-size:0.7rem;font-weight:700;padding:2px 7px;border-radius:10px;}
  .score-pos{background:var(--haupt-flaeche);color:var(--haupt);}
  .score-neg{background:var(--falsch-flaeche);color:var(--falsch);}
  .score-null{background:var(--rahmen);color:var(--text2);}
  .quiz-frage-box{background:var(--abfrage-karte);color:var(--abfrage-schrift);border:1px solid var(--rahmen);border-radius:14px;padding:20px;margin-bottom:14px;}
  .akzent-rahmen{container-type:inline-size;}
  .akzent-wort{--k:min(48px, calc((100cqw - (var(--n) - 1) * 4px) / var(--n)));display:flex;flex-wrap:wrap;justify-content:center;column-gap:calc(var(--k) * 0.6);row-gap:8px;margin-top:8px;}
  .akzent-wortgruppe{display:flex;gap:4px;}
  .akzent-kachel{box-sizing:border-box;width:var(--k);height:calc(var(--k) * 1.3);padding:0;border-radius:calc(var(--k) * 0.2);border:1.5px solid var(--text4);background:var(--karte);font-family:inherit;font-size:calc(var(--k) * 0.68);font-weight:700;color:var(--text-stark);display:flex;align-items:center;justify-content:center;cursor:pointer;transition:background .15s,border-color .15s;}
  .akzent-zaehler{text-align:center;font-size:0.85rem;font-weight:700;color:var(--text2);margin-top:2px;}
  .akzent-kachel.markiert{background:var(--gelb-flaeche);border-color:var(--gelb);}
  .akzent-kachel.aktiv{border:2.5px solid var(--text);background:var(--flaeche);}
  .akzent-kachel.ok{background:var(--haupt-zart);border-color:var(--haupt);color:var(--richtig-dunkel);}
  .akzent-kachel.falsch{background:var(--falsch-flaeche);border-color:var(--falsch);color:var(--falsch);}
  .akzent-kachel.loesung{background:var(--gelb-flaeche);border-color:var(--gelb);color:var(--haupt);}
  .akzent-kachel.blink{background:var(--falsch);border-color:var(--falsch);color:var(--auf-falsch);}
  .akzent-aktionen{width:100%;display:flex;flex-direction:column;align-items:center;gap:10px;}
  .akzent-pruefen{min-width:60%;padding:14px 28px;font-size:1.15rem;}
  .akzent-leiste{display:flex;flex-wrap:wrap;justify-content:center;gap:6px;margin-top:12px;padding:10px 6px;background:var(--haupt-flaeche);border-radius:12px;}
  .akzent-variante{min-width:48px;height:58px;border-radius:10px;border:1.5px solid var(--haupt);background:var(--karte);font-family:inherit;font-size:1.9rem;font-weight:700;color:var(--text-stark);cursor:pointer;}
  .wiederholung-karte{background:var(--gelb-flaeche);border:2px dashed var(--orange);text-align:center;}
  .wiederholung-marke{color:var(--orange);font-size:0.85rem;font-weight:700;}
  .quiz-label{font-size:0.7rem;font-weight:700;text-transform:uppercase;letter-spacing:.07em;color:var(--abfrage-schrift-leise);margin-bottom:6px;}
  .quiz-frage-text{font-size:1.5rem;font-weight:700;line-height:1.3;overflow-wrap:anywhere;}
  .quiz-antwort-box,.quiz-vorig,.rueck-karte{overflow-wrap:anywhere;min-width:0;}
  .quiz-info-text{font-size:0.85rem;color:var(--text2);margin-top:6px;}
  .quiz-antwort-box{background:var(--abfrage-karte);color:var(--abfrage-schrift);border:1.5px solid var(--rahmen);border-radius:14px;padding:18px;margin-bottom:14px;transition:border-color .2s,background .2s;min-height:120px;}
  .quiz-antwort-box.richtig{border-color:var(--haupt);background:var(--haupt-flaeche);}
  .quiz-antwort-box.falsch{border-color:var(--falsch);background:var(--falsch-flaeche);}
  .quiz-antwort-box.aufgedeckt{background:var(--gelb-flaeche);border-color:var(--gelb);}
  .quiz-antwort-box.weitere{border-color:var(--info);background:var(--info-flaeche);}
  .quiz-antwort-box.spalte-ok{border-color:var(--haupt);background:var(--haupt-flaeche);}
  .quiz-loesung-text{font-size:1.15rem;font-weight:600;margin-top:8px;}
  .quiz-feedback{font-size:0.88rem;font-weight:600;margin-top:6px;}
  .quiz-feedback.ok{color:var(--richtig-dunkel);}
  .quiz-feedback.nein{color:var(--falsch-dunkel);}
  .quiz-feedback.info{color:var(--info);}
  .quiz-fortschritt{font-size:0.82rem;color:var(--text2);}
  .quiz-aktionen{display:flex;gap:10px;flex-wrap:wrap;margin-top:4px;}
  .quiz-action-bar{position:fixed;bottom:0;left:50%;transform:translateX(-50%);width:100%;max-width:600px;background:var(--karte);border-top:1px solid var(--rahmen);padding:12px 16px 20px;display:flex;gap:10px;flex-wrap:wrap;z-index:20;}
  .quiz-liste-sticky{position:sticky;top:57px;background:var(--kopfzeile);color:var(--kopf-schrift);border-bottom:1px solid var(--rahmen);padding:8px 16px;display:flex;gap:8px;align-items:center;flex-wrap:wrap;z-index:9;}
  .vok-zeile{display:flex;align-items:center;gap:10px;padding:8px 16px;border-bottom:1px solid var(--flaeche);cursor:pointer;}
  .vok-zeile:last-child{border-bottom:none;}
  .vok-zeile:active{background:var(--knopf);}
  .vok-nr{font-size:0.72rem;color:var(--text2);min-width:28px;text-align:right;flex-shrink:0;}
  .spalten-rolle-btn{font-size:0.72rem;font-weight:700;padding:4px 8px;border-radius:6px;border:1.5px solid var(--rahmen);background:var(--knopf);color:var(--text2);cursor:pointer;font-family:inherit;}
  .spalten-rolle-btn.frage{background:var(--haupt);color:var(--auf-haupt);border-color:var(--haupt);}
  .spalten-rolle-btn.antwort{background:var(--haupt);color:var(--auf-haupt);border-color:var(--haupt);}
  .spalten-rolle-btn.info{background:var(--gelb);color:var(--auf-gelb);border-color:var(--gelb);}
  .spalten-modus-btn{font-size:0.72rem;font-weight:700;padding:4px 8px;border-radius:6px;border:1.5px solid var(--rahmen);background:var(--knopf);color:var(--text2);cursor:pointer;font-family:inherit;}
  .spalten-modus-btn.aktiv{background:var(--haupt-hell);color:var(--auf-haupt-hell);border-color:var(--haupt-hell);}
  .quiz-vorig{background:var(--haupt-flaeche);border:1px solid var(--haupt-zart);border-radius:10px;padding:10px 14px;margin-bottom:10px;font-size:0.88rem;color:var(--haupt);}
  .quiz-vorig-label{font-size:0.68rem;font-weight:700;text-transform:uppercase;letter-spacing:.05em;color:var(--haupt);margin-bottom:3px;}
  .quiz-vorig.nicht{background:var(--falsch-flaeche);border-color:var(--falsch-zart);color:var(--falsch-dunkel);}
  .quiz-vorig.nicht .quiz-vorig-label{color:var(--falsch);}
  .quiz-setup-check{display:flex;align-items:center;gap:10px;padding:10px 0;border-bottom:1px solid var(--rahmen);cursor:pointer;}
  .quiz-setup-check:last-child{border-bottom:none;}
  .checkbox{width:20px;height:20px;border-radius:5px;border:2px solid var(--rahmen);display:flex;align-items:center;justify-content:center;flex-shrink:0;background:var(--knopf);}
  .checkbox.checked{background:var(--haupt);border-color:var(--haupt);color:var(--auf-haupt);}
  .liste-detail-header-name{flex:1;font-size:0.82rem;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
  .btn-toggle{background:var(--haupt);color:var(--auf-haupt);border:none;cursor:pointer;padding:6px 9px;border-radius:8px;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;}
  .btn-toggle:active{opacity:.8;}
  .btn-toggle-ghost{background:var(--knopf);color:var(--haupt);border:1.5px solid var(--haupt);cursor:pointer;padding:5px 8px;border-radius:8px;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;}
  .btn-toggle-ghost:active{opacity:.8;}
  .diktat-hint{font-size:1.8rem;font-weight:700;letter-spacing:0.2em;color:var(--haupt);margin:10px 0 6px;font-family:monospace;}
  .diktat-uebersetzung{font-size:0.85rem;color:var(--text2);margin-top:4px;}
  .diktat-play-btn{background:none;border:none;font-size:3rem;cursor:pointer;display:block;margin:8px auto;line-height:1;}
  .diktat-summary-zeile{display:flex;align-items:center;gap:10px;padding:10px 0;border-bottom:1px solid var(--flaeche);}
  .karte-bewertung{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:12px;}
  .karte-btn{padding:22px 16px;border-radius:14px;font-size:1.05rem;font-weight:700;border:none;cursor:pointer;font-family:inherit;transition:opacity .15s;width:100%;}
  .karte-btn:active{opacity:.8;}
  .karte-btn-ja{background:var(--haupt);color:var(--auf-haupt);}
  .karte-btn-nein{background:var(--falsch);color:var(--auf-falsch);}
  .karte-aufdecken{text-align:center;padding:20px 0;color:var(--text3);font-size:0.9rem;font-style:italic;}
  .karten-kopf{display:flex;align-items:center;gap:8px;margin-bottom:6px;min-height:40px;}
  .karten-kopf > .score-symbole{margin-left:auto;}   /* 258: Diktat – Symbole rechts */
  .karten-kopf .quiz-label,.karten-kopf .quiz-vorig-label{margin-bottom:0;flex:1;min-width:0;}
  .karten-knoepfe{display:flex;align-items:center;gap:6px;flex-shrink:0;margin-left:auto;}
  .karten-knopf{min-width:40px;height:40px;border-radius:20px;border:1.5px solid var(--rahmen);background:var(--karte);color:var(--text2);display:flex;align-items:center;justify-content:center;padding:0 10px;font-size:0.95rem;font-weight:700;cursor:pointer;font-family:inherit;line-height:1;}
  .karten-knopf.laut.an{color:var(--haupt);border-color:var(--haupt-zart);}
  .karten-knopf.gedimmt{opacity:.5;}
  /* 405: Filter-Teile (Zu lernen: Neu · Auf einem guten Weg · Negativ; Heute: Negativ · Guter Weg · Gelernt) – wie die übrigen Knöpfe:
     aus = heller Grund, dunkle Schrift; an = gefüllt in der Farbe der Gruppe, helle Schrift */
  .filter-teil{min-width:0;white-space:normal;line-height:1.2;font-family:inherit;font-size:0.85rem;font-weight:700;padding:8px 6px;border-radius:10px;cursor:pointer;
    background:var(--haupt-flaeche);color:var(--haupt);border:1.5px solid var(--haupt);}
  .filter-teil.klein{font-size:0.78rem;padding:4px 10px;border-radius:14px;white-space:nowrap;}
  .filter-teil.an{background:var(--haupt);color:var(--auf-haupt);}
  .filter-teil.an[data-farbe="arbeit"]{background:var(--gelb);color:var(--auf-gelb);border-color:var(--gelb);}
  .filter-teil.an[data-farbe="negativ"]{background:var(--falsch);color:var(--auf-falsch);border-color:var(--falsch);}
  .filter-teil[data-farbe="nie"]{color:var(--text2);border-color:var(--text2);}   /* 416: Neu grau */
  .filter-teil.an[data-farbe="nie"]{background:var(--text2);color:var(--karte);border-color:var(--text2);}
  [data-lern-teile] .filter-teil{flex:1 1 0;white-space:nowrap;display:flex;align-items:center;justify-content:center;gap:4px;}   /* 416: gleich breit, einzeilig */
  [data-heute-filter] .filter-teil{flex:1 1 0;min-width:0;white-space:nowrap;overflow:hidden;display:inline-flex;align-items:center;justify-content:center;gap:3px;padding-left:1px;padding-right:1px;font-size:0.72rem;}
  .karten-knopf.markier{min-width:36px;height:36px;padding:0 6px;font-size:1rem;}
  .karten-knopf.markier:not(.an){filter:grayscale(1);opacity:.35;}
  .karten-knopf.markier.an{border-color:var(--falsch);background:var(--flaeche-hell);}
  .karten-laut-spalte{position:relative;display:flex;}   /* 345: Stimmen-Knopf unter dem Lautsprecher, ohne Platz zu nehmen */
  .karten-laut-spalte > .karten-knopf.stimme{position:absolute;top:calc(100% + 6px);left:50%;transform:translateX(-50%);z-index:2;height:32px;min-width:40px;padding:0 8px;font-size:0.85rem;}
  .quiz-vorig{cursor:pointer;}
  .quiz-vorig.offen{background:var(--karte);border-color:var(--rahmen);color:var(--text-stark);}
  .quiz-vorig.offen .quiz-vorig-label{color:var(--abfrage-schrift-leise);}
  .syn-chip{background:var(--karte);border:1px solid var(--haupt-zart);border-radius:14px;padding:3px 10px;font-size:0.88rem;color:var(--text-stark);}
  html,body{overscroll-behavior-x:none;}   /* seitliches Wischen wechselt die Tabs – nicht „Zurück“ im Browser */
  @keyframes tabReinLinks{from{transform:translateX(40%);opacity:0;}to{transform:none;opacity:1;}}
  @keyframes tabReinRechts{from{transform:translateX(-40%);opacity:0;}to{transform:none;opacity:1;}}
  .app.gleiten-links > :not(:first-child){animation:tabReinLinks .28s ease-out;}
  .app.gleiten-rechts > :not(:first-child){animation:tabReinRechts .28s ease-out;}
  .wahl-leiste{display:flex;gap:8px;margin-bottom:6px;}
  .wahl-leiste .btn{flex:1;}
  .slot-info{position:sticky;z-index:8;background:var(--karte);background:color-mix(in srgb, var(--bestaetigen) 11%, var(--karte));border-bottom:1px solid var(--rahmen);padding:10px 16px;box-shadow:0 4px 8px -6px rgba(0,0,0,0.25);}
  .slot-info-pfeil{flex-shrink:0;width:34px;height:30px;border-radius:15px;border:1.5px solid var(--rahmen);background:var(--karte);color:var(--text2);cursor:pointer;font-size:0.75rem;font-family:inherit;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;}
  .slot-kopf-name{position:relative;}
  .kopf-balken{position:absolute;left:14px;right:14px;bottom:4px;height:4px;border-radius:2px;background:rgba(0,0,0,0.18);overflow:hidden;}
  .kopf-balken > span{display:block;height:100%;background:currentColor;opacity:0.85;}
  /* 312: Kopf – Name und Anzahl im gleichen Raster: oben die große Zeile (18 px), unten die kleine (12 px: Balken bzw. „Alle“) */
  .slot-kopf-name{display:flex;flex-direction:column;justify-content:center;gap:3px;padding:6px 12px;}
  .slot-kopf-text{display:block;line-height:18px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
  .slot-kopf-name .kopf-balken{position:static;order:2;display:block;flex:0 0 auto;width:auto;height:5px;margin:3px 2px 4px;border-radius:3px;}
  .slot-kopf-anzahl{gap:3px;padding:6px 10px;line-height:1;}
  /* 368: Position beim Blättern – ein Punkt je Element der Ebene, das geladene größer; viele → kleiner und enger */
  .slot-kopf-anzahl b{display:block;font-size:0.95rem;line-height:18px;}
  .slot-kopf-anzahl span{display:block;font-size:0.7rem;line-height:12px;font-weight:600;opacity:0.9;}
  .slot-kopf-anzahl.toggle-opt.aktiv.mit-auswahl{background:var(--bestaetigen);color:var(--auf-bestaetigen);border-color:var(--bestaetigen);}   /* 336: Bereich gewählt = grün */
  .slot-kopf-name.bestaetigen-knopf::before{content:none;}
  .slot-kopf-name .liste-kopf-info{order:3;display:block;font-size:0.75rem;font-weight:500;line-height:16px;opacity:0.9;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}   /* 326 */
  .liste-zeile{display:flex;align-items:center;gap:8px;padding:6px 2px;border-bottom:1px solid var(--rahmen);font-size:0.88rem;}   /* 330: kompakt */
  .liste-zeile .vorschau-de{flex:0 1 auto;}
  .liste-zeile-werte{flex:1;min-width:0;display:flex;flex-wrap:wrap;align-items:baseline;column-gap:8px;row-gap:1px;}
  .liste-zeile-wert3{color:var(--text3);font-size:0.8rem;}
  .liste-zeile-symbole{flex:0 0 52px;display:flex;justify-content:flex-end;}
  .liste-zeile-symbole .score-symbole{margin-right:0;}   /* 314: offen ohne Haken, dafür größer (wirkt aufgeklappt) */
  .quiz-zeile-knopf[data-langzeit]:not(.an){background:var(--haupt-flaeche);color:var(--haupt);border-color:var(--haupt);}   /* 321 */
  .score-symbole{display:inline-flex;align-items:center;gap:4px;margin-right:4px;}
  .score-symbole .sym{width:10px;height:10px;box-sizing:border-box;border:1.6px solid var(--bestaetigen);display:inline-block;}
  .score-symbole .sym.kreis{border-radius:50%;}
  .score-symbole .sym.raute{width:8px;height:8px;transform:rotate(45deg);margin:0 1px;}
  .score-symbole .sym.voll{background:var(--bestaetigen);}
  .score-symbole .sym.negativ{border-color:var(--falsch-zart);background:var(--falsch-zart);}   /* 458: nicht gewusst hellrot gefüllt */
  .score-symbole .sym.negativ.tief{border-color:var(--falsch-dunkel);background:var(--falsch-dunkel);}   /* 458: tiefe Stufe dunkelrot */
  .score-symbole .sym.puls{animation:symPuls 0.45s ease-out;}
  @keyframes symPuls{0%{scale:1;}40%{scale:1.6;}100%{scale:1;}}
  .score-symbole .sym.welle{animation:symPuls 0.3s ease-out both;}   /* 346: Welle zu „gelernt“ */
  .score-symbole .sym.welle.fuellen{animation-name:symFuellen;}
  @keyframes symFuellen{0%{scale:1;background:transparent;}40%{scale:1.6;background:var(--bestaetigen);}100%{scale:1;background:var(--bestaetigen);}}
  .score-symbole .sym.zusammen{animation:symPuls 0.32s ease-in-out both;}
  .rueck-wahl.andere{opacity:.4;}
  .rueck-wahl.gewaehlt{box-shadow:0 0 0 3px var(--bestaetigen);}
  .rueck-eingabe{margin-top:6px;font-size:0.82rem;color:var(--text2);text-align:center;}
  .rueck-geaendert{margin-top:10px;text-align:center;font-size:0.85rem;font-weight:700;color:var(--bestaetigen);}
  .score-symbole.klein{gap:3px;}
  .score-symbole.klein .sym{width:7px;height:7px;border-width:1.3px;}
  .score-symbole.klein .sym.raute{width:6px;height:6px;}
  .stufen-punkte{font-size:0.62rem;letter-spacing:1px;color:var(--gelernt);margin-right:4px;white-space:nowrap;}
  .info-zeile-klein{display:flex;justify-content:space-between;gap:8px;font-size:0.75rem;color:var(--text2);white-space:nowrap;}
  .info-gruppen{min-width:0;overflow:hidden;text-overflow:ellipsis;text-align:right;}
  .gruppen-punkt{display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:3px;vertical-align:0;}
  .slot-info{cursor:pointer;}
  .info-klapp-zeile{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:8px;font-size:0.85rem;font-weight:600;color:var(--text-stark);cursor:pointer;}
  /* 582: erste Zeile der Info – Anzahl links, Lernstand rechts davon, ^ ganz rechts; zu: nur ▾ (Lasche) rechts */
  .info-kopfzeile{display:flex;align-items:center;gap:8px;font-size:0.85rem;min-height:30px;}
  .info-kopf-mitte{flex:1;text-align:right;white-space:nowrap;}
  .info-lasche-zeile{display:flex;justify-content:flex-end;}
  .info-klapp-zeile.als-lasche{justify-content:flex-end;}
  .info-klapp-zeile.als-lasche [data-vorschau-listen]{display:none;}
  .slot-info.ohne-inhalt{padding:0;border-bottom:none;box-shadow:none;}
  [data-wahl-bereich] .toggle-opt.aktiv,[data-wahl-bereich] .typ-btn.aktiv,[data-wahl-bereich].toggle-btn .toggle-opt.aktiv{background:var(--bestaetigen) !important;color:var(--auf-bestaetigen) !important;border-color:var(--bestaetigen) !important;}
  .kachel-gewaehlt{box-shadow:0 0 0 2px var(--karte),0 0 0 5px var(--bestaetigen) !important;}
  /* 367: gewählt – nur der äußere Rahmen; Fläche, Rand und Heute-Füllung bleiben wie bei den anderen Kacheln (Stand vergleichbar) */
  .vorschau-zeile{display:flex;align-items:baseline;gap:8px;padding:5px 2px;border-bottom:1px solid var(--rahmen);font-size:0.85rem;}
  .vorschau-nr{min-width:28px;text-align:right;color:var(--text3);font-variant-numeric:tabular-nums;font-size:0.75rem;}
  .vorschau-wort{font-weight:700;}
  .vorschau-de{flex:1;color:var(--text2);min-width:0;}
  .vorschau-luecke{text-align:center;font-size:0.72rem;color:var(--text3);padding:4px 0;border-bottom:1px dashed var(--rahmen);}
  .auch-hinweis{font-size:0.62em;font-weight:500;opacity:.75;}
  .stimme-wechsel{position:absolute;top:6px;right:6px;z-index:2;border:1.5px solid var(--rahmen);background:var(--karte);border-radius:16px;padding:2px 8px;font-size:0.9rem;cursor:pointer;line-height:1.4;}
  .stimme-zeile{display:flex;align-items:center;gap:8px;padding:4px 0;font-size:0.88rem;}
  .antwort-status{display:inline-flex;align-items:center;justify-content:center;width:1.6em;height:1.6em;border-radius:50%;margin-right:8px;font-size:0.95rem;font-weight:900;letter-spacing:0;line-height:1;}
  .antwort-status.richtig{background:var(--richtig);color:#fff;}
  .antwort-status.falsch{background:var(--falsch);color:#fff;}
  .antwort-status.aufgedeckt{background:var(--flaeche);font-size:0.85rem;}
  /* 696 Satz finden als Funkspruch: ein Bildschirm mit normalem Text, unterstrichen ist, was zusammen ausgewählt wird; darunter fragt die Katze */
  .funk{margin-top:8px;}
  .funk-schirm{position:relative;overflow:hidden;border-radius:18px;padding:20px 16px 38px;background:repeating-linear-gradient(rgba(140,255,240,.035) 0 2px,transparent 2px 5px),radial-gradient(120% 90% at 50% 0,#14586a,#0b3148 55%,#07203a);border:9px solid;border-color:#918ddc #6f6abf #46418f #6f6abf;box-shadow:0 10px 26px rgba(4,3,30,.45),inset 0 0 26px rgba(70,240,220,.16);}
  .satz-band{margin:0;text-align:center;font:600 1.32rem/2 system-ui,'Segoe UI',sans-serif;color:#d3fff8;text-shadow:0 0 12px rgba(80,240,220,.5);overflow-wrap:anywhere;}
  .funk-welle{position:absolute;left:14px;right:14px;bottom:7px;width:calc(100% - 28px);height:26px;}
  .funk-welle path{fill:none;stroke:rgba(90,240,220,.6);stroke-width:2;vector-effect:non-scaling-stroke;transform-origin:50% 50%;animation:funkWelle 2.6s ease-in-out infinite;}
  @keyframes funkWelle{0%,100%{transform:scaleY(.35);}40%{transform:scaleY(1);}70%{transform:scaleY(.6);}}
  .funk-katze{display:flex;align-items:flex-start;gap:12px;margin-top:14px;}
  .katzen-blase{position:relative;flex:1;min-width:0;min-height:46px;box-sizing:border-box;display:grid;place-items:center;text-align:center;padding:8px 14px;border-radius:12px;background:#eef1ff;color:#15123f;font:800 1.05rem/1.25 system-ui,sans-serif;overflow-wrap:anywhere;}
  .katzen-blase::before{content:"";position:absolute;left:-9px;top:17px;border:7px solid transparent;border-left:0;border-right:11px solid #eef1ff;}
  .app-hilfe{flex:none;width:46px;height:46px;padding:0;border:none;border-radius:50%;background:#fff;color:#2a2270;font:900 25px/1 system-ui,sans-serif;box-shadow:0 0 16px rgba(200,215,255,.55);}
  .app-hilfe:disabled{opacity:.5;}
  @media (prefers-reduced-motion:reduce){.funk-welle path,.memory-seite *{animation:none!important;transition:none!important;}}
  .satz-wort.gewaehlt u{background:#4beeda;color:#04303a;border-radius:8px;padding:2px 6px;text-shadow:none;box-shadow:0 0 22px rgba(75,238,218,.8);}
  .satz-wort{display:inline;border:none;background:none;padding:6px 1px;margin:0;font:inherit;color:inherit;text-shadow:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent;}
  .satz-wort u{text-decoration:none;padding:1px 1px 4px;background:linear-gradient(rgba(110,240,225,.6),rgba(110,240,225,.6)) 0 100%/100% 2px no-repeat;}
  .satz-wort:active u{background-color:rgba(110,240,225,.25);border-radius:6px;}
  .satz-wort.leuchtet u{animation:satzLeuchtet 1.1s ease-in-out infinite;border-radius:8px;}
  @keyframes satzLeuchtet{0%,100%{box-shadow:0 0 0 rgba(255,215,110,0);color:inherit;}50%{box-shadow:0 0 24px 4px rgba(255,215,110,.75);color:#ffe7a6;}}
  .satz-text{font-size:1.1rem;line-height:1.6;text-align:center;color:var(--abfrage-schrift, var(--text-stark));}
  .satz-gebaut{min-height:2.2em;border-bottom:2px solid var(--rahmen);margin-bottom:10px;}
  .satz-form-hinweis{margin-top:8px;padding:8px 12px;border-radius:12px;background:var(--gelb-flaeche);color:var(--text-stark);font-weight:700;font-size:.98rem;text-align:center;}   /* 697 */
  .karten-kopf:has(.karten-knopf.stimme) ~ [data-satz-loesung]{margin-top:34px !important;}   /* 697: der Stimmen-Knopf unter dem Lautsprecher verdeckt den Satz nicht */
  .satz-luecke{color:var(--haupt);font-weight:800;letter-spacing:1px;}
  .satz-ueb{text-align:center;font-size:0.85rem;color:var(--text2);margin-top:4px;}
  .satz-kachel{font-size:0.95rem;padding:0 10px;}
  .artikel-wort{text-align:center;font-size:1.5rem;font-weight:800;margin:4px 0 12px;color:var(--abfrage-schrift, var(--text-stark));}
  .hoer-symbol{font-size:2.6rem;line-height:1;display:inline-block;padding:6px 0;}
  .puzzle-zeile{container-type:inline-size;display:flex;flex-wrap:wrap;justify-content:center;gap:4px;margin:4px 0 10px;}
  .puzzle-feld{min-width:24px;height:34px;border-bottom:2.5px solid var(--haupt);display:flex;align-items:center;justify-content:center;font-size:1.25rem;font-weight:700;color:var(--abfrage-schrift, var(--text-stark));}
  .puzzle-feld.frei{border-bottom-color:var(--rahmen);}
  .puzzle-wortgruppe{display:flex;flex-wrap:nowrap;gap:4px;max-width:100%;}   /* 593: ein Wort bricht nicht um – zu lange Wörter werden schmaler */
  .puzzle-wortgruppe .puzzle-feld{min-width:0;flex:0 1 24px;font-size:min(1.25rem,calc(100cqw/var(--n,1)*.95));}
  .puzzle-feld.daneben{color:var(--falsch-dunkel);border-bottom-color:var(--falsch);}   /* 712: das falsche Wort bleibt kurz stehen */
  .puzzle-feld.fest{border-bottom-color:transparent;}
  .puzzle-feld.luecke-leer{min-width:12px;border-bottom-color:transparent;}
  .puzzle-feld.jetzt{background:var(--haupt-zart);border-bottom:3px solid var(--haupt);border-radius:5px 5px 0 0;animation:luecke-jetzt 1.1s ease-in-out infinite;}   /* 508 */
  @keyframes luecke-jetzt{50%{border-bottom-color:transparent;}}
  @media (prefers-reduced-motion: reduce){.puzzle-feld.jetzt{animation:none;}}
  .puzzle-kacheln{display:flex;flex-wrap:wrap;justify-content:center;gap:6px;}
  .puzzle-kachel,.tast-taste{touch-action:none;}   /* 712: jeder Finger zählt, auch zwei zugleich */
  .puzzle-kachel{min-width:40px;height:44px;border-radius:10px;border:1.5px solid var(--haupt);background:var(--knopf);color:var(--text-stark);font-family:inherit;font-size:1.15rem;font-weight:700;cursor:pointer;}
  .puzzle-kachel:disabled{opacity:0.25;cursor:default;}
  .zuo-zeit{height:8px;border-radius:4px;background:var(--flaeche);overflow:hidden;margin:4px 0 12px;}
  .zuo-zeit[data-zuo-zeit="aus"]{visibility:hidden;}
  .zuo-zeit-balken{height:100%;width:100%;transform-origin:left;animation-name:zuoZeit;animation-timing-function:linear;animation-fill-mode:forwards;}
  @keyframes zuoZeit{0%{transform:scaleX(1);background:var(--richtig);}60%{background:var(--richtig);}80%{background:var(--orange);}100%{transform:scaleX(0);background:var(--falsch);}}
  .zuo-raster{display:grid;gap:8px;}
  .memory-raster{display:grid;gap:8px;}
  .memory-karte{position:relative;min-height:64px;padding:6px;border-radius:12px;border:2px solid var(--haupt);background:var(--haupt);color:var(--auf-haupt);font-family:inherit;font-weight:700;line-height:1.2;overflow-wrap:anywhere;cursor:pointer;transition:background .2s,color .2s;}
  .memory-karte.auf{background:var(--abfrage-karte, var(--karte));color:var(--abfrage-schrift, var(--text-stark));border-color:var(--rahmen);}
  .memory-karte.falsch{border-color:var(--falsch);}
  .memory-rueck{font-size:1.4rem;opacity:0.7;}
  /* 696 Memory als eigene Seite (Nebula) */
  .memory-seite{position:fixed;inset:0;z-index:60;overflow:hidden;background:#0d0a3e;color:#fff;user-select:none;-webkit-user-select:none;}
  .memory-seite>canvas{position:absolute;inset:0;width:100%;height:100%;}
  .memory-seite>.app-rund{position:absolute;left:14px;top:calc(10px + env(safe-area-inset-top));}
  .memory-seite>.quiz-fortschritt{position:absolute;right:18px;top:calc(22px + env(safe-area-inset-top));color:#e6e9ff;font-weight:800;}
  .memory-mitte{position:absolute;left:0;right:0;top:calc(64px + env(safe-area-inset-top));bottom:calc(112px + env(safe-area-inset-bottom));display:grid;place-items:center;}
  .memory-seite .memory-raster{position:relative;}
  .memory-wand{position:absolute;border-radius:30px;background:linear-gradient(#d9d4f8,#b5aee6 12%,#8d84ca 85%,#6a60ad);box-shadow:0 18px 40px rgba(3,2,30,.55),inset 0 3px 0 rgba(255,255,255,.4);}
  .memory-seite .memory-karte{position:relative;min-height:0;padding:0;border:none;border-radius:18px;background:none;background-size:100% 100%;perspective:760px;color:#231a63;-webkit-tap-highlight-color:transparent;}
  .memory-dreh{position:absolute;inset:0;display:block;transform-style:preserve-3d;transition:transform .45s cubic-bezier(.4,.05,.25,1);}
  .memory-seite :is(.memory-vorn,.memory-rueck){position:absolute;inset:0;display:grid;place-items:center;background-size:100% 100%;border-radius:inherit;opacity:1;backface-visibility:hidden;-webkit-backface-visibility:hidden;}
  .memory-vorn b{position:absolute;inset:4% 6%;display:grid;place-items:center;text-align:center;font-weight:800;line-height:1.15;overflow-wrap:anywhere;}
  .memory-seite.mond .memory-dreh{border-radius:18px;}
  .memory-seite.mond :is(.memory-vorn,.memory-rueck){box-shadow:0 6px 12px rgba(3,2,26,.45);}
  .memory-seite.mond .memory-vorn{transform:rotateY(180deg);}
  .memory-seite.mond .memory-karte.auf .memory-dreh{transform:rotateY(180deg);}
  .memory-seite.mond .da .memory-vorn b{inset:6% 5% 60%;}
  .memory-seite.fenster .memory-dreh{inset:7% 9% 10.5%;border-radius:15px;overflow:hidden;}
  .memory-seite.fenster .memory-rueck{transition:transform .5s cubic-bezier(.5,0,.3,1);}
  .memory-seite.fenster .auf .memory-rueck{transform:translateY(-101%);}
  .memory-seite.fenster .da .memory-vorn b{inset:67% 3% 0;color:#2a1c66;}
  .memory-seite .memory-karte.falsch{animation:memoryNein .4s ease-in-out;}
  .memory-seite .memory-karte.falsch::after{content:"";position:absolute;inset:0;border-radius:18px;box-shadow:0 0 0 3px rgba(255,110,135,.9),0 0 22px rgba(255,90,120,.7);}
  .memory-seite .memory-karte.da{animation:memoryDa .5s ease-out .3s;}
  .memory-haken{position:absolute;right:-5px;top:-5px;z-index:2;width:23px;height:23px;border-radius:50%;display:grid;place-items:center;background:#fff;color:#0fa89f;box-shadow:0 2px 6px rgba(6,4,40,.4);animation:malKnopf .4s ease-out .3s both;}
  @keyframes memoryNein{25%{transform:translateX(-5px);}50%{transform:translateX(5px);}75%{transform:translateX(-3px);}}
  @keyframes memoryDa{0%,100%{transform:none;}45%{transform:scale(1.09);}}
  .memory-katze{position:absolute;left:0;right:0;bottom:calc(12px + env(safe-area-inset-bottom));max-width:520px;margin:0 auto;padding:0 16px 0 12px;display:flex;align-items:flex-start;gap:12px;}
  .zuo-ergebnis{display:flex;flex-direction:column;gap:8px;}
  .zuo-reihe{position:relative;border:2px solid var(--rahmen);border-radius:12px;padding:6px;animation:zuoEin .35s ease-out;}
  .zuo-reihe.richtig{border-color:var(--richtig);}
  .zuo-reihe.falsch{border-color:var(--falsch);background:var(--falsch-flaeche, transparent);}
  .zuo-reihe.offen{border-style:dashed;}
  .zuo-reihe .zuo-karte{min-height:40px;}
  .zuo-score{display:flex;justify-content:flex-end;margin:4px 4px 0;}   /* 258: Score je Vokabel in den Ergebnis-Zeilen */
  .zuo-wahl{font-size:0.75rem;color:var(--falsch-dunkel, var(--falsch));margin:4px 4px 0;font-weight:600;}
  @keyframes zuoEin{from{opacity:0;transform:translateY(-6px);}to{opacity:1;transform:none;}}
  .zuo-kopf{font-size:0.72rem;font-weight:700;color:var(--text2);text-transform:uppercase;letter-spacing:0.04em;text-align:center;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
  .zuo-karte{position:relative;min-height:46px;padding:6px 6px;border-radius:10px;border:2px solid var(--rahmen);background:var(--abfrage-karte, var(--karte));color:var(--abfrage-schrift, var(--text));
    font-family:inherit;font-weight:600;line-height:1.2;overflow-wrap:anywhere;cursor:pointer;transition:background .15s,border-color .15s,opacity .3s;}
  .zuo-karte.wahl{border-color:var(--haupt);background:var(--haupt-flaeche);}
  .zuo-karte.ok,.zuo-karte.falsch-erl{cursor:default;}
  .zuo-karte.offen-geblieben{opacity:0.5;border-style:dashed;}
  .zuo-karte.blink{animation:zuoBlink .6s;}
  @keyframes zuoBlink{0%,100%{border-color:var(--rahmen);}30%,70%{border-color:var(--falsch);background:var(--falsch-zart, #fde2e2);}}
  .zuo-nr{position:absolute;top:-7px;right:-7px;min-width:18px;height:18px;border-radius:9px;color:#fff;font-size:0.68rem;font-weight:700;display:flex;align-items:center;justify-content:center;padding:0 3px;}
  .score-slider{-webkit-appearance:none;appearance:none;width:100%;height:30px;background:transparent;outline:none;cursor:pointer;}
  .score-slider::-webkit-slider-runnable-track{height:4px;background:var(--rahmen);border-radius:2px;}
  .score-slider::-webkit-slider-thumb{-webkit-appearance:none;appearance:none;width:28px;height:28px;background:var(--haupt);border-radius:6px;cursor:pointer;margin-top:-12px;}
  .score-slider::-moz-range-track{height:4px;background:var(--rahmen);border-radius:2px;}
  .score-slider::-moz-range-thumb{width:28px;height:28px;background:var(--haupt);border-radius:6px;cursor:pointer;border:none;}
  /* 224: breite Bildschirme (iPad, Querformat) – Leistenfarben nach links und rechts bis zum Rand fortführen
     (Schatten mit großer Ausbreitung, oben/unten abgeschnitten: ändert das Layout nicht) */
  @media (min-width:601px){
    .vb-kopf,.tabs,.slot-kopf,.liste-detail-header,.quiz-zeile,.slot-info,.quiz-action-bar,[style*="background: var(--kopfzeile)"]{clip-path:inset(0 -100vmax);}
    .vb-kopf,.tabs{box-shadow:0 0 0 100vmax var(--app-kopf);}
    .slot-kopf,.liste-detail-header,[style*="background: var(--kopfzeile)"]{box-shadow:0 0 0 100vmax var(--kopfzeile);}
    .slot-kopf.gruen{box-shadow:0 0 0 100vmax var(--haupt);}
    .quiz-zeile,.quiz-action-bar{box-shadow:0 0 0 100vmax var(--karte);}
    .slot-info{box-shadow:0 0 0 100vmax color-mix(in srgb, var(--bestaetigen) 11%, var(--karte));}
  }
`;

// ── 467: Oberfläche Nebula ─────────────────────────────────────────────────
// 701: einzige Oberfläche – liegt immer über CSS_BASIS; die Klasse .ober-nebula steht fest am <body> (index.html), sie hält den Vorrang vor den Grundregeln.
// Feste Stufen (Entscheidungen im Konzept): drei Rundungen (Listen eckig · Knöpfe/Kacheln · kreisrund),
// fünf Schriftgrößen (klein · normal · Knopf · Titel · Abfrage-Wort). Farben nur über Rollen.
export const CSS_NEBULA = `
  :root{--liste-ecke:0px;--ecke:14px;--ecke-rund:999px;
    --schrift-klein:0.75rem;--schrift-normal:0.92rem;--schrift-knopf:1rem;--schrift-titel:1.2rem;--schrift-wort:1.6rem;
    --leuchten:0 0 14px color-mix(in srgb,var(--haupt) 45%,transparent);}
  .ober-nebula .tast-taste:not(.breit):not(.tast-enter):not(.puzzle-an){background:color-mix(in srgb,var(--text-stark) 13%,var(--karte));}   /* 697: Tasten heben sich deutlicher ab */
  .ober-nebula .tast-taste:not(.breit):not(.tast-enter):not(.puzzle-an):active{background:var(--haupt-zart);}
  body.ober-nebula{font-family:"Nunito","Segoe UI Rounded","SF Pro Rounded",system-ui,sans-serif;min-height:100vh;
    background:radial-gradient(120% 70% at 0% 0%,color-mix(in srgb,var(--verlauf-1) 14%,transparent),transparent 60%),
      radial-gradient(110% 70% at 100% 100%,color-mix(in srgb,var(--verlauf-2) 20%,transparent),transparent 60%),var(--hintergrund);
    background-attachment:fixed;}
  .ober-nebula .topbar,.ober-nebula .tabs{background:color-mix(in srgb,var(--app-kopf) 70%,transparent);}
  .ober-nebula .topbar-title{font-size:var(--schrift-titel);font-weight:900;}
  .ober-nebula .karte,.ober-nebula .einst-kopf{border-radius:var(--ecke);background:color-mix(in srgb,var(--karte) 80%,transparent);}
  .ober-nebula .quiz-zeile-knopf,.ober-nebula .btn,.ober-nebula .topbar-back,.ober-nebula .toggle-btn{border-radius:var(--ecke);}
  .ober-nebula .start-knopf,.ober-nebula .bestaetigen-knopf{border-radius:var(--ecke);box-shadow:var(--leuchten);}
  .ober-nebula .info-schalter{border-radius:var(--ecke-rund);}
  .ober-nebula .sprach-menue{background:linear-gradient(var(--karte),var(--karte)),var(--hintergrund) !important;}   /* 583: deckend */
  .ober-nebula .karte-zeile-name{font-size:var(--schrift-normal);}
  .ober-nebula .karte-zeile-sub,.ober-nebula .sektion-label{font-size:var(--schrift-klein);}
  .ober-nebula .quiz-zeile-knopf{font-size:var(--schrift-knopf);}
  .ober-nebula .eckig{border-radius:var(--liste-ecke) !important;}
  /* Symbole (Nebula-Satz): Zeichen auf Plaketten in der Schrift auf Hauptfarbe */
  svg.nsym{flex-shrink:0;vertical-align:-0.15em;transition:transform .25s ease;}
  svg.nsym .d{fill:currentColor;stroke:none;opacity:.34;}
  svg.nsym .v{fill:currentColor;stroke:none;}
  svg.nsym .a{stroke:var(--sym-auf,var(--auf-haupt));}
  svg.nsym[data-nsym="klappe"].offen{transform:rotate(180deg);}
  /* 468: Abfrage – Karten mit einheitlicher Rundung, leicht durchscheinend; Antwort leuchtet bei richtig/falsch */
  .ober-nebula .quiz-frage-box,.ober-nebula .quiz-antwort-box,.ober-nebula .quiz-vorig{border-radius:var(--ecke);}
  .ober-nebula .quiz-frage-box,.ober-nebula .quiz-antwort-box:not(.richtig):not(.falsch):not(.aufgedeckt):not(.weitere):not(.spalte-ok){background:color-mix(in srgb,var(--abfrage-karte) 82%,transparent);}
  .ober-nebula .quiz-antwort-box.richtig,.ober-nebula .quiz-antwort-box.spalte-ok{box-shadow:0 0 18px color-mix(in srgb,var(--haupt) 40%,transparent);}
  .ober-nebula .quiz-antwort-box.aufgedeckt{background:color-mix(in srgb,var(--gelb) 7%,var(--abfrage-karte));box-shadow:0 0 16px color-mix(in srgb,var(--gelb) 28%,transparent);}
  .ober-nebula .quiz-antwort-box.falsch{box-shadow:0 0 18px color-mix(in srgb,var(--falsch) 40%,transparent);}
  .ober-nebula .quiz-label,.ober-nebula .quiz-vorig.offen .quiz-vorig-label{color:var(--beschriftung);font-size:var(--schrift-klein);}
  .ober-nebula .quiz-vorig-label{font-size:var(--schrift-klein);}
  .ober-nebula .quiz-frage-text{font-size:var(--schrift-wort);font-weight:800;}
  /* 482: Langdruck-Blase ohne Menü und Regler – in Nebula wie die Tafel mit Menü (Rolle Dialoge + Schrift in Dialogen) statt fest dunkelbraun mit dunkler Schrift */
  .ober-nebula [data-info-blase-frei]{background:var(--dialog) !important;color:var(--dialog-schrift) !important;border:1px solid var(--rahmen);box-shadow:0 6px 28px rgba(0,0,0,.45) !important;}
  /* 500: Überschrift der Antwortart über den Karten; bei Satz-Arten steht die Frage klein oben in der Antwort-Karte */
  .ober-nebula .abfrage-art-kopf{padding:2px 4px 12px;}
  .ober-nebula .abfrage-art-titel{font-size:1.65rem;font-weight:900;line-height:1.1;color:var(--text-stark);}
  .ober-nebula .abfrage-art-erkl{font-size:var(--schrift-normal);color:var(--text2);margin-top:4px;line-height:1.35;}
  .ober-nebula .satz-frage{display:flex;flex-direction:column;min-width:0;cursor:pointer;}
  .ober-nebula .satz-frage small{display:inline-flex;align-items:center;font-size:.62rem;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:var(--beschriftung);margin-bottom:2px;}
  .ober-nebula .satz-frage-wort{font-size:1.25rem;font-weight:800;color:var(--text-stark);line-height:1.2;overflow-wrap:anywhere;}
  /* 501: Übersetzung als Zusatzfeld am Satz-Knopf (Symbol, darunter klein „DE“; aus = blass) */
  .ober-nebula .modus-paar{display:inline-flex;align-items:stretch;}
  .ober-nebula .modus-paar > .spalten-modus-btn:first-child{border-top-right-radius:0;border-bottom-right-radius:0;margin-right:0;}
  .ober-nebula .modus-zusatz{border-top-left-radius:0 !important;border-bottom-left-radius:0 !important;border-left:1px solid color-mix(in srgb,currentColor 35%,transparent) !important;
    display:inline-flex;flex-direction:column;align-items:center;justify-content:center;gap:0;line-height:1;padding:3px 9px !important;}
  .ober-nebula .modus-zusatz svg.nsym{width:1.2em;height:1.2em;}
  .ober-nebula .modus-zusatz small{font-size:.55em;font-weight:800;margin-top:1px;}
  .ober-nebula .modus-zusatz.aus{opacity:.6;}
  .ober-nebula .klammer-hinweis{color:var(--beschriftung);}
  /* Rundknopf (kreisrund, 40 px, zwei Zustände): Markieren, Vorlesen, Info – aus = Rahmen, an = Hauptfarbe mit Leuchten */
  .ober-nebula .karten-knopf,.ober-nebula .rundknopf{width:40px;min-width:40px;height:40px;padding:0;border-radius:var(--ecke-rund);border:1.5px solid var(--rahmen);
    background:color-mix(in srgb,var(--karte) 70%,transparent);color:var(--text2);display:inline-flex;align-items:center;justify-content:center;cursor:pointer;font-family:inherit;flex-shrink:0;transition:color .15s,border-color .15s,box-shadow .15s;}
  .ober-nebula .karten-knopf.laut.an,.ober-nebula .rundknopf.an{color:var(--haupt);border-color:var(--haupt);box-shadow:var(--leuchten);}
  .ober-nebula .karten-knopf.markier:not(.an){filter:none;opacity:1;}
  .ober-nebula .karten-knopf.markier.an{color:var(--gelb);border-color:var(--gelb);background:color-mix(in srgb,var(--karte) 70%,transparent);box-shadow:0 0 14px color-mix(in srgb,var(--gelb) 45%,transparent);}
  .ober-nebula .karten-knopf svg.nsym,.ober-nebula .rundknopf svg.nsym{width:22px;height:22px;}
  /* Symbolknopf (abgerundet): Stimme 1/3 */
  .ober-nebula .karten-laut-spalte > .karten-knopf.stimme{width:auto;min-width:40px;height:32px;padding:0 8px;border-radius:var(--ecke);font-size:var(--schrift-klein);font-weight:800;}
  .ober-nebula .btn.app-ende{min-height:46px;border-radius:23px;padding:0 28px;font-size:1.08rem;font-weight:800;color:#fff;border:none;background:var(--rk-an);box-shadow:none;text-shadow:none;}   /* 696: „Weiter“ steuert die App */
  .ober-nebula .app:has([data-quiz-pause]) .btn-ghost{border-color:transparent;border-radius:14px;min-height:44px;font-weight:700;}
  .ober-nebula .topbar-back[data-quiz-pause]:has(svg){width:46px;height:46px;padding:0;font-size:0;border-radius:50%;color:rgba(240,243,255,.92);background:var(--rk-flaeche);}   /* 696: App-Steuerung = Kreis */
  .ober-nebula .topbar-back[data-quiz-pause] svg.nsym{width:26px;height:26px;margin:0;}
  .ober-nebula .topbar-back svg.nsym{width:18px;height:18px;margin-right:6px;}
  /* Punkte des Lernstands: eigene Rolle */
  .ober-nebula .score-symbole .sym{border-color:var(--punkte);}
  .ober-nebula .score-symbole .sym.voll{background:var(--punkte);box-shadow:0 0 6px color-mix(in srgb,var(--punkte) 60%,transparent);}
  /* Ergebnis = runde Plakette (Symbol richtig/falsch), Aufgedeckt = Auge */
  .ober-nebula .antwort-status{width:auto;height:auto;background:none !important;font-size:1.35rem;margin-right:8px;}
  .ober-nebula .antwort-status.richtig{color:var(--richtig);--sym-auf:var(--abfrage-karte);}
  .ober-nebula .antwort-status.falsch{color:var(--falsch);--sym-auf:var(--abfrage-karte);}
  .ober-nebula .antwort-status.aufgedeckt{color:var(--beschriftung);}
  /* Aktion = eckige Kachel mit Haken/Kreuz */
  .ober-nebula .karte-btn{border-radius:var(--ecke);font-size:var(--schrift-knopf);display:flex;align-items:center;justify-content:center;gap:8px;}
  .ober-nebula .karte-btn svg.nsym{width:22px;height:22px;}
  .ober-nebula .karte-btn-ja{box-shadow:0 0 16px color-mix(in srgb,var(--haupt) 40%,transparent);}
  .ober-nebula .karte-btn-nein{box-shadow:0 0 16px color-mix(in srgb,var(--falsch) 35%,transparent);}
  .ober-nebula [data-mc-knopf]{border-radius:var(--ecke) !important;}
  .ober-nebula .hoer-symbol svg.nsym{width:44px;height:44px;color:var(--haupt);}
  .ober-nebula .diktat-play-btn{color:var(--haupt);}   /* 495: Diktat – Lautsprecher-Symbol statt altem Bild */
  /* Ein Balken für alle Fortschritte: Rolle leer / gefüllt, kreisrunde Enden */
  .ober-nebula .paket-leiste{background:color-mix(in srgb,var(--app-kopf) 70%,transparent);}
  .ober-nebula .paket-teil,.ober-nebula .paket-leiste[data-eng] .paket-teil{height:8px;border:none;border-radius:var(--ecke-rund);background:var(--balken-leer);}
  .ober-nebula .paket-teil.voll,.ober-nebula .paket-teil.aktuell.voll,.ober-nebula .paket-teil > span{background:var(--balken-voll);box-shadow:0 0 8px color-mix(in srgb,var(--balken-voll) 55%,transparent);}
  .ober-nebula .paket-teil.aktuell{height:12px;}
  .ober-nebula .paket-teil > span{border-radius:var(--ecke-rund);}
  .ober-nebula .paket-gesamt{color:var(--beschriftung);font-size:var(--schrift-klein);font-weight:700;}
  .ober-nebula .kopf-balken{height:8px;background:var(--balken-leer);border-radius:var(--ecke-rund);}
  .ober-nebula .kopf-balken > span{background:var(--balken-voll);border-radius:var(--ecke-rund);box-shadow:0 0 8px color-mix(in srgb,var(--balken-voll) 55%,transparent);}
  .ober-nebula .start-balken,.ober-nebula .kachel-balken{height:8px;background:var(--balken-leer);border-radius:var(--ecke-rund);}
  .ober-nebula .start-balken-fuellung,.ober-nebula .kachel-balken > span{background:var(--balken-voll);border-radius:var(--ecke-rund);box-shadow:0 0 8px color-mix(in srgb,var(--balken-voll) 55%,transparent);}
  .ober-nebula .kachel-balken.voll > span:not(.kachel-faellig){background:var(--gelernt);}
  .ober-nebula .plan-balken{background:var(--balken-leer);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--haupt) 35%,transparent);}   /* 563: leere Spur deutlich */
  /* 491: fällige am Anfang der Füllung als innerer lila Balken (statt hohl) */
  .ober-nebula .kachel-balken{position:relative;-webkit-mask-image:none !important;mask-image:none !important;}
  .ober-nebula .kachel-balken > .kachel-faellig{display:block;position:absolute;left:2px;top:2px;bottom:2px;width:max(3px, calc(var(--f) - 4px));height:auto;background:var(--langzeit);box-shadow:none;border-radius:var(--ecke-rund);}
  /* 470: Schalter (Ein/Aus) und Klapp-Pfeil */
  .schalter{position:relative;width:52px;height:30px;flex-shrink:0;padding:0;border-radius:var(--ecke-rund);border:1.5px solid var(--rahmen);
    background:color-mix(in srgb,var(--rahmen) 35%,var(--karte));cursor:pointer;transition:background .2s,border-color .2s,box-shadow .2s;}
  .schalter-knopf{position:absolute;top:50%;left:3px;width:22px;height:22px;margin-top:-11px;border-radius:50%;background:var(--text2);transition:transform .2s,background .2s;}
  .schalter.an{background:var(--haupt);border-color:var(--haupt);box-shadow:var(--leuchten);}
  .schalter.an .schalter-knopf{transform:translateX(21px);background:var(--auf-haupt);}
  .ober-nebula .einst-kopf-pfeil svg.nsym{width:20px;height:20px;}
  .ober-nebula .einst-kopf{border-color:var(--rahmen);}
  .ober-nebula .einst-kopf.offen{box-shadow:var(--leuchten);}
  .ober-nebula .quiz-zeile-knopf svg.nsym.klappe-klein{width:.9em;height:.9em;}
  .ober-nebula .toggle-btn{border-radius:var(--ecke);}
  .ober-nebula .regel-schalter-zelle{display:flex;justify-content:center;}
  /* 470: Statistik – Säulen mit der Kachel-Rundung */
  /* 491: Langzeit-Stufen in Gelernt (türkis); die fälligen als innerer Balken in Langzeit/Fällig (lila), rundum gerundet wie die Säule */
  .ober-nebula .st-balken{border-radius:var(--ecke);background:color-mix(in srgb,var(--karte) 70%,transparent);}
  .ober-nebula [data-st-langzeit] .st-teil[data-st-teil="r"]{background:var(--gelernt) !important;}
  .ober-nebula [data-st-langzeit] .st-hohl{border:0;background:var(--gelernt) !important;}
  .ober-nebula [data-st-langzeit] .st-hohl::before{content:"";position:absolute;inset:3px;border-radius:calc(var(--ecke) - 4.5px);background:var(--langzeit);}
  .ober-nebula [data-st-faellig]{color:var(--langzeit);}
  .ober-nebula .st-zahl{color:var(--beschriftung);}
  .ober-nebula .st-titel{font-size:var(--schrift-normal);}
  .ober-nebula .typ-btn{border-radius:var(--ecke);}
  .ober-nebula .btn-toggle[data-klappe]{background:none;color:var(--haupt);padding:0;}
  .ober-nebula .btn-toggle[data-klappe] svg.nsym{width:20px;height:20px;}
  /* 471: Listen-Kopf = aktuelle Liste (wie der Quiz-Kopf), Lernen, Fenster */
  .ober-nebula .liste-kopf-gross{background:var(--start) !important;color:var(--auf-start) !important;border:1.5px solid var(--haupt) !important;box-shadow:var(--leuchten);}
  .ober-nebula .liste-kopf-gross::before{content:none;}
  .ober-nebula .lernen-label{color:var(--beschriftung);font-size:var(--schrift-klein);}
  .ober-nebula .lernen-wort{font-size:var(--schrift-wort);}
  .ober-nebula .lernen-steuerung .btn svg.nsym{width:20px;height:20px;}
  .ober-nebula .lernen-einst-knopf{display:flex;align-items:center;gap:6px;}
  .ober-nebula .lernen-einst-knopf svg.nsym{width:18px;height:18px;}
  .ober-nebula .lernen-pausiert svg.nsym{width:20px;height:20px;}
  .ober-nebula .lernen-nochmal{border-radius:var(--ecke);}
  .ober-nebula .modal{border-radius:calc(var(--ecke) + 4px);border:1px solid var(--rahmen);box-shadow:0 10px 40px rgba(0,0,0,.45),0 0 24px color-mix(in srgb,var(--haupt) 14%,transparent);}
  .ober-nebula .inp{border-radius:var(--ecke);}
  /* 472: Auswertung – runde Ergebnis-Plaketten, ein Balken, Beschriftung */
  .ober-nebula .ergebnis-zahlen svg.nsym{width:1.05em;height:1.05em;vertical-align:-0.15em;--sym-auf:var(--karte);}
  .ober-nebula .ergebnis-titel{color:var(--beschriftung) !important;}
  /* 493: Auswahl (geladenes Quiz/Liste, Mehrfachauswahl) und ihre Nummer in der Ordner-Farbe wie die Pfad-Knöpfe */
  .ober-nebula .kachel-gewaehlt{box-shadow:0 0 0 2px var(--karte),0 0 0 5px var(--ordner) !important;border-color:var(--ordner) !important;}
  .ober-nebula .auswahl-nr{background:var(--ordner);color:var(--auf-ordner);}
  .ober-nebula [data-start-teil] svg.nsym{margin-right:.2em;}   /* 492: Symbol statt Raute im Starttext */
  .ober-nebula [data-ausw-langzeit-balken] .st-teil{background:var(--gelernt) !important;}   /* 491: Langzeit = gelernte → türkis */
  .ober-nebula .ende-balken{background:var(--balken-leer) !important;border-radius:var(--ecke-rund) !important;}
  .ober-nebula .ende-balken-fuellung{background:var(--balken-voll) !important;border-radius:var(--ecke-rund) !important;box-shadow:0 0 8px color-mix(in srgb,var(--balken-voll) 55%,transparent);}
  /* 473: Zwischenkarte „Wiederholung“ – Rolle „Warnung“, runde Plakette mit Kreispfeilen, Knöpfe mit Symbol */
  .ober-nebula .wiederholung-karte{border:1.5px solid color-mix(in srgb,var(--orange) 60%,transparent);background:color-mix(in srgb,var(--orange) 8%,var(--abfrage-karte)) !important;box-shadow:0 0 18px color-mix(in srgb,var(--orange) 22%,transparent);}
  .ober-nebula .wiederholung-plakette{display:inline-flex;align-items:center;justify-content:center;width:60px;height:60px;border-radius:50%;color:var(--orange);
    background:color-mix(in srgb,var(--orange) 16%,transparent);border:1.5px solid color-mix(in srgb,var(--orange) 55%,transparent);box-shadow:0 0 16px color-mix(in srgb,var(--orange) 35%,transparent);}
  .ober-nebula .wiederholung-plakette svg.nsym{width:30px;height:30px;}
  .ober-nebula .wiederholung-karte .quiz-frage-text{font-size:var(--schrift-wort);}
  .ober-nebula .wiederholung-text{color:var(--beschriftung) !important;}
  .ober-nebula .wiederholung-karte ~ .btn{display:flex;align-items:center;justify-content:center;gap:8px;border-radius:var(--ecke-rund);}
  .ober-nebula .wiederholung-karte ~ .btn svg.nsym{width:20px;height:20px;}
  /* 475: Info-Seite – Zurück-Pfeil und Info-Symbol im Kopf, Kästen mit Kachel-Rundung und Rand, Symbole in Übersicht und Tipp, Überschriften in Beschriftung */
  .ober-nebula .info-kopf .einst-titel-knopf{display:inline-flex;align-items:center;gap:5px;}
  .ober-nebula .info-kopf .einst-titel-knopf svg.nsym{width:18px;height:18px;}
  .ober-nebula .info-kopf svg.nsym.info-zurueck{transform:rotate(90deg);width:16px;height:16px;margin-right:-2px;}
  .ober-nebula .info-kopf .typ-btn{border-radius:var(--ecke-rund);}
  .ober-nebula .info-kopf .btn-icon{width:32px;height:32px;border-radius:50%;border:1.5px solid var(--rahmen);display:inline-flex;align-items:center;justify-content:center;padding:0;}
  .ober-nebula .info-kopf .btn-icon svg.nsym{width:16px;height:16px;}
  .ober-nebula .info-kasten,.ober-nebula .info-tipp{border-radius:var(--ecke) !important;border:1px solid var(--rahmen);}
  .ober-nebula .info-tipp{border-color:color-mix(in srgb,var(--haupt) 45%,transparent);}
  .ober-nebula .info-tipp svg.nsym{width:17px;height:17px;vertical-align:-0.25em;margin-right:2px;}
  .ober-nebula .info-kasten svg.nsym{width:17px;height:17px;vertical-align:-0.22em;margin-right:7px;color:var(--haupt);}
  .ober-nebula .info-kontext .sektion-label{color:var(--beschriftung);}
  /* 476: Import – Kopf mit Zurück-Pfeil, Titel-Symbol und kurzen Knöpfen, Knöpfe einzeilig mit Symbol, Kästen gerundet */
  .ober-nebula .liste-detail-header .btn-sm{display:inline-flex;align-items:center;gap:5px;white-space:nowrap;border-radius:var(--ecke-rund);}
  .ober-nebula .liste-detail-header .btn-sm svg.nsym{width:15px;height:15px;}
  .ober-nebula .liste-detail-header svg.nsym.import-zurueck{transform:rotate(90deg);width:20px;height:20px;display:block;}
  .ober-nebula .import-ansicht .meldung-info{border-radius:var(--ecke);}
  .ober-nebula .import-ansicht .btn-sm{display:inline-flex;align-items:center;gap:6px;white-space:nowrap;border-radius:var(--ecke-rund);}
  .ober-nebula .import-ansicht .btn-sm svg.nsym{width:16px;height:16px;}
  .ober-nebula .import-ansicht .btn-icon svg.nsym{width:17px;height:17px;display:block;}
  .ober-nebula .import-ansicht .btn svg.nsym{width:18px;height:18px;margin-right:7px;vertical-align:-0.22em;}
  .ober-nebula .wiederholung-marke svg.nsym{width:1.05em;height:1.05em;vertical-align:-0.18em;}
  /* 469: Quiz-Tab – Tabs als Pillen mit Symbolen */
  .ober-nebula .tabs{padding:6px 8px;gap:5px;}
  .ober-nebula .tab{flex:1 1 auto;border-radius:var(--ecke-rund);display:flex;align-items:center;justify-content:center;gap:5px;padding:9px 2px;font-size:0.84rem;font-weight:800;min-width:0;white-space:nowrap;}
  .ober-nebula .tab svg.nsym{width:17px;height:17px;}
  @media (max-width:370px){.ober-nebula .tab svg.nsym{display:none;}}
  .ober-nebula .tab.aktiv{box-shadow:0 0 14px color-mix(in srgb,var(--tab-aktiv-flaeche) 35%,transparent);}
  .ober-nebula .tabs.bereich-leiste{padding:0 2px;}   /* 582 */
  .ober-nebula .tab.bereich-knopf{flex:none;padding:0;background:transparent;}
  .ober-nebula .tab.bereich-knopf.aktiv{padding:0 18px 0 14px;}
  .ober-nebula .bereich-leiste.ruhend .tab.bereich-knopf.aktiv{background:transparent;box-shadow:none;color:var(--tab-schrift);}   /* 593 */
  .ober-nebula .bereich-leiste.ruhend.bezug .tab.bereich-knopf.aktiv{background:color-mix(in srgb,var(--tab-aktiv-flaeche) 14%,transparent);box-shadow:inset 0 0 0 1.5px color-mix(in srgb,var(--tab-aktiv-flaeche) 70%,transparent);}   /* 607 */
  .ober-nebula .tab.bereich-knopf svg.nsym{display:inline;width:20px;height:20px;}
  .ober-nebula .topbar .tab.kopf-bereich{flex:none;padding:0;min-width:0;}
  .ober-nebula .topbar .tab.kopf-bereich svg.nsym{display:inline;width:20px;height:20px;}
  .ober-nebula .topbar .tab.kopf-bereich:not(.aktiv){background:transparent;box-shadow:none;color:var(--haupt);}
  /* Bereichskopf (zugeklappt, aktuelle Liste): eigene Rolle; Liste und Anzahl als Kachel mit leuchtendem Rand */
  .ober-nebula .slot-kopf.gruen{background:var(--bereichskopf);color:var(--auf-bereichskopf);border-bottom-color:var(--rahmen);}
  .ober-nebula .slot-kopf.gruen .slot-kopf-info{color:var(--auf-bereichskopf);opacity:1;}
  .ober-nebula .slot-kopf.gruen .slot-kopf-name,.ober-nebula .slot-kopf.gruen .slot-kopf-anzahl{border:1.5px solid var(--haupt);box-shadow:var(--leuchten);}
  .ober-nebula .slot-kopf-name:not(.eckig),.ober-nebula .slot-kopf-anzahl:not(.eckig){border-radius:var(--ecke);}
  .ober-nebula .slot-kopf-text{font-size:var(--schrift-titel);font-weight:800;line-height:1.4;}
  @media (min-width:601px){.ober-nebula .slot-kopf.gruen{box-shadow:0 0 0 100vmax var(--bereichskopf);}}
  /* Zeilen: Beschriftung (eine Rolle), Knöpfe mit Symbol */
  .ober-nebula .quiz-zeile-label{color:var(--beschriftung);font-size:var(--schrift-klein);}
  .ober-nebula .karte-zeile-sub{color:var(--beschriftung);}
  .ober-nebula .quiz-zeile-knopf{display:inline-flex;align-items:center;justify-content:center;gap:6px;}
  .ober-nebula .quiz-zeile-knopf.zweizeilig,.ober-nebula .quiz-zeile-knopf.umbruch.zweizeilig{display:block;}
  .ober-nebula .quiz-zeile-knopf svg.nsym{width:1.15em;height:1.15em;flex-shrink:0;}
  /* Fällig hell / Langzeit dunkel (Probe), Heute in der hellen Hauptfarbe */
  .ober-nebula .quiz-zeile-knopf[data-schalter="faellig"]{border-color:var(--langzeit);color:var(--langzeit);background:color-mix(in srgb,var(--langzeit) 14%,var(--karte));}
  .ober-nebula .quiz-zeile-knopf[data-schalter="faellig"].an{background:var(--langzeit);color:var(--auf-langzeit);box-shadow:0 0 14px color-mix(in srgb,var(--langzeit) 40%,transparent);}
  .ober-nebula .quiz-zeile-knopf[data-langzeit]:not(.an){border-color:var(--langzeit);color:var(--langzeit);background:color-mix(in srgb,var(--langzeit) 14%,var(--karte));}
  .ober-nebula .quiz-zeile-knopf[data-langzeit].an{background:var(--langzeit);color:var(--auf-langzeit);border-color:var(--langzeit);box-shadow:0 0 14px color-mix(in srgb,var(--langzeit) 40%,transparent);}
  .ober-nebula .quiz-zeile-knopf[data-schalter="heute"]{border-color:var(--haupt-hell);color:var(--haupt-hell);background:color-mix(in srgb,var(--haupt-hell) 12%,var(--karte));}
  .ober-nebula .quiz-zeile-knopf[data-schalter="heute"].an{background:var(--haupt-hell);color:var(--auf-haupt-hell);box-shadow:0 0 14px color-mix(in srgb,var(--haupt-hell) 40%,transparent);}
  .ober-nebula .quiz-zeile-knopf[data-schalter="grund"].an{box-shadow:var(--leuchten);}
  /* Start: Pille mit Play-Kreis links */
  .ober-nebula .start-knopf{display:grid;grid-template-columns:auto 1fr;align-items:center;column-gap:12px;border-radius:var(--ecke-rund);padding:10px 18px 10px 10px;}
  .ober-nebula .start-knopf > svg.nsym{grid-row:1 / span 2;width:46px;height:46px;padding:12px 11px 12px 13px;box-sizing:border-box;border-radius:50%;
    background:color-mix(in srgb,var(--auf-bestaetigen) 85%,transparent);color:var(--bestaetigen);}
  .ober-nebula .start-knopf.leer > svg.nsym{background:var(--haupt-zart);color:var(--haupt);}
  .ober-nebula .start-knopf b{font-size:var(--schrift-titel);}
  /* 477: Quiz-Tab näher am Entwurf – Wellen im Hintergrund, Kopf ohne Bänder (Glas), Titel links mit farbigem „Trainer“,
     Tabs in einer Leiste, Listen-Kachel mit Buch und Trennstrich, große Kacheln Zu lernen / Fällige / Heute, dunkle Auswahlknöpfe mit Pfeil, Start mit Verlauf */
  /* 479: Wellen laufen durchs Bild – je Bereich zwei sich wiederholende Wellen (lang/hoch und kurz/flach) als Maske, gegeneinander laufend:
     wo ein Berg war, kommt ein Tal; die Überlagerung macht es unregelmäßig. Dazu langsames Heben und Senken in einem anderen Takt. Weiche Kante steckt in der Maske. */
  body.ober-nebula::before,body.ober-nebula::after{content:"";position:fixed;left:0;right:0;pointer-events:none;z-index:-1;
    -webkit-mask-repeat:repeat-x;mask-repeat:repeat-x;-webkit-mask-composite:source-over;mask-composite:add;}
  body.ober-nebula::before{top:0;height:46vh;transform-origin:top;background:linear-gradient(100deg,color-mix(in srgb,var(--verlauf-1) 75%,transparent),color-mix(in srgb,var(--verlauf-1) 22%,transparent) 80%,transparent);
    -webkit-mask-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 300' preserveAspectRatio='none'%3E%3Cfilter id='b' x='-5%' y='-20%' width='110%' height='140%'%3E%3CfeGaussianBlur stdDeviation='5'/%3E%3C/filter%3E%3Cpath filter='url(%23b)' d='M-400 140C-350 60 -250 60 -200 140S-50 220 0 140S150 60 200 140S350 220 400 140S550 60 600 140S750 220 800 140V-20H-400Z'/%3E%3C/svg%3E"),url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 300' preserveAspectRatio='none'%3E%3Cfilter id='b' x='-5%' y='-20%' width='110%' height='140%'%3E%3CfeGaussianBlur stdDeviation='5'/%3E%3C/filter%3E%3Cpath filter='url(%23b)' d='M-400 115C-350 65 -250 65 -200 115S-50 165 0 115S150 65 200 115S350 165 400 115S550 65 600 115S750 165 800 115V-20H-400Z'/%3E%3C/svg%3E");mask-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 300' preserveAspectRatio='none'%3E%3Cfilter id='b' x='-5%' y='-20%' width='110%' height='140%'%3E%3CfeGaussianBlur stdDeviation='5'/%3E%3C/filter%3E%3Cpath filter='url(%23b)' d='M-400 140C-350 60 -250 60 -200 140S-50 220 0 140S150 60 200 140S350 220 400 140S550 60 600 140S750 220 800 140V-20H-400Z'/%3E%3C/svg%3E"),url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 300' preserveAspectRatio='none'%3E%3Cfilter id='b' x='-5%' y='-20%' width='110%' height='140%'%3E%3CfeGaussianBlur stdDeviation='5'/%3E%3C/filter%3E%3Cpath filter='url(%23b)' d='M-400 115C-350 65 -250 65 -200 115S-50 165 0 115S150 65 200 115S350 165 400 115S550 65 600 115S750 165 800 115V-20H-400Z'/%3E%3C/svg%3E");-webkit-mask-size:150vw 100%,95vw 100%;mask-size:150vw 100%,95vw 100%;
    opacity:.45;animation:welleLaufOben 115s steps(1380) infinite,welleAtmen 34s steps(408) infinite alternate;}   /* 694: zwölfmal statt sechzigmal je Sekunde – die Wellen ziehen sehr langsam, jedes Bild malt aber zwei große Flächen neu */
  body.ober-nebula::after{bottom:0;height:34vh;transform-origin:bottom;background:linear-gradient(80deg,color-mix(in srgb,var(--verlauf-1) 80%,transparent),color-mix(in srgb,var(--verlauf-1) 25%,transparent) 55%,color-mix(in srgb,var(--verlauf-2) 55%,transparent));
    -webkit-mask-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 300' preserveAspectRatio='none'%3E%3Cfilter id='b' x='-5%' y='-20%' width='110%' height='140%'%3E%3CfeGaussianBlur stdDeviation='5'/%3E%3C/filter%3E%3Cpath filter='url(%23b)' d='M-400 150C-350 70 -250 70 -200 150S-50 230 0 150S150 70 200 150S350 230 400 150S550 70 600 150S750 230 800 150V320H-400Z'/%3E%3C/svg%3E"),url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 300' preserveAspectRatio='none'%3E%3Cfilter id='b' x='-5%' y='-20%' width='110%' height='140%'%3E%3CfeGaussianBlur stdDeviation='5'/%3E%3C/filter%3E%3Cpath filter='url(%23b)' d='M-400 175C-350 125 -250 125 -200 175S-50 225 0 175S150 125 200 175S350 225 400 175S550 125 600 175S750 225 800 175V320H-400Z'/%3E%3C/svg%3E");mask-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 300' preserveAspectRatio='none'%3E%3Cfilter id='b' x='-5%' y='-20%' width='110%' height='140%'%3E%3CfeGaussianBlur stdDeviation='5'/%3E%3C/filter%3E%3Cpath filter='url(%23b)' d='M-400 150C-350 70 -250 70 -200 150S-50 230 0 150S150 70 200 150S350 230 400 150S550 70 600 150S750 230 800 150V320H-400Z'/%3E%3C/svg%3E"),url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 300' preserveAspectRatio='none'%3E%3Cfilter id='b' x='-5%' y='-20%' width='110%' height='140%'%3E%3CfeGaussianBlur stdDeviation='5'/%3E%3C/filter%3E%3Cpath filter='url(%23b)' d='M-400 175C-350 125 -250 125 -200 175S-50 225 0 175S150 125 200 175S350 225 400 175S550 125 600 175S750 225 800 175V320H-400Z'/%3E%3C/svg%3E");-webkit-mask-size:140vw 100%,85vw 100%;mask-size:140vw 100%,85vw 100%;
    opacity:.42;animation:welleLaufUnten 95s steps(1140) infinite,welleAtmen 43s steps(516) -15s infinite alternate;}
  body.ober-nebula:has(.reise)::before,body.ober-nebula:has(.reise)::after{display:none;}   /* 694: hinter Reise, Startrampe, Himmel und Spielen unsichtbar – dann auch nicht malen */
  .ober-nebula .vb-kopf{background:transparent !important;}
  .ober-nebula .vb-kopf::before{content:"";position:absolute;top:0;bottom:0;left:calc(50% - 50vw);right:calc(50% - 50vw);z-index:-1;pointer-events:none;background:color-mix(in srgb,var(--hintergrund) 8%,transparent);-webkit-backdrop-filter:blur(16px);backdrop-filter:blur(16px);}
  .ober-nebula .topbar,.ober-nebula .tabs{background:transparent;border-bottom:none;}
  .ober-nebula .topbar{padding:16px 16px 10px;}
  .ober-nebula .topbar-title{text-align:left;padding-left:0;font-size:1.55rem;font-weight:900;letter-spacing:-0.3px;color:var(--text-stark);}
  .ober-nebula .titel-akzent{color:var(--haupt);}
  .ober-nebula .info-schalter{width:34px;height:34px;background:transparent;font-size:1.05rem;}
  .ober-nebula .topbar .toggle-opt.aktiv{background:color-mix(in srgb,var(--karte) 60%,transparent) !important;color:var(--haupt) !important;border:1.5px solid var(--rahmen) !important;display:inline-flex;align-items:center;gap:4px;padding:5px 12px !important;}
  .ober-nebula .topbar .toggle-opt.aktiv svg.nsym{width:20px;height:20px;}
  .ober-nebula .tabs{margin:2px 12px 8px;padding:4px;gap:2px;border:1.5px solid var(--rahmen);border-radius:var(--ecke-rund);background:color-mix(in srgb,var(--karte) 55%,transparent);}
  .ober-nebula .tab:not(.aktiv){background:transparent;}
  @media (min-width:601px){.ober-nebula .vb-kopf,.ober-nebula .tabs{box-shadow:none;}.ober-nebula .tab.aktiv{box-shadow:0 0 14px color-mix(in srgb,var(--tab-aktiv-flaeche) 35%,transparent);}}
  /* Listen-Kachel: eine Kachel mit leuchtendem Rand, Buch links, Anzahl rechts hinter einem Trennstrich */
  .ober-nebula .slot-kopf.gruen,.ober-nebula .slot-kopf{background:transparent;border-bottom:none;}
  @media (min-width:601px){.ober-nebula .slot-kopf.gruen{box-shadow:none;}}
  .ober-nebula .slot-kopf.gruen .slot-kopf-kachel{gap:0 !important;align-items:center !important;border:1.5px solid var(--haupt);border-radius:calc(var(--ecke) + 4px);
    background:color-mix(in srgb,var(--karte) 72%,transparent);box-shadow:0 0 18px color-mix(in srgb,var(--haupt) 38%,transparent),inset 0 0 12px color-mix(in srgb,var(--haupt) 10%,transparent);padding:4px 0 4px 12px;}
  .ober-nebula .slot-kopf.gruen .slot-kopf-name,.ober-nebula .slot-kopf.gruen .slot-kopf-anzahl{border:none !important;box-shadow:none !important;background:transparent !important;color:var(--text-stark) !important;}
  .ober-nebula .slot-kopf.gruen .slot-kopf-anzahl{border-left:1.5px solid color-mix(in srgb,var(--haupt) 45%,transparent) !important;border-radius:0 !important;align-self:stretch;margin:6px 0;}
  .ober-nebula .slot-kopf.gruen .slot-kopf-anzahl b{font-size:1.25rem;}
  .ober-nebula .schul-ansicht-knopf{border-left:1.5px solid color-mix(in srgb,var(--haupt) 45%,transparent);align-self:stretch;margin:6px 0 6px 2px;}   /* 553/558: wie der Strich vor der Vokabelzahl, jetzt rechts */
  .ober-nebula .slot-kopf.gruen .slot-kopf-anzahl span{display:inline-flex !important;align-items:center;gap:3px;font-size:0.8rem;color:var(--text2);}
  .ober-nebula .slot-kopf-kachel svg.kopf-symbol{width:34px;height:34px;color:var(--text-stark);flex-shrink:0;}
  .ober-nebula svg.kopf-pfeil{width:13px;height:13px;color:var(--haupt);}
  .ober-nebula .slot-kopf.gruen .slot-kopf-name .kopf-balken{height:9px;background:var(--balken-leer);border:1px solid color-mix(in srgb,var(--haupt) 35%,transparent);}
  .ober-nebula .slot-kopf.gruen .slot-kopf-name.leuchten{background:transparent !important;}
  .ober-nebula .slot-kopf.gruen .slot-kopf-kachel:has(.leuchten){box-shadow:0 0 28px color-mix(in srgb,var(--bestaetigen) 70%,transparent);}
  /* Zeilen ohne Bänder und Trennlinien */
  .ober-nebula .quiz-zeile,.ober-nebula .schalter-zeile,.ober-nebula .schalter-zeile[data-schalter-zeile],.ober-nebula .start-bereich{background:transparent;border-bottom:none;}
  @media (min-width:601px){.ober-nebula .quiz-zeile{box-shadow:none;}}
  .ober-nebula .quiz-zeile{padding:6px 16px;gap:10px;}
  .ober-nebula .quiz-zeile:not(.schalter-zeile) .quiz-zeile-label{text-align:left;font-size:0.8rem;color:var(--text);padding-left:2px;margin-bottom:3px;}
  /* Kacheln Zu lernen / Fällige / Heute: Beschriftung in der Kachel, großes Symbol links, große Zahl */
  .ober-nebula .schalter-zeile[data-schalter-zeile]{padding:6px 16px 8px;margin-bottom:4px;}
  .ober-nebula .schalter-zeile .quiz-zeile-zelle{position:relative;}
  .ober-nebula .schalter-zeile .quiz-zeile-label{position:absolute;top:9px;left:44px;right:6px;z-index:1;pointer-events:none;text-align:center;font-size:0.75rem;font-weight:700;color:var(--text);padding:0;}
  .ober-nebula .schalter-zeile[data-schalter-zeile] .quiz-zeile-knopf{--kf:var(--haupt);height:74px;min-height:74px;display:grid;grid-template-columns:auto 1fr;align-items:center;justify-items:center;
    padding:20px 6px 4px 10px;border-radius:calc(var(--ecke) + 2px);font-size:1.45rem;font-weight:900;color:var(--text-stark);border:1.5px solid color-mix(in srgb,var(--kf) 45%,var(--rahmen));
    background:color-mix(in srgb,var(--karte) 75%,transparent);box-shadow:none;}
  .ober-nebula .schalter-zeile[data-schalter-zeile] .quiz-zeile-knopf svg.nsym{width:30px;height:30px;margin-top:-18px;color:var(--kf);}
  .ober-nebula .schalter-zeile[data-schalter-zeile] .quiz-zeile-knopf.an{background:linear-gradient(160deg,color-mix(in srgb,var(--kf) 42%,var(--karte)),color-mix(in srgb,var(--kf) 14%,var(--karte)));
    border-color:color-mix(in srgb,var(--kf) 80%,transparent);color:var(--text-stark);box-shadow:0 0 16px color-mix(in srgb,var(--kf) 35%,transparent);}
  .ober-nebula .schalter-zeile[data-schalter-zeile] .quiz-zeile-knopf.an svg.nsym{color:color-mix(in srgb,var(--kf) 55%,#fff);}
  .ober-nebula .schalter-zeile .quiz-zeile-knopf[data-schalter="faellig"]{--kf:var(--langzeit);}
  .ober-nebula .schalter-zeile .quiz-zeile-knopf[data-schalter="heute"]{--kf:var(--haupt-hell);}
  .ober-nebula .schalter-zeile[data-schalter-zeile] .quiz-zeile-knopf.zweizeilig{display:block;padding:20px 4px 4px;font-size:1.2rem;}
  .ober-nebula .schalter-zeile[data-schalter-zeile] .quiz-zeile-knopf.offen{background:var(--bestaetigen);color:var(--auf-bestaetigen);border-color:var(--bestaetigen);font-size:var(--schrift-knopf);display:flex;justify-content:center;padding-top:4px;}
  /* Auswahlknöpfe: dunkel, Symbol in der Hauptfarbe, Pfeil rechts; aufgeklappt (Bestätigen) bleibt hervorgehoben */
  .ober-nebula .quiz-zeile:not(.schalter-zeile) .quiz-zeile-knopf:not(.offen):not(.bestaetigen-knopf):not(.leuchten){background:color-mix(in srgb,var(--karte) 72%,transparent);color:var(--text-stark);
    border:1.5px solid color-mix(in srgb,var(--haupt) 22%,var(--rahmen));box-shadow:none;}
  .ober-nebula .quiz-zeile:not(.schalter-zeile) .quiz-zeile-knopf:not(.zweizeilig){justify-content:flex-start;gap:5px;padding-left:9px;padding-right:7px;min-height:46px;border-radius:calc(var(--ecke) + 2px);font-size:0.9rem;font-weight:800;}
  .ober-nebula .quiz-zeile:not(.schalter-zeile) .quiz-zeile-knopf:not(.offen):not(.bestaetigen-knopf) svg.nsym{color:var(--haupt);width:1.25em;height:1.25em;}
  .ober-nebula .quiz-zeile:not(.schalter-zeile) .quiz-zeile-knopf:not(.zweizeilig):not(.offen):not(.bestaetigen-knopf)::after{content:"";flex:0 0 11px;height:11px;margin-left:auto;background:var(--haupt);
    -webkit-mask:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2.6' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E") center/contain no-repeat;mask:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2.6' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E") center/contain no-repeat;}
  .ober-nebula .quiz-zeile-knopf[data-langzeit]:not(.an),.ober-nebula .quiz-zeile-knopf[data-langzeit].an{background:color-mix(in srgb,var(--karte) 72%,transparent) !important;color:var(--text-stark) !important;
    border-color:color-mix(in srgb,var(--langzeit) 55%,var(--rahmen)) !important;box-shadow:none !important;}
  .ober-nebula .quiz-zeile-knopf[data-langzeit] svg.nsym{color:var(--langzeit) !important;}
  .ober-nebula .quiz-zeile-knopf[data-langzeit].an::after{background:var(--langzeit) !important;}
  /* Start: großer Titel, Knopf mit Verlauf und Leuchten, Trennstrich zwischen Play-Kreis und Text */
  .ober-nebula .start-titel{font-size:1.6rem;font-weight:900;}
  .ober-nebula .start-knopf:not(.leer){background:linear-gradient(180deg,color-mix(in srgb,var(--bestaetigen) 78%,#fff),var(--bestaetigen) 55%,color-mix(in srgb,var(--bestaetigen) 80%,#000));
    border:1.5px solid color-mix(in srgb,var(--bestaetigen) 55%,#fff);box-shadow:0 0 26px color-mix(in srgb,var(--bestaetigen) 55%,transparent),0 0 60px color-mix(in srgb,var(--bestaetigen) 22%,transparent);}
  .ober-nebula .start-knopf{grid-template-columns:auto 1.5px 1fr;min-height:78px;padding:10px 18px 10px 12px;}
  .ober-nebula .start-knopf::before{content:"";grid-column:2;grid-row:1 / span 2;align-self:stretch;margin:4px 0;background:color-mix(in srgb,currentColor 28%,transparent);}
  .ober-nebula .start-knopf b,.ober-nebula .start-knopf > span{grid-column:3;}
  .ober-nebula .start-knopf > svg.nsym{width:54px;height:54px;padding:15px 13px 15px 16px;}
  .ober-nebula .start-knopf b{font-size:1.15rem;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
  .ober-nebula .start-knopf{column-gap:12px;padding-right:14px;}
  /* leichtere Schrift wie im Entwurf */
  .ober-nebula .topbar-title{font-weight:800;}.ober-nebula .tab{font-weight:700;}.ober-nebula .slot-kopf.gruen .slot-kopf-text{font-weight:700;}
  .ober-nebula .quiz-zeile:not(.schalter-zeile) .quiz-zeile-knopf:not(.offen):not(.bestaetigen-knopf){font-weight:600;}
  .ober-nebula .schalter-zeile[data-schalter-zeile] .quiz-zeile-knopf:not(.offen){font-weight:800;}.ober-nebula .schalter-zeile .quiz-zeile-label{font-weight:600;}
  .ober-nebula .schalter-zeile[data-schalter-zeile] .quiz-zeile-knopf svg.nsym{width:34px;height:34px;}
  .ober-nebula .start-titel{font-weight:800;}.ober-nebula .start-knopf b{font-weight:800;}
  /* 477b: Verläufe und Leuchten wie im Entwurf – Flächen oben heller, unten dunkler, heller Lichtrand oben, farbiges Leuchten außen */
  .ober-nebula{--licht:inset 0 1px 0 rgba(255,255,255,.14);--licht-stark:inset 0 1.5px 0 rgba(255,255,255,.38);}
  .ober-nebula .tabs{background:linear-gradient(180deg,color-mix(in srgb,var(--karte) 70%,#fff 6%),color-mix(in srgb,var(--karte) 45%,transparent));box-shadow:var(--licht),0 0 14px color-mix(in srgb,var(--haupt) 12%,transparent);}
  .ober-nebula .tab.aktiv{background:linear-gradient(180deg,#fff,var(--tab-aktiv-flaeche));box-shadow:0 0 16px color-mix(in srgb,var(--tab-aktiv-flaeche) 45%,transparent);}
  .ober-nebula .slot-kopf.gruen .slot-kopf-kachel{background:linear-gradient(180deg,color-mix(in srgb,var(--haupt) 18%,var(--karte)),color-mix(in srgb,var(--karte) 70%,var(--hintergrund)));
    box-shadow:var(--licht),0 0 22px color-mix(in srgb,var(--haupt) 50%,transparent),inset 0 0 18px color-mix(in srgb,var(--haupt) 14%,transparent);}
  .ober-nebula .schalter-zeile[data-schalter-zeile] .quiz-zeile-knopf{background:linear-gradient(160deg,color-mix(in srgb,var(--kf) 24%,var(--karte)),color-mix(in srgb,var(--kf) 6%,var(--karte)));
    border-color:color-mix(in srgb,var(--kf) 55%,transparent);box-shadow:var(--licht),0 0 10px color-mix(in srgb,var(--kf) 18%,transparent);}
  .ober-nebula .schalter-zeile[data-schalter-zeile] .quiz-zeile-knopf.an{background:linear-gradient(160deg,color-mix(in srgb,var(--kf) 85%,#fff 6%),color-mix(in srgb,var(--kf) 42%,var(--karte)) 80%);
    border-color:color-mix(in srgb,var(--kf) 80%,#fff);box-shadow:var(--licht-stark),0 0 26px color-mix(in srgb,var(--kf) 58%,transparent);}
  .ober-nebula .quiz-zeile:not(.schalter-zeile) .quiz-zeile-knopf{--kf:var(--haupt);}
  .ober-nebula .quiz-zeile .quiz-zeile-knopf[data-langzeit]{--kf:var(--langzeit);}
  .ober-nebula .quiz-zeile:not(.schalter-zeile) .quiz-zeile-knopf:not(.offen):not(.bestaetigen-knopf):not(.leuchten),
  .ober-nebula .quiz-zeile-knopf[data-langzeit]:not(.an),.ober-nebula .quiz-zeile-knopf[data-langzeit].an{background:linear-gradient(180deg,color-mix(in srgb,var(--kf) 22%,var(--karte)),color-mix(in srgb,var(--kf) 6%,var(--karte))) !important;
    border-color:color-mix(in srgb,var(--kf) 60%,var(--rahmen)) !important;box-shadow:var(--licht),0 0 14px color-mix(in srgb,var(--kf) 28%,transparent) !important;}
  .ober-nebula .quiz-zeile-knopf.offen,.ober-nebula .quiz-zeile-knopf.bestaetigen-knopf{background:linear-gradient(180deg,color-mix(in srgb,var(--bestaetigen) 75%,#fff),var(--bestaetigen) 60%);box-shadow:var(--licht-stark),0 0 18px color-mix(in srgb,var(--bestaetigen) 50%,transparent);}
  .ober-nebula .start-knopf:not(.leer){box-shadow:var(--licht-stark),0 0 30px color-mix(in srgb,var(--bestaetigen) 60%,transparent),0 0 70px color-mix(in srgb,var(--bestaetigen) 25%,transparent);}
  .ober-nebula .start-balken{border:1px solid color-mix(in srgb,var(--haupt) 30%,var(--rahmen));height:10px;}
  /* Knöpfe allgemein: Hauptknopf mit Verlauf und Leuchten, Rahmenknopf mit leichtem Leuchten, gewählte Optionen leuchten */
  .ober-nebula .btn-primary:not(.start-knopf){background:linear-gradient(180deg,color-mix(in srgb,var(--haupt) 75%,#fff),var(--haupt) 60%);box-shadow:var(--licht-stark),0 0 16px color-mix(in srgb,var(--haupt) 45%,transparent);}
  .ober-nebula .btn-ghost{background:linear-gradient(180deg,color-mix(in srgb,var(--haupt) 10%,var(--karte)),color-mix(in srgb,var(--karte) 60%,transparent));box-shadow:var(--licht),0 0 10px color-mix(in srgb,var(--haupt) 18%,transparent);}
  .ober-nebula .typ-btn.aktiv,.ober-nebula .toggle-opt.aktiv:not(.slot-kopf-name):not(.slot-kopf-anzahl){box-shadow:var(--licht-stark),0 0 14px color-mix(in srgb,var(--haupt) 45%,transparent);}
  .ober-nebula .karte,.ober-nebula .einst-kopf{background:linear-gradient(180deg,color-mix(in srgb,var(--karte) 88%,#fff 4%),color-mix(in srgb,var(--karte) 70%,transparent));box-shadow:var(--licht);}
  /* Hintergrund: Wellen kräftiger, mit Leuchtsaum */
  @keyframes welleLaufOben{from{-webkit-mask-position:0 0,0 0;mask-position:0 0,0 0;}to{-webkit-mask-position:-150vw 0,190vw 0;mask-position:-150vw 0,190vw 0;}}
  @keyframes welleLaufUnten{from{-webkit-mask-position:0 0,0 0;mask-position:0 0,0 0;}to{-webkit-mask-position:140vw 0,-170vw 0;mask-position:140vw 0,-170vw 0;}}
  @keyframes welleAtmen{from{transform:scaleY(.9);}to{transform:scaleY(1.1);}}
  @media (prefers-reduced-motion: reduce){body.ober-nebula::before,body.ober-nebula::after{animation:none;}}
  @media (max-width:380px){.ober-nebula .quiz-zeile:not(.schalter-zeile) .quiz-zeile-knopf::after{display:none;}.ober-nebula .quiz-zeile:not(.schalter-zeile) .quiz-zeile-knopf:not(.zweizeilig){padding-left:7px;padding-right:5px;gap:4px;}
    .ober-nebula .start-knopf b{font-size:1rem;}.ober-nebula .start-knopf > svg.nsym{width:46px;height:46px;padding:12px 11px 12px 13px;}}
  /* 483: Kopf und Filter in EINEM Kasten (Entwurf „C2 klein, Filter etwas schmaler“): Kopf als eigenes Feld oben, darunter die Filter klein und
     eingerückt. Beim Scrollen gleiten die Filter unter den Kopf (der obere Teil klebt), der Kasten schrumpft mit; ganz darunter schließt er unten. */
  .ober-nebula{--kasten:color-mix(in srgb,var(--karte) 55%,var(--hintergrund));}
  .ober-nebula .sektion[data-quiz-ansicht]:has(> [data-schalter-zeile]) > .slot-kopf,.ober-nebula .sektion[data-quiz-ansicht="auswahl"]:has(> .slot-info) > .slot-kopf{padding:18px 24px 6px;}   /* 485: Kopf klein, 8px Abstand zum Kasten */
  .ober-nebula .sektion[data-quiz-ansicht]:has(> [data-schalter-zeile]) > .slot-kopf::before,.ober-nebula .sektion[data-quiz-ansicht="auswahl"]:has(> .slot-info) > .slot-kopf::before{content:"";position:absolute;top:0;bottom:0;left:calc(50% - 50vw);right:calc(50% - 50vw);z-index:-1;pointer-events:none;
    background:color-mix(in srgb,var(--hintergrund) 8%,transparent);-webkit-backdrop-filter:blur(16px);backdrop-filter:blur(16px);}
  .ober-nebula .sektion[data-quiz-ansicht]:has(> [data-schalter-zeile]) > .slot-kopf::after,.ober-nebula .sektion[data-quiz-ansicht="auswahl"]:has(> .slot-info) > .slot-kopf::after{content:"";position:absolute;top:10px;bottom:0;left:16px;right:16px;z-index:-1;pointer-events:none;
    background:var(--kasten);border:1.5px solid var(--rahmen);border-bottom-color:transparent;border-radius:22px 22px 0 0;transition:border-radius .18s,border-bottom-color .18s;}
  .ober-nebula .sektion[data-quiz-ansicht]:has(> [data-schalter-zeile]) > .slot-kopf[data-filter-eingefahren="ja"]::after,.ober-nebula .sektion[data-quiz-ansicht="auswahl"]:has(> .slot-info) > .slot-kopf[data-filter-eingefahren="ja"]::after{border-bottom-color:var(--rahmen);border-radius:22px;}
  .ober-nebula .sektion > .schalter-zeile[data-schalter-zeile]{padding:1px 33px 7px;margin-bottom:12px;gap:5px;}
  .ober-nebula .sektion > .schalter-zeile[data-schalter-zeile]::before{content:"";position:absolute;top:0;bottom:0;left:16px;right:16px;z-index:-1;pointer-events:none;
    background:var(--kasten);border:1.5px solid var(--rahmen);border-top:none;border-radius:0 0 22px 22px;}
  /* Filterfelder: Titel links oben, darunter Symbol links und Wert zentriert; Farbe je Abschnitt (--kf) an der Zelle, damit auch der Titel sie kennt */
  .ober-nebula .schalter-zeile[data-schalter-zeile] .quiz-zeile-zelle{--kf:var(--haupt);}
  .ober-nebula .schalter-zeile[data-schalter-zeile] .quiz-zeile-zelle:has(> [data-schalter="faellig"]){--kf:var(--langzeit);}
  .ober-nebula .schalter-zeile[data-schalter-zeile] .quiz-zeile-zelle:has(> [data-schalter="heute"]){--kf:var(--haupt-hell);}
  .ober-nebula .schalter-zeile[data-schalter-zeile] .quiz-zeile-label{top:5px;left:9px;right:6px;text-align:left;font-size:.66rem;font-weight:400;color:var(--text);}
  .ober-nebula .schalter-zeile[data-schalter-zeile] .quiz-zeile-zelle .quiz-zeile-knopf{--kf:inherit;height:48px;min-height:48px;display:grid;grid-template-columns:auto 1fr;align-items:center;justify-items:center;
    padding:16px 6px 2px 8px;border-radius:12px;border:1px solid color-mix(in srgb,var(--kf) 35%,transparent);background:color-mix(in srgb,var(--kf) 6%,transparent);box-shadow:none;
    color:var(--text-stark);font-size:1.02rem;font-weight:600;}
  .ober-nebula .schalter-zeile[data-schalter-zeile] .quiz-zeile-zelle .quiz-zeile-knopf svg.nsym{width:18px;height:18px;margin-top:0;color:var(--kf);}
  .ober-nebula .schalter-zeile .schalter-wert{white-space:nowrap;min-width:0;overflow:hidden;text-overflow:ellipsis;max-width:100%;}
  .ober-nebula .schalter-zeile .schalter-wert small{font-size:.62em;font-weight:600;opacity:.75;}
  .ober-nebula .schalter-zeile .schalter-wert .zeile1{display:block;line-height:1.05;text-align:center;}
  .ober-nebula .schalter-zeile .schalter-wert .zeile2{display:block;font-size:.52rem;font-weight:500;line-height:1.2;opacity:.85;overflow:hidden;text-overflow:ellipsis;}
  /* an: heller mit Verlauf, Lichtkante und leichtem Leuchten (schwächer als der Kopf) */
  .ober-nebula .schalter-zeile[data-schalter-zeile] .quiz-zeile-zelle .quiz-zeile-knopf.an{background:linear-gradient(180deg,color-mix(in srgb,var(--kf) 46%,var(--flaeche)),color-mix(in srgb,var(--kf) 22%,var(--karte)));
    border-color:color-mix(in srgb,var(--kf) 70%,transparent);box-shadow:var(--licht),0 0 10px color-mix(in srgb,var(--kf) 30%,transparent);}
  .ober-nebula .schalter-zeile[data-schalter-zeile] .quiz-zeile-zelle .quiz-zeile-knopf.an svg.nsym{color:var(--text-stark);}
  .ober-nebula .schalter-zeile[data-schalter-zeile] .quiz-zeile-zelle:has(> .an) .quiz-zeile-label{color:var(--text-stark);}
  /* gesperrt (keine Vokabeln): flach, ohne Rand, Titel und Wert in der Farbe des Symbols */
  .ober-nebula .schalter-zeile[data-schalter-zeile] .quiz-zeile-zelle .quiz-zeile-knopf[data-gesperrt]{background:transparent;border-color:transparent;box-shadow:none;color:var(--kf);}
  .ober-nebula .schalter-zeile[data-schalter-zeile] .quiz-zeile-zelle .quiz-zeile-knopf[data-gesperrt] svg.nsym{color:var(--kf);}
  .ober-nebula .schalter-zeile[data-schalter-zeile] .quiz-zeile-zelle:has(> [data-gesperrt]) .quiz-zeile-label{color:var(--kf);}
  /* aufgeklappt („Bestätigen“ der Teile von „Zu lernen“) */
  .ober-nebula .schalter-zeile[data-schalter-zeile] .quiz-zeile-zelle .quiz-zeile-knopf.offen{display:flex;justify-content:center;padding:14px 6px 2px;font-size:var(--schrift-klein);color:var(--auf-bestaetigen);
    border-color:var(--bestaetigen);background:linear-gradient(180deg,color-mix(in srgb,var(--bestaetigen) 75%,#fff),var(--bestaetigen) 60%);box-shadow:var(--licht-stark),0 0 12px color-mix(in srgb,var(--bestaetigen) 40%,transparent);}
  .ober-nebula .schalter-zeile[data-schalter-zeile] .quiz-zeile-zelle:has(> .offen) .quiz-zeile-label{color:var(--auf-bestaetigen);}
  /* 483a: Langzeit – aus flach, an mit Schattierung; nicht möglich: Beschriftung und Wert in der Symbolfarbe */
  .ober-nebula .quiz-zeile:not(.schalter-zeile) .quiz-zeile-knopf[data-langzeit]:not(.an):not(.offen):not(.bestaetigen-knopf):not(.leuchten){background:color-mix(in srgb,var(--kf) 6%,transparent) !important;
    border-color:color-mix(in srgb,var(--kf) 35%,transparent) !important;box-shadow:none !important;}
  .ober-nebula .quiz-zeile:not(.schalter-zeile) .quiz-zeile-knopf[data-langzeit][data-gesperrt]:not(.offen):not(.bestaetigen-knopf):not(.leuchten){background:transparent !important;color:var(--langzeit) !important;}
  .ober-nebula .quiz-zeile .quiz-zeile-zelle:has(> [data-langzeit][data-gesperrt]) .quiz-zeile-label{color:var(--langzeit);}
  @media (prefers-reduced-motion: reduce){.ober-nebula .slot-kopf::after{transition:none;}}
  /* 485: Kopf als Knopf, der nur die BREITE wechselt – Einstellungen schmal im Kasten, Auswahl (Listen/Quiz/Sammlungen) breit über den Kasten hinaus;
     nur der Hintergrund (Rahmen, Fläche, Leuchten) wächst, der Inhalt steht still; Wechsel mit leichtem Nachfedern */
  .ober-nebula .sektion[data-quiz-ansicht] > .slot-kopf.gruen .slot-kopf-kachel{position:relative;isolation:isolate;border-color:transparent;background:none;box-shadow:none;}
  .ober-nebula .sektion[data-quiz-ansicht] > .slot-kopf.gruen .slot-kopf-kachel::before{content:"";position:absolute;top:-1.5px;bottom:-1.5px;left:-1.5px;right:-1.5px;z-index:-1;pointer-events:none;
    border:1.5px solid var(--haupt);border-radius:calc(var(--ecke) + 4px);background:linear-gradient(180deg,color-mix(in srgb,var(--haupt) 18%,var(--karte)),color-mix(in srgb,var(--karte) 70%,var(--hintergrund)));
    box-shadow:var(--licht),0 0 22px color-mix(in srgb,var(--haupt) 50%,transparent),inset 0 0 18px color-mix(in srgb,var(--haupt) 14%,transparent);
    /* 485: erst kurz in die Gegenrichtung (klein → erst kleiner, groß → erst größer, ~2px), dann weich auf die neue Größe, ohne Nachfedern;
       497: groß → klein 0,15 s (diese Regel), klein → groß 0,225 s (Regel data-kopf-breit="ja") */
    transition:left .15s cubic-bezier(.5,-.45,.35,1),right .15s cubic-bezier(.5,-.45,.35,1);
    transition-timing-function:linear(0, -0.009, -0.032, -0.067, -0.104, -0.136, -0.156, -0.159, -0.148, -0.123, -0.086, -0.038, 0.019, 0.083, 0.154, 0.23, 0.309, 0.391, 0.472, 0.553, 0.631, 0.706, 0.775, 0.838, 0.892, 0.937, 0.971, 0.993, 1);}
  .ober-nebula .sektion[data-kopf-breit="ja"] > .slot-kopf.gruen .slot-kopf-kachel::before{left:-14.5px;right:-14.5px;transition-duration:.225s;}   /* Breite folgt dem Ziel (kopfZiel) – die Ansicht wechselt erst danach (KOPF_WECHSEL_MS) */
  .ober-nebula .sektion[data-quiz-ansicht] > .slot-kopf.gruen .slot-kopf-kachel:has(.leuchten)::before{box-shadow:var(--licht),0 0 22px color-mix(in srgb,var(--haupt) 50%,transparent),inset 0 0 18px color-mix(in srgb,var(--haupt) 14%,transparent),inset 0 0 0 400px color-mix(in srgb,var(--bestaetigen) 40%,transparent),0 0 30px 4px color-mix(in srgb,var(--bestaetigen) 80%,transparent);}
  html body.ober-nebula .slot-kopf.gruen .slot-kopf-name:is(.leuchten,.verblassen){box-shadow:none !important;}
  .ober-nebula .sektion[data-quiz-ansicht] > .slot-kopf.gruen .slot-kopf-kachel:has(.verblassen)::before,.ober-nebula .slot-kopf.gruen .slot-kopf-kachel:has(.verblassen){transition:box-shadow ${AUSBLEND_MS}ms ease-out;}   /* 486: Leuchten des Kopfes läuft weich aus */
  /* Auswahl: Zeile „Quiz · Listen · Sammlungen“ (und die Info) als unterer Teil des Kastens */
  .ober-nebula .sektion[data-quiz-ansicht="auswahl"] > .slot-info{background:transparent;border-bottom:none;box-shadow:none;padding:4px 30px 9px 32px;isolation:isolate;}
  .ober-nebula .sektion[data-quiz-ansicht="auswahl"] > .slot-info[style*="position: static"]{position:relative !important;}
  .ober-nebula .sektion[data-quiz-ansicht="auswahl"] > .slot-info::before{content:"";position:absolute;top:0;bottom:0;left:16px;right:16px;z-index:-1;pointer-events:none;
    background:var(--kasten);border:1.5px solid var(--rahmen);border-top:none;border-radius:0 0 22px 22px;}
  .ober-nebula .sektion[data-quiz-ansicht="auswahl"] > .slot-info .info-umschalter{display:inline-flex;}
  .ober-nebula .sektion[data-quiz-ansicht="auswahl"] > .slot-info .slot-info-pfeil{width:auto;height:auto;padding:6px 2px 6px 10px;border:none;background:none;color:var(--haupt);}
  .ober-nebula .sektion[data-quiz-ansicht="auswahl"] > .slot-info .slot-info-pfeil svg.nsym{width:12px;height:12px;}
  /* 582: Kasten mit Lasche – zu ragt der Kasten unten nur so weit unter den Kopf wie oben; rechts unten hängt die Lasche mit ▾
     (zu: Info aufklappen; offen: Vokabeln einblenden). Mit eingeblendeten Vokabeln schließt der Kasten ohne Lasche. */
.ober-nebula .sektion[data-quiz-ansicht="auswahl"] > .slot-info.mit-lasche{padding-bottom:0;}
  .ober-nebula .sektion[data-quiz-ansicht="auswahl"] > .slot-info.mit-lasche::before{bottom:24px;border-radius:0 0 0 22px;}
  .ober-nebula .sektion[data-quiz-ansicht="auswahl"]:has(> .slot-info:is([data-slot-info-zu],.ohne-inhalt)) > .slot-kopf{padding-bottom:8px;}   /* zu: unten so viel Rand wie oben */
  .ober-nebula .sektion[data-quiz-ansicht="auswahl"]:has(> .slot-info[data-slot-info-zu]) > .slot-kopf::after{border-bottom-color:var(--rahmen);border-radius:22px 22px 0 22px;}
  .ober-nebula .sektion[data-quiz-ansicht="auswahl"]:has(> .slot-info.ohne-inhalt) > .slot-kopf::after{border-bottom-color:var(--rahmen);border-radius:22px;}
  .ober-nebula .sektion[data-quiz-ansicht="auswahl"] > .slot-info:is([data-slot-info-zu],.ohne-inhalt){padding-top:0;z-index:10;}
  .ober-nebula .sektion[data-quiz-ansicht="auswahl"] > .slot-info:is([data-slot-info-zu],.ohne-inhalt)::before{display:none;}
  .ober-nebula .sektion[data-quiz-ansicht="auswahl"] > .slot-info .info-klapp-zeile.als-lasche{margin-top:6px;}
  .ober-nebula .sektion[data-quiz-ansicht="auswahl"] > .slot-info .slot-info-pfeil.info-lasche{height:25.5px;margin:-1.5px -14px 0 0;padding:0 16px;box-sizing:border-box;
    background:var(--kasten);border:1.5px solid var(--rahmen);border-top:none;border-radius:0 0 12px 12px;}
  .ober-nebula .sektion[data-quiz-ansicht="auswahl"] > .slot-info.ohne-inhalt{padding:0;height:0;}
  .ober-nebula .sektion[data-quiz-ansicht="auswahl"] > .slot-info .info-kopfzeile{min-height:26px;}
  @media (prefers-reduced-motion: reduce){.ober-nebula .slot-kopf-kachel::before{transition:none;}}
  /* 488: Lernen-Knopf in Nebula – rund mit Verlauf, Lichtrand und Leuchten in der Hauptfarbe */
  .ober-nebula .lernen-knopf{width:58px;height:58px;background:linear-gradient(180deg,color-mix(in srgb,var(--haupt) 24%,var(--karte)),color-mix(in srgb,var(--karte) 70%,var(--hintergrund)));
    box-shadow:var(--licht),0 0 18px color-mix(in srgb,var(--haupt) 45%,transparent);}
  .ober-nebula .plan-los-zeile .lernen-knopf{width:64px;height:64px;}
  .ober-nebula .lernen-knopf.mit-text svg.nsym{width:22px;height:22px;}
  .ober-nebula .lernen-knopf svg.nsym{width:26px;height:26px;}
  /* neben dem Lernen-Knopf: Starttext darf umbrechen (nichts abschneiden), etwas kleiner – vorläufig, der Start wird noch neu gestaltet */
  .ober-nebula .lernen-knopf ~ .start-knopf{column-gap:10px;padding-left:10px;}
  .ober-nebula .lernen-knopf ~ .start-knopf b{white-space:normal;font-size:1rem;line-height:1.2;}
  .ober-nebula .lernen-knopf ~ .start-knopf > svg.nsym{width:46px;height:46px;padding:12px 11px 12px 13px;}
`;
