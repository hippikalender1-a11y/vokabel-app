import { describe, expect, it } from "vitest";
import { VORRAT, baueWoerterbuch, bedeutungsFragen, fuelleHand, gewinn, grund, legbar, naechsterTipp, sammleWoerter, verschiebe } from "./wortlegen.js";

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
  it("Tipp: immer der nächste Buchstabe; passt das Gelegte nicht, ein anderes Wort oder zurück", () => {
    const h = [..."tableusni"], w = [{ wort: "table" }, { wort: "stable" }, { wort: "blue" }];
    expect(naechsterTipp("", "table", h, w)).toEqual({ z: "t", stelle: 0, ziel: null }); expect(naechsterTipp("t", "table", h, w).z).toBe("a"); expect(naechsterTipp("tab", "table", h, w).z).toBe("l");
    expect(naechsterTipp("bl", "table", h, w)).toEqual({ z: "u", stelle: 2, ziel: { wort: "blue" } }); expect(naechsterTipp("tn", "table", h, w)).toEqual({ z: "a", stelle: 1, ziel: null });
    expect(gewinn(7, 0)).toBeGreaterThan(gewinn(7, 1)); expect(gewinn(7, 1)).toBeGreaterThan(gewinn(7, 3)); expect(gewinn(4, 4)).toBeGreaterThan(0);
  });
  it("Abfrage: je Wort mit Bedeutung drei verschiedene Antworten, falsche von derselben Art", () => {
    const v = ["das Haus", "der Hund", "die Katze", "gehen", "schön", "oft"].map((frage, i) => ({ wort: "w" + i, frage }));
    for (let s = 1; s < 30; s++) { const f = bedeutungsFragen([v[0], { wort: "went" }, v[3]], v, saat(s)); expect(f).toHaveLength(2); for (const q of f) { expect(q.w).toHaveLength(3); expect(new Set(q.w).size).toBe(3); expect(q.w[q.ok]).toBe(q.v.frage); } expect(f[0].w.every(t => /^(der|die|das) /.test(t))).toBe(true); expect(f[1].w.some(t => /^(der|die|das) /.test(t))).toBe(false); }
  });
  it("von Hand ordnen: einer rückt, die dazwischen rücken auf", () => {
    expect(verschiebe([0, 1, 2, 3, 4], 1, 3)).toEqual([0, 3, 1, 2, 4]); expect(verschiebe([0, 1, 2, 3, 4], 4, 0)).toEqual([1, 2, 3, 4, 0]); expect(verschiebe([2, 0, 1], 1, 1)).toEqual([2, 0, 1]); expect(verschiebe([0, 3, 4], 4, 1)).toEqual([0, 4, 1]);
  });
  it("Nachschlagen: eigene Vokabeln zuerst, dann die mitgelieferte Liste", () => { const b = baueWoerterbuch([{ wort: "où", frage: "wo" }], ["ou", "très bien", "être"]); expect(b.get("ou").map(x => x.wort)).toEqual(["où", "ou"]); expect(b.has("etre")).toBe(true); expect([...b.keys()]).toHaveLength(2); });
});
