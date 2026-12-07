import { quizMenge, type QuizMenge } from "./quizMenge.ts";
import { SK, lsLesen } from "../speicher.js";
import { antwortSpaltenFuer } from "../quiz.jsx";
import { langStufeVon, tagesSperre, vokStand, zuLernenAnzahl } from "./lernstand.ts";
import { SPRACH_KUERZEL, listeSprache, sprachInfo } from "../sprache.js";
import type { FortschrittFeld, Grund, Vokabel, ZuLernenGruppe } from "../typen.ts";

// 445: Quiz-Zählung aus App.jsx (Aufteilung, Schritt 2) – Feld der Abfrageart, Optionen der zentralen Zählung (logik/quizMenge.ts),
// Fällige der Auswahl und außerhalb, Zählung für die Auswahl-Tafel, Fällige je Sprache.
// app = das zentrale Objekt der Komponente; die Typen unten nennen genau, was jede Funktion daraus braucht.

type Einstellungen = { gelerntSchwelle?: number };
type ListenEintrag = { id: string; sprache?: string };
type SpalteModus = Record<string, unknown>;
type Konfiguration = { listenIds?: string[]; bereichTyp?: string; vokabelAuswahl?: string[] };
export type FaelligPool = { eigene: Vokabel[]; fremde: Vokabel[] };
type Laufend = { startScores?: Record<string, unknown>; abgefragt?: string[]; faelligIds?: string[]; zuLernenIds?: string[] } | null;

export interface FeldApp { quizModus: string; quizAntwortTypenGeordnet: string[]; quizSpalteModus: SpalteModus }

/** Feld des Fortschritts der eingestellten Abfrageart */
export function quizFeldJetzt(app: FeldApp): FortschrittFeld {
  const { quizModus, quizAntwortTypenGeordnet, quizSpalteModus } = app;
  if (quizModus === "diktat") return "diktatFortschritt";
  return quizModus !== "rotierend" && quizAntwortTypenGeordnet.length > 0 && quizAntwortTypenGeordnet.every(t => quizSpalteModus[t] === "akzent") ? "akzentFortschritt" : "fortschritt";
}

export interface MengeApp {
  einstellungen: Einstellungen;
  quizFeldJetzt: () => FortschrittFeld;
  faelligePool: (voks: Vokabel[]) => FaelligPool;
  quizGelerntEinschliessen: boolean;
  quizGrund: Grund;
  quizLernFilter: ZuLernenGruppe[];
  quizFaellig: { an: boolean; eigeneAnteil?: number | null; modus: string; anteil: number };
  quizHeuteEinschliessen: boolean;
  abfrageZielModus: string;
  abfrageZielScoreTyp: string;
  abfrageZielScore: number;
  begrenzeOhneAkzent: (voks: Vokabel[], spalten: string[], festeIds: Set<string> | null) => Vokabel[];
  quizAntwortTypenGeordnet: string[];
}
export type MengeMitPool = QuizMenge & { fp: FaelligPool };

