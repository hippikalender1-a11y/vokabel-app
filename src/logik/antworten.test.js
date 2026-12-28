import { describe, expect, it } from "vitest";
import { aehnlicheFalsche, antwortText, flugText, formen, kartenText, ohneVerrat, ueberschneidet } from "./antworten.js";

describe("697 eine falsche Antwort ist nie auch richtig", () => {
  it("Schreibweisen werden aufgelöst", () => {
    expect([...formen("to feel bad/sick")]).toContain("feel sick"); expect([...formen("to feel bad/sick")]).toContain("feel bad");
    for (const [a, b] of [["to feel bad/sick", "to feel sick"], ["(un)lucky", "unlucky"], ["der Arzt; der Doktor", "Doktor"], ["to go/to walk", "to walk"], ["l’école", "école"], ["to help sb", "to help somebody"], ["point (= Punkt)", "the point"], ["groß, riesig", "riesig"]]) expect(ueberschneidet(a, b), `${a} | ${b}`).toBe(true);
    for (const [a, b] of [["to feel sick", "to feel well"], ["shoulder", "shoulders"], ["der Arm", "das Bein"], ["to be", "to have"]]) expect(ueberschneidet(a, b), `${a} | ${b}`).toBe(false);
    expect(ueberschneidet("das Haus", "der Haus", { genau: true })).toBe(false); expect(ueberschneidet("the", "a")).toBe(false);
  });
  it("weder gleiche Schreibweise noch gleiche Bedeutung", () => {
    const pool = [{ a: "to feel bad/sick", f: "sich schlecht fühlen" }, { a: "to feel sick", f: "Übelkeit verspüren; sich schlecht fühlen" }, { a: "to feel ill", f: "sich schlecht fühlen" }, { a: "to feel well", f: "sich gut fühlen" }, { a: "to fill", f: "füllen" }, { a: "to feed", f: "füttern" }];
    for (let i = 0; i < 40; i++) { const w = aehnlicheFalsche("to feel sick", "sich schlecht fühlen", pool); expect(w).toHaveLength(2); for (const x of w) expect(["to feel well", "to fill", "to feed"]).toContain(x); }
  });
  it("steht dieselbe Antwort mehrfach in den Listen, zählen alle ihre Bedeutungen; die zwei falschen sind verschieden", () => {
    const pool = [{ a: "tall", f: "hoch" }, { a: "tall", f: "groß" }, { a: "ball", f: "Ball" }, { a: "ball (Tanz)", f: "Tanzabend" }, { a: "wall", f: "Wand" }];
    for (let i = 0; i < 20; i++) expect(aehnlicheFalsche("big", "groß", pool).sort()).toEqual(["ball", "wall"]);
  });
  it("zu wenige passende: lieber keine Auswahl als eine falsche", () => { expect(aehnlicheFalsche("big", "groß", [{ a: "tall", f: "groß" }, { a: "wall", f: "Wand" }])).toEqual(["wall"]); });
});
describe("697 Klammern verraten nichts", () => {
  it("Antworten zur Wahl ohne Klammern, angehängte gehören zum Wort", () => { expect(antwortText("point (= Punkt)")).toBe("point"); expect(antwortText("(un)lucky")).toBe("(un)lucky"); expect(antwortText("(nur Hinweis)")).toBe("(nur Hinweis)"); expect(antwortText("hurt (verletzen)/harm (schaden)")).toBe("hurt/harm"); });
  it("in der Frage fällt nur weg, was die Antwort nennt", () => {
    expect(ohneVerrat("Punkt (point)", "point")).toBe("Punkt"); expect(ohneVerrat("die Bank (am Fluss)", "the riverbank")).toBe("die Bank (am Fluss)"); expect(ohneVerrat("sich fühlen (to feel sick/bad)", "to feel")).toBe("sich fühlen"); expect(ohneVerrat("bank (Ufer)", "das Ufer; die Böschung")).toBe("bank");
  });
  it("Karten der Paarspiele", () => { const v = { E1: { wert: "point (= Punkt)" }, D1: { wert: "der Punkt (bei Zahlen)" } }; expect(kartenText(v, "E1", ["E1", "D1"])).toBe("point"); expect(kartenText(v, "D1", ["E1", "D1"])).toBe("der Punkt (bei Zahlen)"); });
});
describe("697 Raketenflug: nur kurze Wörter", () => {
  it("kurz genug oder gekürzt", () => { for (const [a, b] of [["to feel sick", "to feel sick"], ["schnell; rasch", "schnell; rasch"], ["sich schlecht fühlen; Übelkeit verspüren", "sich schlecht fühlen"], ["die Sehenswürdigkeit", "die Sehenswürdigkeit"], ["Zug (Bahn)", "Zug"]]) expect(flugText(a)).toBe(b); });
  it("zu lang", () => { for (const a of ["Could you please help me?", "eine lange Reise durch Europa machen", "öffentliche Verkehrsmittel", "", null]) expect(flugText(a)).toBe(null); });
});
