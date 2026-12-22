import { describe, expect, it } from "vitest";
import { ausListen, liesWortliste } from "./flaggeWoerter.js";
import en from "../woerter/en.js"; import fr from "../woerter/fr.js"; import de from "../woerter/de.js";
import { baueWoerterbuch } from "../reise/wortlegen.js";

describe("599 Flagge: gültige Wörter", () => {
  it("mitgelieferte Listen: viele Wörter samt Formen, keine Namen", () => {
    for (const [t, ja] of [[en, ["house", "houses", "went", "danced", "beautiful"]], [fr, ["maison", "maisons", "école", "fenêtre"]], [de, ["Haus", "Häuser", "Fenster", "gehen"]]]) { const l = liesWortliste(t), b = baueWoerterbuch([], l); expect(b.size).toBeGreaterThan(5000); for (const w of ja) expect(b.has(w.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "")), w).toBe(true); }
    expect(liesWortliste(en).find(v => v.wort === "went").frage).toMatch(/gehen/);
  });
  it("eigene Listen: Vokabel, Formen und Beispielsätze", () => {
    const l = [{ spalten: { i1: { name: "Beispiel" } }, vokabeln: [{ E1: { wert: "to swim" }, E2: { wert: "swam, swum" }, D1: { wert: "schwimmen" }, i1: { wert: "She swims fast." } }] }, { spalten: { i1: { name: "Notiz" } }, vokabeln: [{ E1: { wert: "give up" }, D1: { wert: "aufgeben" }, i1: { wert: "unregelmäßig" } }] }];
    const a = ausListen(l, "en"); expect(a.eigen).toEqual([{ art: "to", wort: "swim", frage: "schwimmen" }]); expect(a.saetze).toEqual(["She swims fast."]); expect(a.formen.map(f => f.text)).toEqual(["to swim", "swam, swum", "give up"]);
    expect(ausListen(l, "de").eigen.map(x => x.wort)).toEqual(["schwimmen", "aufgeben"]);
  });
});