/** Optionen der zentralen Zählung aus dem Zustand der Komponente */
export function quizMengeFuer(app: MengeApp, voks: Vokabel[], { feld: feldWahl = null, laufend = null, fp = null, heuteDazu = false }:
  { feld?: FortschrittFeld | null; laufend?: Laufend; fp?: FaelligPool | null; heuteDazu?: boolean } = {}): MengeMitPool {
  const { einstellungen, quizFeldJetzt, faelligePool, quizGelerntEinschliessen, quizGrund, quizLernFilter, quizFaellig, quizHeuteEinschliessen, abfrageZielModus, abfrageZielScoreTyp, abfrageZielScore, begrenzeOhneAkzent, quizAntwortTypenGeordnet } = app;
  const feld = feldWahl || quizFeldJetzt();   // Feld der eingestellten Abfrageart, falls nicht vorgegeben
  const schwelle = einstellungen.gelerntSchwelle ?? 0;
  const mitFaelligen = feld === "fortschritt" && schwelle > 0;
  const pool = fp || (mitFaelligen ? faelligePool(voks) : { eigene: [], fremde: [] });
  const score = (v: Vokabel) => (v[feld] as { score?: number } | null | undefined)?.score;
  const gelerntDabei = (v: Vokabel) => quizGelerntEinschliessen && schwelle > 0 && (score(v) ?? -Infinity) >= schwelle;   // eingeschaltete Gelernte: keine Score-Grenze
  const festeIds = laufend && Object.keys(laufend.startScores || {}).length > 0 ? new Set(Object.keys(laufend.startScores || {})) : null;
  const m = quizMenge({ voks, feld, schwelle, eigene: mitFaelligen ? pool.eigene : [], fremde: mitFaelligen ? pool.fremde : [], grund: quizGrund, lernFilter: quizLernFilter,
    stufe: langStufeVon(quizGelerntEinschliessen, quizFaellig.an), eigeneAnteil: quizFaellig.eigeneAnteil ?? null,
    fremdeAn: quizFaellig.modus === "sprache", fremdeAnteil: quizFaellig.anteil, heuteAn: quizHeuteEinschliessen || heuteDazu, heuteSperre: tagesSperre(),
    zielOk: feld !== "diktatFortschritt" && abfrageZielModus === "score" && abfrageZielScoreTyp !== "session" ? v => gelerntDabei(v) || (score(v) ?? 0) < abfrageZielScore : null,
    begrenze: feld === "akzentFortschritt" ? a => begrenzeOhneAkzent(a, quizAntwortTypenGeordnet, festeIds) : null,
    ...(laufend ? { abgefragt: laufend.abgefragt, faelligAbgefragt: laufend.faelligIds, zuLernenAbgefragt: laufend.zuLernenIds } : {}) });
  return { ...m, fp: pool };
}

export interface PoolApp {
  einstellungen: Einstellungen;
  quizModus: string;
  quizAusgewaehlt: string[];
  quizAntwortTypenGeordnet: string[];
  quizSpalteModus: SpalteModus;
  quizFrageTyp: string;
  quizRegeln: () => { akzentOhneMischen?: boolean };
  quizTabListen: string[];
  spracheVonListe: (id: string) => string;
  listenIndex: ListenEintrag[];
  getKombinierteListe: (ids: string[]) => { vokabeln: Vokabel[] } | null;
}

/** Fällige der Auswahl (eigene) und außerhalb in derselben Sprache (fremde, Langzeitgedächtnis) */
export function faelligePool(app: PoolApp, basisVoks: Vokabel[]): FaelligPool {
  const { einstellungen, quizModus, quizAusgewaehlt, quizAntwortTypenGeordnet, quizSpalteModus, quizFrageTyp, quizRegeln, quizTabListen, spracheVonListe, listenIndex, getKombinierteListe } = app;
  const leer: FaelligPool = { eigene: [], fremde: [] };
  const schwelle = einstellungen.gelerntSchwelle ?? 0;
  if (schwelle <= 0 || quizModus === "diktat") return leer;
  const spalten = quizModus === "rotierend" ? quizAusgewaehlt : quizAntwortTypenGeordnet;
  if (quizModus !== "rotierend" && spalten.length && spalten.every(t => quizSpalteModus[t] === "akzent")) return leer;   // Akzente: keine Fälligen
  const alleAbfragbar = quizModus === "rotierend" ? quizAusgewaehlt : [quizFrageTyp, ...quizAntwortTypenGeordnet].filter(Boolean);
  const akzentOhne = !quizRegeln().akzentOhneMischen;
  const jetzt = Date.now();
  const ok = (v: Vokabel) => !v.herausgenommen && alleAbfragbar.every(t => v[t]) && vokStand(v.fortschritt, schwelle, jetzt).faellig   // 446
    && antwortSpaltenFuer(v, spalten, quizSpalteModus, akzentOhne).length > 0;
  const seit = (v: Vokabel) => v.fortschritt?.stufeSeit || v.fortschritt?.letzteAbfrage || "";
  const ordne = (a: Vokabel[]) => a.sort((x, y) => seit(x).localeCompare(seit(y)));
  const eigene = ordne(basisVoks.filter(ok));
  let fremde: Vokabel[] = [];
  if (quizTabListen.length) {   // auch ausgeschaltet – der Knopf zeigt, wie viele dazukämen
    const basis = new Set(basisVoks.map(v => v.id)), sprachen = new Set(quizTabListen.map(spracheVonListe));
    const ids = listenIndex.filter(l => sprachen.has(listeSprache(l))).map(l => l.id);   // auch die geladenen (außerhalb des Bereichs)
    fremde = ordne((getKombinierteListe(ids)?.vokabeln || []).filter(v => !basis.has(v.id) && ok(v)));
  }
  return { eigene, fremde };
}

