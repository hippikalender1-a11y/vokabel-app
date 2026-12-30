import { describe, expect, it } from "vitest";
import { BAHN, VOLL, VORGABE, durchmesser, falschUnterwegs, luecken, planFlug, planetMasse, ringTeile, testStand, verfuegbar } from "./flug.js";
import { LAND_MAX, landDinge, landSicht, landschaft } from "../welt/landschaft.js";
import { THEMEN } from "../welt/themen.js";

describe("700 Planeten: Größe und Ring", () => {
  it("wächst mit der Wurzel und ist bei VOLL ausgewachsen", () => {
    expect(durchmesser(0)).toBe(0); expect(durchmesser(VOLL)).toBe(1); expect(durchmesser(VOLL * 3)).toBe(1); expect(durchmesser(VOLL / 4)).toBeCloseTo(.5); expect(durchmesser(35)).toBeCloseTo(.483, 2);
  });
  it("der Ring liegt immer ein Stück außerhalb der endgültigen Größe (Flugbahn); vollständig = kein Ring", () => {
    const g = 330, halb = planetMasse({ richtig: 17, ziel: 35 }, g), ganz = planetMasse({ richtig: 35, ziel: 35 }, g);
    expect(halb.ring).toBeCloseTo(ganz.d + 2 * BAHN * g); expect(halb.d).toBeLessThan(halb.ring); expect(ganz.ring).toBe(0); expect(ganz.fertig).toBe(true);
  });
  it("nimmt man neue dazu, wird der Ring größer; ausgewachsen bleibt der Abstand gleich", () => {
    const g = 330, mehr = planetMasse({ richtig: 35, ziel: 70 }, g), voll = planetMasse({ richtig: 200, ziel: 260 }, g);
    expect(mehr.ring).toBeCloseTo(planetMasse({ richtig: 70, ziel: 70 }, g).d + 2 * BAHN * g); expect(voll.ring - voll.d).toBeCloseTo(2 * BAHN * g);
  });
  it("noch nichts geübt: nur der Ring; nichts geplant: gar nichts", () => { expect(planetMasse({ richtig: 0, ziel: 35 }, 330).d).toBe(0); expect(planetMasse({ richtig: 0, ziel: 0 }, 330)).toMatchObject({ d: 0, ring: 0 }); });
  it("Anteile des Rings ergeben zusammen eins: gewusst, dann neu und Wiederholung", () => {
    const l = ringTeile({ richtig: 20, ziel: 40, neu: 5, wdh: 15 }); expect(l.map(x => x[0])).toEqual(["gewusst", "neu", "wdh"]); expect(l.reduce((s, x) => s + x[1], 0)).toBeCloseTo(1); expect(l[0][1]).toBeCloseTo(.5); expect(l[1][1]).toBeCloseTo(.125);
    expect(ringTeile({ richtig: 0, ziel: 0 })).toEqual([]);
  });
});
describe("700 Flüge", () => {
  it("ohne eigene Zahl gilt die Vorgabe, die eigene bleibt; freie Tage zählen nicht mehr", () => {
    expect(planFlug(undefined).menge).toBe(VORGABE); expect(planFlug({ menge: 20, tage: { "2026-01-01": { frei: true } }, freiWochentage: [0], neuAnteil: 30 })).toEqual({ menge: 20, neuAnteil: 30 });
  });
  it("Lücken des Sternbilds: jede Vokabel einmal, auch wenn sie zu mehreren Sternen gehört", () => { expect(luecken({ o: { 1: [{ k: "a" }, { k: "b" }], 3: [{ k: "a" }] } })).toBe(2); expect(luecken(null)).toBe(0); });
  it("unterwegs zählt, was beim ersten Mal nicht gewusst war", () => { expect(falschUnterwegs({ erst: { a: "richtig", b: "nachgeholt", c: "falsch", "spiel:x": "falsch" }, mini: { d: false, e: true }, ruht: ["c", "f"] })).toBe(4); });
  it("verfügbar: neue und fällige bzw. angefangene, die heute noch nicht dran waren", () => {
    const vor = n => new Date(Date.now() - n * 864e5).toISOString(), w = [{ f: null }, { f: { score: 1, letzteAbfrage: vor(2) } }, { f: { score: 1, letzteAbfrage: vor(0) } }, { f: { score: 3, letzteAbfrage: vor(1), stufeSeit: vor(1) } }];
    expect(verfuegbar(w, f => Date.now() - Date.parse(f.letzteAbfrage) < 36e5)).toMatchObject({ neu: 1 }); expect(verfuegbar(w, f => Date.now() - Date.parse(f.letzteAbfrage) < 36e5).wdh).toBeGreaterThanOrEqual(1);
  });
  it("Stand der Schulaufgabe", () => {
    const w = [["a", 3], ["b", 1], ["c", null], ["d", 5]].map(([key, s]) => ({ key, f: s == null ? null : { score: s, heute: key === "b" } }));
    expect(testStand({ keys: ["a", "b", "c"] }, w, ["b", "c", "d"], f => !!f?.heute)).toEqual({ alle: 3, gelernt: 1, heute: 2, getan: 1 });
  });
});
describe("700 Landschaft des Startbilds", () => {
  it("wächst mit den Vokabeln des Tages und langsam mit allen gelernten", () => { expect(landDinge(0)).toBeLessThan(landDinge(20)); expect(landDinge(20)).toBeLessThan(landDinge(100)); expect(landDinge(20, 400)).toBeGreaterThan(landDinge(20)); expect(landDinge(9999, 9999)).toBe(LAND_MAX); });
  it("jedes Thema hat genug Dinge, mehr Vokabeln zeigen mehr davon", () => {
    for (const thema of Object.keys(THEMEN)) for (const saat of [1, 77, 4021]) { const l = landschaft({ thema, saat, ton: 0 }, .37); expect(l.n, `${thema} ${saat}`).toBeGreaterThan(4); expect(landSicht(l, 5).ding).toBeLessThan(landSicht(l, 30).ding); expect(l.ding.some(Number.isNaN)).toBe(false); }
  });
});
