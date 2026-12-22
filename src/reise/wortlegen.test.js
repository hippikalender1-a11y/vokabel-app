import { describe, expect, it } from "vitest";
import { VORRAT, baueWoerterbuch, fuelleHand, grund, legbar, sammleWoerter } from "./wortlegen.js";

const saat = s => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; };
const V = "fenêtre chat école plage livre soleil frère jouer maison jardin ami porte fleur pomme eau lune étoile arbre train pain chien rue chambre tête main jour nuit mer ciel lait fromage vélo table ville sœur garçon hôpital".split(" ").map(wort => ({ wort, frage: "f-" + wort }));

describe("Wörter legen", () => {
  it("Grundbuchstaben ohne Akzente", () => { expect(grund("Fenêtre")).toBe("fenetre"); expect(grund("sœur")).toBe("soeur"); expect(grund("garçon")).toBe("garcon"); expect(grund("Straße")).toBe("strasse"); expect(legbar("été", ["t", "e", "e"])).toBe(true); expect(legbar("été", ["t", "e"])).toBe(false); });
  it("nach jedem Zug ist wieder ein Wort aus den Vokabeln möglich, die Hand ist voll, Übriges bleibt liegen", () => {
    for (let s = 1; s <= 60; s++) { const zuf = saat(s * 31), gelegt = new Set(); let rest = [];
      for (let k = 0; k < 6; k++) { const { hand, ziel } = fuelleHand(rest, V, gelegt, VORRAT, zuf); expect(hand).toHaveLength(VORRAT); expect(hand.every(c => /^[a-z]$/.test(c))).toBe(true); expect(ziel).toBeTruthy(); expect(legbar(ziel.wort, hand)).toBe(true); expect(grund(ziel.wort).length).toBeGreaterThanOrEqual(4); expect(gelegt.has(grund(ziel.wort))).toBe(false);
        // irgendein mögliches Wort legen, nicht immer das vorgesehene
        const moeglich = V.filter(v => legbar(v.wort, hand) && !gelegt.has(grund(v.wort))), w = moeglich[Math.floor(zuf() * moeglich.length)]; gelegt.add(grund(w.wort)); rest = [...hand]; for (const c of grund(w.wort)) rest.splice(rest.indexOf(c), 1); } }
  });
  it("Wörter mit Bedarf kommen öfter dran", () => { const v = V.map(x => ({ ...x, bedarf: x.wort === "plage" })), zuf = saat(4); let n = 0, ohne = 0; for (let i = 0; i < 400; i++) { if (fuelleHand([], v, new Set(), VORRAT, zuf).ziel.wort === "plage") n++; if (fuelleHand([], V, new Set(), VORRAT, zuf).ziel.wort === "plage") ohne++; } expect(n).toBeGreaterThan(ohne * 1.5); });
  it("alle Wörter aus Vokabeln, Formen und Sätzen gelten, Namen nicht", () => {
    const l = sammleWoerter({ sprache: "en", vokabeln: [{ wort: "go", frage: "gehen" }], formen: [{ text: "went, gone (I have gone)", frage: "gehen" }], saetze: ["Tom doesn't like *houses*, but the house is big.", "They went home."] }), w = l.map(x => x.wort);
    expect(l.find(x => x.wort === "went").frage).toBe("gehen"); expect(w).toEqual(expect.arrayContaining(["gone", "houses", "house", "home", "like", "but"])); for (const x of ["Tom", "tom", "They", "go", "doesn", "t", "a"]) expect(w).not.toContain(x);
    expect(sammleWoerter({ sprache: "fr", saetze: ["il a l'école aujourd'hui"] }).map(x => x.wort)).toContain("école"); expect(sammleWoerter({ sprache: "de", saetze: ["Der Hund bellt."] }).map(x => x.wort)).toContain("Hund");
  });
  it("Nachschlagen: eigene Vokabeln zuerst, dann die mitgelieferte Liste", () => { const b = baueWoerterbuch([{ wort: "où", frage: "wo" }], ["ou", "très bien", "être"]); expect(b.get("ou").map(x => x.wort)).toEqual(["où", "ou"]); expect(b.has("etre")).toBe(true); expect([...b.keys()]).toHaveLength(2); });
});
