import { describe, expect, it } from "vitest";
import { mehrNehmen, mehrWahl, offeneKeys, planBerechnen, tagFesthalten, tagStand } from "./plan.js";
import { saeulenDaten } from "../bereiche/SchulPlan.jsx";
import { ergaenzeBild, himmelEintrag, merkeImHimmel } from "../reise/himmel.js";
import { schreibeTag, tageReihe, tagZahl } from "./tagebuch.js";
const H = "2026-12-29", um = (d, h = 10) => `${d}T${String(h).padStart(2, "0")}:00:00.000Z`, f = (score, d, h) => ({ score, letzteAbfrage: um(d, h), stufeSeit: um(d, h) });
const woerter = (neu, ueben) => [...Array.from({ length: ueben }, (_, i) => ({ key: `u${i}`, f: f(1, "2026-12-27"), datum: "2026-12-20" })), ...Array.from({ length: neu }, (_, i) => ({ key: `n${i}`, f: null, datum: H }))];
const rechne = (w, plan) => planBerechnen({ woerter: w, heute: H, plan, regeln: {} });
/** Tagesziel erreicht: alle Wörter von heute richtig */
const geschafft = (w, plan) => { const tag = tagFesthalten(rechne(w, plan), w, H), da = new Set(tag.keys); return { tag, w: w.map(x => da.has(x.key) ? { ...x, f: f((x.f?.score ?? 0) + 1, H) } : x) }; };

describe("698 Wörter dazunehmen, so viele man will", () => {
  const plan = { menge: 20, neuAnteil: 30 }, { tag, w } = geschafft(woerter(60, 80), plan), p = () => rechne(w, { ...plan, tag });
  it("genau die gewählte Zahl, mit dem eingestellten Anteil neuer, zuerst heute noch nicht geübte", () => {
    for (const n of [5, 10, 35]) { const m = mehrWahl(p(), w, tag, n, H, .3), keys = m.eintraege.flatMap(e => e.keys); expect(m.anzahl).toBe(n); expect(keys).toHaveLength(n); expect(new Set(keys).size).toBe(n); expect(m.neu).toBe(Math.round(n * .3)); expect(keys.filter(k => k[0] === "n")).toHaveLength(m.neu); expect(keys.some(k => tag.keys.includes(k))).toBe(false); }
  });
  it("sie sind heute offen, der Rest der Tage bleibt stehen; mehrmals dazunehmen geht", () => {
    const t1 = mehrNehmen(p(), w, tag, 10, H, .3, um(H, 12)), e = rechne(w, { ...plan, tag: t1 }); expect(offeneKeys(t1, w, H)).toHaveLength(10); expect([e.heute.gesamt, e.heute.erledigt]).toEqual([30, 20]);
    const vorher = saeulenDaten(p(), H, tag), nachher = saeulenDaten(e, H, t1), summe = l => l.slice(1).reduce((s, d) => s + d.gesamt, 0); expect(summe(vorher) - summe(nachher)).toBe(10); expect(nachher[1].gesamt).toBeLessThan(20); expect(nachher.every(d => d.gesamt >= 0)).toBe(true);
    const t2 = mehrNehmen(e, w, t1, 10, H, .3, um(H, 12)); expect(offeneKeys(t2, w, H)).toHaveLength(20); expect(new Set(t2.vor.flatMap(v => v.keys)).size).toBe(20);
  });
  it("mehr als da ist geht nicht; ist nichts da, ändert sich nichts", () => {
    const m = mehrWahl(p(), w, tag, 9999, H, .3); expect(m.anzahl).toBe(m.verfuegbar); expect(m.verfuegbar).toBe(140);
    const leer = planBerechnen({ woerter: [], heute: H, plan: {}, regeln: {} }), t = { datum: H, keys: [], neu: [] }; expect(mehrWahl(leer, [], t, 20, H).anzahl).toBe(0); expect(mehrNehmen(leer, [], t, 20, H)).toBe(t);
  });
  it("Tagesziel und geübte Aufgaben fürs Tagebuch", () => {
    const t1 = mehrNehmen(p(), w, tag, 10, H, .3, um(H, 12)), neu = new Set(t1.vor.flatMap(v => v.keys)), fertig = w.map(x => neu.has(x.key) ? { ...x, f: f(2, H, 13) } : x); expect(tagStand(tag, w, H)).toEqual({ ziel: 20, getan: 20 }); expect(tagStand(t1, w, H)).toEqual({ ziel: 20, getan: 20 }); expect(tagStand(t1, fertig, H)).toEqual({ ziel: 20, getan: 30 });
    const b = schreibeTag(null, w, H, {}, 4, { ziel: 20, getan: 26 }), r = tageReihe(b, H).at(-1); expect(r).toMatchObject({ n: 20, z: 20, p: 26, mehr: 4 }); expect(tagZahl(r)).toBe(30);
  });
});
describe("698 ein Sternbild pro Tag", () => {
  const bild = { S: [[0, 0], [1, 0], [1, 1], [0, 1]], L: [[0, 1]] }, tor = k => ({ f: "F" + k, a: k, w: [k, "x", "y"] });
  const reise = (id, sterne, erst, o = {}) => ({ id, datum: H, bild, sterne, abschnitte: [{ art: "karte", keys: sterne.flat() }], erst, ziel: true, ruht: [], idx: 1, ...o });
  it("neue Lücken kommen dazu, alte schließen sich, wenn das Wort jetzt gewusst wurde", () => {
    const a = himmelEintrag(reise("r1", [["a"], ["b"], ["c"], ["d"]], { a: "richtig", b: "falsch", c: "falsch", d: "richtig" }), tor); expect(a.z).toBe("hooh");
    let l = merkeImHimmel([], a); const b = himmelEintrag(reise("r1", [["b"], ["e"], ["f"], ["g"]], { b: "richtig", e: "richtig", f: "richtig", g: "falsch" }, { dazu: true }), tor); l = merkeImHimmel(l, b, true);
    expect(l).toHaveLength(1); expect(l[0].z).toBe("hhoo"); expect(Object.values(l[0].o).flat().map(x => x.k).sort()).toEqual(["c", "g"]); expect(l[0].c.w).toBe(8); expect(l[0].gewusst).toBe(undefined); expect(l[0].n).toBe(a.n);
  });
  it("zwei Lücken am selben Stern, keine doppelt", () => { const x = ergaenzeBild({ z: "oh", o: { 0: [{ k: "a" }] }, c: {} }, { z: "oh", o: { 0: [{ k: "a" }, { k: "b" }] }, c: { w: 2 }, gewusst: [] }); expect(x.o[0].map(q => q.k)).toEqual(["a", "b"]); expect(x.c.w).toBe(2); });
});
