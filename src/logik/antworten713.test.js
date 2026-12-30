// 713: Fragen und Antworten, die richtig wirken – Teile, Wortart, Länge, Sätze, Runden ohne doppelte Bedeutung
import { describe, expect, it } from "vitest";
import { antwortTeileVon, nachForm, trenne, wortart } from "./antworten.js";
import { SATZ_CACHE, alternativen, einzelnesWort, ersterTeil, generiereButtons, istRichtigeAntwort, satzArtGeht, satzFuer } from "../quiz.jsx";
import { eindeutige } from "./abfrage.jsx";
const V = (id, E1, D1) => ({ id, _sprache: "en", E1: { wert: E1, falsch: [] }, D1: { wert: D1, falsch: [] } });
describe("713 Teile einer Antwort", () => {
  it("getrennt wird nur außerhalb von Klammern", () => { expect(trenne("l'élève (m/f)", "/")).toEqual(["l'élève (m/f)"]); expect(alternativen("mögen (Jugendsprache; ≠ dt. kiffen); lieben")).toEqual(["mögen (Jugendsprache; ≠ dt. kiffen)", "lieben"]); });
  it("eine Antwort mit „/“ ist eine Antwort, nur Verbformen werden einzeln verlangt", () => { expect(antwortTeileVon("to catch a cold/cough/fever", "E1")).toEqual(["to catch a cold/cough/fever"]); expect(antwortTeileVon("was/were", "E1")).toEqual(["was", "were"]); expect(antwortTeileVon("learnt/learned", "E2")).toEqual(["learnt", "learned"]); expect(antwortTeileVon("der/die Studierende", "D1")).toHaveLength(1); });
  it("beim Tippen genügt ein Teil, auch ausgeschrieben", () => { const w = "to catch a cold/cough/fever"; for (const e of ["to catch a cold", "cough", "to catch a fever", w]) expect(istRichtigeAntwort(e, w)).toBe(true); for (const e of ["to catch", "to catch a cat", "cold cough"]) expect(istRichtigeAntwort(e, w)).toBe(false); expect(istRichtigeAntwort("la fete", "la fête/la soirée")).toBe(false); expect(istRichtigeAntwort("la soirée", "la fête/la soirée")).toBe(true); expect(ersterTeil(w)).toBe("to catch a cold"); expect(einzelnesWort("happy/glad", "en")).toBe(true); });
});
describe("713 Auswahl", () => {
  const L = [V(1, "to catch a cold/cough/fever", "eine Erkältung/Husten/Fieber bekommen"), V(2, "garden", "der Garten"), V(3, "kitchen", "die Küche"), V(4, "to give up", "aufgeben"), V(5, "to break a leg", "sich ein Bein brechen"), V(6, "to see a doctor", "zum Arzt gehen"), V(7, "to take a pill", "eine Tablette nehmen"), V(8, "river", "der Fluss"), V(9, "bridge", "die Brücke"), V(10, "quick", "schnell")];
  it("eine richtige Antwort ist ein Knopf neben drei falschen", () => { for (let i = 0; i < 30; i++) for (const t of ["E1", "D1"]) { const { buttons } = generiereButtons(L, L[0], t, "mc"); expect(buttons.filter(b => b.korrekt).map(b => b.text)).toEqual([L[0][t].wert]); expect(buttons).toHaveLength(4); } });
  it("die falschen haben möglichst dieselbe Wortart", () => { let gut = 0; for (let i = 0; i < 100; i++) { const { buttons } = generiereButtons(L, L[1], "D1", "mc"); gut += buttons.filter(b => !b.korrekt && /^(der|die|das) /.test(b.text)).length; } expect(gut).toBeGreaterThan(285); });
  it("Wortart aus der deutschen Seite", () => { expect(wortart("der Garten")).toBe("nomen"); expect(wortart("sich ein Bein brechen")).toBe("verb"); expect(wortart("schnell")).toBe("sonst"); expect(wortart("Ich traute meinen Augen nicht.")).toBe("satz"); expect(wortart("offen")).toBe("sonst"); expect(wortart("", "to run")).toBe("verb"); expect(nachForm("aaaa", "verb", [{ t: "bbbbbbbbbbbbbbbbbbbb", art: "nomen" }, { t: "cccc", art: "verb" }], () => .5)[0].t).toBe("cccc"); });
});
describe("713 Sätze und Runden", () => {
  it("Satz bauen nur mit 4 bis 9 Wörtern, Lückensatz mit höchstens 4 fehlenden", () => {
    SATZ_CACHE.a = [{ s: "Let's *go*!", u: "" }, { s: "I *go* to school by bus every single day of the week.", u: "" }, { s: "We *go* home now.", u: "" }]; SATZ_CACHE.b = [{ s: "Let's *go*!", u: "" }]; SATZ_CACHE.c = [{ s: "He *killed two birds with one stone* again.", u: "" }];
    for (const n of "123456789") expect(satzFuer({ id: "a" }, n, null, "satzbauen").satz).toBe("We go home now."); expect(satzArtGeht("satzbauen", { id: "b" }, "E1")).toBe(false); expect(satzArtGeht("satzfinden", { id: "b" }, "E1")).toBe(true); expect(satzArtGeht("lueckensatz", { id: "c" }, "E1")).toBe(false); });
  it("in einer Runde bedeuten keine zwei Wörter dasselbe; reicht es nicht, wird aufgefüllt", () => { const l = [V(1, "big", "groß"), V(2, "large", "groß; umfangreich"), V(3, "small", "klein"), V(4, "tiny", "winzig")], v = id => l.find(x => x.id === id); expect(eindeutige([1, 2, 3, 4], 4, v, ["D1", "E1"])).toEqual([1, 3, 4]); expect(eindeutige([1, 2], 2, v, ["D1", "E1"])).toEqual([1, 2]); });
});
