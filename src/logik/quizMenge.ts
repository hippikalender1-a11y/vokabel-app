import { LERN_GRUPPEN, heuteAbgefragt, imFilter, lernGruppe, schalterGruppe } from "./lernstand.ts";
import type { FaelligStufe, Fortschritt, Grund, Vokabel, ZuLernenGruppe } from "../typen.ts";

// 440: EINE Berechnung für alles, was ein Quiz zählt – Übersicht (Schalter, Überschrift, Start-Knopf), Quiz-Start,
// Paket-Leiste, Paket-Ende, Auswahl-Tafel. Alle Anzeigen lesen hier ab, damit die Zahlen überall gleich sind.
//
// Regeln:
// 1. Welche Vokabeln dazugehören: „Zu lernen“ mit seinem Filter (Neu · Vergessen · Gewusst) und die Stufe des
//    Fällige-Schalters (Fällige / Gelernte / aus) – jeweils ohne heute schon abgefragte. „Heute“ ist eine eigene
//    Gruppe: ALLE heute abgefragten der Auswahl (egal aus welcher Gruppe), an = sie kommen dazu (457: wie vor 440 –
//    jeder Knopf zeigt eine feste Zahl, die anderen Knöpfe ändern sie nicht). Das Langzeitgedächtnis bringt Fällige
//    aus anderen Listen dazu.
// 2. Jede Vokabel steht in genau einer Kategorie: fällig > heute > gelernt > zu lernen (Langzeit getrennt).
// 3. Was in diesem Durchlauf schon abgefragt wurde, zählt nur noch als „abgefragt“ (wechselt nicht mehr die Kategorie).
//    Gesamtzahl = abgefragt + alle offenen Kategorien.
// 4. Fällige der Auswahl: ein Prozentsatz bezogen auf „Zu lernen“ (null = alle); ohne „Zu lernen“ kommen alle.
//    Langzeitgedächtnis: Prozentsatz bezogen auf alles, was die Filter oben einschalten (zu lernen, Fällige bzw.
//    Gelernte, Heute) – 450. Beide Anteile ergeben mindestens 1, wenn überhaupt welche verfügbar sind.

/** Kategorien der Aufschlüsselung (Start-Knopf) */
export type Kategorie = "zuLernen" | "heute" | "gelernt" | "faellig" | "langzeit";

export interface QuizMengeOptionen<V extends Vokabel = Vokabel> {
  /** Auswahl (nach Spalten-/Akzent-Filter) */
  voks: V[];
  /** Feld des Fortschritts der Abfrageart */
  feld?: string;
  /** Gelernt-Schwelle (0 = keine Gelernten) */
  schwelle?: number;
  /** fällige der Auswahl bzw. außerhalb (faelligePool) */
  eigene?: V[];
  fremde?: V[];
  grund?: Grund;
  lernFilter?: readonly ZuLernenGruppe[];
  stufe?: FaelligStufe;
  /** Prozent der Fälligen bezogen auf „Zu lernen“ (null = alle) */
  eigeneAnteil?: number | null;
  fremdeAn?: boolean;
  fremdeAnteil?: number;
  heuteAn?: boolean;
  heuteSperre?: boolean;
  zielOk?: ((v: V) => boolean) | null;
  begrenze?: ((voks: V[]) => V[]) | null;
  /** IDs dieses Durchlaufs (Slot) */
  abgefragt?: readonly string[] | null;
  faelligAbgefragt?: readonly string[] | null;
  zuLernenAbgefragt?: readonly string[] | null;
  jetzt?: number;
}

export interface QuizMenge<V extends Vokabel = Vokabel> {
  k: Record<Kategorie, V[]>;
  /** Gruppen-Zahlen für Schalter (offen, ohne heute abgefragte und ohne Fällige) */
  anz: { nie: number; abgefragt: number; negativ: number; gelernt: number; gelerntHeute: number };
  /** reguläre Vokabeln des Quiz (Reihenfolge ordnet der Aufrufer) */
  neue: V[];
  /** Fällige der Auswahl + Langzeit */
  faelligQ: V[];
  offen: number;
  abgefragt: number;
  gesamt: number;
  /** heute gesperrt (kommen morgen wieder) */
  heuteAus: number;
  eigeneVerf: number;
  fremdeWenn: number;
  fremdeVerf: number;
  /** Aufschlüsselung für den Start-Knopf (nur Kategorien mit Vokabeln) */
  teile: [Kategorie, number][];
}

const idVon = (v: Vokabel): string => String(v.id);
/** 450: gerundeter Anteil, aber mindestens 1, sobald überhaupt etwas dazukommen soll (zeigt den Effekt auch bei kleinen Zahlen) */
const mindestensEine = (wert: number): number => wert > 0 ? Math.max(1, Math.round(wert)) : 0;

