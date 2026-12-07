// 444: Übergänge des Durchlaufs (npm test) – rein rechnend, ohne Browser
import { describe, expect, it } from "vitest";
import { durchlaufAnpassen, durchlaufAusEintrag, durchlaufEnde, durchlaufFuerEintrag, durchlaufNachPaket, durchlaufPaketStart, durchlaufPauseZurueck, neuerDurchlauf } from "./durchlauf.ts";

const JETZT = 1_800_000_000_000;
const v = (id, score = null) => ({ id, ...(score != null ? { fortschritt: { score } } : {}) });

describe("Durchlauf", () => {
  it("neuer Durchlauf: leer, mit Startzeit und Ziel", () => {
    const d = neuerDurchlauf({ slotTyp: "verlauf", slotId: "v1", art: "uebersetzung", paketGroesse: 5 }, JETZT);
    expect(d).toMatchObject({ slotTyp: "verlauf", slotId: "v1", paketGroesse: 5, abgefragt: [], startZeit: JETZT, pakete: 0, faelligIds: [], zuLernenIds: [] });
  });
  it("Paket-Start: Gesamtzahl, Start-Scores ergänzen (vorhandene bleiben), Altfelder fallen weg", () => {
    let d = { ...neuerDurchlauf({ paketGroesse: 5 }, JETZT), faelligZiel: 4, quizGesamt: 9 };
    d = durchlaufPaketStart(d, { gesamt: 12, voks: [v("a", 1), v("b")] }, JETZT);
    expect(d.gesamt).toBe(12);
    expect(d.startScores).toEqual({ a: 1, b: null });
    expect("faelligZiel" in d || "quizGesamt" in d).toBe(false);
    d = durchlaufPaketStart({ ...d, startScores: { a: 1, b: null } }, { gesamt: 13, voks: [v("a", 2), v("c", -1)] }, JETZT + 5);
    expect(d.startScores).toEqual({ a: 1, b: null, c: -1 });   // a behält den Score vom Durchlauf-Start
    expect(d.startZeit).toBe(JETZT);
  });
  it("nach dem Paket: abgefragt, Fällige samt Score vorher, „Zu lernen“, Paketgröße", () => {
    let d = durchlaufPaketStart(neuerDurchlauf({ paketGroesse: 3 }, JETZT), { gesamt: 6, voks: [] }, JETZT);
    d = durchlaufNachPaket(d, { ids: ["a", "f1", "b"], faelligIds: ["f1"], zuLernenIds: ["a"], erst: { a: "richtig" }, startScoresRunde: { f1: 3 } });
    expect(d).toMatchObject({ abgefragt: ["a", "f1", "b"], faelligIds: ["f1"], faelligStart: { f1: 3 }, zuLernenIds: ["a"], pakete: 1, paketGroessen: [3], erst: { a: "richtig" } });
    d = durchlaufNachPaket(d, { ids: ["f1", "c"], faelligIds: ["f1"], startScoresRunde: { f1: 4 } });
    expect(d.abgefragt).toEqual(["a", "f1", "b", "c"]);   // nichts doppelt
    expect(d.faelligStart.f1).toBe(3);   // Score vor dem ersten Abfragen bleibt
  });
  it("Pause zurücknehmen: das Teil-Paket zählt nicht doppelt", () => {
    const d = durchlaufPauseZurueck({ pakete: 2, paketGroessen: [5, 2] });
    expect(d).toMatchObject({ pakete: 1, paketGroessen: [5] });
    expect(durchlaufPauseZurueck({ pakete: 0, paketGroessen: [] })).toEqual({ pakete: 0, paketGroessen: [] });
  });
  it("Durchlauf-Ende: alles beginnt neu, auch die Fälligen der Auswertung", () => {
    const d = durchlaufEnde({ slotId: "x", abgefragt: ["a"], faelligIds: ["f"], faelligStart: { f: 3 }, zuLernenIds: ["a"], startScores: { a: 1 }, pakete: 3, faelligZiel: 2 });
    expect(d).toMatchObject({ slotId: "x", abgefragt: [], faelligIds: [], faelligStart: {}, zuLernenIds: [], startScores: {}, pakete: 0 });
    expect("faelligZiel" in d).toBe(false);
    const neu = durchlaufPaketStart(d, { gesamt: 3, voks: [v("a", 2)] }, JETZT);   // nächster Durchlauf: neue Start-Scores, neue Startzeit
    expect(neu).toMatchObject({ startScores: { a: 2 }, startZeit: JETZT, pakete: 0 });
  });
  it("Auswahl ändern: abgefragt nur im neuen Bereich – abgefragte Fällige (Langzeit) bleiben", () => {
    const d = durchlaufAnpassen({ abgefragt: ["a", "b", "fremd"], faelligIds: ["fremd"], zuLernenIds: ["a", "b"] }, new Set(["a"]));
    expect(d.abgefragt).toEqual(["a", "fremd"]);
    expect(d.zuLernenIds).toEqual(["a"]);
  });
  it("Slot-Eintrag hin und zurück ergibt denselben Durchlauf", () => {
    const d = durchlaufNachPaket(durchlaufPaketStart(neuerDurchlauf({ slotTyp: "gespeichert", slotId: "g1", art: "diktat", listenIds: ["l"], paketGroesse: 5 }, JETZT),
      { gesamt: 7, voks: [v("l__1", 0)] }, JETZT), { ids: ["l__1"], zuLernenIds: ["l__1"] });
    const zurueck = durchlaufAusEintrag(durchlaufFuerEintrag(d), { slotTyp: "gespeichert", slotId: "g1", art: "diktat", konfiguration: { listenIds: ["l"], vokabelAuswahl: [], bereichTyp: "alle" } }, 10);
    expect(zurueck).toEqual(d);
  });
});
