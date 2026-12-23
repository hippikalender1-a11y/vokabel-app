import { ORDNER_KNOPF, ORDNER_TIEFE_MAX, ordnerUnter, RASTER_FREI_ZEILEN, RASTER_MAX_SPALTEN, ansichtVon, anzeigeReihe, rueckendeInReihe, ebeneVon, ebenenSpalten, eintraegeImOrdner, ordneRaster, ordnerPfad, rasterGroesse, rueckendeIds, zahlDe } from "../raster.js";
import { Fragment } from "react";
import { BLITZ_MS, SK, TYPEN, lsGet, lsLesen } from "../speicher.js";
import { listenInhalt } from "../saetze.js";
import { GRUPPE, gruppe, inGruppe, schliesseInfo, zeigeInfo } from "../infoEreignisse.js";
import { GRUPPEN_NAMEN, heuteAnteil, istFaellig, lernRegeln, slotKonfigArt, slotSFAlle, tagesSperre , vokStand } from "../quiz.jsx";
import { sprachKuerzelFuer } from "../sprache.js";
import { istNebula } from "../farben.js";
import { datumKurz, datumName, eintragDatum, istSchulordner, istTest, relativTag, schulordnerVon, schulReihe, tagIso, testArtName, testName } from "../logik/schule.js";
import { SchulPlan } from "./SchulPlan.jsx";
import { mitSymbolen } from "../symbole.jsx";

// 276: Fortschrittsbalken der Kacheln – die fälligen (Übersetzung) liegen am Anfang der Füllung „hohl“: eine dünne Linie
// in der Farbe der Kachel (Maske schneidet sie aus Balken und Füllung heraus). n = Anzahl fällige, ges = alle Vokabeln.
function faelligZahl(voks, schwelle) { const jetzt = Date.now(); return voks.filter(v => !v.herausgenommen && vokStand(v.fortschritt, schwelle, jetzt).faellig).length; }   // 446: wie überall – nur mit Gelernt-Schwelle
// 491: Nebula – die fälligen zusätzlich als innerer lila Balken (.kachel-faellig, Maske dort aus); Klassisch: nur hohl
function kachelBalken(pct, n, ges) {
  const f = ges > 0 && n > 0 ? Math.min(pct, n / ges * 100) : 0;
  const maske = f > 0 ? `linear-gradient(to right, #000 1.5px, transparent 1.5px, transparent ${f}%, #000 ${f}%), linear-gradient(to bottom, #000 2px, transparent 2px, transparent calc(100% - 2px), #000 calc(100% - 2px))` : undefined;
  return (
    <span className={`kachel-balken${pct >= 100 ? " voll" : ""}`} data-kachel-faellig={n || undefined}
      style={maske ? { WebkitMaskImage: maske, maskImage: maske } : undefined}><span style={{width:`${pct}%`}}/>
      {f > 0 && <span className="kachel-faellig" style={{"--f": `${f}%`}}/>}</span>
  );
}

// 412: Listen-Kacheln wie die Quiz-Kacheln – Lernstand (Übersetzung) je Liste gepuffert (lsLesen liefert dasselbe Objekt, solange sich nichts ändert)
const lernPuffer = new WeakMap();
function listenPct(lernstandJeArt, liste, id, schwelle) {
  if (!liste?.vokabeln?.length) return 0;
  const alt = lernPuffer.get(liste);
  if (alt && alt.schwelle === schwelle) return alt.pct;
  const pct = lernstandJeArt(liste.vokabeln, id).uebersetzung.pct || 0;
  lernPuffer.set(liste, { schwelle, pct });
  return pct;
}
// 181/366: heute schon etwas abgefragt → mindestens ein schmaler Streifen (5 px), auch unter 1 %
const heuteStreifen = g => g > 0 ? { backgroundImage: `linear-gradient(to right, var(--heute-farbe) max(5px, ${g}%), transparent max(5px, ${g}%))` } : {};

// Phase 2 (Aufteilung): Zeichen-Funktionen aus App.jsx. app = die Namen der Komponente, die sie brauchen.

// Plätze des Listen-Rasters für die Listenauswahl in Quiz und Statistik: gleiche Spalten und Plätze
// wie im Listen-Tab (leere Plätze bleiben frei); mit Sprachfilter zusammengerückt
// 193: die geöffnete Ebene (Listen-Ordner) – Ordner kommen als { istOrdner } mit
// 256: Lesereihenfolge der gespeicherten Plätze (Zeile, dann Spalte) – für die lückenlose Anzeige
// 256/292: automatische Anordnung – spaltenweise (wie „Anordnen…“ und Von–Bis): Spalte für Spalte von oben nach unten
const autoPlatz = (i, n, spalten) => { const zeilen = Math.max(1, Math.ceil(n / spalten)); return `${i % zeilen}|${Math.floor(i / zeilen)}`; };

export function listenRasterPlaetze(app) {
  const { listenIndex, listenOrdner, listenOrdnerOffen, minSpalten, sichtbareListen, sprachFilter } = app;
    const daten = { ordner: listenOrdner, gespeichert: listenIndex };
    const ebene = ebeneVon(daten, listenOrdnerOffen);
    const sichtbarIds = new Set(sichtbareListen.map(l => l.id));
    const sichtbar = x => x.istOrdner ? (sprachFilter === "alle" || eintraegeImOrdner(daten, x.id).length === 0 || eintraegeImOrdner(daten, x.id).some(l => sichtbarIds.has(l.id))) : sichtbarIds.has(x.id);
    if (sprachFilter !== "alle") return { spalten: 1, plaetze: [...ebene].filter(sichtbar)
      .sort((a, b) => (a.platz?.z ?? 0) - (b.platz?.z ?? 0) || (a.platz?.s ?? 0) - (b.platz?.s ?? 0)).map(l => ({ key: l.id, l })) };
    const platzMap = new Map(ebene.filter(l => l.platz).map(l => [`${l.platz.z}|${l.platz.s}`, l]));
    const zeilen = ebene.reduce((m, l) => Math.max(m, (l.platz?.z ?? 0) + 1), 0);
    const anz = ebenenSpalten(ebene, false, minSpalten("liste", listenOrdnerOffen));   // 196/203
    const plaetze = [];
    for (let z = 0; z < zeilen; z++) for (let sp = 0; sp < anz; sp++) plaetze.push({ key: `${z}|${sp}`, l: platzMap.get(`${z}|${sp}`) || null });
    return { spalten: anz, plaetze };
  }

