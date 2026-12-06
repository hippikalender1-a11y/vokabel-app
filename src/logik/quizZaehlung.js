import { quizMenge } from "./quizMenge.js";
import { SK, lsLesen } from "../speicher.js";
import { antwortSpaltenFuer, langStufeVon, tagesSperre, vokStand, zuLernenAnzahl } from "../quiz.jsx";
import { SPRACH_KUERZEL, listeSprache, sprachInfo } from "../sprache.js";

// 445: Quiz-Zählung aus App.jsx (Aufteilung, Schritt 2) – Feld der Abfrageart, Optionen der zentralen Zählung (logik/quizMenge.js),
// Fällige der Auswahl und außerhalb, Zählung für die Auswahl-Tafel, Fällige je Sprache. app = die Namen der Komponente.

export function quizFeldJetzt(app) {
  const { quizModus, quizAntwortTypenGeordnet, quizSpalteModus } = app;
  if (quizModus === "diktat") return "diktatFortschritt";
  return quizModus !== "rotierend" && quizAntwortTypenGeordnet.length > 0 && quizAntwortTypenGeordnet.every(t => quizSpalteModus[t] === "akzent") ? "akzentFortschritt" : "fortschritt";
}

export function quizMengeFuer(app, voks, { feld: feldWahl = null, laufend = null, fp = null, heuteDazu = false } = {}) {
  const { einstellungen, quizFeldJetzt, faelligePool, quizGelerntEinschliessen, quizGrund, quizLernFilter, quizFaellig, quizHeuteEinschliessen, abfrageZielModus, abfrageZielScoreTyp, abfrageZielScore, begrenzeOhneAkzent, quizAntwortTypenGeordnet } = app;
  const feld = feldWahl || quizFeldJetzt();   // Feld der eingestellten Abfrageart, falls nicht vorgegeben
  const schwelle = einstellungen.gelerntSchwelle ?? 0;
  const mitFaelligen = feld === "fortschritt" && schwelle > 0;
  const pool = fp || (mitFaelligen ? faelligePool(voks) : { eigene: [], fremde: [] });
  const gelerntDabei = v => quizGelerntEinschliessen && schwelle > 0 && (v[feld]?.score ?? -Infinity) >= schwelle;   // eingeschaltete Gelernte: keine Score-Grenze
  const festeIds = laufend && Object.keys(laufend.startScores || {}).length > 0 ? new Set(Object.keys(laufend.startScores)) : null;
  const m = quizMenge({ voks, feld, schwelle, eigene: mitFaelligen ? pool.eigene : [], fremde: mitFaelligen ? pool.fremde : [], grund: quizGrund, lernFilter: quizLernFilter,
    stufe: langStufeVon(quizGelerntEinschliessen, quizFaellig.an), eigeneAnteil: quizFaellig.eigeneAnteil ?? null,
    fremdeAn: quizFaellig.modus === "sprache", fremdeAnteil: quizFaellig.anteil, heuteAn: quizHeuteEinschliessen || heuteDazu, heuteSperre: tagesSperre(),
    zielOk: feld !== "diktatFortschritt" && abfrageZielModus === "score" && abfrageZielScoreTyp !== "session" ? v => gelerntDabei(v) || (v[feld]?.score ?? 0) < abfrageZielScore : null,
    begrenze: feld === "akzentFortschritt" ? a => begrenzeOhneAkzent(a, quizAntwortTypenGeordnet, festeIds) : null,
    ...(laufend ? { abgefragt: laufend.abgefragt, faelligAbgefragt: laufend.faelligIds, zuLernenAbgefragt: laufend.zuLernenIds } : {}) });
  return { ...m, fp: pool };
}

export function faelligePool(app, basisVoks) {
  const { einstellungen, quizModus, quizAusgewaehlt, quizAntwortTypenGeordnet, quizSpalteModus, quizFrageTyp, quizRegeln, quizTabListen, spracheVonListe, listenIndex, getKombinierteListe } = app;
  const leer = { eigene: [], fremde: [] };
  const schwelle = einstellungen.gelerntSchwelle ?? 0;
  if (schwelle <= 0 || quizModus === "diktat") return leer;
  const spalten = quizModus === "rotierend" ? quizAusgewaehlt : quizAntwortTypenGeordnet;
  if (quizModus !== "rotierend" && spalten.length && spalten.every(t => quizSpalteModus[t] === "akzent")) return leer;   // Akzente: keine Fälligen
  const alleAbfragbar = quizModus === "rotierend" ? quizAusgewaehlt : [quizFrageTyp, ...quizAntwortTypenGeordnet].filter(Boolean);
  const akzentOhne = !quizRegeln().akzentOhneMischen;
  const jetzt = Date.now();
  const ok = v => !v.herausgenommen && alleAbfragbar.every(t => v[t]) && vokStand(v.fortschritt, schwelle, jetzt).faellig   // 446
    && antwortSpaltenFuer(v, spalten, quizSpalteModus, akzentOhne).length > 0;
  const ordne = a => a.sort((x, y) => (x.fortschritt?.stufeSeit || x.fortschritt?.letzteAbfrage || "").localeCompare(y.fortschritt?.stufeSeit || y.fortschritt?.letzteAbfrage || ""));
  const eigene = ordne(basisVoks.filter(ok));
  let fremde = [];
  if (quizTabListen.length) {   // auch ausgeschaltet – der Knopf zeigt, wie viele dazukämen
    const basis = new Set(basisVoks.map(v => v.id)), sprachen = new Set(quizTabListen.map(spracheVonListe));
    const ids = listenIndex.filter(l => sprachen.has(listeSprache(l))).map(l => l.id);   // auch die geladenen (außerhalb des Bereichs)
    fremde = ordne((getKombinierteListe(ids)?.vokabeln || []).filter(v => !basis.has(v.id) && ok(v)));
  }
  return { eigene, fremde };
}

