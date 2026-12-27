import { afterEach, describe, expect, it } from "vitest";
import { SATZ_CACHE, satzFindenWoerter, satzFuer } from "./quiz.jsx";

// 693: mehrteilige Markierung („*give up*“) – das Leerzeichen darin darf den Satz nicht trennen; sonst fehlte der Kern und der Lückensatz stürzte ab
const satz = (s, u = "") => { SATZ_CACHE.v = [{ s, u }]; return satzFuer({ id: "v" }, "x"); };
afterEach(() => { delete SATZ_CACHE.v; });
describe("satzFuer", () => {
  it("einteilige Markierung", () => {
    const x = satz("This is my *dog*."); expect(x.woerter.filter(w => w.ziel)).toEqual([{ text: "dog.", ziel: true, kern: "dog" }]); expect(x.form).toBe("dog"); });
  it("mehrteilige Markierung bleibt ein Stück mit Kern", () => {
    const x = satz("Never *give up*, my friend!"); expect(x.woerter.map(w => w.text)).toEqual(["Never", "give up,", "my", "friend!"]);
    expect(x.woerter[1]).toEqual({ text: "give up,", ziel: true, kern: "give up" }); expect(x.form).toBe("give up"); expect(x.satz).toBe("Never give up, my friend!"); });
  it("jedes Ziel hat einen Kern – auch bei einzelnem, doppeltem oder leerem Sternchen", () => {
    for (const s of ["Never *give up now.", "Never give* up.", "A **big dog** here.", "* A big dog*", "a ** b", "*", "*so* *what*"]) for (const w of satz(s).woerter) { expect(w.ziel).toBe(!!w.kern); expect(w.text).not.toContain("*"); } });
  it("Satz finden: weiterhin jedes Wort einzeln", () => {
    expect(satzFindenWoerter(satz("Never *give up* now."), "give up").filter(w => w.ziel).map(w => w.text)).toEqual(["give", "up"]); });
  it("geschütztes Leerzeichen im Satz (Französisch) trennt wie bisher", () => {
    expect(satz("Tu as un *chien* ?").woerter.map(w => w.text)).toEqual(["Tu", "as", "un", "chien", "?"]); });
});
