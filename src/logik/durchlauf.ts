import { SK, lsGet } from "../speicher.js";
import type { Durchlauf, Vokabel } from "../typen.ts";

// 444: EIN Baustein für den Durchlauf eines Paket-Quiz (der gespeicherte Quiz-Stand). Alles, was ihn liest oder verändert,
// geht hierüber: lesen (durchlaufLesen), rein rechnende Übergänge (unten) und – in App.jsx – EIN Speicherweg
// (durchlaufSpeichern: Browser-Speicher, React-Zustand und Slot-Eintrag je Abfrageart immer zusammen).
// Aufbau: siehe Typ Durchlauf in typen.ts. Ältere Stände können noch faelligZiel/quizGesamt enthalten
// (gesamt damals ohne Fällige) – beim nächsten Paket-Start entfallen sie.

/** im Slot-Eintrag je Abfrageart gespeicherter Teil */
export type DurchlaufEintrag = Pick<Durchlauf, "abgefragt" | "gesamt" | "paketGroesse" | "startScores" | "startZeit" | "erst" | "pakete" |
  "paketGroessen" | "faelligIds" | "faelligStart" | "zuLernenIds" | "faelligZiel">;

export const durchlaufLesen = (): Durchlauf | null => lsGet(SK.sessionAktiv) as Durchlauf | null;

// was im Slot-Eintrag je Abfrageart gespeichert wird
export const durchlaufFuerEintrag = (d: Durchlauf): DurchlaufEintrag => ({ abgefragt: d.abgefragt, gesamt: d.gesamt, paketGroesse: d.paketGroesse, startScores: d.startScores, startZeit: d.startZeit,
  erst: d.erst, pakete: d.pakete, paketGroessen: d.paketGroessen || [], faelligIds: d.faelligIds || [], faelligStart: d.faelligStart || {}, zuLernenIds: d.zuLernenIds || [],
  ...(d.faelligZiel != null ? { faelligZiel: d.faelligZiel } : {}) });

// Durchlauf aus dem Slot-Eintrag (je Abfrageart) wieder herstellen
export function durchlaufAusEintrag(sf: Partial<DurchlaufEintrag>,
  { slotTyp, slotId, art, konfiguration = {} }: { slotTyp: string | null; slotId: string | null; art: string; konfiguration?: { listenIds?: string[]; vokabelAuswahl?: string[]; bereichTyp?: string } },
  standardGroesse: number): Durchlauf {
  return { slotTyp, slotId, art, listenIds: konfiguration.listenIds || [], vokabelAuswahl: konfiguration.vokabelAuswahl || [], bereichTyp: konfiguration.bereichTyp || "alle",
    abgefragt: sf.abgefragt || [], gesamt: sf.gesamt || 0, paketGroesse: sf.paketGroesse || standardGroesse, startScores: sf.startScores || {},
    startZeit: sf.startZeit as number | null, erst: sf.erst as Record<string, string>, pakete: sf.pakete as number, paketGroessen: sf.paketGroessen || [],
    faelligIds: sf.faelligIds || [], faelligStart: sf.faelligStart || {}, zuLernenIds: sf.zuLernenIds || [],
    ...(sf.faelligZiel != null ? { faelligZiel: sf.faelligZiel } : {}) };
}

// ── Übergänge (rein: bekommen einen Durchlauf, geben einen neuen zurück) ──

export function neuerDurchlauf({ slotTyp = null, slotId = null, art = "uebersetzung", listenIds = [], vokabelAuswahl = [], bereichTyp = "alle", paketGroesse }:
  Partial<Pick<Durchlauf, "slotTyp" | "slotId" | "art" | "listenIds" | "vokabelAuswahl" | "bereichTyp">> & { paketGroesse: number }, jetzt: number = Date.now()): Durchlauf {
  return { slotTyp, slotId, art, listenIds, vokabelAuswahl, bereichTyp, paketGroesse, gesamt: 0, abgefragt: [], startScores: {}, startZeit: jetzt,
    erst: {}, pakete: 0, paketGroessen: [], faelligIds: [], faelligStart: {}, zuLernenIds: [] };
}

