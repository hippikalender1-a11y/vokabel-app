import { describe, expect, it } from "vitest";
import { mitGeuebtem, offeneKeys, planBerechnen, tagFesthalten, vorziehWahl, vorziehen } from "./plan.js";
import { andereHeute, schreibeTag, tageReihe } from "./tagebuch.js";
const H = "2026-12-28", R = { intervalle: [3, 10, 30, 60], faktor: 1, neustart: true }, um = (d, h = 10) => new Date(`${d}T${String(h).padStart(2, "0")}:00:00`).toISOString();
const wort = (i, score, d) => ({ key: `l__${i}`, f: score == null ? null : { score, letzteAbfrage: um(d), stufeSeit: um(d) }, datum: "2026-12-01" });
const rechne = (woerter, plan) => planBerechnen({ woerter, heute: H, plan, regeln: R });
describe("696 im normalen Quiz Geübtes zählt zum Tagespensum", () => {
  const faellig = Array.from({ length: 60 }, (_, i) => wort(i, 3, "2026-12-20")), geuebt = (l, ...n) => l.map((w, i) => n.includes(i) ? wort(i, 4, H) : w);
  it("vor dem ersten Start des Tages geübt: 10 von 30 erledigt, 20 offen", () => {
    const p = rechne(geuebt(faellig, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9), { menge: 30 }); expect([p.tage[0].gesamt, p.tage[0].erledigt]).toEqual([30, 10]);
    const w = geuebt(faellig, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9), tag = tagFesthalten(p, w, H); expect(offeneKeys(tag, w, H).length).toBe(20);
  });
  it("Tagesaufgabe steht schon fest: fremde Wörter des Ordners verdrängen gleich viele offene, nichts doppelt; bleibt beim Festhalten gleich", () => {
    const p0 = rechne(faellig, { menge: 30 }), tag = tagFesthalten(p0, faellig, H), draussen = faellig.map((w, i) => i).filter(i => !tag.keys.includes(`l__${i}`)).slice(0, 10), w = geuebt(faellig, ...draussen);
    const p = rechne(w, { menge: 30, tag }); expect([p.tage[0].gesamt, p.tage[0].erledigt]).toEqual([30, 10]);
    const fest = tagFesthalten(p, w, H, tag); expect(new Set(fest.keys).size).toBe(30); expect(offeneKeys(fest, w, H).length).toBe(20);
    const q = rechne(w, { menge: 30, tag: fest }); expect([q.tage[0].gesamt, q.tage[0].erledigt]).toEqual([30, 10]); expect(tagFesthalten(q, w, H, fest).keys).toEqual(fest.keys);
  });
  it("alles geschafft und weiter geübt: die Zahl wächst (42/42)", () => {
    const tag = tagFesthalten(rechne(faellig, { menge: 30 }), faellig, H), w = faellig.map((x, i) => i < 60 && (tag.keys.includes(x.key) || i >= 48) ? wort(i, 4, H) : x), p = rechne(w, { menge: 30, tag }); expect(p.tage[0].gesamt).toBe(p.tage[0].erledigt); expect(p.tage[0].gesamt).toBeGreaterThan(30);
  });
  it("ohne Wunschmenge wird nichts verdrängt; Wörter der Schulaufgabe bleiben", () => {
    const tag = { datum: H, keys: ["l__0", "l__1", "l__2"], neu: [] }, w = geuebt(faellig, 10, 11); expect(mitGeuebtem(tag, w, H, null).keys).toEqual(["l__0", "l__1", "l__2", "l__10", "l__11"]);
    expect(mitGeuebtem(tag, w, H, 3, new Set(["l__2"])).keys).toEqual(["l__2", "l__10", "l__11"]); expect(mitGeuebtem(tag, faellig, H, 3)).toBe(tag);
  });
  it("vorziehen findet auch, was erst in vielen Wochen fällig wird, und danach den nächsten Tag", () => {
    const w = [wort(1, 6, "2026-12-27"), wort(2, 6, "2026-12-26"), wort(3, 6, "2026-12-26")], p = rechne(w, { menge: 30 }), tag = tagFesthalten(p, w, H), a = vorziehWahl(p, w, tag, H);
    expect(a?.keys).toEqual(["l__2", "l__3"]); expect(a.datum > "2027-02-01").toBe(true); const t2 = vorziehen(p, w, tag, H); expect(vorziehWahl(p, w, t2, H)?.keys).toEqual(["l__1"]); expect(vorziehWahl(rechne([], {}), [], tag, H)).toBe(null);
  });
});
describe("696 andere Vokabeln derselben Sprache", () => {
  const f = d => ({ score: 1, letzteAbfrage: um(d, 0) }), listen = [{ id: "a", sprache: "en" }, { id: "b", sprache: "en" }, { id: "c", sprache: "fr" }];
  const L = { a: { vokabeln: [{ id: 1, fortschritt: f(H) }, { id: 2, fortschritt: f(H) }, { id: 3, fortschritt: f("2026-12-27"), diktatFortschritt: f(H) }] }, b: { vokabeln: [{ id: 1, fortschritt: f(H) }, { id: 2, fortschritt: f("2026-12-27") }, { id: 3, akzentFortschritt: f(H), fortschritt: f(H) }] }, c: { vokabeln: [{ id: 1, fortschritt: f(H) }] } };
  it("zählt nur die Sprache, jedes Wort einmal, eigene nur bei Diktat oder Akzenten", () => { const lies = id => JSON.stringify(L[id]); expect(andereHeute(listen, new Set(["en"]), new Set(["a__1", "a__3"]), H, lies)).toBe(4); expect(andereHeute(listen, new Set(["fr"]), new Set(), H, lies)).toBe(1); expect(andereHeute(listen, new Set(["en"]), new Set(), "2026-12-30", lies)).toBe(0); });
  it("steht im Tagebuch neben den eigenen Wörtern", () => { const b = schreibeTag(null, [{ key: "a__1", f: f(H) }], H, {}, 4), r = tageReihe(b, H); expect(b.tage[H]).toMatchObject({ n: 1, x: 4 }); expect(r.at(-1)).toMatchObject({ n: 1, mehr: 4 }); expect(schreibeTag(b, [{ key: "a__1", f: f(H) }], H, {}, 4)).toBe(b); });
});
