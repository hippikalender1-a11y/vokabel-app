import { describe, expect, it } from "vitest";
import { mitGeuebtem, ohneTag, planBerechnen, tagFesthalten } from "./plan.js";

// 697: Anteil neuer Wörter an der Tagesaufgabe (plan.neuAnteil)
const H = "2026-12-28", f = (score, tag) => ({ score, letzteAbfrage: `${tag}T10:00:00.000Z`, stufeSeit: `${tag}T10:00:00.000Z` });
const woerter = (neu, ueben, faellig) => [
  ...Array.from({ length: ueben }, (_, i) => ({ key: `u${i}`, f: f(1, "2026-12-26"), datum: "2026-12-20" })),
  ...Array.from({ length: faellig }, (_, i) => ({ key: `f${i}`, f: f(3, "2026-12-20"), datum: "2026-12-10" })),
  ...Array.from({ length: neu }, (_, i) => ({ key: `n${i}`, f: undefined, datum: H }))];
const rechne = (w, plan, tests = []) => planBerechnen({ woerter: w, heute: H, plan, tests, regeln: {} });
const heute = e => [e.heute.n.neu, e.heute.gesamt];

describe("697 Anteil neuer Wörter", () => {
  it("ohne Anteil gemischt wie bisher, mit Anteil genau so viele neue", () => {
    const w = woerter(100, 200, 100);
    expect(heute(rechne(w, { menge: 40 }))).toEqual([10, 40]);
    for (const [a, n] of [[10, 4], [30, 12], [50, 20], [100, 40]]) expect(heute(rechne(w, { menge: 40, neuAnteil: a }))).toEqual([n, 40]);
  });
  it("auch an den kommenden Tagen, bis die neuen aufgebraucht sind", () => {
    const e = rechne(woerter(60, 200, 100), { menge: 40, neuAnteil: 50 });
    expect(e.tage.slice(0, 5).map(t => t.n.neu)).toEqual([20, 20, 20, 0, 0]); expect(e.tage.slice(0, 5).every(t => t.gesamt === 40)).toBe(true);
  });
  it("die Menge wird erreicht: zu wenig neue → Wiederholungen, zu wenig Wiederholungen → mehr neue", () => {
    expect(heute(rechne(woerter(5, 200, 0), { menge: 40, neuAnteil: 50 }))).toEqual([5, 40]);
    expect(heute(rechne(woerter(100, 10, 0), { menge: 40, neuAnteil: 30 }))).toEqual([30, 40]);
    expect(heute(rechne(woerter(100, 0, 0), { menge: 40, neuAnteil: 10 }))).toEqual([40, 40]);
  });
  it("ohne Wunschmenge: der Anteil stimmt, mindestens die gleichmäßige Rate; 100 % = alle neuen", () => {
    expect(heute(rechne(woerter(100, 90, 0), { neuAnteil: 30 }))).toEqual([39, 129]);
    expect(heute(rechne(woerter(100, 0, 0), { neuAnteil: 30 }))).toEqual([15, 15]);
    expect(heute(rechne(woerter(100, 90, 0), { neuAnteil: 100 }))).toEqual([100, 190]);
  });
  it("vor der Schulaufgabe zuerst deren Wörter; der Termin wird auch bei kleinem Anteil geschafft", () => {
    const w = woerter(100, 40, 0), keys = Array.from({ length: 30 }, (_, i) => `n${99 - i}`), test = { id: 1, art: "ex", termin: "2027-01-08", auffrischen: 3, generalprobe: true, keys };
    const e = rechne(w, { menge: 20, neuAnteil: 10 }, [test]), alle = new Set(e.tage.filter(t => t.datum < test.termin).flatMap(t => t.keys));
    expect(keys.every(k => alle.has(k))).toBe(true);
    expect(rechne(w, { menge: 20, neuAnteil: 50 }, [test]).heute.keys.filter(k => k[0] === "n").every(k => keys.includes(k))).toBe(true);
  });
  it("Menge am selben Tag geändert: schon abgefragte neue zählen beim Anteil mit", () => {
    const w = woerter(100, 200, 0), plan = { menge: 40, neuAnteil: 30 }, tag = tagFesthalten(rechne(w, plan), w, H); expect(tag.neu).toHaveLength(12);
    const danach = w.map(x => tag.neu.includes(x.key) ? { ...x, f: f(1, H) } : x), e = rechne(danach, { ...ohneTag({ ...plan, tag }), menge: 60 });
    expect(e.heute.gesamt).toBe(60); expect(e.heute.erledigt).toBe(12); expect(e.heute.offen.neu).toBe(6);   // 30 % von 60 = 18, 12 davon sind geschafft
  });
  it("im normalen Quiz Geübtes verdrängt zuerst Wiederholungen, nicht die neuen", () => {
    const w = [...woerter(12, 28, 0), ...Array.from({ length: 10 }, (_, i) => ({ key: `x${i}`, f: f(2, H) }))], tag = { datum: H, keys: w.slice(0, 40).map(x => x.key), neu: w.slice(28, 40).map(x => x.key) };
    const t = mitGeuebtem(tag, w, H, 40); expect(t.neu).toHaveLength(12); expect(t.keys).toHaveLength(40); expect(t.keys.filter(k => k[0] === "u")).toHaveLength(18);
    const knapp = mitGeuebtem({ datum: H, keys: ["u0", "u1", "u2", ...tag.neu], neu: tag.neu }, w, H, 15); expect(knapp.neu).toHaveLength(5); expect(knapp.keys.filter(k => k[0] === "u")).toHaveLength(0);   // erst wenn keine Wiederholung mehr da ist, weichen neue
  });
});