// Paket-Start: Gesamtzahl merken; nach einem Durchlauf-Ende (keine Start-Scores) beginnt die Auswertung neu;
// später dazugekommene Vokabeln kommen in die Start-Scores (Auswertung); Altfelder entfallen
export function durchlaufPaketStart(d: Durchlauf, { gesamt, voks = [], feld = "fortschritt" }: { gesamt: number; voks?: Vokabel[]; feld?: string }, jetzt: number = Date.now()): Durchlauf {
  const { faelligZiel: _fz, quizGesamt: _qg, ...rest } = d;
  const neuBeginn = !d.startScores || Object.keys(d.startScores).length === 0;
  const basis: Durchlauf = neuBeginn ? { ...rest, startScores: {}, startZeit: jetzt, erst: {}, pakete: 0, paketGroessen: [] } : rest;
  const fehlt = voks.filter(v => !(String(v.id) in basis.startScores));
  const scoreVon = (v: Vokabel) => (v[feld] as { score?: number } | null | undefined)?.score ?? null;
  return { ...basis, gesamt, startScores: fehlt.length ? { ...basis.startScores, ...Object.fromEntries(fehlt.map(v => [String(v.id), scoreVon(v)])) } : basis.startScores };
}

// nach einem Paket (bzw. bei der Pause: nur die beantworteten): abgefragt, Fällige samt Score vorher, „Zu lernen“, erste Bewertungen, Paketgröße
export function durchlaufNachPaket(d: Durchlauf, { ids, faelligIds = [], zuLernenIds = [], erst = null, startScoresRunde = {} }:
  { ids: string[]; faelligIds?: string[]; zuLernenIds?: string[]; erst?: Record<string, string> | null; startScoresRunde?: Record<string, number | null> }): Durchlauf {
  const fSet = new Set(faelligIds), zSet = new Set(zuLernenIds), fStart = d.faelligStart || {};
  const neueF = ids.filter(id => fSet.has(id));
  return { ...d,
    abgefragt: [...new Set([...(d.abgefragt || []), ...ids])],
    faelligIds: [...new Set([...(d.faelligIds || []), ...neueF])],
    faelligStart: { ...fStart, ...Object.fromEntries(neueF.filter(id => !(id in fStart)).map(id => [id, startScoresRunde[id] ?? null])) },   // 268
    zuLernenIds: [...new Set([...(d.zuLernenIds || []), ...ids.filter(id => zSet.has(id))])],   // 440
    ...(d.erst && erst ? { erst: { ...d.erst, ...erst } } : {}),
    ...(d.pakete != null ? { pakete: d.pakete + 1 } : {}),
    ...(ids.length ? { paketGroessen: [...(d.paketGroessen || []), new Set(ids).size] } : {}) };   // 365
}

// Durchlauf zu Ende: alles beginnt neu (der nächste Durchlauf bekommt beim Paket-Start neue Start-Scores)
export function durchlaufEnde(d: Durchlauf): Durchlauf {
  const { faelligZiel: _fz, quizGesamt: _qg, ...rest } = d;
  return { ...rest, abgefragt: [], startScores: {}, startZeit: null, erst: {}, pakete: 0, paketGroessen: [], faelligIds: [], faelligStart: {}, zuLernenIds: [] };
}

// 253: Pause zurücknehmen – das Pausieren hat das Teil-Paket schon gezählt; beim Paket-Ende wird es erneut gezählt
export function durchlaufPauseZurueck(d: Durchlauf): Durchlauf {
  if (!(d.pakete > 0)) return d;
  return { ...d, pakete: d.pakete - 1, ...(d.paketGroessen?.length ? { paketGroessen: d.paketGroessen.slice(0, -1) } : {}) };
}

// geänderte Vokabelauswahl übernehmen: „abgefragt“ und „Zu lernen“ behalten nur Vokabeln im neuen Bereich – abgefragte Fällige
// (auch aus anderen Listen, Langzeit) bleiben; die Gesamtzahl rechnet der nächste Paket-Start neu
export function durchlaufAnpassen(d: Durchlauf, imBereich: Set<string>): Durchlauf {
  const f = new Set(d.faelligIds || []);
  return { ...d, abgefragt: (d.abgefragt || []).filter(x => imBereich.has(x) || f.has(x)), zuLernenIds: (d.zuLernenIds || []).filter(x => imBereich.has(x)) };
}