// 193: Listenauswahl (Quiz/Statistik) – Pfad über dem Raster (nur, wenn es Listen-Ordner gibt) und Ordner-Kacheln
export function listenAuswahlPfad(app) {
  const { listenOrdner, listenOrdnerOffen, setListenOrdnerOffen, tt } = app;
    if (!listenOrdner.length) return null;
    const pfad = ordnerPfad(listenOrdner, listenOrdnerOffen);
    // 197: Pfad-Teile als gelbe Knöpfe; 446: auch die aktuelle Ebene (antippen tut dort nichts)
    const knopf = {fontSize:"0.75rem", padding:"4px 10px", ...ORDNER_KNOPF, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap", minWidth:0};
    return (
      <div data-listen-auswahl-pfad style={{display:"flex", alignItems:"center", gap:6, flexWrap:"wrap", marginBottom:8}}>
        <button className="typ-btn" data-alle-listen-auswahl style={knopf}
          onClick={() => setListenOrdnerOffen(null)} {...tt("Alle Listen (oberste Ebene)")}>{pfad.length ? "← Alle Listen" : "Alle Listen"}</button>
        {pfad.map((o, i) => (<Fragment key={o.id}>
          <span aria-hidden="true" style={{fontSize:"0.72rem", color:"var(--text3)"}}>›</span>
          <button className="typ-btn" data-listen-auswahl-ordner={o.id} onClick={() => setListenOrdnerOffen(o.id)}
            style={{ ...knopf, maxWidth: i === pfad.length - 1 ? "100%" : "45%" }} {...tt(`Ordner „${o.name}“`)}>📁 {o.name}</button>
        </Fragment>))}
      </div>
    );
  }

export function auswahlOrdnerZelle(app, o, key, gewaehlt, kurz = false) {
  const { listenIndex, listenOrdner, setListenOrdnerOffen, tt, vokabelAnzahl } = app;
    const drin = eintraegeImOrdner({ ordner: listenOrdner, gespeichert: listenIndex }, o.id);
    const n = drin.filter(l => gewaehlt(l.id)).length;
    const vok = drin.reduce((m, l) => m + vokabelAnzahl(l.id), 0);   // 210
    return (
      <div key={key} className="quiz-setup-check ordner-kachel eckig" data-auswahl-lordner={o.id} style={{padding:"10px 16px"}}
        onClick={() => setListenOrdnerOffen(o.id)} {...tt(`Ordner „${o.name}“ öffnen`)}>
        <div style={{flex:1, minWidth:0}}>
          <div style={{fontWeight:600, fontSize:"0.9rem"}}>📁 {o.name}</div>
          <div style={{fontSize:"0.78rem", color:"var(--text2)", marginTop:2}} data-vok-anzahl={vok}>{zahlDe(drin.length)} {kurz ? "L." : `Liste${drin.length !== 1 ? "n" : ""}`} · {zahlDe(vok)} {kurz ? "V." : "Vokabeln"}{n ? ` · ${n} gewählt` : ""}</div>
        </div>
      </div>
    );
  }

// 387/414/417: Filter der Stufe „Heute“ – Vergessen · Gewusst · Gelernt (Text, keine Symbole) in der Zeile mit dem Knopf Quiz/Listen/Heute;
// antippen blendet die Gruppe aus/ein (eine bleibt immer an), lang drücken: nur diese / alle
const HF = { negativ: [GRUPPEN_NAMEN.negativ, "Vergessen (Score unter 0)"], arbeit: [GRUPPEN_NAMEN.arbeit, "Gewusst (Score 0 bis 2)"], gelernt: [GRUPPEN_NAMEN.gelernt, "Gelernt (ab Score 3)"] };
function heuteFilterKnoepfe(app) {
  const { heuteFilter, setHeuteFilter, HEUTE_GRUPPEN, heuteStand, sichtbareListen, tt } = app;
  const gruppen = { negativ: 0, arbeit: 0, gelernt: 0 };
  sichtbareListen.forEach(l => { const st = heuteStand(l.id); Object.keys(gruppen).forEach(g => { gruppen[g] += st.gruppen[g]; }); });
  const summe = HEUTE_GRUPPEN.reduce((m, g) => m + gruppen[g], 0);
  return HEUTE_GRUPPEN.map(g => { const an = heuteFilter.includes(g), [name, lang] = HF[g], n = gruppen[g];
    return (
      <button key={g} data-heute-filter-gruppe={g} data-an={an ? "an" : "aus"} data-auswahl-durchlass data-farbe={g} className={`filter-teil klein${an ? " an" : ""}`}   // 405: einheitlich – aus hell, an gefüllt
        onClick={() => { const neu = an ? heuteFilter.filter(x => x !== g) : HEUTE_GRUPPEN.filter(x => x === g || heuteFilter.includes(x)); if (neu.length) setHeuteFilter(neu); }}
        {...tt(`${lang}: ${n} von ${summe} heute abgefragten Vokabeln (nach ihrem schlechtesten heutigen Stand in Übersetzung, Diktat oder Akzenten) – antippen ${an ? "blendet sie aus" : "nimmt sie dazu"}; Zahlen und Laden gelten nur für die eingeschalteten Gruppen`,
          [{ label: `Nur ${name}`, fn: () => setHeuteFilter([g]) }, { label: "Alle Gruppen", fn: () => setHeuteFilter(HEUTE_GRUPPEN) }])}>
        <span data-heute-filter-name>{name}</span> <span data-heute-filter-zahl style={{fontWeight:500}}>{n}</span>
      </button>); });
}

// 193: Pfad über den Listen – „Alle Listen › 📁 A › 📁 B“ (gelb), lang drücken: neue Liste / neuer Ordner hier
// 575: Sammlungen – „Alles von heute“ und „🚩 Markiert“ in der Pfad-Zeile, wie die Pfad-Knöpfe (gewählt gelb gefüllt, sonst gelber Umriss)
function sammlungKnoepfe(app) {
  const { markiertKeys, ladeMarkiert, entferneMarkierungen, HEUTE_GRUPPEN, heuteStand, ladeHeute, vokabelgruppeGeaendert, slotZuTimerRef, auswahlTafelRef, blitzt, leuchte, listenWahl, setListenWahl, setSlotVorschau, sichtbareListen, tt, markiertMarke } = app;
    const heuteN = new Map(), heuteGruppen = { negativ: 0, arbeit: 0, gelernt: 0 };
    const heuteListen = sichtbareListen.map(l => ({ l, st: heuteStand(l.id) }))
      .filter(x => { Object.keys(heuteGruppen).forEach(g => { heuteGruppen[g] += x.st.gruppen[g]; }); return x.st.keys.length; })
      .map(x => { heuteN.set(x.l.id, x.st.keys.length); return x.l; });
    const markiertGeladen = !!markiertMarke;
      // 385: vorne „Alles von heute“ (alle Listen mit ihren heute abgefragten Vokabeln), dann die Listen
      const alleIds = heuteListen.map(l => l.id), alleN = alleIds.reduce((m, id) => m + heuteN.get(id), 0);
      const alleGewaehlt = (alleIds.length > 1 && listenWahl?.length === alleIds.length && alleIds.every(id => listenWahl.includes(id))) || (!listenWahl?.length && !!app.heuteMarke && !markiertGeladen);
      const heuteSumme = HEUTE_GRUPPEN.reduce((m, g) => m + heuteGruppen[g], 0);   // 414: die Filter stehen in der Zeile mit dem Knopf (heuteFilterKnoepfe)
      // 447: „Alles von heute“ und „🚩 Markiert“ als runde Filter-Knöpfe in einer eigenen Zeile über den Listen (Anzahl im Knopf)
      const heuteKnopf = (
        <button key="_heute_alle" className={`typ-btn sammlung-knopf${alleGewaehlt ? " an" : ""}${blitzt("lw:_heute_alle")}`} data-heute-alle={alleN} data-auswahl-durchlass
          style={{cursor: alleN ? "pointer" : "default", opacity: alleN ? 1 : 0.55}} data-sammlung="heute"
          onClick={() => { if (!alleN) return;
            if (vokabelgruppeGeaendert) { auswahlTafelRef.current = "liste"; setSlotVorschau(null); setListenWahl(alleIds); }
            else { ladeHeute(alleIds); auswahlTafelRef.current = "liste"; setListenWahl(alleIds); clearTimeout(slotZuTimerRef.current); setTimeout(() => clearTimeout(slotZuTimerRef.current), 0); }
            leuchte("lw:_heute_alle"); }}
          {...tt(alleN ? `Alles von heute: ${alleN} Vokabel${alleN !== 1 ? "n" : ""} aus ${alleIds.length} Liste${alleIds.length !== 1 ? "n" : ""} – antippen lädt sie` : heuteSumme ? "Keine heute abgefragte Vokabel in den eingeschalteten Gruppen" : "Heute wurde noch nichts abgefragt")}>
          📅 Alles von heute <b data-heute-zahl>{alleN}</b>
        </button>);
      // 403: „🚩 Markiert“ – alle im Quiz markierten Vokabeln (aller sichtbaren Listen, unabhängig von heute und vom Filter)
      const markN = new Map(sichtbareListen.map(l => [l.id, markiertKeys(l.id).length]).filter(([, n]) => n));
      const markIds = [...markN.keys()], markSumme = [...markN.values()].reduce((m, n) => m + n, 0);
      const markKnopf = (
        <button key="_markiert" className={`typ-btn sammlung-knopf${markiertGeladen ? " an" : ""}${blitzt("lw:_markiert")}`} data-markiert-kachel={markSumme} data-auswahl-durchlass
          style={{cursor: markSumme ? "pointer" : "default", opacity: markSumme ? 1 : 0.55}} data-sammlung="markiert"
          onClick={() => { if (!markSumme) return;
            ladeMarkiert(markIds); clearTimeout(slotZuTimerRef.current); setTimeout(() => clearTimeout(slotZuTimerRef.current), 0);
            leuchte("lw:_markiert"); }}
          {...tt(markSumme ? `Markiert: ${markSumme} Vokabel${markSumme !== 1 ? "n" : ""} aus ${markIds.length} Liste${markIds.length !== 1 ? "n" : ""} – antippen lädt sie (alle, auch gelernte und heute schon abgefragte). Markieren: im Quiz das Fähnchen 🚩 auf der Karte antippen, noch einmal antippen hebt es auf`
              : "Markiert: noch keine Vokabel markiert – im Quiz das Fähnchen 🚩 auf der Karte antippen",
            markSumme ? [{ label: "🚩 Alle Markierungen aufheben", gefahr: true, fn: () => entferneMarkierungen(markIds) }] : null)}>
          🚩 Markiert <b data-markiert-zahl>{markSumme}</b>
        </button>);
    return [heuteKnopf, markKnopf];
}
export function listenNavi(app) {
  const { auswahlHeute, tt, slotEbenenMenue, listenEbenenMenue, headerH, listenKopfH, listenOrdner, listenOrdnerOffen, listenSortModus, listenWahl, minSpalten, pfadTeile, quizListenUmschalter, resetImport, setAnordnen, setAnsicht, setInGruppe, setListeVorschau, setListenAuswahl, setListenOrdnerOffen, setListenSortModus, setListenWahl, setSpaltenWahl, setTab, slotH, slotInfoH } = app;
    const neuerOrdner = eltern => ordnerPfad(listenOrdner, eltern).length < ORDNER_TIEFE_MAX
      ? [{ label: "📁 Neuer Ordner", fn: () => setInGruppe({ art: "liste", ids: [], name: "", eltern }) }] : [];
    const neueListe = eltern => ({ label: "＋ Neue Liste", fn: () => { setListenOrdnerOffen(eltern); resetImport(); setTab("listen"); setAnsicht("import"); } });
    const geheZu = id => { setListenOrdnerOffen(id); setListenSortModus(false); setListenAuswahl([]); setListeVorschau(null); setListenWahl(null); };
    const anordnenL = ordnerId => ({ label: "⇅ Anordnen…", fn: () => setAnordnen({ art: "liste", ordner: ordnerId }) });   // 208
    const spaltenL = ordnerId => ({ label: `▥ Spalten (${minSpalten("liste", ordnerId)})`, fn: () => setSpaltenWahl({ art: "liste", ordner: ordnerId }) });   // 203/225
    return (
      <div data-ordner-navi="liste" style={{display:"flex", alignItems:"center", gap:8, marginBottom:8, minHeight:30, position:"sticky", top: headerH + slotH + slotInfoH, zIndex: 7, background:"var(--hintergrund)", padding:"6px 0"}}>
        {auswahlHeute ? <span data-heute-knoepfe data-ordner-pfad style={{flex:1, minWidth:0, display:"flex", alignItems:"center", gap:6, flexWrap:"wrap", rowGap:4}}>{sammlungKnoepfe(app)}</span>   /* 575: Sammlungen im Pfad-Stil (vorher 385/414 die Filter) */
        : pfadTeile({ alleText: "Alle Listen", alleAttr: "data-alle-listen", pfad: ordnerPfad(listenOrdner, listenOrdnerOffen), geheZu,
          alleTt: listenOrdnerOffen ? "Zurück zu allen Listen – Listen hierher ziehen legt sie auf die oberste Ebene; lang drücken: neue Liste, neuer Ordner"
            : "Alle Listen – lang drücken: neue Liste, neuer Ordner",
          alleAktionen: listenEbenenMenue(null, { voll: !listenOrdnerOffen }), ordnerAktionen: o => listenEbenenMenue(o.id, { voll: o.id === listenOrdnerOffen }), einheit: "Listen" })}   {/* 248 */}
      </div>
    );
  }

// 274/277–283, 288: Auswahl-Tafel im Quiz-Tab – oben das Schalter-Raster (wie die Schalter im Quiz-Tab: Vokabeln breit,
// darunter Negative · Gelernt / Heute · Fällige); Multiquiz, Fällige wiederholen und Negative abfragen entfallen dort
// (der Kopf lädt die Auswahl); unten nur eine kleine Zeile (🎨 · Ablage › · Von–Bis). art: "slot" (ids = Quiz) | "liste" (ids = Listen)
// 305: die Filter der Auswahl (Neue · Negative · Gelernte · Heute · Fällige) stehen unter dem Kopf (koepfe.jsx) – hier nur die Teile
export function schalterRaster(app, art, ids) {
  const { schalterZaehlung, quizGrund, setQuizGrund, quizGelerntEinschliessen, setQuizGelerntEinschliessen, quizHeuteEinschliessen, setQuizHeuteEinschliessen, setQuizFaellig } = app;
  if (!ids.length) return null;
  const z = schalterZaehlung(ids, art);
  // 310: Stufen-Knöpfe (antippen schaltet weiter, Kreislauf): Auswahl → Bereits abgefragte → aus; Fällige → Gelernte → aus; Heute
  const keineF = z.eigeneF === 0, st = z.stufe === "faellig" && keineF ? "aus" : z.stufe;
  const gelernteN = z.gelernt + z.eigeneF;   // 456/457: wie im Quiz-Tab
  const faelligN = st === "gelernt" || (st === "aus" && keineF) ? gelernteN : st === "faellig" ? z.faelligDazu : z.eigeneF;   // 374: ohne fällige wie „Heute“ – Stufe „Fällige“ übersprungen
  return [
    { schalter: "grund", titel: "Zu lernen", stufe: quizGrund !== false ? "alle" : "aus",   // 400: an/aus; lang drücken: Teile
      n: z.zuLernen, an: quizGrund !== false && z.zuLernen > 0, aus: z.auswahlAlle === 0,   // 378: bei 0 inaktiv dargestellt
      fn: () => setQuizGrund(g => g === false),
      naechste: quizGrund !== false ? "aus" : "ein" },
    { schalter: "faellig", titel: st === "gelernt" ? "Gelernte" : st === "aus" ? "Fäll./Gel." : "Fällige", stufe: st, plus: true,   // 418: ohne Zeichen   // 440: aus = „Fäll./Gel.“
      n: faelligN, anzeige: st === "aus" ? `${z.eigeneF}/${gelernteN}` : null, an: st !== "aus" && faelligN > 0,   // 459 aus: !z.faelligMoeglich || faelligN === 0,   /* 456: bei 0 immer deaktiviert */
      fn: () => { setQuizFaellig(f => ({ ...f, an: st === "aus" && !keineF })); setQuizGelerntEinschliessen(st === "faellig" || (st === "aus" && keineF)); },
      naechste: st === "faellig" ? "alle gelernten" : st === "gelernt" ? "aus" : keineF ? "alle gelernten" : "die fälligen" },
    { schalter: "heute", titel: "Heute", stufe: quizHeuteEinschliessen ? "an" : "aus", plus: true, n: z.heute, an: quizHeuteEinschliessen, aus: !tagesSperre() || z.heute === 0,
      fn: () => setQuizHeuteEinschliessen(v => !v), naechste: quizHeuteEinschliessen ? "aus" : "ein" },
  ].map(x => ({ ...x, raster: true, label: `${x.plus && x.an ? "+ " : ""}${x.zeichen || ""}${x.anzeige ?? x.n}` }));   // 334: „+“ auch bei 0
}

const QUIZ_ERSTELLEN = "＋ Quiz erstellen";   // 425
export function mitSchalterRaster(app, d, art, ids) {
  const { tab } = app;
  if (!d || tab !== "quiz" || !ids.length) return d;
  const LERNEN_ALT = /^(🧩 Multiquiz|🔁 |✗ Negative abfragen)/;
  const ohneLernen = akt => akt.map(a => a?.gruppe ? { ...a, gruppe: a.gruppe.filter(u => !LERNEN_ALT.test(u.label)) } : a)
    .filter(a => a && !LERNEN_ALT.test(a.label) && !(a.gruppe && !a.gruppe.length));
  // 281: einzelne Aktionen in die Ablage (vorne) – unten bleibt eine kleine Zeile; 288: bei Listen alle außer Von–Bis
  const AB = `${GRUPPE.ablage} ›`, istL = a => a.label === "📝 Vokabeln ändern";
  const nachAblage = a => !a.gruppe && !a.farbe && (art === "liste" ? a.label !== "↔ Von–Bis" && !a.label.startsWith("📂") && !a.label.startsWith("💾") && !a.label.startsWith("▦") && a.label !== QUIZ_ERSTELLEN : istL(a));   // Öffnen bleibt (wie beim Quiz-Ordner)
  const inAblage = akt => {
    const ausGruppen = art === "slot" ? akt.flatMap(a => a.gruppe && a.label !== AB ? a.gruppe.filter(istL) : []) : [];   // z. B. aus „Inhalt ›“
    const weg = [...akt.filter(nachAblage), ...ausGruppen];
    if (!weg.length) return akt;
    const ohne = akt.filter(a => !nachAblage(a)).map(a => a.gruppe && a.label !== AB ? { ...a, gruppe: a.gruppe.filter(u => !istL(u)) } : a).filter(a => !(a.gruppe && !a.gruppe.length));
    if (!ohne.some(a => a.gruppe && a.label === AB)) return [{ label: AB, gruppe: weg }, ...ohne];
    return ohne.map(a => a.gruppe && a.label === AB ? { ...a, gruppe: [...weg, ...a.gruppe] } : a);
  };
  // 323: „💾 Als Quiz speichern“ steht im Kopf; 324/397: Listen – Von–Bis · Ablage, „📂 Liste bearbeiten“ breit ganz unten
  const akt = inAblage(ohneLernen(d.aktionen));
  if (art !== "liste") return { ...d, aktionen: akt };
  // 409: „▦ In mehrere Quiz aufteilen“ breit und gefüllt direkt über „📂 Liste bearbeiten“
  // 425: „＋ Quiz erstellen“ (ein Quiz aus der Liste) breit darüber
  const rang = a => a.label.startsWith("📂") ? 9 : a.label.startsWith("▦") ? 8 : a.label === QUIZ_ERSTELLEN ? 7 : a.label === "↔ Von–Bis" ? 1 : a.label === AB ? 2 : 3;
  return { ...d, aktionen: [...akt].sort((x, y) => rang(x) - rang(y)).map(a => a.label.startsWith("📂") || a.label.startsWith("▦") || a.label === QUIZ_ERSTELLEN ? { ...a, haupt: true } : a) };
}

export function renderListenRaster(app) {
  const { FORTSCHRITT_FELD, quizArt, statistikArt, markiertKeys, ladeMarkiert, entferneMarkierungen, heuteFilter, setHeuteFilter, HEUTE_GRUPPEN, auswahlHeute, heuteStand, ladeHeute, vokabelgruppeGeaendert, slotZuTimerRef, faelligStandard, setQuizGrund, setQuizNegativ, setQuizHeuteEinschliessen, setQuizFaellig, tab, ladeSlotStatistik, statistikAktiverSlot, wahlListenIds, slotEbenenMenue, listenEbenenMenue, vonBis, merkeVerschieben, zugRand, aktiverSlot, angehoben, auswahlTafel, auswahlTafelDaten, auswahlTafelRef, blaettern, blitzt, einstellungen, gruppenZiel, lasso, lernstandJeArt, leuchte, listeVorschau, listenAuswahl, listenFlagge, listenIndex, listenMenue, listenOrdner, listenOrdnerOffen, listenSortModus, listenWahl, listenWahlMenue, loeseListenOrdnerAuf, setAuswahlLoeschen, minSpalten, neuListePlatzRef, oeffneListeDetail, plaetzeRef, resetImport, satzStand, setAnsicht, setBlaettern, setInGruppe, setListeVorschau, setListenAuswahl, setListenOrdnerOffen, setListenSortModus, setListenWahl, setOrdnerUmbenennen, setSlotVorschau, setTab, setVonBis, setzeListenPlaetze, sichtbareListen, slotDragId, slotDragZiel, slotGezogenRef, slotVorschau, slotZiehenRef, sprachFilter, tt, uebernimmListe, verschiebeListenInOrdner, verweilGeht, vokabelAnzahl, wahlUmschaltenRef } = app;
    const groesse = rasterGroesse(einstellungen, "listenRaster");
    // 193: die geöffnete Ebene (oberste oder ein Ordner) – Ordner-Kacheln und Listen
    const ordnerDaten = { ordner: listenOrdner, gespeichert: listenIndex };
    const offen = listenOrdnerOffen;
    const ebene = ebeneVon(ordnerDaten, offen);
    const sichtbarIds = new Set(sichtbareListen.map(l => l.id));
    const ordnerListen = id => eintraegeImOrdner(ordnerDaten, id);
    // 412: „Gelernte ausblenden“ gilt auch für die Listen (Ordner: alles darin gelernt); gewählte und geladene bleiben sichtbar
    const schwelleL = einstellungen.gelerntSchwelle ?? 0;
    const lernPctL = id => listenPct(lernstandJeArt, lsLesen(SK.liste(id)), id, schwelleL);
    const geladenG = tab === "statistik" ? statistikAktiverSlot : aktiverSlot;
    const gewaehltG = id => listenWahl?.includes(id) || (slotVorschau ? slotVorschau.typ === "listen" && slotVorschau.id === id : geladenG?.typ === "listen" && geladenG.id === id);
    const gelerntWeg = x => !!einstellungen.gelernteAusblenden && !(listenSortModus && !ansichtVon(einstellungen, listenOrdner, "liste", offen).lueckenlos)
      && (x.istOrdner ? (() => { const d = ordnerListen(x.id).filter(l => !l.istOrdner); return d.length > 0 && d.every(l => lernPctL(l.id) >= 100) && !d.some(l => gewaehltG(l.id)); })()
        : !gewaehltG(x.id) && lernPctL(x.id) >= 100);
    const sichtbarE = x => (x.istOrdner ? (sprachFilter === "alle" || ordnerListen(x.id).length === 0 || ordnerListen(x.id).some(l => sichtbarIds.has(l.id))) : sichtbarIds.has(x.id)) && !gelerntWeg(x);
    const heuteFeldL = FORTSCHRITT_FELD[tab === "statistik" ? statistikArt : quizArt] || "fortschritt";
    const hoch = offen ? listenOrdner.find(o => o.id === offen)?.ordner || null : null;
    const ordnerHierGeht = ordnerPfad(listenOrdner, offen).length < ORDNER_TIEFE_MAX;
    // 385: Stufe „Heute“ – nur Listen mit heute abgefragten Vokabeln, ohne Ordner, die zuletzt geübte zuerst
    const heuteN = new Map(), heuteGruppen = { negativ: 0, arbeit: 0, gelernt: 0 };   // 387: Anzahl je Filter-Gruppe (alle Listen)
    const heuteListen = auswahlHeute ? sichtbareListen.map(l => ({ l, st: heuteStand(l.id) }))
      .filter(x => { Object.keys(heuteGruppen).forEach(g => { heuteGruppen[g] += x.st.gruppen[g]; }); return x.st.keys.length; })
      .sort((a, b) => b.st.zuletzt.localeCompare(a.st.zuletzt)).map(x => { heuteN.set(x.l.id, x.st.keys.length); return x.l; }) : null;
    plaetzeRef.current.liste = heuteListen ? heuteListen.map((l, i) => ({ id: l.id, z: i, s: 0 }))
      : ebene.filter(x => !x.istOrdner && sichtbarE(x)).map((l, i) => ({ id: l.id, z: l.platz?.z ?? i, s: l.platz?.s ?? 0 }));
    const gefiltert = sprachFilter !== "alle";
    const sortModus = listenSortModus && !gefiltert && !auswahlHeute;
    const minS = minSpalten("liste", offen);   // 203
    const ansL = ansichtVon(einstellungen, listenOrdner, "liste", offen);   // 359: Anordnung je Ebene
    // 291: automatische Anordnung – genau die gewählte Spaltenzahl (gespeicherte Plätze weiter rechts zählen nicht)
    const heuteSp = auswahlHeute ? Math.max(1, ansichtVon(einstellungen, listenOrdner, "liste", null).lueckenlos ? minSpalten("liste", null) || 1
      : ebenenSpalten(ebeneVon(ordnerDaten, null), false, minSpalten("liste", null))) : 0;   // 393: lückenlos genau die gewählte   // 385: wie die oberste Ebene
    const anzSpalten = heuteSp ? heuteSp : gefiltert ? 1 : ansL.lueckenlos ? Math.max(1, minS || 1) : ebenenSpalten(ebene, sortModus && zugRand !== false, minS);   // 392: lückenlos auch beim Verschieben   // 196; 231: beim Finger-Zug erst am Rand
    // Kachel-Aufbau nur nach den belegten Spalten: die freie Spalte beim Verschieben darf ihn nicht ändern
    // (sonst baut React den Inhalt unter dem Finger neu auf und das Ziehen verliert den Finger)
    const eng = (heuteSp || (gefiltert ? 1 : ansL.lueckenlos ? Math.max(1, minS || 1) : ebenenSpalten(ebene, false, minS))) > 1;
    const tippeImRaster = (l, platz) => {
      if (slotGezogenRef.current) { slotGezogenRef.current = false; return; }
      if (l) { setListenAuswahl(a => a.includes(l.id) ? a.filter(x => x !== l.id) : [...a, l.id]); return; }
      if (listenAuswahl.length) { merkeVerschieben(); setzeListenPlaetze(listenAuswahl, platz); }   // 239
    };
    // 225/375: Listen im Quiz-Tab – antippen wählt nur diese Liste aus, der Kopf „… laden“ fragt sie ab
    const oeffne = l => {
      if (vonBis?.art === "liste") { wahlUmschaltenRef.current("liste", l.id); return; }   // 243: Von–Bis – antippen wählt das Ende
      // 375: antippen wählt nur diese Liste aus (die Mehrfachauswahl beginnt bzw. beginnt neu); übernehmen über den Kopf
      auswahlTafelRef.current = "liste"; setSlotVorschau(null); setListenWahl([l.id]);
      if (vokabelgruppeGeaendert) { setQuizGrund(true); setQuizNegativ(true); setQuizHeuteEinschliessen(!!auswahlHeute); setQuizFaellig(auswahlHeute ? { ...faelligStandard(), modus: "quiz" } : faelligStandard()); }   // geänderte, ungespeicherte Vokabelauswahl: nur auswählen (der Kopf lädt)
      else if (auswahlHeute) {   // 385: nur die heute abgefragten Vokabeln laden, die Auswahl bleibt offen
        ladeHeute([l.id]); auswahlTafelRef.current = "liste"; setListenWahl([l.id]);
        clearTimeout(slotZuTimerRef.current); setTimeout(() => clearTimeout(slotZuTimerRef.current), 0);
      }
      else { if (tab === "statistik") ladeSlotStatistik("listen", l.id); else uebernimmListe(l.id); clearTimeout(slotZuTimerRef.current); }   // 384: sofort laden, die Auswahl bleibt offen
      leuchte(`lw:${l.id}`);
    };
    const geladenL = tab === "statistik" ? statistikAktiverSlot : aktiverSlot;
    const gewaehltL = l => slotVorschau ? slotVorschau.typ === "listen" && slotVorschau.id === l.id : geladenL?.typ === "listen" && geladenL.id === l.id;
    const menue = l => listenMenue(l);
    // Auswahl-Modus: Aktionen für die Auswahl (Lang-Druck auf eine nicht gewählte Liste nimmt sie dazu)
    const wahlMit = l => listenWahl.includes(l.id) ? listenWahl : [...listenWahl, l.id];
    const wahlMenue = listenWahlMenue;
    const wahlNamen = ids => ids.map(id => { const o = listenOrdner.find(x => x.id === id); return o ? `📁 ${o.name}` : listenIndex.find(x => x.id === id)?.name; }).filter(Boolean).join(", ");
    // Menü eines Listen-Ordners (Auswahl-Tafel bzw. Rechtsklick)
    const lordnerMenue = o => {
      const drin = ordnerListen(o.id), unter = listenOrdner.filter(u => u.ordner === o.id).length;
      return [   // 235: direkt Öffnen; Ablage gruppiert
        { label: "📂 Öffnen", fn: () => { setListenOrdnerOffen(o.id); setListeVorschau(null); } },
        ...gruppe(GRUPPE.ablage, [
          { label: "✎ Umbenennen", fn: () => setOrdnerUmbenennen({ art: "liste", id: o.id, name: o.name }) },
          !gefiltert && { label: "⇄ Verschieben", fn: () => { setListenWahl(null); setListenSortModus(true); setListenAuswahl([o.id]); } },
          { label: "📁 In Ordner…", fn: () => setInGruppe({ art: "liste", ids: [o.id], name: "" }) },
          offen && { label: "↑ Aus dem Ordner", fn: () => verschiebeListenInOrdner([o.id], hoch) },
          ordnerPfad(listenOrdner, o.id).length < ORDNER_TIEFE_MAX && { label: "📁 Neuer Ordner darin", fn: () => setInGruppe({ art: "liste", ids: [], name: "", eltern: o.id }) },
          (drin.length || unter) ? { label: "📤 Ordner auflösen", fn: () => loeseListenOrdnerAuf(o.id) } : { label: "🗑 Ordner löschen", gefahr: true, fn: () => loeseListenOrdnerAuf(o.id) },
          (drin.length || unter) && { label: "🗑 Ordner mit Inhalt löschen", gefahr: true,   // 429: wie beim Quiz-Ordner (423), mit Bestätigung
            fn: () => { const alle = ordnerUnter(listenOrdner, o.id);
              setAuswahlLoeschen({ art: "liste", ids: listenIndex.filter(l => l.ordner && alle.has(l.ordner)).map(l => l.id), ordner: [o.id], komplett: true, name: o.name, unterN: alle.size - 1 }); } },
        ]),
      ];
    };
    // Auswahl-Tafel: eine Liste → ihr Menü, mehrere → Aktionen für die Auswahl
    // 241: „☑ Alle auswählen“ (sichtbare Listen dieser Ebene) unter Ablage; „Auswahl beenden“ entfällt (Quiz/Listen-Knopf beendet sie)
    const alleWahl = { label: "☑ Alle auswählen", behalten: true, fn: () => (auswahlTafelRef.current = "liste", setListenWahl(a => [...(a || []), ...plaetzeRef.current.liste.map(x => x.id).filter(id => !(a || []).includes(id))])) };   // Tafel geht mit der neuen Auswahl wieder auf
    const tafelInhalt = ids => {
      const o = ids.length === 1 && listenOrdner.find(x => x.id === ids[0]);   // 234: ein Ordner → sein Menü
      const erstellen = tab === "quiz" && wahlListenIds(ids).length ? [{ label: QUIZ_ERSTELLEN, fn: () => app.oeffneQuizErstellen(ids) }] : [];   // 429: auch Ordner und mehrere Listen; 514: Ein Quiz / aufteilen, dann Vokabeln, Einstellungen, Ort und Name
      if (o) return { text: `📁 ${o.name}`, aktionen: [...inGruppe(lordnerMenue(o), GRUPPE.ablage, alleWahl), ...erstellen] };
      const l = ids.length === 1 && listenIndex.find(x => x.id === ids[0]);
      // 323: ohne „Inhalt ›“ (steht in der geöffneten Liste); „Lernen ›“ geht in die Ablage
      if (l) return { text: l.name, aktionen: [...inGruppe(menue(l).filter(a => a.label !== "☑ Auswählen" && a.label !== `${GRUPPE.inhalt} ›`)
        .flatMap(a => a.gruppe && a.label === `${GRUPPE.lernen} ›` ? a.gruppe : [a]), GRUPPE.ablage, alleWahl), ...(auswahlHeute ? [] : [{ label: "↔ Von–Bis", behalten: true, fn: () => setVonBis({ art: "liste", id: l.id }) }])] };   // 514: „＋ Quiz erstellen“ kommt aus „Lernen ›“ (ersetzt „▦ In mehrere Quiz aufteilen“)   // 425: ein Quiz aus dieser Liste (wie „Neues Quiz aus Listen › Ein Quiz“) – Name und Ordner wählen   // 385: Heute ohne Von–Bis
      return ids.length ? { text: `${ids.length} ausgewählt: ${wahlNamen(ids)}`, aktionen: [...inGruppe(wahlMenue(ids), GRUPPE.ablage, alleWahl), ...erstellen] } : { text: "Nichts ausgewählt – Listen antippen", aktionen: [] };
    };
    auswahlTafelDaten.current.liste = () => listenWahl && mitSchalterRaster(app, tafelInhalt(listenWahl), "liste", wahlListenIds(listenWahl));   // 288: wie die Quiz-Auswahl
    // 246: Vorschau – wer beim Ablegen hier nach unten rücken würde (nicht, wenn gleich ein Ordner entsteht)
    // 392: lückenlos (automatisch bzw. frei) – Reihenfolge der Anzeige; Ziehen setzt in diese Reihe ein
    const lueckenlosL = ansL.lueckenlos && !gefiltert && !auswahlHeute;
    const reiheL = lueckenlosL ? anzeigeReihe(ebene.filter(x => !gelerntWeg(x)), ansL, "liste") : null;   // 412: ausgeblendete Gelernte rücken auf
    const platzMapL = lueckenlosL ? new Map(reiheL.map((l, i) => [autoPlatz(i, reiheL.length, anzSpalten), l])) : null;
    plaetzeRef.current.anzeige = { ...(plaetzeRef.current.anzeige || {}), liste: lueckenlosL ? new Map([...platzMapL].map(([key, l]) => [key, l.id])) : null };
    if (lueckenlosL) plaetzeRef.current.liste = [...platzMapL].filter(([, l]) => !l.istOrdner && sichtbarE(l)).map(([key, l]) => { const [z, s] = key.split("|").map(Number); return { id: l.id, z, s }; });   // Von–Bis wie angezeigt
    const ziehL = slotDragId ? (listenAuswahl.includes(slotDragId) ? listenAuswahl : [slotDragId]) : [];
    const rueckL = !slotDragId || gruppenZiel === slotDragZiel ? new Set()
      : lueckenlosL ? (slotDragZiel && !slotDragZiel.startsWith("raus") ? rueckendeInReihe(reiheL.map(l => l.id), ziehL, platzMapL.get(slotDragZiel)?.id ?? null) : new Set())
      : rueckendeIds(ebene, ziehL, slotDragZiel);
    const zelle = (l, key, ziehIdsL = []) => {
      const anzahl = vokabelAnzahl(l.id);
      const liste = lsLesen(SK.liste(l.id));
      // 202: Inhalt kurz – Beispielsätze (gesamt) und Synonyme, nur was vorhanden ist
      const inh = listenInhalt(liste, satzStand);
      const inhaltKurz = <span data-listen-inhalt={`${inh.saetze}|${inh.synonyme}`}>{inh.saetze ? ` · 💬 ${inh.saetze}` : ""}{inh.synonyme ? ` · ≈ ${inh.synonyme}` : ""}</span>;
      const aktSpalten = liste ? TYPEN.filter(t => liste.spalten[t].aktiv) : [];
      const ziel = slotDragZiel === key && slotDragId && slotDragId !== l.id;
      // Lang-Druck (Maus: Rechtsklick): Liste kommt in die Auswahl, die Tafel bleibt unten offen (weitere antippen wählt mit aus);
      // Touch (234): kurz halten wählt aus (weiterfahren sammelt ein), lang halten verschiebt
      const tafel = tafelInhalt(listenWahl ? wahlMit(l) : [l.id]);
      const hN = heuteN.get(l.id) || 0;   // 385
      // 412: wie die Quiz-Kacheln – Balken (Übersetzung), fällige hohl am Anfang (276), heute Abgefragtes als Füllung (181)
      const vokL = (liste?.vokabeln || []).filter(v => !v.herausgenommen);
      const pctL = Math.round(lernPctL(l.id));
      const fNL = faelligZahl(vokL, schwelleL);
      const heuteGL = heuteAnteil(vokL, heuteFeldL, schwelleL, true, true);   // 430
      const balkenL = (
        <span className="raster-fuss" data-listen-balken={pctL} data-kachel-faellig-n={fNL || undefined}>
          {kachelBalken(pctL, fNL, vokL.length)}
          {pctL >= 100 && <span className="kachel-voll" title="100 % gelernt">✓</span>}
        </span>
      );
      const erklaerung = sortModus && !listenWahl ? tt(`${l.name} – antippen markiert (mehrere möglich), dann freien Platz antippen; oder direkt ziehen – markierte wandern zusammen`)
        : auswahlHeute ? tt(`${l.name} – heute abgefragt: ${hN} von ${anzahl}; antippen: nur diese auswählen und ihre heute abgefragten Vokabeln laden; kurz halten: dazu/heraus, weiterfahren: einsammeln; mehrere übernehmen mit dem Namen im Kopf`,
          tafel.aktionen, { langText: tafel.text, auswahl: auswahlTafel("liste"), eigeneGeste: true, beimMenue: () => wahlUmschaltenRef.current("liste", l.id) })
        : tt(`${l.name} – antippen: nur diese auswählen und laden; kurz halten: dazu/heraus, weiterfahren: einsammeln; mehrere übernehmen mit dem Namen im Kopf; lang halten: verschieben (Maus: Rechtsklick nimmt dazu)`,
          tafel.aktionen, { langText: tafel.text, auswahl: auswahlTafel("liste"), eigeneGeste: true,
            beimMenue: () => wahlUmschaltenRef.current("liste", l.id) });
      return (
        <div {...erklaerung} key={key} data-raster-zelle={gefiltert || auswahlHeute ? undefined : key} data-liste-id={l.id} data-heute-anzahl={auswahlHeute ? hN : undefined} data-heute={Math.round(heuteGL)} data-auswahl-durchlass
          className={`karte-zeile${(listenAuswahl.includes(l.id) && sortModus) || listenWahl?.includes(l.id) || (lasso?.art === "liste" && lasso.ids.includes(l.id)) || (!listenWahl && gewaehltL(l)) ? " kachel-gewaehlt" : ""}${blitzt(`lw:${l.id}`)}`}
          data-kachel-geste={sortModus ? undefined : "liste"} data-kachel-zieh={sortModus || gefiltert || auswahlHeute ? undefined : ""} data-angehoben={angehoben === l.id ? "" : undefined} data-rueckt={rueckL.has(l.id) ? "" : undefined}
          style={{cursor: sortModus ? "grab" : "pointer", ...(sortModus ? {touchAction:"none"} : {}),
            ...(slotDragId && (slotDragId === l.id || (listenAuswahl.includes(slotDragId) && listenAuswahl.includes(l.id))) ? {opacity:0.4, borderStyle:"dashed"} : {}),
            ...(ziel ? {outline:"3px dashed var(--bestaetigen)", outlineOffset:-3} : {}), position:"relative", ...heuteStreifen(heuteGL)}}
          onPointerDown={sortModus ? (e => { slotZiehenRef.current = { art: "liste", id: l.id, x: e.clientX, y: e.clientY, aktiv: false }; }) : undefined}
          onClick={() => sortModus ? tippeImRaster(l, l.platz) : (slotGezogenRef.current ? (slotGezogenRef.current = false) : oeffne(l))}>
          {sortModus && listenAuswahl.includes(l.id) && <span className="auswahl-nr" data-auswahl-nr>{listenAuswahl.indexOf(l.id) + 1}</span>}
          {listenWahl?.includes(l.id) && <span className="auswahl-nr" data-wahl-nr={listenWahl.indexOf(l.id) + 1}>{listenWahl.indexOf(l.id) + 1}</span>}
          {ziel && ziehIdsL.length > 0 && verweilGeht(true, l.id, ziehIdsL) ? ring(key) : null}
          {eng ? (
            <div className="karte-zeile-info">
              <div className="karte-zeile-name">{listenFlagge(l)}{l.name}</div>
              <div className="karte-zeile-sub">{auswahlHeute ? <><b data-heute-zahl>{hN}</b> heute · </> : null}{anzahl} Vokabel{anzahl !== 1 ? "n" : ""}{inhaltKurz}</div>
              {balkenL}
            </div>
          ) : (<>
                  <div className="karte-zeile-info">
                    <div className="karte-zeile-name">{listenFlagge(l)}{l.name}</div>
                    <div className="karte-zeile-sub">
                      {auswahlHeute ? <><b data-heute-zahl>{hN}</b> heute · </> : null}{anzahl} Vokabel{anzahl !== 1 ? "n" : ""}{inhaltKurz}{" "}
                      {aktSpalten.map(t => <span key={t} className="spalten-badge aktiv">{liste.spalten[t].name || t}</span>)}
                    </div>
                    {balkenL}
                  </div>

          </>)}
        </div>
      );
    };
    // 193/234: Ordner-Kachel (Listen): antippen öffnet (Auswahl endet), kurz halten wählt aus (Menü), lang halten verschiebt
    const ziehIds = slotDragId ? (listenAuswahl.includes(slotDragId) ? listenAuswahl : [slotDragId]) : [];
    const ring = key => (<span className={`gruppen-ring${gruppenZiel === key ? " fertig" : ""}`} data-gruppen-ring={gruppenZiel === key ? "fertig" : "laeuft"}>
      <svg viewBox="0 0 36 36"><circle cx="18" cy="18" r="15"/></svg><span data-ring-symbol={gruppenZiel === key ? "ordner" : "einfuegen"}>{gruppenZiel === key ? "📁" : "↓"}</span></span>);
    const kurzL = (gefiltert ? 1 : ansL.lueckenlos ? Math.max(1, minS || 1) : ebenenSpalten(ebene, false, minS)) > 1;   // 291   // 210: ab 2 Spalten „L.“ / „V.“
    const ordnerZelle = (o, key) => {
      const drin = ordnerListen(o.id);
      const vokDrin = drin.reduce((m, l) => m + vokabelAnzahl(l.id), 0);
      const unter = listenOrdner.filter(u => u.ordner === o.id).length;
      const ziel = slotDragZiel === key && slotDragId && slotDragId !== o.id;
      const wahlNr = listenWahl ? listenWahl.indexOf(o.id) + 1 : 0;
      const tafel = tafelInhalt(listenWahl ? wahlMit(o) : [o.id]);   // 234: wie Listen auswählbar
      return (
        <div key={key} data-raster-zelle={gefiltert ? undefined : key} data-lordner-id={o.id} data-auswahl-durchlass
          className={`karte-zeile ordner-kachel${(sortModus && listenAuswahl.includes(o.id)) || wahlNr || (lasso?.art === "liste" && lasso.ids.includes(o.id)) ? " kachel-gewaehlt" : ""}`}
          data-kachel-geste={sortModus ? undefined : "lordner"} data-kachel-zieh={sortModus || gefiltert ? undefined : ""} data-angehoben={angehoben === o.id ? "" : undefined} data-rueckt={rueckL.has(o.id) ? "" : undefined}
          style={{cursor: sortModus ? "grab" : "pointer", ...(sortModus ? {touchAction:"none"} : {}), position:"relative",
            ...(slotDragId && (slotDragId === o.id || (listenAuswahl.includes(slotDragId) && listenAuswahl.includes(o.id))) ? {opacity:0.4, borderStyle:"dashed"} : {}),
            ...(ziel ? {outline:"3px dashed var(--bestaetigen)", outlineOffset:-3} : {})}}
          onPointerDown={sortModus ? (e => { slotZiehenRef.current = { art: "liste", id: o.id, x: e.clientX, y: e.clientY, aktiv: false }; }) : undefined}
          onClick={() => sortModus ? tippeImRaster(o, o.platz) : (slotGezogenRef.current ? (slotGezogenRef.current = false) : (setListenOrdnerOffen(o.id), setListeVorschau(null)))}   // 234: öffnen – die Auswahl endet
          {...(sortModus ? tt(`Ordner „${o.name}“ – antippen markiert, dann freien Platz antippen; oder direkt ziehen`)
            : tt(`Ordner „${o.name}“ mit ${drin.length} Liste${drin.length !== 1 ? "n" : ""} – antippen öffnet ihn; kurz halten: auswählen (zählt mit seinem ganzen Inhalt); lang halten: verschieben`, tafel.aktionen,
              { langText: tafel.text, auswahl: auswahlTafel("liste"), eigeneGeste: true, beimMenue: () => wahlUmschaltenRef.current("liste", o.id) }))}>
          {sortModus && listenAuswahl.includes(o.id) && <span className="auswahl-nr" data-auswahl-nr>{listenAuswahl.indexOf(o.id) + 1}</span>}
          {wahlNr ? <span className="auswahl-nr" data-wahl-nr={wahlNr}>{wahlNr}</span> : null}
          <div className="karte-zeile-info">
            <div className="karte-zeile-name"><span aria-hidden="true">📁 </span>{o.name}</div>
            <div className="karte-zeile-sub" data-ordner-anzahl={drin.length} data-vok-anzahl={vokDrin}>{zahlDe(drin.length)} {kurzL ? "L." : `Liste${drin.length !== 1 ? "n" : ""}`} · {zahlDe(vokDrin)} {kurzL ? "V." : "Vokabeln"}</div>
          </div>
          {ziel && verweilGeht(true, o.id, ziehIds) ? ring(key) : null}
        </div>
      );
    };
    const zellen = [];
    const ebeneLeer = ebene.length === 0;
    if (heuteListen) {
      // 575: oben in der Pfad-Zeile die Sammlungen (sammlungKnoepfe), hier darunter die Filter
      zellen.push(<div key="_heute_filter" data-heute-filter style={{gridColumn:"1 / -1", display:"flex", gap:4, flexWrap:"wrap", marginBottom:14}}>{heuteFilterKnoepfe(app)}</div>);
      heuteListen.forEach(l => zellen.push(zelle(l, l.id)));
    } else if (gefiltert) {
      [...ebene].sort((a, b) => (a.platz?.z ?? 0) - (b.platz?.z ?? 0) || (a.platz?.s ?? 0) - (b.platz?.s ?? 0)).filter(sichtbarE)
        .forEach(x => zellen.push(x.istOrdner ? ordnerZelle(x, x.id) : zelle(x, x.id)));
    } else {
      // 256: „Lückenlos anzeigen“ – Kacheln in Lesereihenfolge ihrer Plätze ohne Lücken (nur Anzeige; beim Verschieben die echten Plätze)
      const lueckenlos = lueckenlosL, reihe = reiheL;   // 359/392
      const platzMap = lueckenlos ? platzMapL : new Map(ebene.filter(l => l.platz).map(l => [`${l.platz.z}|${l.platz.s}`, l]));
      const belegtBis = lueckenlos ? Math.ceil(reihe.length / anzSpalten) : ebene.reduce((m, l) => Math.max(m, (l.platz?.z ?? 0) + 1), 0);
      const alleBelegtL = belegtBis > 0 && (lueckenlos ? reihe.length % anzSpalten === 0
        : ebene.filter(l => l.platz && l.platz.z < belegtBis && l.platz.s < anzSpalten).length >= belegtBis * anzSpalten);   // 214
      const zeilenAnzeige = sortModus && !lueckenlos ? belegtBis + RASTER_FREI_ZEILEN : Math.max(ebeneLeer && offen ? 1 : 0, belegtBis) + (alleBelegtL ? 1 : 0);
      for (let z = 0; z < zeilenAnzeige; z++) for (let sp = 0; sp < anzSpalten; sp++) {
        const key = `${z}|${sp}`;
        const l0 = platzMap.get(key), l = l0 && !gelerntWeg(l0) ? l0 : null;   // 412: ganz gelernte (ausgeblendet) – Platz bleibt frei
        const ziel = slotDragZiel === key && slotDragId && !l;
        if (l) zellen.push(l.istOrdner ? ordnerZelle(l, key) : zelle(l, key, ziehIds));
        else if (sortModus) zellen.push(<div key={key} data-raster-zelle={key} className="raster-leer"
          style={{borderStyle:"dashed", cursor: listenAuswahl.length ? "pointer" : "default",
            ...(ziel ? {borderColor:"var(--bestaetigen)", background:"var(--haupt-flaeche)"} : {})}}
          onClick={() => tippeImRaster(null, { z, s: sp })}
          {...tt("Freier Platz – markierte Listen hier untereinander einsetzen (oder Listen hierher ziehen)")}/>);
        else zellen.push(<div key={key} className="raster-leer" data-freier-platz={key} style={ebeneLeer ? {borderStyle:"dashed", opacity:0.5} : {border:"none"}}
          {...tt("Freier Platz – lang drücken: Menü dieser Ebene (Neues landet genau hier)",
            listenEbenenMenue(offen || null, { platz: lueckenlos ? null : { z, s: sp } }))}/>);   // 247; 256: lückenlos ohne festen Platz
      }
    }
    return (<>
      <div className={`listen-raster${eng ? " eng" : ""}${anzSpalten >= 4 ? " schmal" : ""}`} data-lasso={sortModus ? undefined : "liste"} data-raster-spalten-anz={anzSpalten} style={{gridTemplateColumns:`repeat(${anzSpalten}, minmax(0, 1fr))`}}>
        {zellen}
      </div>
    </>);
  }

// Mehrfach-Auswahl bzw. Verschieben: Knöpfe an der Stelle von „＋ Neues Quiz“ / „Alle Listen“ / „＋ Neue Liste“ (gleiche Höhe – die Kacheln bleiben, wo sie sind)
// geöffnete Gruppe: „← Alle Quiz › 📁 Name“ über dem „Neu“-Knopf
// Pfad-Zeile über den Kacheln (immer): „Alle Quiz“ bzw. „← Alle Quiz › 📁 Name“; lang drücken: Neues Quiz, Fällige wiederholen;
// rechts in der Mehrfach-Auswahl „Alle | Keine“, beim Verschieben „Fertig“ – die Zeile bleibt gleich hoch, nichts verrutscht
// 193: Pfad „← Alle … › 📁 A › 📁 B“ (Quiz und Listen): antippen geht in die Ebene, lang drücken zeigt ihr Menü;
// Kacheln auf einen Pfad-Teil ziehen legt sie dorthin (zielUnter: data-ordner-zurueck = oben, data-ordner-ziel = Ordner)
export function pfadTeile(app, { alleText, alleAttr, pfad, geheZu, alleTt, alleAktionen, ordnerAktionen, einheit }) {
  const { listenWahl, multiAuswahl, setListenWahl, setMultiAuswahl, slotDragId, slotDragZiel, tt } = app;
    const offen = pfad.length > 0;
    // 266: während einer Mehrfach-Auswahl: Antippen beendet die Auswahl (und öffnet ggf. den Ordner); lang drücken: Menü wie sonst
    const wahlEnde = () => { if (multiAuswahl) setMultiAuswahl(null); if (listenWahl) setListenWahl(null); };
    const zielStil = an => an && slotDragId ? {outline:"3px dashed var(--bestaetigen)", outlineOffset:-3} : {};
    // 197: Pfad-Teile als gelbe Knöpfe; 446: auch das letzte Element (die Ebene, in der man ist) und oben „Alle …“ –
    // antippen des aktuellen tut nichts (beendet nur eine Mehrfach-Auswahl), lang drücken: Menü wie sonst
    const knopf = {fontSize:"0.75rem", padding:"4px 10px", ...ORDNER_KNOPF, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap", minWidth:0};
    const trenner = <span aria-hidden="true" style={{fontSize:"0.72rem", color:"var(--text3)", flexShrink:0}}>›</span>;
    return (
      <span data-ordner-pfad style={{display:"flex", alignItems:"center", gap:6, minWidth:0, flex:1, flexWrap:"wrap", rowGap:4}}>
        <button className="typ-btn" {...{ [alleAttr]: true }} {...(offen ? { "data-ordner-zurueck": true } : { "data-pfad-hier": true })} data-raus-ziel={slotDragZiel === "raus" ? "" : undefined}
          style={{flexShrink:0, ...knopf, ...zielStil(slotDragZiel === "raus")}}
          data-auswahl-durchlass onClick={() => { wahlEnde(); if (offen) geheZu(null); }}
          {...tt(alleTt, alleAktionen)}>{mitSymbolen(offen ? `← ${alleText}` : alleText)}</button>
        {pfad.map((o, i) => {
          const letzter = i === pfad.length - 1;
          return (<Fragment key={o.id}>
            {trenner}
            <button className="typ-btn" {...(letzter ? { "data-ordner-name": true, "data-pfad-hier": true } : { "data-ordner-ziel": o.id, "data-ordner-pfad-teil": o.id })}
              data-raus-ziel={slotDragZiel === `raus:${o.id}` ? "" : undefined}
              style={{...knopf, maxWidth: letzter ? "100%" : "45%", ...zielStil(slotDragZiel === `raus:${o.id}`)}}
              data-auswahl-durchlass onClick={() => { wahlEnde(); if (!letzter) geheZu(o.id); }}
              {...tt(`Ordner „${o.name}“ – ${letzter ? "" : `antippen öffnet ihn, ${einheit} hierher ziehen legt sie hinein; `}lang drücken: Menü des Ordners`, ordnerAktionen(o))}>{istSchulordner(o) ? "🎓" : "📁"} {o.name}</button>
          </Fragment>);
        })}
      </span>
    );
  }

// 217/222: EIN Umschalt-Knopf in der Pfad-Zeile – zeigt, was im Raster steht („Listen“ bzw. „Quiz“), antippen wechselt;
// so hoch wie der Pfad (zweizeiliger Pfad → zweizeilig hoher Knopf)
// 385: drei Stufen im Kreis – Quiz → Listen → Heute (je Liste nur die heute abgefragten Vokabeln) → Quiz
const UMSCHALTER = [
  { art: "quiz", text: "Quiz", tipp: "Hier stehen die gespeicherten Quiz – antippen zeigt die Listen" },
  { art: "listen", text: "Listen", tipp: "Hier stehen die Listen – antippen zeigt die Sammlungen (Alles von heute, 🚩 Markiert)" },
  { art: "heute", text: "Sammlungen", tipp: "Sammlungen: „📅 Alles von heute“, „🚩 Markiert“ und die Listen mit heute abgefragten Vokabeln – antippen lädt nur diese" },   // 463: „Heute“ → „Sammlungen“
  { art: "schule", text: "Schule", tipp: "Schule: die Schulordner mit Tagesplan, Aufgaben und Schulaufgaben (wechseln: ▾ im Kopf) – antippen zeigt wieder die gespeicherten Quiz" },   // 517: Quiz-Tab; 522: auch Statistik
];
export function quizListenUmschalter(app, alsInfo = false) {
  const { anordnenEintrag, minSpalten, slotOrdner, listenOrdnerOffen, auswahlStufe, setAuswahlStufe, setBlaettern, setListenSortModus, setListenWahl, setMultiAuswahl, setSlotSortModus, setSlotVorschau, tt, tab, slotSektionAufgeklappt, toggleSlotSektion, heuteMarke, statistikAktiverSlot, slots, setSlotOrdner } = app;
    const mitSchule = tab === "quiz" || tab === "statistik";   // 522: Schule auch in der Statistik
    const stufen = mitSchule ? UMSCHALTER : UMSCHALTER.slice(0, 3);   // 517: Schule nur im Quiz-Tab
    // 461: Statistik bei geschlossener Auswahl – hervorgehoben ist, woher das Gezeigte stammt; antippen öffnet die Auswahl dort
    const statistikZu = alsInfo && tab === "statistik" && !slotSektionAufgeklappt;
    // 522: ein geladenes Quiz aus einem Schulordner (Aufgabe, Schulaufgabe) → Schule
    const geladenSchule = statistikAktiverSlot?.typ === "gespeichert" ? schulordnerVon(slots.ordner, (slots.gespeichert || []).find(x => x.id === statistikAktiverSlot.id)?.ordner) : null;
    // 523: Rubrik Schule (auch im Quiz-Tab gewählt) gilt auch in der Statistik – wie im Quiz-Tab
    const herkunft = auswahlStufe === 3 && mitSchule ? 3 : heuteMarke ? 2 : statistikAktiverSlot?.typ === "listen" ? 1 : geladenSchule ? 3 : 0;
    const u = stufen[statistikZu ? herkunft : auswahlStufe] || stufen[0];
    // 406: lang drücken – Fenster „Listenansicht“ (Ebene, Spalten, Anordnung) der angezeigten Ebene (Heute: wie die oberste Listen-Ebene)
    const [art, ordnerId] = u.art === "quiz" || u.art === "schule" ? ["slot", slotOrdner || null] : ["liste", u.art === "heute" ? null : listenOrdnerOffen || null];
    const jetzt = minSpalten(art, ordnerId);
    // 517: zur Schule – ein einziger Schulordner öffnet sich gleich; weg von der Schule – aus dem Schulordner heraus
    const schulWechsel = z => { const sch = (slots.ordner || []).filter(istSchulordner), drin = !!schulordnerVon(slots.ordner, slotOrdner);
      if (z === 3 && !drin) setSlotOrdner(sch.length ? app.letzterSchulordner() : null); else if (z !== 3 && drin) setSlotOrdner(null); };   // 524: der zuletzt benutzte
    const weiter = s => s === 3 ? 0 : (s + 1) % 3;   // 517: der Kreis bleibt Quiz → Listen → Sammlungen; Schule direkt antippen (antippen dort: zurück zu Quiz)
    const wechsle = (ziel = null) => { if (mitSchule) schulWechsel(ziel ?? weiter(auswahlStufe)); setAuswahlStufe(s => ziel ?? weiter(s)); setSlotVorschau(null); setMultiAuswahl(null); setListenWahl(null); setListenSortModus(false); setSlotSortModus(false); setBlaettern(false); };
    const oeffne = (ziel = null) => { toggleSlotSektion(); wechsle(ziel ?? herkunft); if ((ziel ?? herkunft) === 3 && geladenSchule) setSlotOrdner((slots.gespeichert || []).find(x => x.id === statistikAktiverSlot.id)?.ordner || geladenSchule.id); };   // 522: gleich im Ordner der geladenen Aufgabe   // 461: erst öffnen (stellt die Herkunft ein), dann die getippte Stufe
    const lang = `lang drücken: ${art === "slot" ? "Quizansicht" : "Listenansicht"} – Spalten (jetzt ${jetzt}) und Anordnung`;
    const erklaerung = statistikZu ? `Die Statistik zeigt ${["ein Quiz bzw. die geladene Auswahl", "eine Liste", "heute abgefragte Vokabeln", "eine Aufgabe oder Schulaufgabe aus der Schule"][herkunft]} – antippen öffnet die Auswahl bei Quiz, Listen, Sammlungen oder Schule; ${lang}` : `${u.tipp}; ${lang}`;
    // 427: in der Kopfzeile der Info-Sektion – zeigt, was die Auswahl zeigt; 448: alle drei Wörter (Quiz · Listen · Heute),
    // das aktuelle groß, die anderen klein und leise – antippen wechselt direkt dorthin (das aktuelle: weiter zum nächsten)
    const nurWoerter = tab === "quiz" && istNebula(app.einstellungen);
    if (alsInfo) return (
      <div className="info-umschalter" data-auswahl-umschalter={u.art} data-auswahl-durchlass onClick={e => {
          // 485: Nebula, Quiz-Tab – nur die Wörter schalten um; daneben klappt die Zeile (wie der Rest) die Info auf/zu
          if (nurWoerter && !e.target.closest(".info-umschalter-teil")) return;
          e.stopPropagation(); statistikZu ? oeffne() : wechsle(); }}
        {...tt(erklaerung, null, { lang: () => anordnenEintrag(art, ordnerId).fn() })}>
        {stufen.map((x, i) => {
          const aktuell = x.art === u.art;
          return (
            <span key={x.art} className={`info-umschalter-teil${aktuell ? " aktuell" : ""}`} data-auswahl-stufe={x.art} data-aktuell={aktuell ? "" : undefined}
              onClick={aktuell ? undefined : e => { e.stopPropagation(); statistikZu ? oeffne(i) : wechsle(i); }}>{x.text}</span>
          );
        })}
      </div>
    );
    return (
      <button className={`typ-btn aktiv${auswahlStufe ? " eckig" : ""}`} data-auswahl-umschalter={u.art} data-auswahl-durchlass
        style={{fontSize:"0.75rem", padding:"4px 12px", alignSelf:"stretch", flexShrink:0, minWidth:64}}
        onClick={() => { if (mitSchule) schulWechsel(weiter(auswahlStufe)); setAuswahlStufe(s => weiter(s)); setSlotVorschau(null); setMultiAuswahl(null); setListenWahl(null); setListenSortModus(false); setSlotSortModus(false); setBlaettern(false); }}
        {...tt(`${u.tipp}; lang drücken: ${art === "slot" ? "Quizansicht" : "Listenansicht"} – Spalten (jetzt ${jetzt}) und Anordnung`, null, { lang: () => anordnenEintrag(art, ordnerId).fn() })}>
        {u.text}
      </button>
    );
  }

export function ordnerNavi(app, stil, statistik = false) {
  const { slotEbenenMenue, listenEbenenMenue, einstellungen, faelligAlle, faelligVonSlots, headerH, minSpalten, multiAuswahl, neuImOrdnerRef, pfadTeile, quizListenUmschalter, setAnordnen, setInGruppe, setModal, setMultiAuswahl, setNeueSessionSchritt, setSlotAuswahl, setSlotDragId, setSlotDragZiel, setSlotOrdner, setSlotSektionAufgeklappt, setSlotSortModus, setSpaltenWahl, setStatistikGesamt, setStatistikFilter, slotAuswahl, slotH, slotInfoH, slotOrdner, slotSichtbarRef, slotSortModus, slots, speichereEinst, tt } = app;
    const ordnerOffen = (slots.ordner || []).find(o => o.id === slotOrdner) || null;
    const neueSession = imOrdner => ({ label: "＋ Neues Quiz aus Listen", fn: () => { neuImOrdnerRef.current = imOrdner; app.setNeuQuiz({ listen: null, wahl: [] }); setNeueSessionSchritt("art"); setModal("neue-session"); } });
    const gelerntUmschalter = { label: einstellungen.gelernteAusblenden ? "👁 Gelernte einblenden" : "🙈 Gelernte ausblenden",
      fn: () => speichereEinst({ ...einstellungen, gelernteAusblenden: !einstellungen.gelernteAusblenden }) };   // 181
    const alleListen = { label: "▦ Alle Listen", fn: () => {
      setStatistikGesamt(true); setSlotSektionAufgeklappt(false);   // Statistik über alle Listen (bis wieder etwas geladen wird)
      setStatistikFilter(new Set(['negativ', 'nie', 'arbeit', 'gelernt'])); } };
    // 194: leeren Ordner anlegen (in der Ebene des Pfad-Teils), solange dort noch einer hineinpasst
    const neuerOrdner = eltern => ordnerPfad(slots.ordner, eltern).length < ORDNER_TIEFE_MAX
      ? [{ label: "📁 Neuer Ordner", fn: () => setInGruppe({ ids: [], name: "", eltern }) }] : [];
    const spaltenAktion = ordnerId => ({ label: `▥ Spalten (${minSpalten("slot", ordnerId)})`, fn: () => setSpaltenWahl({ art: "slot", ordner: ordnerId }) });   // 203
    const anordnenAktion = ordnerId => ({ label: "⇅ Anordnen…", fn: () => setAnordnen({ art: "slot", ordner: ordnerId }) });   // 208
    // 248: volles Menü nur für die sichtbare Ebene; Ordner darüber: Fällige + Gelernte
    const alleAktionen = [...(statistik ? [alleListen] : []), ...slotEbenenMenue(null, { voll: !slotOrdner, ohneNeu: statistik })];
    const ordnerAktionen = o => slotEbenenMenue(o.id, { voll: o.id === slotOrdner, ohneNeu: statistik });
    const markiert = slotAuswahl.length;
    const geheZu = id => { setSlotOrdner(id); setSlotSortModus(false); setSlotAuswahl([]); };
    // 517: Rubrik Schule – Pfad ab dem Schulordner, oben „🎓 Schule“ (die Übersicht der Schulordner)
    const schulR = app.schulRubrik, schulO = schulR ? schulordnerVon(slots.ordner, slotOrdner) : null;
    const pfadGanz = ordnerPfad(slots.ordner, slotOrdner);
    const pfad = !schulR ? pfadGanz : schulO ? pfadGanz.slice(pfadGanz.findIndex(o => o.id === schulO.id)) : [];
    // 523: unter Schule keine Pfad-Zeile (Übersicht: „Schule“ im Umschalter antippen) – nur in einem Unterordner eines Schulordners
    if (schulR && pfad.length <= 1 && !slotSortModus) return null;
    return (
      <div data-ordner-navi style={{display:"flex", alignItems:"center", gap:8, marginBottom:8, minHeight:30, position:"sticky", top: headerH + slotH + slotInfoH, zIndex: 7, background:"var(--hintergrund)", padding:"6px 0", ...stil}}>
        {schulR ? pfadTeile({ alleText: "🎓 Schule", alleAttr: "data-alle-schule", pfad, geheZu,   // 522: in der Statistik nur ansehen – kein neuer Schulordner
          alleTt: statistik ? (schulO ? "Zurück zu allen Schulordnern" : "Alle Schulordner") : schulO ? "Zurück zu allen Schulordnern; lang drücken: neuer Schulordner" : "Alle Schulordner – lang drücken: neuer Schulordner",
          alleAktionen: statistik ? [] : [{ label: "🎓 Neuer Schulordner", fn: () => { geheZu(null); app.setSchulNeu(""); } }],
          ordnerAktionen: o => istSchulordner(o) && !statistik ? [...schulOrdnerAktionen(app, o), ...(ordnerAktionen(o) || [])] : ordnerAktionen(o), einheit: "Quiz" })
        : pfadTeile({ alleText: "Alle Quiz", alleAttr: "data-alle-sessions", pfad, geheZu,
          alleTt: ordnerOffen ? "Zurück zu allen Quiz – Quiz hierher ziehen legt sie auf die oberste Ebene; lang drücken: neues Quiz, fällige wiederholen, neuer Ordner"
            : `Alle Quiz – lang drücken: ${statistik ? "alle Listen anzeigen" : "neues Quiz aus Listen"}, fällige wiederholen, neuer Ordner`,
          alleAktionen, ordnerAktionen, einheit: "Quiz" })}
        {slotSortModus && (
          <button className="typ-btn aktiv" data-slot-fertig style={{fontSize:"0.75rem", padding:"4px 10px", flexShrink:0}}
            onClick={() => { setSlotSortModus(false); setSlotAuswahl([]); setSlotDragId(null); setSlotDragZiel(null); }}
            {...tt("Verschieben beenden")}>Fertig{markiert ? ` · ${markiert}` : ""}</button>
        )}
      </div>
    );
  }

export function wahlLeiste(app, art, stil) {
  const { listenAuswahl, listenSortModus, listenWahl, multiAuswahl, setListenAuswahl, setListenSortModus, setListenWahl, setMultiAuswahl, setSlotAuswahl, setSlotDragId, setSlotDragZiel, setSlotSortModus, sichtbareListen, slotAuswahl, slotSichtbarRef, slotSortModus, tt } = app;
    const liste = art === "liste";
    const wahl = liste ? listenWahl : multiAuswahl, sort = liste ? listenSortModus : slotSortModus;
    const markiert = (liste ? listenAuswahl : slotAuswahl).length;
    return (
      <div className="wahl-leiste" data-wahl-leiste={art} style={stil}>
        {sort && !wahl ? (   // 241: „Alle“ steht im Menü (Ablage), „Keine“ entfällt
          <button className="btn btn-primary" {...(liste ? { "data-listen-fertig": true } : { "data-slot-fertig": true })}
            onClick={() => { if (liste) { setListenSortModus(false); setListenAuswahl([]); } else { setSlotSortModus(false); setSlotAuswahl([]); } setSlotDragId(null); setSlotDragZiel(null); }}
            {...tt("Verschieben beenden – Kacheln antippen markiert (mehrere möglich), dann freien Platz antippen; oder direkt ziehen")}>Fertig{markiert ? ` · ${markiert} markiert` : ""}</button>
        ) : null}
      </div>
    );
  }

// 517: Menü eines Schulordners unter Schule (Kachel der Übersicht, Pfad): umbenennen, kein Schulordner mehr (→ wieder bei den Quiz), löschen
export function schulOrdnerAktionen(app, o) {
  const d = app.getSlotsData();
  const kinder = eintraegeImOrdner(d, o.id), unter = (d.ordner || []).filter(x => x.id !== o.id && ordnerPfad(d.ordner, x.id).some(p => p.id === o.id)).length;
  return [
    { label: "✎ Umbenennen", fn: () => app.setOrdnerUmbenennen({ id: o.id, name: o.name }) },
    { label: "🎓 Kein Schulordner mehr", fn: () => { const d2 = app.getSlotsData();
      app.setSlotsData({ ...d2, ordner: (d2.ordner || []).map(x => x.id !== o.id ? x : (({ schule: _s, ...rest }) => rest)(x)) }); app.zeigeSlotOrdner(o.id); } },
    kinder.length || unter
      ? { label: "🗑 Schulordner mit Inhalt löschen", gefahr: true, fn: () => app.setAuswahlLoeschen({ art: "slot", ids: kinder.map(k => k.id), ordner: [o.id], komplett: true, name: o.name, unterN: unter }) }
      : { label: "🗑 Schulordner löschen", gefahr: true, fn: () => app.loeseOrdnerAuf(o.id) },
  ];
}

// 517: Rubrik Schule ohne offenen Schulordner; 524: keine Übersicht mehr (gewechselt wird über ▾ im Kopf) –
// nur noch das Feld für einen neuen Schulordner (gleich offen, wenn es noch keinen gibt); Statistik: nur ein Hinweis
function schulUebersicht(app) {
  const { slots, setSlotOrdner, schulNeu, setSchulNeu, legeSchulordnerAn, setAuswahlStufe, tt } = app;
  const keiner = !(slots.ordner || []).some(istSchulordner);
  if (app.tab === "statistik") return <div className="plan-frei-text" data-schul-leer style={{marginBottom:12}}>Noch kein Schulordner</div>;
  const wert = schulNeu ?? "", name = wert.trim();
  const anlegen = () => { if (!name) return; const id = legeSchulordnerAn(name); setSchulNeu(null); if (id) setSlotOrdner(id); };
  const abbrechen = () => { setSchulNeu(null); if (keiner) setAuswahlStufe(0); };
  return (
    <div data-schul-uebersicht style={{display:"flex", gap:6, marginBottom:12}}>
      <input className="inp" style={{flex:1, minWidth:0}} autoFocus data-schul-ordner-name value={wert} placeholder={keiner ? "Erster Schulordner, z. B. Englisch 6" : "Neuer Schulordner"}
        onChange={e => setSchulNeu(e.target.value)} onKeyDown={e => { if (e.key === "Enter") anlegen(); if (e.key === "Escape") abbrechen(); }}
        {...tt("Name für den neuen Schulordner, z. B. Fach und Klasse")} />
      <button className="btn btn-primary" data-schul-ordner-anlegen disabled={!name} onClick={anlegen} {...tt("Schulordner anlegen und öffnen")}>＋</button>
      <button className="btn btn-ghost" data-schul-ordner-abbrechen onClick={abbrechen} {...tt(keiner ? "Doch keinen Schulordner – zurück zu den Quiz" : "Doch keinen neuen Schulordner")}>✕</button>
    </div>
  );
}

// 524/535: Kopf unter Schule – Name des offenen Schulordners. Antippen (offen): Schulordner wechseln; lang drücken (nur Quiz-Tab):
// neuer Schulordner, umbenennen / kein Schulordner mehr / löschen. → { inhalt, so, wechsel(e), verwaltung } oder null.
export function schulKopf(app, statistik, slot, zu) {
  const { slots, slotOrdner, getSlotsData, getSlotEintrag, setSlotOrdner, setSlotSektionAufgeklappt, setSchulNeu } = app;
  if (!app.schulRubrik) return null;
  const ordner = slots.ordner || [], so = schulordnerVon(ordner, slotOrdner);
  if (!so) return null;
  const geladenIn = slot?.typ === "gespeichert" ? schulordnerVon(ordner, getSlotEintrag("gespeichert", slot.id)?.ordner) : null;
  if (zu && geladenIn?.id !== so.id && (statistik || slot)) return null;   // zu: nur, wenn von hier geladen (oder die Tagesrunde des Plans)
  const alle = ordner.filter(istSchulordner).sort((a, b) => a.name.localeCompare(b.name, "de"));
  const oeffne = id => { setSlotOrdner(id); setSlotSektionAufgeklappt(true); };
  const wechsel = e => {
    e?.stopPropagation?.(); e?.preventDefault?.();
    const aktionen = alle.map(x => ({ label: `${x.id === so.id ? "✓ " : ""}🎓 ${x.name}`, fn: () => oeffne(x.id) }));
    const r = e?.currentTarget?.getBoundingClientRect?.() || { left: 0, width: 0, bottom: 0 };
    zeigeInfo("Schulordner wechseln", r.left + r.width / 2, r.bottom, aktionen, { quelle: e?.currentTarget });
  };
  const o = (getSlotsData().ordner || []).find(x => x.id === so.id) || so;
  const verwaltung = statistik ? null : [{ label: "＋ Neuer Schulordner", fn: () => { setSchulNeu(""); setSlotOrdner(null); setSlotSektionAufgeklappt(true); } }, ...schulOrdnerAktionen(app, o)];
  return { so, wechsel, verwaltung, inhalt: <span data-schul-kopf={so.id}>{istNebula(app.einstellungen) ? so.name : `🎓 ${so.name}`}</span> };   // 574: in Nebula steht der Hut links im Kopf
}

// 238: Vokabeln und Lernstand je Quiz-Kachel über das Neuzeichnen hinweg (Ziehen/Einsammeln zeichnet oft neu) –
// neu berechnet nur, wenn sich die Konfiguration oder eine ihrer Listen (lsLesen: dasselbe Objekt, solange unverändert) ändert
const kachelPuffer = new Map();
export function renderSlotBereiche(app, neuChip, onLaden, slotRef, abstand = 0) {
  const { aendereQuizVokabeln, vokabelgruppeGeaendert, slotZuTimerRef, faelligStandard, schalterZaehlung, schalterStand, setzeSchalter, quizGrund, setQuizGrund, quizNegativ, setQuizNegativ, quizGelerntEinschliessen, setQuizGelerntEinschliessen, quizHeuteEinschliessen, setQuizHeuteEinschliessen, quizFaellig, setQuizFaellig, zeigeAuswahlTafel, slotEbenenMenue, listenEbenenMenue, vonBis, merkeVerschieben, zugRand, FORTSCHRITT_FELD, aktiverSlot, angehoben, auswahlTafel, auswahlTafelDaten, auswahlTafelRef, blaettern, blitzt, chipStil, einstellungen, faelligVonSlots, gruppenZiel, kopieName, lasso, lernstandJeArt, leuchte, loeseOrdnerAuf, minSpalten, multiAuswahl, multiVonSlot, neuImOrdnerRef, neuPlatzRef, plaetzeRef, quizAbfrageArt, quizArt, renderSlotChip, setAuswahlLoeschen, setBlaettern, setInGruppe, setLoescheSlotNr, setModal, setMultiAuswahl, setNeueSessionSchritt, setOrdnerUmbenennen, setSlotAuswahl, setSlotOrdner, setSlotSektionAufgeklappt, setSlotSortModus, setSlotUmbenennen, setSlotVorschau, setSlotVorschauListe, setVerlaufOffen, setVonBis, setzeSlotPlaetze, slotAuswahl, slotChipLabel, slotDragId, slotDragZiel, slotGezogenRef, slotOrdner, slotSichtbar, slotSichtbarRef, slotSortModus, slotVorschau, slotZiehenRef, slots, sprachFilter, starteMultiquiz, statistikArt, stelleMultiquizEin, tab, tt, ttFeld, uebernimmSlots, verlaufOffen, verschiebeInOrdner, verweilGeht, wahlUmschaltenRef } = app;
    // Lernfortschritt je Art für die Mini-Kreise (jede Liste nur einmal lesen)
    const listenCache = new Map();
    const listeVon = id => { if (!listenCache.has(id)) listenCache.set(id, lsLesen(SK.liste(id))); return listenCache.get(id); };
    const aktArt = tab === "statistik" ? statistikArt : quizArt;
    const kachelEintrag = x => {
      const k = x.konfiguration || {};
      const ids = k.listenIds || [], listen = ids.map(listeVon);
      const sig = `${ids.join(",")}|${k.bereichTyp}|${(k.vokabelAuswahl || []).join(",")}`;
      const alt = kachelPuffer.get(x.id);
      if (alt && alt.sig === sig && alt.listen.length === listen.length && alt.listen.every((l, i) => l === listen[i])) return alt;
      let voks = ids.flatMap((id, i) => (listen[i]?.vokabeln || []).map(v => ({ ...v, _key: `${id}__${v.id}`, _listeId: id })));
      if (k.bereichTyp === "bereich" && k.vokabelAuswahl?.length) { const a = new Set(k.vokabelAuswahl); voks = voks.filter(v => a.has(v._key)); }
      const neu = { sig, listen, voks };
      kachelPuffer.set(x.id, neu);
      return neu;
    };
    const kachelVoks = x => kachelEintrag(x).voks;   // nicht verändern (gepuffert)
    const schwelleLS = einstellungen.gelerntSchwelle ?? 0;
    const lernstand = x => { const e = kachelEintrag(x); if (!e.ls || e.lsSchwelle !== schwelleLS) { e.ls = lernstandJeArt(e.voks); e.lsSchwelle = schwelleLS; } return e.ls; };
    // 181: Anteil der heute (in der gewählten Abfrageart) abgefragten Vokabeln eines Quiz
    const heuteFeld = FORTSCHRITT_FELD[aktArt] || "fortschritt";
    const heuteProzent = x => heuteAnteil(kachelVoks(x).filter(y => !y.herausgenommen), heuteFeld, einstellungen.gelerntSchwelle ?? 0, true, true);   // 430
    // 366: heute schon etwas abgefragt → mindestens ein schmaler Streifen (5 px), auch unter 1 %; größer, sobald der Anteil ihn überholt
    const heuteFuellung = g => g > 0 ? { backgroundImage: `linear-gradient(to right, var(--heute-farbe) max(5px, ${g}%), transparent max(5px, ${g}%))` } : {};
    const verlauf = slots.verlauf.filter(slotSichtbar).filter(x => !x.schulStat);   // 536: Schulordner-Statistik nicht im Verlauf
    const label = {fontSize:"0.72rem", color:"var(--text3)", fontWeight:600, textTransform:"uppercase", letterSpacing:"0.04em"};
    // Raster: alle Einträge (auch andere Sprache) belegen ihren Platz; sichtbar nur die der gewählten Sprache
    const groesse = rasterGroesse(einstellungen);
    // Ebene: oberste (Gruppen + Quiz ohne Gruppe) oder die geöffnete Gruppe
    const ordnerOffen = (slots.ordner || []).find(o => o.id === slotOrdner) || null;
    // 517: Rubrik Schule ohne offenen Schulordner – die Schulordner untereinander
    if (app.schulRubrik && !schulordnerVon(slots.ordner, slotOrdner)) { slotSichtbarRef.current = []; return schulUebersicht(app); }
    const schule = istSchulordner(ordnerOffen) && !slotSortModus;   // 503: Zeitleiste statt Raster (beim Verschieben das Raster)
    const raster = ordneRaster(ebeneVon(slots, ordnerOffen?.id || null), groesse);
    // 517: in der Quiz-Rubrik (Quiz-Tab) keine Schulordner – die stehen unter Schule (ihr Platz bleibt belegt)
    const schulWeg = x => (tab === "quiz" || tab === "statistik") && !app.schulRubrik && x.istOrdner && istSchulordner(x);
    const kinderVon = id => eintraegeImOrdner(slots, id);   // 193: Quiz samt Unterordnern
    const hoch = ordnerOffen ? ordnerOffen.ordner || null : null;   // eine Ebene hinauf
    // 181: komplett gelernte Kacheln ausblenden (Ordner: wenn alles darin gelernt ist); gewählte bleiben sichtbar
    const gelerntVoll = x => x.istOrdner ? (kinderVon(x.id).length > 0 && kinderVon(x.id).every(k => lernstand(k).uebersetzung.pct >= 100)) : lernstand(x).uebersetzung.pct >= 100;
    const gewaehltE = x => multiAuswahl?.includes(x.id) || (slotVorschau?.typ === "gespeichert" && slotVorschau.id === x.id) || (slotRef?.typ === "gespeichert" && slotRef.id === x.id);
    const ansS = ansichtVon(einstellungen, slots.ordner, "slot", ordnerOffen?.id || null);   // 359
    const sichtbarE = x => !schulWeg(x) && (x.istOrdner ? (sprachFilter === "alle" || kinderVon(x.id).length === 0 || kinderVon(x.id).some(slotSichtbar)) : slotSichtbar(x))
      && !(einstellungen.gelernteAusblenden && !(slotSortModus && !ansS.lueckenlos) && !gewaehltE(x) && gelerntVoll(x));   // 392: lückenlos bleiben sie auch beim Verschieben weg
    const sichtbar = raster.gespeichert.filter(x => sichtbarE(x) && !x.istOrdner);
    slotSichtbarRef.current = sichtbar.map(x => x.id);
    plaetzeRef.current.slot = sichtbar.map(x => ({ id: x.id, z: x.platz.z, s: x.platz.s }));
    const ebeneLeer = raster.gespeichert.length === 0;   // 194: leerer Ordner – eine Zeile freier Plätze zeigen
    const minSS = minSpalten("slot", ordnerOffen?.id || null), autoAnordnung = ansS.lueckenlos;   // 392: lückenlos auch beim Verschieben   // 359   // 291: automatisch – gewählte Spaltenzahl
    const anzSpalten = schule ? 1 : autoAnordnung ? Math.max(1, minSS || 1) : ebenenSpalten(raster.gespeichert, slotSortModus && zugRand !== false, minSS);   // 231: beim Finger-Zug erst am Rand   // 196/203: belegt bzw. gewählt (+1 beim Verschieben)
    const kurzText = (autoAnordnung ? Math.max(1, minSS || 1) : ebenenSpalten(raster.gespeichert, false, minSS)) > 1;   // 210: ab 2 Spalten abgekürzt
    const ordnerHierGeht = ordnerPfad(slots.ordner, ordnerOffen?.id || null).length < ORDNER_TIEFE_MAX;
    const zeilenSichtbar = Math.max(ebeneLeer && ordnerOffen ? 1 : 0, raster.gespeichert.filter(sichtbarE).reduce((m, x) => Math.max(m, x.platz.z + 1), 0));
    // 214: sind alle angezeigten Plätze belegt, eine Zeile mehr – damit es immer einen freien Platz (Lang-Druck) gibt
    const alleBelegt = zeilenSichtbar > 0 && raster.gespeichert.filter(x => x.platz.z < zeilenSichtbar && x.platz.s < anzSpalten).length >= zeilenSichtbar * anzSpalten;
    // 256: „Lückenlos anzeigen“ – sichtbare Kacheln in Lesereihenfolge ihrer Plätze ohne Lücken (nur Anzeige; beim
    // Verschieben – auch beim Finger-Zug – die echten Plätze, wie bei „Gelernte ausblenden“)
    const lueckenlos = autoAnordnung || schule;
    const reihe = schule ? schulReihe(raster.gespeichert.filter(sichtbarE))   // 503: neueste Aufgabe oben, Unterordner unten
      : lueckenlos ? anzeigeReihe(raster.gespeichert.filter(sichtbarE), ansS, "slot") : null;   // 359: automatisch sortiert; 392: bzw. eigene Reihenfolge
    const platzMap = lueckenlos ? new Map(reihe.map((x, i) => [autoPlatz(i, reihe.length, anzSpalten), x]))
      : new Map(raster.gespeichert.map(x => [`${x.platz.z}|${x.platz.s}`, x]));
    plaetzeRef.current.anzeige = { ...(plaetzeRef.current.anzeige || {}), slot: lueckenlos ? new Map([...platzMap].map(([key, x]) => [key, x.id])) : null };   // 392
    if (lueckenlos) plaetzeRef.current.slot = [...platzMap].filter(([, x]) => !x.istOrdner).map(([key, x]) => { const [z, s] = key.split("|").map(Number); return { id: x.id, z, s }; });
    const zeilenAnzeige = slotSortModus && !lueckenlos ? raster.gespeichert.reduce((m, x) => Math.max(m, x.platz.z + 1), 0) + RASTER_FREI_ZEILEN
      : lueckenlos ? Math.max(ebeneLeer && ordnerOffen ? 1 : 0, Math.ceil(reihe.length / anzSpalten) + (reihe.length && reihe.length % anzSpalten === 0 ? 1 : 0))
      : zeilenSichtbar + (alleBelegt ? 1 : 0);
    const sfVon = x => slotSFAlle(x)[aktiverSlot?.id === x.id ? quizAbfrageArt : slotKonfigArt(x)];
    // Auswahl-Modus: Aktionen für die Auswahl (Rechtsklick auf eine nicht gewählte Kachel nimmt sie dazu)
    // 234: Ordner können mit in der Auswahl sein – sie zählen mit ihrem ganzen Inhalt; Löschen löst sie nur auf
    const wahlMit = x => multiAuswahl.includes(x.id) ? multiAuswahl : [...multiAuswahl, x.id];
    const istOrdnerId = id => (slots.ordner || []).some(o => o.id === id);
    const wahlQuiz = ids => [...new Set(ids.flatMap(id => istOrdnerId(id) ? kinderVon(id).map(k => k.id) : [id]))];
    // 503: Schulordner an/aus (nur das Merkmal am Ordner – Inhalt bleibt, wie er ist)
    const setzeSchule = (id, an) => { const d = app.getSlotsData();
      app.setSlotsData({ ...d, ordner: (d.ordner || []).map(o => o.id !== id ? o : an ? { ...o, schule: { seit: Date.now() } } : (({ schule: _s, ...rest }) => rest)(o)) }); };
    const ordnerMenue = (x, kinder) => [   // 235: direkt Öffnen, Multiquiz; Ablage gruppiert
      { label: "📂 Öffnen", fn: () => setSlotOrdner(x.id) },
      ...(kinder.length >= 2 ? [{ label: `🧩 Multiquiz des Ordners (${kinder.length})`, fn: () => tab === "quiz" ? starteMultiquiz(kinder.map(k => k.id)) : stelleMultiquizEin(kinder.map(k => k.id)) }] : []),
      ...gruppe(GRUPPE.ablage, [
        { label: "✎ Umbenennen", fn: () => setOrdnerUmbenennen({ id: x.id, name: x.name }) },
        istSchulordner(x) ? { label: "🎓 Kein Schulordner mehr", fn: () => setzeSchule(x.id, false) } : { label: "🎓 Schulordner", fn: () => { setzeSchule(x.id, true); if (tab === "quiz") app.zeigeSlotOrdner(x.id); else setSlotOrdner(x.id); } },   // 503; 517: gleich unter Schule
        { label: "⇄ Verschieben", fn: () => { setMultiAuswahl(null); setSlotSortModus(true); setSlotAuswahl([x.id]); } },
        { label: "📁 In Ordner…", fn: () => setInGruppe({ ids: [x.id], name: "" }) },
        ordnerOffen && { label: "↑ Aus dem Ordner", fn: () => verschiebeInOrdner([x.id], hoch) },
        ordnerPfad(slots.ordner, x.id).length < ORDNER_TIEFE_MAX && { label: "📁 Neuer Ordner darin", fn: () => setInGruppe({ ids: [], name: "", eltern: x.id }) },
        (kinder.length || (slots.ordner || []).some(o => o.ordner === x.id)) ? { label: "📤 Ordner auflösen", fn: () => loeseOrdnerAuf(x.id) } : { label: "🗑 Ordner löschen", gefahr: true, fn: () => loeseOrdnerAuf(x.id) },
        (kinder.length || (slots.ordner || []).some(o => o.ordner === x.id)) && { label: "🗑 Ordner mit Inhalt löschen", gefahr: true,   // 423: mit Bestätigung
          fn: () => setAuswahlLoeschen({ art: "slot", ids: kinder.map(k => k.id), ordner: [x.id], komplett: true, name: x.name,
            unterN: (slots.ordner || []).filter(o => o.id !== x.id && ordnerPfad(slots.ordner, o.id).some(p => p.id === x.id)).length }) },
      ]),
    ];
    const wahlMenue = ids => {
      const quiz = wahlQuiz(ids), ordner = ids.filter(istOrdnerId), eintraege = ids.filter(id => !istOrdnerId(id));
      return [
      ...(quiz.length >= 2 ? [tab === "quiz" ? { label: `🧩 Multiquiz starten (${quiz.length})`, fn: () => starteMultiquiz(quiz) } : { label: `🧩 Multiquiz (${quiz.length})`, fn: () => stelleMultiquizEin(quiz) }] : []),
      ...gruppe(GRUPPE.ablage, [   // 235
        { label: "⇄ Verschieben", fn: () => { setMultiAuswahl(null); setSlotSortModus(true); setSlotAuswahl(ids); } },
        { label: `📁 In Ordner… (${ids.length})`, fn: () => setInGruppe({ ids, name: "" }) },
        ordnerOffen && { label: `↑ Aus dem Ordner (${ids.length})`, fn: () => verschiebeInOrdner(ids, hoch) },
        eintraege.length ? { label: `🗑 Löschen (${eintraege.length})${ordner.length ? ` · ${ordner.length} Ordner auflösen` : ""}`, gefahr: true, fn: () => setAuswahlLoeschen({ art: "slot", ids: eintraege, ordner }) }
          : { label: `📤 Ordner auflösen (${ordner.length})`, fn: () => { setMultiAuswahl(null); ordner.forEach(o => loeseOrdnerAuf(o)); } },
      ]),
      { label: "↔ Von–Bis", behalten: true, fn: () => setVonBis({ art: "slot", id: ids[ids.length - 1] }) },
    ]; };
    const wahlNamen = ids => ids.map(id => { const o = (slots.ordner || []).find(y => y.id === id); return o ? `📁 ${o.name}` : slots.gespeichert.find(g => g.id === id)?.name; }).filter(Boolean).join(", ");
    const einzelMenue = x => [   // 235: Lernen (Fällige) und Inhalt (Listen/Vokabeln ändern) haben je einen Punkt → direkt; Ablage gruppiert
      ...gruppe(GRUPPE.inhalt, [istSchulordner((slots.ordner || []).find(o => o.id === x.ordner))
        ? { label: istTest(x) ? "📝 Schulaufgabe ändern" : "📝 Wörter ändern", fn: () => istTest(x) ? app.setSchulFenster({ ordnerId: x.ordner, id: x.id }) : app.starteAufgabe({ ordnerId: x.ordner, id: x.id }) }   // 503; 516: Aufgabe im Quiz-Tab
        : { label: "📝 Vokabeln ändern", fn: () => aendereQuizVokabeln(x.id) }]),
      ...gruppe(GRUPPE.ablage, [
        { label: "✎ Umbenennen", fn: () => setSlotUmbenennen({ id: x.id, name: x.name }) },
        { label: "⧉ Duplizieren", fn: () => setSlotUmbenennen({ id: x.id, name: kopieName(x.name), kopie: true }) },
        { label: "⇄ Verschieben", fn: () => { setMultiAuswahl(null); setSlotSortModus(true); setSlotAuswahl([x.id]); } },
        { label: "📁 In Ordner…", fn: () => setInGruppe({ ids: [x.id], name: "" }) },
        ordnerOffen && { label: "↑ Aus dem Ordner", fn: () => verschiebeInOrdner([x.id], hoch) },
        { label: "🗑 Löschen", gefahr: true, fn: () => setLoescheSlotNr({ typ: 'gespeichert', id: x.id }) },
      ]),
      { label: "☑ Auswählen", behalten: true, fn: () => { setSlotSortModus(false); setMultiAuswahl([x.id]); } },
    ];
    // Auswahl-Tafel: ein Quiz → ihr Menü, mehrere → Aktionen für die Auswahl
    // 241: „☑ Alle auswählen“ (sichtbare Quiz dieser Ebene) unter Ablage; „Auswahl beenden“ entfällt (Quiz/Listen-Knopf beendet sie)
    const alleWahl = { label: "☑ Alle auswählen", behalten: true, fn: () => (auswahlTafelRef.current = "slot", setMultiAuswahl(a => [...(a || []), ...slotSichtbarRef.current.filter(id => !(a || []).includes(id))])) };   // Tafel geht mit der neuen Auswahl wieder auf
    const tafelInhalt = ids => {
      const o = ids.length === 1 && (slots.ordner || []).find(y => y.id === ids[0]);
      if (o) return { text: `📁 ${o.name}`, aktionen: inGruppe(ordnerMenue(o, kinderVon(o.id)), GRUPPE.ablage, alleWahl) };
      const x = ids.length === 1 && slots.gespeichert.find(g => g.id === ids[0]);
      if (x) return { text: x.name, aktionen: [...inGruppe(einzelMenue(x).filter(a => a.label !== "☑ Auswählen"), GRUPPE.ablage, alleWahl), { label: "↔ Von–Bis", behalten: true, fn: () => setVonBis({ art: "slot", id: x.id }) }] };
      return ids.length ? { text: `${ids.length} ausgewählt: ${wahlNamen(ids)}`, aktionen: inGruppe(wahlMenue(ids), GRUPPE.ablage, alleWahl) } : { text: "Nichts ausgewählt – Quiz antippen", aktionen: [] };
    };
    auswahlTafelDaten.current.slot = () => multiAuswahl && mitSchalterRaster(app, tafelInhalt(multiAuswahl), "slot", wahlQuiz(multiAuswahl));
    // Ziehen: diese Kacheln wandern mit; über einer anderen verweilen bildet eine Gruppe (nur oberste Ebene, keine Gruppen in Gruppen)
    const ziehIds = slotDragId ? (slotAuswahl.includes(slotDragId) ? slotAuswahl : [slotDragId]) : [];
    const rueckS = !slotDragId || gruppenZiel === slotDragZiel ? new Set()   // 246: Vorschau
      : lueckenlos ? (slotDragZiel && !slotDragZiel.startsWith("raus") ? rueckendeInReihe(reihe.map(x => x.id), ziehIds, platzMap.get(slotDragZiel)?.id ?? null) : new Set())   // 392
      : rueckendeIds(raster.gespeichert, ziehIds, slotDragZiel);
    const gruppierbar = !!slotDragId;   // 193: Ring nur, wenn der Verweil-Effekt ein Ziel setzt (prüft Tiefe und Ordner)
    // 375/384: antippen wählt nur dieses Quiz aus und lädt es sofort (die Auswahl bleibt offen, kurz halten nimmt weitere dazu);
    // hat das geladene Quiz eine geänderte, ungespeicherte Vokabelauswahl, nur auswählen – geladen wird dann über den Kopf
    const tippeSlot = x => {
      if (schule && tab !== "statistik") { leuchte(`slot:${x.id}`); return; }   // 584 (nicht in der Statistik – dort zeigt Antippen die Statistik der Aufgabe): im Schulordner markiert Antippen nur (kurzes Aufleuchten) – keine Auswahl, nichts geladen
      auswahlTafelRef.current = "slot"; setSlotVorschauListe(false); setSlotVorschau(null); setMultiAuswahl([x.id]); leuchte(`slot:${x.id}`);
      if (vokabelgruppeGeaendert) { setQuizGrund(true); setQuizNegativ(true); setQuizHeuteEinschliessen(false); setQuizFaellig(x.konfiguration?.faellig || faelligStandard()); return; }
      onLaden("gespeichert", x.id); clearTimeout(slotZuTimerRef.current);
    };
    const tippeImRaster = (x, platz) => {
      if (slotGezogenRef.current) { slotGezogenRef.current = false; return; }
      if (x) { setSlotAuswahl(a => a.includes(x.id) ? a.filter(v => v !== x.id) : [...a, x.id]); return; }
      if (slotAuswahl.length) { merkeVerschieben(); setzeSlotPlaetze(slotAuswahl, platz); }   // 239
    };
    const zellen = [];
    for (let z = 0; z < zeilenAnzeige; z++) for (let sp = 0; sp < anzSpalten; sp++) {
      const key = `${z}|${sp}`;
      const x = platzMap.get(key);
      const ziel = slotDragZiel === key && slotDragId && slotDragId !== x?.id;
      if (x && sichtbarE(x)) {
        const kinder = x.istOrdner ? kinderVon(x.id) : null;
        const pct = x.istOrdner
          ? (kinder.length ? Math.round(kinder.reduce((a, k) => a + lernstand(k).uebersetzung.pct, 0) / kinder.length) : 0)
          : Math.round(lernstand(x).uebersetzung.pct);
        // 200: Ordner – Anteil über alle Vokabeln darin (samt Unterordnern), jede Vokabel einmal
        const heuteG = x.istOrdner
          ? heuteAnteil([...new Map(kinder.flatMap(kachelVoks).filter(y => !y.herausgenommen).map(y => [y._key, y])).values()], heuteFeld, einstellungen.gelerntSchwelle ?? 0, true, true)
          : heuteProzent(x);
        const heuteP = Math.round(heuteG);
        const multiNr = multiAuswahl ? multiAuswahl.indexOf(x.id) + 1 : 0;
        // geladenes Multiquiz (nichts angetippt): seine Quiz angewählt, mit Nummer
        const multiTeile = !multiAuswahl && !slotVorschau ? (multiVonSlot(slotRef) || []).map(m => m.id) : [];
        const teilNr = multiTeile.indexOf(x.id) + 1;
        const verweilen = ziel && gruppierbar && verweilGeht(false, x.id, ziehIds);
        // 210: Vokabelzahl rechtsbündig in der Namenszeile (Ordner: jede Vokabel einmal); eng (ab 2 Spalten): „Q.“ / „V.“
        const vokAnz = x.istOrdner ? new Set(kinder.flatMap(kachelVoks).map(y => y._key)).size : kachelVoks(x).length;
        // 276: fällige – Ordner: jede Vokabel einmal
        const fVoks = (x.istOrdner ? [...new Map(kinder.flatMap(kachelVoks).map(y => [y._key, y])).values()] : kachelVoks(x)).filter(y => !y.herausgenommen);
        const fN = faelligZahl(fVoks, einstellungen.gelerntSchwelle ?? 0);
        const schulEintrag = schule && !x.istOrdner;   // 503: Kopf „Mo 14.12. heute“, darunter der Name (wenn nicht nur das Datum)
        const sd = schulEintrag ? eintragDatum(x) : null;
        const gelerntN = schulEintrag ? Math.round(pct / 100 * fVoks.length) : 0;
        const test = schulEintrag && istTest(x);   // 503 (2b): Schulaufgabe – „Ex Fr 18.12. in 4 Tagen“, darunter der Schwerpunkt
        const inhalt = schulEintrag ? (<>
          <span className="raster-kopf">
            <span className="raster-name" data-schul-datum={sd} data-schul-test={test ? x.schule.art : undefined}><b>{test ? `${testArtName(x.schule.art)} ` : ""}{datumKurz(sd)}</b> <span className="schul-relativ">{relativTag(sd)}</span></span>
            <span className="raster-anz" data-vok-anzahl={vokAnz}>{zahlDe(gelerntN)}/{zahlDe(vokAnz)}</span>
          </span>
          {test ? <span className="schul-unter" data-schul-name>{x.name !== testName(x.schule.art, sd) ? `${x.name} · ` : ""}Schwerpunkt · {(x.schule.aufgaben || []).length} {(x.schule.aufgaben || []).length === 1 ? "Aufgabe" : "Aufgaben"}</span>
            : x.name !== datumName(sd) && <span className="schul-unter" data-schul-name>{x.name}</span>}
          <span className="raster-fuss" data-kachel-balken={pct} {...ttFeld(`Gelernt: ${gelerntN} von ${vokAnz} Wörtern${fN ? ` · ${fN} fällig` : ""}`)}>
            {kachelBalken(pct, fN, fVoks.length)}
            {pct >= 100 && <span className="kachel-voll" title="100 % gelernt">✓</span>}
          </span>
        </>) : (<>
          <span className="raster-kopf">
            <span className="raster-name">{x.istOrdner && <span aria-hidden="true">{istSchulordner(x) ? mitSymbolen("🎓 ") : "📁 "}</span>}{x.multi && <span aria-hidden="true">🧩 </span>}{x.name}{x.istOrdner && <span className="ordner-anzahl" data-ordner-anzahl={kinder.length}> · {kinder.length} {kurzText ? "Q." : "Quiz"}</span>}</span>
            <span className="raster-anz" data-vok-anzahl={vokAnz}>{zahlDe(vokAnz)} {kurzText ? "V." : "Vokabeln"}</span>
          </span>
          <span className="raster-fuss" data-kachel-balken={pct} {...ttFeld(`Lernfortschritt Übersetzung: ${pct} %${fN ? ` · davon ${fN} fällig (hohler Anfang des Balkens)` : ""}`)}>
            {kachelBalken(pct, fN, fVoks.length)}
            {pct >= 100 && <span className="kachel-voll" title="100 % gelernt">✓</span>}
          </span>
        </>);
        zellen.push(slotSortModus ? (
          <button key={key} data-raster-zelle={key} data-slot-id={x.id} data-ordner-id={x.istOrdner ? x.id : undefined} data-rueckt={rueckS.has(x.id) ? "" : undefined} className={`slot-chip belegt raster-chip${x.istOrdner ? " ordner-kachel" : ""}`}
            style={{touchAction:"none", cursor:"grab",
              ...(slotAuswahl.includes(x.id) ? {boxShadow:"0 0 0 2px var(--karte), 0 0 0 5px var(--bestaetigen)"} : {}),
              ...(slotDragId && (slotDragId === x.id || (slotAuswahl.includes(slotDragId) && slotAuswahl.includes(x.id))) ? {opacity:0.4, borderStyle:"dashed"} : {}),
              position:"relative",
              ...(ziel ? {outline:"3px dashed var(--bestaetigen)", outlineOffset:-3} : {})}}
            onPointerDown={e => { slotZiehenRef.current = { id: x.id, x: e.clientX, y: e.clientY, aktiv: false }; }}
            onClick={() => tippeImRaster(x, x.platz)}
            {...tt(`${x.name} – antippen markiert (mehrere möglich), dann freien Platz antippen; oder direkt ziehen – markierte wandern zusammen`)}>
            {inhalt}
            {slotAuswahl.includes(x.id) && <span className="auswahl-nr" data-auswahl-nr>{slotAuswahl.indexOf(x.id) + 1}</span>}
            {verweilen ? (
              <span className={`gruppen-ring${gruppenZiel === key ? " fertig" : ""}`} data-gruppen-ring={gruppenZiel === key ? "fertig" : "laeuft"}>
                <svg viewBox="0 0 36 36"><circle cx="18" cy="18" r="15"/></svg><span data-ring-symbol={gruppenZiel === key ? "ordner" : "einfuegen"}>{gruppenZiel === key ? "📁" : "↓"}</span>
              </span>
            ) : null}
          </button>
        ) : x.istOrdner ? (
          <button key={key} data-raster-zelle={key} data-slot-id={x.id} data-ordner-id={x.id} data-kachel-geste="ordner" data-kachel-zieh="" data-angehoben={angehoben === x.id ? "" : undefined} data-rueckt={rueckS.has(x.id) ? "" : undefined}
            data-multi-nr={multiNr || undefined} data-auswahl-durchlass
            className={`slot-chip belegt raster-chip ordner-kachel${istSchulordner(x) ? " schul-kachel" : ""}${slotRef?.typ === "gespeichert" && kinder.some(k => k.id === slotRef.id) ? " ordner-aktiv" : ""}${multiNr || (lasso?.art === "slot" && lasso.ids.includes(x.id)) ? " kachel-gewaehlt" : ""}`}
            data-heute={heuteP}
            style={{position:"relative", ...heuteFuellung(heuteG)}}
            onClick={() => { if (slotGezogenRef.current) { slotGezogenRef.current = false; return; } setSlotOrdner(x.id); }}   // 234: öffnen – die Auswahl endet (Ebene wechselt)
            {...(() => {
              const tafel = tafelInhalt(multiAuswahl ? wahlMit(x) : [x.id]);
              return tt(`Ordner „${x.name}“ mit ${kinder.length} Quiz – antippen öffnet ihn; kurz halten: auswählen (zählt mit seinem ganzen Inhalt); lang halten: verschieben`, tafel.aktionen,
                { langText: tafel.text, auswahl: auswahlTafel("slot"), beimMenue: () => wahlUmschaltenRef.current("slot", x.id), eigeneGeste: true });
            })()}>
            {inhalt}
            {multiNr ? <span className="auswahl-nr">{multiNr}</span> : null}
          </button>
        ) : (
          <button key={key} data-raster-zelle={key} data-slot-id={x.id} data-multi-nr={multiNr || undefined} data-auswahl-durchlass
            data-kachel-geste="slot" data-kachel-zieh="" data-angehoben={angehoben === x.id ? "" : undefined} data-rueckt={rueckS.has(x.id) ? "" : undefined}
            data-heute={heuteP}
            className={`slot-chip belegt raster-chip${schulEintrag ? " schul-eintrag" : ""}${schulEintrag && istTest(x) ? " schul-test" : ""}${
              multiNr || teilNr || (lasso?.art === "slot" && lasso.ids.includes(x.id)) || (!multiAuswahl && (slotVorschau ? slotVorschau.typ === "gespeichert" && slotVorschau.id === x.id : slotRef?.typ === "gespeichert" && slotRef?.id === x.id)) ? " kachel-gewaehlt" : ""}${blitzt(`slot:${x.id}`)}`}
            data-vorschau={(slotVorschau?.typ === "gespeichert" && slotVorschau.id === x.id) || (multiAuswahl?.length === 1 && multiAuswahl[0] === x.id) ? "" : undefined}
            style={{...chipStil('gespeichert', x.id, slotRef), position:"relative",
              ...heuteFuellung(heuteG)}}
            onClick={() => vonBis?.art === "slot" ? wahlUmschaltenRef.current("slot", x.id)   // 243: Von–Bis – antippen wählt das Ende
              : tippeSlot(x)}   // 375: antippen wählt nur diese Kachel aus (Mehrfachauswahl beginnt bzw. beginnt neu); übernehmen über den Kopf
            {...(() => {
              // Rechtsklick: Quiz kommt in die Auswahl (bzw. heraus), die Tafel bleibt unten offen;
              // Touch (234): kurz halten wählt aus (weiterfahren sammelt ein), lang halten verschiebt
              const tafel = tafelInhalt(multiAuswahl ? wahlMit(x) : [x.id]);
              return tt(schulEintrag ? `${x.name} – lang drücken: Wörter ändern, Löschen …; abgefragt wird über die Tagesansicht (Vokabelzahl oben)`
                : `${x.name} – antippen: nur dieses auswählen und laden; kurz halten: dazu/heraus, weiterfahren: einsammeln; mehrere übernehmen mit dem Namen im Kopf; lang halten: verschieben`, tafel.aktionen,
               { langText: tafel.text, auswahl: auswahlTafel("slot"),
                 beimMenue: () => wahlUmschaltenRef.current("slot", x.id),
                 eigeneGeste: true });
            })()}>
            {inhalt}
            {multiNr || teilNr ? <span className="auswahl-nr" data-teil-nr={teilNr || undefined}>{multiNr || teilNr}</span> : null /* gleiche Kind-Struktur wie im Verschieben-Modus (Markierungsnummer) – sonst baut React den Inhalt neu auf und ein laufendes Ziehen verliert den Finger */}
          </button>
        ));
      } else if (x) {
        // Eintrag einer anderen Sprache: Platz belegt, aber hier nicht bedienbar
        zellen.push(<div key={key} className="raster-leer" style={{opacity: slotSortModus ? 0.6 : 0, fontSize:"0.65rem", color:"var(--text3)"}}>{schulWeg(x) ? "🎓 Schule" : "andere Sprache"}</div>);
      } else if (slotSortModus) {
        zellen.push(<div key={key} data-raster-zelle={key} className="raster-leer"
          style={{borderStyle:"dashed", cursor: slotAuswahl.length ? "pointer" : "default",
            ...(ziel ? {borderColor:"var(--bestaetigen)", background:"var(--haupt-flaeche)"} : {})}}
          onClick={() => tippeImRaster(null, { z, s: sp })}
          {...tt("Freier Platz – markierte Pakete hier untereinander einsetzen (oder Pakete hierher ziehen)")}/>);
      } else {
        // 194: freier Platz – lang drücken: neuer (leerer) Ordner genau hier; im leeren Ordner gestrichelt sichtbar
        zellen.push(<div key={key} className="raster-leer" data-freier-platz={key} style={ebeneLeer ? {borderStyle:"dashed", opacity:0.5} : {border:"none"}}
          {...tt("Freier Platz – lang drücken: Menü dieser Ebene (Neues landet genau hier)",
            slotEbenenMenue(ordnerOffen?.id || null, { platz: lueckenlos ? null : { z, s: sp }, ohneNeu: tab === "statistik" }))}/>);   // 247; 256
      }
    }
    return (<>
      <div style={{margin:`0 ${abstand}px 12px`}}>
        {/* 548/549: im Schulordner entweder die Tagesansicht oder die Aufgabenliste (Umschalter links im Kopf) */}
        {schule && !app.schulListe && (tab === "quiz" || tab === "statistik") && SchulPlan(app, ordnerOffen, tab === "statistik")}   {/* 522: in der Statistik nur ansehen */}
        {schule && app.schulListe && tab === "quiz" && (
          <div className="schul-aktionen" data-schul-aktionen>
            {istNebula(einstellungen) && lernRegeln(einstellungen).reise && lernRegeln(einstellungen).reiseRampe && <button className="schul-neu schul-zur-rampe" data-schul-rampe onClick={() => app.setSchulListe(false)} aria-label="Zurück" {...tt("Zurück zur Startrampe")}>‹</button>}
            <button className="schul-neu" data-schul-neu="aufgabe" onClick={() => app.starteAufgabe({ ordnerId: ordnerOffen.id })}
              {...tt("Neue Aufgabe: erst die Listen (die der letzten Aufgabe sind angehakt), dann die Wörter, die heute aufgegeben wurden – Datum ist eingetragen; Wörter antippen, lang drücken für Von–Bis")}>＋ Aufgegeben</button>
            <button className="schul-neu schul-neu-test" data-schul-neu="test" onClick={() => app.setSchulFenster({ ordnerId: ordnerOffen.id, typ: "test" })}
              {...tt("Neue Schulaufgabe, Ex oder Test: Termin und Schwerpunkt – davor wird gezielt geübt")}>＋ Schulaufgabe</button>
          </div>
        )}
        {zellen.length > 0 && (!schule || app.schulListe) && (
          <div className={`slot-raster${anzSpalten >= 4 ? " schmal" : ""}${schule ? " zeitleiste" : ""}`} data-zeitleiste={schule ? "" : undefined} data-lasso={slotSortModus ? undefined : "slot"} data-raster-spalten-anz={anzSpalten} style={{gridTemplateColumns:`repeat(${anzSpalten}, minmax(0, 1fr))`}}>
            {zellen}
          </div>
        )}
      </div>
      {verlauf.length > 0 && !slotSortModus && !ordnerOffen && (
        <div style={{margin:`0 ${abstand}px 14px`, paddingTop:10, borderTop:"1px dashed var(--rahmen)"}}>
          <button data-verlauf-kopf={verlaufOffen ? "offen" : "zu"} onClick={() => setVerlaufOffen(v => !v)}
            style={{...label, marginBottom: verlaufOffen ? 6 : 0, background:"none", border:"none", padding:"4px 0", cursor:"pointer", display:"flex", alignItems:"center", gap:6, width:"100%", fontFamily:"inherit"}}
            {...tt(verlaufOffen ? "Verlauf einklappen" : `Verlauf: die letzten ${verlauf.length} Abfragen ohne gespeichertes Quiz`)}>🕘 Verlauf · letzte Abfragen ({verlauf.length}) <span style={{marginLeft:"auto"}}>{verlaufOffen ? "▲" : "▼"}</span></button>
          {verlaufOffen && <div data-verlauf-raster style={{display:"grid", gridTemplateColumns:"repeat(2, minmax(0, 1fr))", gap:6}}>
            {verlauf.map(x => renderSlotChip(x.id, slotChipLabel(x),
              () => { leuchte(`verlauf:${x.id}`); setSlotVorschauListe(false); setSlotVorschau({ typ: "verlauf", id: x.id }); },
              { ...chipStil('verlauf', x.id, slotRef), ...(slotVorschau?.typ === "verlauf" && slotVorschau.id === x.id ? {boxShadow:"0 0 0 2px var(--karte), 0 0 0 5px var(--bestaetigen)", background:"color-mix(in srgb, var(--bestaetigen) 22%, var(--karte))"} : {}) }, "verlauf"))}
          </div>}
        </div>
      )}
    </>);
  }