export function quizMenge<V extends Vokabel>({ voks, feld = "fortschritt", schwelle = 0, eigene = [], fremde = [], grund = true, lernFilter = LERN_GRUPPEN,
  stufe = "aus", eigeneAnteil = null, fremdeAn = false, fremdeAnteil = 0, heuteAn = false, heuteSperre = false,
  zielOk = null, begrenze = null, abgefragt = null, faelligAbgefragt = null, zuLernenAbgefragt = null, jetzt = Date.now() }: QuizMengeOptionen<V>): QuizMenge<V> {   // 443: jetzt als Eingabe
  const abg = new Set((abgefragt || []).map(String));
  const fAbg = new Set((faelligAbgefragt || []).map(String));
  const lf = grund === "abgefragt" ? lernFilter.filter(g => g !== "nie") : lernFilter;
  const auswahlIds = new Set(voks.map(idVon));
  const eigeneIds = new Set(eigene.map(idVon));
  const k: Record<Kategorie, V[]> = { zuLernen: [], heute: [], gelernt: [], faellig: [], langzeit: [] };
  // Gruppen-Zahlen für Schalter und Teile von „Zu lernen“ (offen, ohne heute abgefragte und ohne Fällige)
  const anz = { nie: 0, abgefragt: 0, negativ: 0, gelernt: 0, gelerntHeute: 0 };
  let dabei: { v: V; kat: Kategorie }[] = [];
  voks.forEach(v => {
    if (abg.has(idVon(v)) || eigeneIds.has(idVon(v))) return;
    const f = v[feld] as Fortschritt | null | undefined, g = schalterGruppe(f, schwelle), heute = heuteSperre && heuteAbgefragt(f, jetzt);
    if (!heute) {   // 442: eine Einteilung
      if (g === "grund") anz[lernGruppe(f, schwelle) === "nie" ? "nie" : "abgefragt"]++;
      else if (g === "negativ" || g === "gelernt") anz[g]++;
    } else if (g === "gelernt") anz.gelerntHeute++;   // 455: heute abgefragte Gelernte – der Gelernte-Schalter muss sich dafür einschalten lassen
    if (!heute && !imFilter(f, schwelle, grund, stufe === "gelernt", lf)) return;   // 457: heute abgefragte immer in „Heute“
    if (zielOk && !zielOk(v)) return;
    dabei.push({ v, kat: heute ? "heute" : g === "gelernt" ? "gelernt" : "zuLernen" });
  });
  if (begrenze) { const bleibt = new Set(begrenze(dabei.map(x => x.v)).map(idVon)); dabei = dabei.filter(x => bleibt.has(idVon(x.v))); }
  dabei.forEach(x => k[x.kat].push(x.v));

  // Fällige der Auswahl
  const eigeneOffen = eigene.filter(v => !abg.has(idVon(v)));
  const eigeneSchon = [...fAbg].filter(id => auswahlIds.has(id)).length;
  const zlSchon = zuLernenAbgefragt ? zuLernenAbgefragt.length : [...abg].filter(id => !fAbg.has(id)).length;
  const basis = (grund !== false ? k.zuLernen.length : 0) + zlSchon;
  let eigeneZiel = 0;
  if (stufe === "faellig") {
    const verf = eigeneOffen.length + eigeneSchon;
    eigeneZiel = eigeneAnteil == null || basis === 0 ? verf : Math.min(verf, mindestensEine(basis * eigeneAnteil / 100));
    k.faellig = eigeneOffen.slice(0, Math.max(0, eigeneZiel - eigeneSchon));
  } else if (stufe === "gelernt") {   // alle gelernten – die fälligen darunter in ihrer eigenen Kategorie (Vorrang)
    k.faellig = eigeneOffen; eigeneZiel = eigeneOffen.length + eigeneSchon;
  }
  const heuteDabei = heuteAn ? k.heute : [];
  const neue = [...k.zuLernen, ...heuteDabei, ...k.gelernt];   // reguläre Vokabeln des Quiz (Reihenfolge ordnet der Aufrufer)

  // Langzeitgedächtnis (fällige außerhalb der Auswahl) – 450: Grundlage ist alles, was die Filter oben einschalten
  // (zu lernen · fällig/gelernt · heute), samt dem in diesem Durchlauf schon Abgefragten der Auswahl
  const fremdeOffen = fremde.filter(v => !abg.has(idVon(v)));
  const fremdeSchon = [...fAbg].filter(id => !auswahlIds.has(id)).length;
  const regulaerSchon = [...abg].filter(id => auswahlIds.has(id) && !fAbg.has(id)).length;
  const langBasis = neue.length + regulaerSchon + eigeneZiel;
  const fremdeZiel = Math.min(fremdeOffen.length + fremdeSchon, langBasis === 0 ? 0 : mindestensEine(langBasis * fremdeAnteil / 100));
  const fremdeWenn = Math.max(0, Math.min(fremdeOffen.length, fremdeZiel - fremdeSchon));
  if (fremdeAn) k.langzeit = fremdeOffen.slice(0, fremdeWenn);

  const faelligQ = [...k.faellig, ...k.langzeit];
  const offen = neue.length + faelligQ.length;
  const teile: [Kategorie, number][] = [["zuLernen", k.zuLernen.length], ["faellig", k.faellig.length], ["heute", heuteDabei.length], ["gelernt", k.gelernt.length], ["langzeit", k.langzeit.length]];
  return {
    k, anz, neue, faelligQ, offen, abgefragt: abg.size, gesamt: abg.size + offen,
    heuteAus: heuteAn ? 0 : k.heute.length,   // heute gesperrt (kommen morgen wieder)
    eigeneVerf: eigeneOffen.length, fremdeWenn, fremdeVerf: fremdeOffen.length,
    teile: teile.filter(([, n]) => n > 0),
  };
}
