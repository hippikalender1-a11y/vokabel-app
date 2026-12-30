import { describe, expect, it } from "vitest";
import { fettIm, wortKacheln } from "./satzTeile.js";
const f = (s, d) => fettIm(s, d).teile.filter(x => x.fett).map(x => x.t).join("|");
describe("713 Vokabel im deutschen Satz", () => {
  it("findet auch gebeugte Formen", () => { expect(f("Einen Marathon zu laufen ist schwer.", "laufen; rennen")).toBe("laufen"); expect(f("Wir gingen über die alten Brücken.", "die Brücke")).toBe("Brücken"); expect(f("Meine Schwester will nie aufgeben, wenn sie spielt.", "aufgeben")).toBe("aufgeben"); expect(f("Wir haben den Schläger verloren.", "der Stock; der Schläger (Hockey)")).toBe("Schläger"); expect(f("Sie hat ihre Hausaufgaben gemacht.", "die Hausaufgabe")).toBe("Hausaufgaben"); });
  it("markiert nichts Falsches und lässt den Satz ganz", () => { for (const [s, d] of [["Das ist der Garten meiner Tante.", "aufgeben"], ["Er ist sehr nett.", "die Netzwerke"], ["Der Hund ist im Haus.", "sich etwas merken"]]) expect(fettIm(s, d).da).toBe(false); const s = "„Los!“, rief er, „laufen wir!“"; expect(fettIm(s, "laufen").teile.map(x => x.t).join("")).toBe(s); });
});
describe("713 Wort-Kacheln im Lückensatz", () => {
  it("enthält die Lösung und bis zu drei andere, die nicht auch darin vorkommen", () => { let n = 1; const z = () => (n = n * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 40; i++) { const { woerter, kacheln } = wortKacheln("give up", ["bridge", "river", "Give"], "en", z); expect(woerter).toEqual(["give", "up"]); expect(kacheln).toHaveLength(5); for (const w of woerter) expect(kacheln.filter(k => k.toLowerCase() === w)).toHaveLength(1); } expect(wortKacheln("look forward to", [], "en", z).kacheln).toHaveLength(5); });
});