export interface SchalterApp {
  einstellungen: Einstellungen;
  gleicheListen: (a: unknown, b: unknown) => boolean;
  tafelBereich: { ids?: string[]; auswahl: Iterable<string> } | null;
  getSlotEintrag: (typ: string, id: string) => { konfiguration?: Konfiguration } | null | undefined;
  quizFaellig: { an: boolean; modus: string };
  listenIndex: ListenEintrag[];
  quizGelerntEinschliessen: boolean;
  quizMengeFuer: (voks: Vokabel[], opt?: { fp?: FaelligPool }) => MengeMitPool;
  quizGrund: Grund;
  quizLernFilter: ZuLernenGruppe[];
}

/** Zählung für die Auswahl-Tafel: Quiz (art "slot"), ganze Listen ("liste", 288) oder eine Konfiguration ("konfig") */
export function schalterZaehlung(app: SchalterApp, quizIds: (string | Konfiguration)[], art: "slot" | "liste" | "konfig" = "slot") {
  const { einstellungen, gleicheListen, tafelBereich, getSlotEintrag, quizFaellig, listenIndex, quizGelerntEinschliessen, quizMengeFuer, quizGrund, quizLernFilter } = app;
  const schwelle = einstellungen.gelerntSchwelle ?? 0, jetzt = Date.now();
  const vonListe = (id: string): Vokabel[] => (lsLesen(SK.liste(id)) as { vokabeln?: Vokabel[] } | null)?.vokabeln || [];
  const voks = new Map<string, Vokabel>();
  const tb = art === "liste" && tafelBereich && gleicheListen(tafelBereich.ids, quizIds) ? [...tafelBereich.auswahl] : null;   // 297/298: Bereich aus der Tafel
  quizIds.forEach(qid => {
    const k: Konfiguration = art === "konfig" ? qid as Konfiguration
      : art === "liste" ? (tb ? { listenIds: [qid as string], bereichTyp: "bereich", vokabelAuswahl: tb } : { listenIds: [qid as string] })
      : getSlotEintrag("gespeichert", qid as string)?.konfiguration || {};
    const a = k.bereichTyp === "bereich" && k.vokabelAuswahl?.length ? new Set(k.vokabelAuswahl) : null;
    (k.listenIds || []).forEach(lid => vonListe(lid).forEach(v => { const key = `${lid}__${v.id}`; if (!v.herausgenommen && (!a || a.has(key))) voks.set(key, v); }));
  });
  const faellig = (v: Vokabel) => vokStand(v.fortschritt, schwelle, jetzt).faellig;   // 446
  // 440: dieselbe zentrale Berechnung wie Übersicht und Quiz-Start (logik/quizMenge.ts)
  const liste: Vokabel[] = [...voks].map(([id, v]) => ({ ...v, id }));
  const eigene = liste.filter(faellig);
  const fremde: Vokabel[] = [];   // 313: fällige außerhalb der Auswahl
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

export interface SprachenApp { einstellungen: Einstellungen; vorhandeneSprachen: { code: string }[]; listenIndex: ListenEintrag[] }

/** Fällige je Sprache (Langzeitgedächtnis) */
export function faelligJeSprache(app: SprachenApp): { code: string; kurz: string; n: number }[] {
  const { einstellungen, vorhandeneSprachen, listenIndex } = app;
  const schwelle = einstellungen.gelerntSchwelle ?? 0, jetzt = Date.now();
  if (schwelle <= 0) return [];
  const kuerzel = SPRACH_KUERZEL as Record<string, string>;
  return vorhandeneSprachen.map(s => ({ code: s.code, kurz: kuerzel[s.code] || sprachInfo(s.code).name,
    n: listenIndex.filter(l => listeSprache(l) === s.code).reduce((a, l) => a + ((lsLesen(SK.liste(l.id)) as { vokabeln?: Vokabel[] } | null)?.vokabeln || [])
      .filter(v => !v.herausgenommen && vokStand(v.fortschritt, schwelle, jetzt).faellig).length, 0) }));   // 446
}
