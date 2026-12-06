import { SK, lsGet } from "../speicher.js";

// 444: EIN Baustein für den Durchlauf eines Paket-Quiz (der gespeicherte Quiz-Stand). Alles, was ihn liest oder verändert,
// geht hierüber: lesen (durchlaufLesen), rein rechnende Übergänge (unten) und – in App.jsx – EIN Speicherweg
// (durchlaufSpeichern: Browser-Speicher, React-Zustand und Slot-Eintrag je Abfrageart immer zusammen).
//
// Aufbau eines Durchlaufs:
//   slotTyp, slotId, art          – zu welchem Quiz/Verlaufseintrag und welcher Abfrageart er gehört
//   listenIds, vokabelAuswahl, bereichTyp – die Auswahl beim Start (Konflikt-Prüfung)
//   paketGroesse                  – gewählte Paketgröße
//   gesamt                        – Gesamtzahl beim letzten Paket-Start (samt Fälliger; für Verlauf-Knöpfe nicht geladener Quiz)
//   abgefragt                     – IDs, die in diesem Durchlauf schon abgefragt wurden
//   faelligIds, faelligStart      – davon die Fälligen (samt Score vor dem Abfragen, für die Auswertung)
//   zuLernenIds                   – davon „Zu lernen“ (Grundlage des Fälligen-Anteils)
//   startScores, startZeit, erst  – für die Quiz-Auswertung am Ende (Score vorher, Dauer, erste Bewertung je Vokabel)
//   pakete, paketGroessen         – abgefragte Pakete und ihre Größen (Paket-Leiste)
// Ältere Stände können noch faelligZiel/quizGesamt enthalten (gesamt damals ohne Fällige) – beim nächsten Paket-Start entfallen sie.

export const durchlaufLesen = () => lsGet(SK.sessionAktiv);

// was im Slot-Eintrag je Abfrageart gespeichert wird
export const durchlaufFuerEintrag = d => ({ abgefragt: d.abgefragt, gesamt: d.gesamt, paketGroesse: d.paketGroesse, startScores: d.startScores, startZeit: d.startZeit,
  erst: d.erst, pakete: d.pakete, paketGroessen: d.paketGroessen || [], faelligIds: d.faelligIds || [], faelligStart: d.faelligStart || {}, zuLernenIds: d.zuLernenIds || [],
  ...(d.faelligZiel != null ? { faelligZiel: d.faelligZiel } : {}) });

// Durchlauf aus dem Slot-Eintrag (je Abfrageart) wieder herstellen
export function durchlaufAusEintrag(sf, { slotTyp, slotId, art, konfiguration = {} }, standardGroesse) {
  return { slotTyp, slotId, art, listenIds: konfiguration.listenIds || [], vokabelAuswahl: konfiguration.vokabelAuswahl || [], bereichTyp: konfiguration.bereichTyp || "alle",
    abgefragt: sf.abgefragt || [], gesamt: sf.gesamt || 0, paketGroesse: sf.paketGroesse || standardGroesse, startScores: sf.startScores || {},
    startZeit: sf.startZeit, erst: sf.erst, pakete: sf.pakete, paketGroessen: sf.paketGroessen || [],
    faelligIds: sf.faelligIds || [], faelligStart: sf.faelligStart || {}, zuLernenIds: sf.zuLernenIds || [],
    ...(sf.faelligZiel != null ? { faelligZiel: sf.faelligZiel } : {}) };
}

// ── Übergänge (rein: bekommen einen Durchlauf, geben einen neuen zurück) ──

export function neuerDurchlauf({ slotTyp = null, slotId = null, art = "uebersetzung", listenIds = [], vokabelAuswahl = [], bereichTyp = "alle", paketGroesse }, jetzt = Date.now()) {
  return { slotTyp, slotId, art, listenIds, vokabelAuswahl, bereichTyp, paketGroesse, gesamt: 0, abgefragt: [], startScores: {}, startZeit: jetzt,
    erst: {}, pakete: 0, paketGroessen: [], faelligIds: [], faelligStart: {}, zuLernenIds: [] };
}

// Paket-Start: Gesamtzahl merken; nach einem Durchlauf-Ende (keine Start-Scores) beginnt die Auswertung neu;
// später dazugekommene Vokabeln kommen in die Start-Scores (Auswertung); Altfelder entfallen
export function durchlaufPaketStart(d, { gesamt, voks = [], feld = "fortschritt" }, jetzt = Date.now()) {
  const { faelligZiel: _fz, quizGesamt: _qg, ...rest } = d;
  const neuBeginn = !d.startScores || Object.keys(d.startScores).length === 0;
  const basis = neuBeginn ? { ...rest, startScores: {}, startZeit: jetzt, erst: {}, pakete: 0, paketGroessen: [] } : rest;
  const fehlt = voks.filter(v => !(v.id in basis.startScores));
  return { ...basis, gesamt, startScores: fehlt.length ? { ...basis.startScores, ...Object.fromEntries(fehlt.map(v => [v.id, v[feld]?.score ?? null])) } : basis.startScores };
}

// nach einem Paket (bzw. bei der Pause: nur die beantworteten): abgefragt, Fällige samt Score vorher, „Zu lernen“, erste Bewertungen, Paketgröße
export function durchlaufNachPaket(d, { ids, faelligIds = [], zuLernenIds = [], erst = null, startScoresRunde = {} }) {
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
export function durchlaufEnde(d) {
  const { faelligZiel: _fz, quizGesamt: _qg, ...rest } = d;
  return { ...rest, abgefragt: [], startScores: {}, startZeit: null, erst: {}, pakete: 0, paketGroessen: [], faelligIds: [], faelligStart: {}, zuLernenIds: [] };
}

// 253: Pause zurücknehmen – das Pausieren hat das Teil-Paket schon gezählt; beim Paket-Ende wird es erneut gezählt
export function durchlaufPauseZurueck(d) {
  if (!(d.pakete > 0)) return d;
  return { ...d, pakete: d.pakete - 1, ...(d.paketGroessen?.length ? { paketGroessen: d.paketGroessen.slice(0, -1) } : {}) };
}

// geänderte Vokabelauswahl übernehmen: „abgefragt“ und „Zu lernen“ behalten nur Vokabeln im neuen Bereich – abgefragte Fällige
// (auch aus anderen Listen, Langzeit) bleiben; die Gesamtzahl rechnet der nächste Paket-Start neu
export function durchlaufAnpassen(d, imBereich) {
  const f = new Set(d.faelligIds || []);
  return { ...d, abgefragt: (d.abgefragt || []).filter(x => imBereich.has(x) || f.has(x)), zuLernenIds: (d.zuLernenIds || []).filter(x => imBereich.has(x)) };
}