export function schalterZaehlung(app, quizIds, art = "slot") {   // 288: art "liste" – quizIds sind dann Listen-IDs (ganze Listen)
  const { einstellungen, gleicheListen, tafelBereich, getSlotEintrag, quizFaellig, listenIndex, quizGelerntEinschliessen, quizMengeFuer, quizGrund, quizLernFilter } = app;
  const schwelle = einstellungen.gelerntSchwelle ?? 0, jetzt = Date.now();
  const vonListe = id => lsLesen(SK.liste(id))?.vokabeln || [];
  const voks = new Map();
  const tb = art === "liste" && gleicheListen(tafelBereich?.ids, quizIds) ? [...tafelBereich.auswahl] : null;   // 297/298: Bereich aus der Tafel
  quizIds.forEach(qid => { const k = art === "konfig" ? qid : art === "liste" ? (tb ? { listenIds: [qid], bereichTyp: "bereich", vokabelAuswahl: tb } : { listenIds: [qid] })
    : getSlotEintrag("gespeichert", qid)?.konfiguration || {};
    const a = k.bereichTyp === "bereich" && k.vokabelAuswahl?.length ? new Set(k.vokabelAuswahl) : null;
    (k.listenIds || []).forEach(lid => vonListe(lid).forEach(v => { const key = `${lid}__${v.id}`; if (!v.herausgenommen && (!a || a.has(key))) voks.set(key, v); })); });
  const faellig = v => vokStand(v.fortschritt, schwelle, jetzt).faellig;   // 446
  // 440: dieselbe zentrale Berechnung wie Übersicht und Quiz-Start (logik/quizMenge.js)
  const liste = [...voks].map(([id, v]) => ({ ...v, id }));
  const eigene = liste.filter(faellig);
  const fremde = [];   // 313: fällige außerhalb der Auswahl
  if (quizFaellig.modus === "sprache" && schwelle > 0) {
    const eigeneL = new Set([...voks.keys()].map(k => k.split("__")[0]));
    const sprachen = new Set(listenIndex.filter(l => eigeneL.has(l.id)).map(listeSprache));
    listenIndex.filter(l => sprachen.has(listeSprache(l))).forEach(l => vonListe(l.id).forEach(v => { const id = `${l.id}__${v.id}`;
      if (!v.herausgenommen && !voks.has(id) && faellig(v)) fremde.push({ id }); }));
  }
  const stufe = langStufeVon(quizGelerntEinschliessen, quizFaellig.an);
  const m = quizMengeFuer(liste, { fp: { eigene, fremde } });   // 440: Feld der eingestellten Abfrageart (Diktat, Akzente) wie in der Übersicht
  const anz = { ...m.anz, heute: m.k.heute.length, eigeneF: eigene.length };
  const auswahlAlle = anz.nie + anz.abgefragt + anz.negativ, auswahlAbgefragt = anz.abgefragt + anz.negativ;
  const zuLernen = zuLernenAnzahl(anz, quizGrund === "abgefragt" ? quizLernFilter.filter(g => g !== "nie") : quizLernFilter);   // 400
  const dazu = m.k.faellig.length + m.k.langzeit.length;
  return { ...anz, auswahlAlle, auswahlAbgefragt, zuLernen, stufe, pool: fremde.length, fremde: m.k.langzeit.length, faellig: dazu, faelligDazu: m.k.faellig.length,
    regulaer: m.neue.length, summe: m.offen, faelligMoeglich: schwelle > 0 };
}

export function faelligJeSprache(app) {
  const { einstellungen, vorhandeneSprachen, listenIndex } = app;
  const schwelle = einstellungen.gelerntSchwelle ?? 0, jetzt = Date.now();
  if (schwelle <= 0) return [];
  return vorhandeneSprachen.map(s => ({ code: s.code, kurz: SPRACH_KUERZEL[s.code] || sprachInfo(s.code).name,
    n: listenIndex.filter(l => listeSprache(l) === s.code).reduce((a, l) => a + (lsLesen(SK.liste(l.id))?.vokabeln || [])
      .filter(v => !v.herausgenommen && vokStand(v.fortschritt, schwelle, jetzt).faellig).length, 0) }));   // 446
}
