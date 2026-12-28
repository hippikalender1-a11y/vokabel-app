import { describe, expect, it } from "vitest";
import { satzGruppen } from "./satzGruppen.js";
const satz = (t, ziel) => t.split(" ").map(w => ({ text: w, ziel: ziel.includes(w.replace(/[.,!?]/g, "")) }));
describe("696 Satz finden: gemeinsame Unterstreichung", () => {
  it("einteilige Lösung: jedes Wort für sich", () => { expect(satzGruppen(satz("He is a bit deaf in one ear.", ["deaf"])).every(g => g.length === 1)).toBe(true); });
  it("auseinandergerissene Lösung: jedes Wort für sich", () => { expect(satzGruppen(satz("Please pick it up now.", ["pick", "up"])).every(g => g.length === 1)).toBe(true); });
  it("mehrteilige Lösung ist eine Gruppe und verrät sich nicht: es gibt immer noch eine andere; alle Wörter kommen genau einmal vor", () => {
    for (const [t, z] of [["My sister never wants to give up when she plays chess.", ["give", "up"]], ["We must give up smoking now.", ["give", "up"]], ["It was the most exciting day of my life.", ["the", "most", "exciting"]], ["Never give up my friend.", ["give", "up"]]]) for (let s = 1; s < 60; s++) {
      const w = satz(t, z), g = satzGruppen(w, s); expect(g.flat()).toEqual(w.map((_, i) => i));
      expect(g.filter(x => x.some(i => w[i].ziel)).length).toBe(1); expect(g.find(x => w[x[0]].ziel).length).toBe(z.length); expect(g.filter(x => x.length > 1).length, t).toBeGreaterThan(1);
    }
  });
});
