import { describe, expect, it } from "vitest";
import { ANLEITUNGEN } from "../reise/Anleitung.jsx";
import { SPIEL_ARTEN } from "./strecke.js";
import { KREUZ_C, KREUZ_R, PAAR_MIN, baueGitter, gitterZeichen, merkeSpiel, passendeSpiele, spielInhalt, spielWertung, waehleSpiel, zerlegeWort } from "./spielstation.js";

const saat = s => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; };
const W = [["das Fenster", "la", "fenêtre"], ["die Katze", "le", "chat"], ["die Schule", "l'", "école"], ["der Strand", "la", "plage"], ["das Buch", "le", "livre"], ["die Sonne", "le", "soleil"], ["der Bruder", "le", "frère"],
  ["spielen", "", "jouer"], ["das Haus", "la", "maison"], ["der Garten", "le", "jardin"], ["die Tür", "la", "porte"], ["der Mond", "la", "lune"]];
const vorrat = W.map(([f, art, wort], i) => ({ key: "k" + i, f, a: wort, w: [wort, "x", "y"], ok: 0, art, wort, neu: i % 2 === 0 }));
const satz = { key: "s", f: "Ich gehe.", a: "Je vais à l'école.", w: ["a", "b", "c"], ok: 0, art: "", wort: "" };

describe("595 Spielstationen", () => {
  it("Antwort in Artikel und Wort zerlegen", () => {
    expect(zerlegeWort("la fenêtre", "fr")).toEqual({ art: "la", wort: "fenêtre" });
    expect(zerlegeWort("l'école", "fr")).toEqual({ art: "l'", wort: "école" });
    expect(zerlegeWort("les gens", "fr")).toEqual({ art: "les", wort: "gens" });
    expect(zerlegeWort("die Katze", "de")).toEqual({ art: "die", wort: "Katze" });
    expect(zerlegeWort("to go", "en")).toEqual({ art: "to", wort: "go" });
    expect(zerlegeWort("jouer", "fr")).toEqual({ art: "", wort: "jouer" });
    expect(zerlegeWort("give up; stop", "en")).toEqual({ art: "", wort: "stop" });   // Alternative, die ein einzelnes Wort ist
    for (const x of ["Je vais à l'école.", "I am", "beau/belle", "word12", ""]) expect(zerlegeWort(x, x === "I am" ? "en" : "fr")).toBe(null);
  });
  it("Gitter: Kreuzungen stimmen, keine zufälligen Nachbarwörter, zusammenhängend, Größe passt", () => {
    for (let n = 1; n <= 40; n++) {
      const z = vorrat.map(e => ({ z: [...e.wort] })), g = baueGitter(z, { zuf: saat(n), versuche: 30 }), f = new Map();
      expect(g.liste.length).toBeGreaterThanOrEqual(4); expect(g.R).toBeLessThanOrEqual(KREUZ_R); expect(g.C).toBeLessThanOrEqual(KREUZ_C);
      const soll = new Set(g.liste.map(q => [q.r, q.c, q.s, z[q.i].z.join("")].join()));
      for (const q of g.liste) z[q.i].z.forEach((b, j) => { const k = (q.r + (q.s ? j : 0)) + "," + (q.c + (q.s ? 0 : j)); if (f.has(k)) expect(f.get(k)).toBe(b); f.set(k, b); });
      for (const k of f.keys()) { const [r, c] = k.split(",").map(Number); for (const s of [0, 1]) { if (f.has((r - s) + "," + (c - 1 + s))) continue; let t = "", y = r, x = c; while (f.has(y + "," + x)) { t += f.get(y + "," + x); y += s; x += 1 - s; } if (t.length > 1) expect(soll.has([r, c, s, t].join())).toBe(true); } }
      const seen = new Set(), q = [[...f.keys()][0]]; while (q.length) { const k = q.pop(); if (seen.has(k) || !f.has(k)) continue; seen.add(k); const [r, c] = k.split(",").map(Number); q.push((r + 1) + "," + c, (r - 1) + "," + c, r + "," + (c + 1), r + "," + (c - 1)); }
      expect(seen.size).toBe(f.size);
    }
  });
  it("Spiel passend zu den Wörtern: Sätze nur Labyrinth, einzelne Wörter alle", () => {
    expect(passendeSpiele([satz, { ...satz, key: "s2" }], saat(1))).toEqual(["labyrinth"]);
    expect(passendeSpiele(vorrat, saat(1))).toEqual(["labyrinth", "ballons", "kreuzwort", "katze", "tausch", "flagge", "leitungen", "fernrohr", "sprung", "klingel", "domino", "planeten", "schnuppen", "wende", "mahjong"]);
    expect(passendeSpiele(vorrat.slice(0, 6), saat(1)).filter(s => PAAR_MIN[s])).toEqual(["klingel", "mahjong"]);   // 686: die anderen lohnen sich erst mit mehr Wörtern
    expect(passendeSpiele(vorrat.slice(0, 2), saat(1))).toEqual(["labyrinth", "ballons", "katze"]);
  });
  it("Sudoku nur mit Wörtern mit negativem Stand, das schwierigste zuerst", () => {
    const mit = o => vorrat.map(e => ({ ...e, stand: o[e.wort] ?? 1 }));
    expect(passendeSpiele(mit({ lune: -1 }), saat(1))).toContain("sudoku"); expect(passendeSpiele(mit({}), saat(1))).not.toContain("sudoku");
    expect(passendeSpiele(mit({ fenêtre: -6 }), saat(1))).not.toContain("sudoku");   // passt nicht: Buchstabe doppelt
    const wie = (o, n = 1000) => { const zuf = saat(9), z = {}; for (let i = 0; i < n; i++) { const [w] = spielInhalt("sudoku", mit(o), {}, zuf).woerter; z[w.wort] = (z[w.wort] || 0) + 1; } return z; };
    expect(wie({ jardin: -4, fenêtre: -6 })).toEqual({ jardin: 1000 }); expect(wie({ lune: -1, chat: -3 })).toEqual({ chat: 1000 });
    const beide = wie({ lune: -1, jardin: -4 }); expect(beide.jardin).toBeGreaterThan(140); expect(beide.jardin).toBeLessThan(260);   // 6×6 seltener, auch wenn das Wort schwieriger ist
    const zuf = saat(3); let sechs = 0; for (let i = 0; i < 300; i++) if (passendeSpiele(mit({ jardin: -4 }), zuf).includes("sudoku")) sechs++; expect(sechs).toBeGreaterThan(55); expect(sechs).toBeLessThan(130);
  });
  it("Freirubbeln: drei kurze Antworten, das am wenigsten gekonnte Wort in der leichten Runde", () => {
    const v = [["house", 2], ["mouse", -3], ["horse", 0]].map(([a, stand], i) => ({ key: "r" + i, f: "f" + i, a, w: [a, "hello", "world"], ok: 0, art: "", wort: a, stand }));
    expect(passendeSpiele(v, saat(1))).toContain("rubbeln"); expect(passendeSpiele(v.slice(0, 2), saat(1))).not.toContain("rubbeln"); expect(passendeSpiele(v.map(e => ({ ...e, w: ["a very long sentence here", "x1", "b"] })), saat(1))).not.toContain("rubbeln");
    expect(spielInhalt("rubbeln", v, {}, saat(2)).fragen.map(f => f.w[f.ok])).toEqual(["mouse", "horse", "house"]);
  });
  it("nie zweimal hintereinander dasselbe – außer es passt nur eines", () => {
    let z = null; const gesehen = new Set(), zuf = saat(5);
    for (let i = 0; i < 60; i++) { const s = waehleSpiel(["labyrinth", "ballons", "kreuzwort"], z, zuf); expect(s).not.toBe(z); gesehen.add(s); z = s; }
    expect(gesehen.size).toBe(3);
    expect(waehleSpiel(["labyrinth"], "labyrinth")).toBe("labyrinth"); expect(waehleSpiel([], null)).toBe(null);
  });
  it("686: ein Spiel kommt erst nach zwölf anderen wieder, alle kommen dran", () => {
    let l = "labyrinth"; const zuf = saat(8), folge = []; for (let i = 0; i < 51; i++) { const s = waehleSpiel(SPIEL_ARTEN, l, zuf); expect(s).toBeTruthy(); folge.push(s); l = merkeSpiel(l, s); }
    for (let i = 0; i + 13 <= folge.length; i++) expect(new Set(folge.slice(i, i + 13)).size).toBe(13); expect(new Set(folge).size).toBe(17); expect(waehleSpiel(["ballons", "katze", "flagge"], ["flagge", "katze", "ballons"], zuf)).toBe("flagge");
  });
  it("686: die neuen Paarspiele bekommen alle Paare, Wendekacheln nur kurze Wörter", () => { for (const s of Object.keys(PAAR_MIN)) expect(spielInhalt(s, vorrat, { k3: "falsch" }, saat(2)).paare[0].key).toBe("k3"); const w = spielInhalt("wende", [satz, ...vorrat], {}, saat(2)).woerter; expect(w).toHaveLength(vorrat.length); expect(w[0]).toHaveProperty("frage"); });
  it("Inhalt: Wörter mit Fehlern zuerst; neue Wörter einsetzen, bekannte legen", () => {
    const erst = { k3: "falsch", k7: "nachgeholt", k1: "richtig" };
    for (let n = 1; n < 12; n++) {
      const b = spielInhalt("ballons", [satz, ...vorrat], erst, saat(n)); expect(b.woerter).toHaveLength(4); expect(spielInhalt("katze", vorrat, erst, saat(n)).woerter.map(w => w.wort)).toEqual(expect.arrayContaining(["plage", "jouer"]));
      expect(b.woerter.map(w => w.wort)).toEqual(expect.arrayContaining(["plage", "jouer"]));
      const t = spielInhalt("tausch", [satz, ...vorrat], { k7: "falsch" }, saat(n)); expect(t.woerter).toHaveLength(3); expect(t.woerter[0]).toEqual({ key: "k7", frage: "spielen", art: "", wort: "jouer" }); expect(t.ueberall).toBe(t.woerter.filter(w => vorrat.find(e => e.key === w.key).neu).length < 2);
      for (const s of ["leitungen", "fernrohr"]) { const p = spielInhalt(s, vorrat, { k7: "falsch" }, saat(n)).paare; expect(p[0]).toEqual({ key: "k7", frage: "spielen", antwort: "jouer" }); expect(p).toHaveLength(vorrat.length); }
      const l = spielInhalt("labyrinth", [satz, ...vorrat], erst, saat(n)); expect(l.fragen).toHaveLength(1); expect(["k3", "k7"]).toContain(l.fragen[0].key);   // 603: nur eine Vokabel
      const k = spielInhalt("kreuzwort", [satz, ...vorrat], erst, saat(n)); expect(k.woerter.length).toBeGreaterThanOrEqual(4);
      for (const w of k.woerter) expect(w.einsetzen).toBe(vorrat.find(e => e.wort === w.z.join("")).neu);
      expect(k.weitere.some(w => k.woerter.some(q => q.z.join("") === w.z.join("")))).toBe(false);
    }
  });
  it("deutsche Nomen im Gitter: alles groß, ß bleibt", () => {
    const l = [{ wort: "Straße" }, { wort: "gehen" }], z = gitterZeichen(l); expect(z(l[0]).join("")).toBe("STRAßE"); expect(z(l[1]).join("")).toBe("GEHEN");
    expect(gitterZeichen([{ wort: "école" }])({ wort: "école" }).join("")).toBe("école");
  });
  it("606 Wertung: eindeutig richtig oder falsch zählt, falsch geht vor; gut = kein Fehler und mindestens die Hälfte richtig", () => {
    expect(spielWertung({ ergebnis: [{ key: "a", ok: true }, { key: "b", ok: null }] })).toEqual({ gut: true, worte: [{ key: "a", ok: true }] });
    expect(spielWertung({ ergebnis: [{ key: "a", ok: false }, { key: "a", ok: true }, { key: "b", ok: true }] })).toEqual({ gut: false, worte: [{ key: "a", ok: false }, { key: "b", ok: true }] });
    expect(spielWertung(null)).toEqual({ gut: false, worte: [] }); expect(spielWertung({ ergebnis: [{ ok: null }] }).gut).toBe(false);
    expect(spielWertung({ hoehe: 1, ergebnis: [] }).gut).toBe(true); expect(spielWertung({ hoehe: .9, ergebnis: [{ key: "a", ok: true }, { ok: true }] })).toEqual({ gut: false, worte: [{ key: "a", ok: true }] });
  });
  it("605: jede Spielart hat Namen und eine kurze Anleitung", () => {
    for (const a of SPIEL_ARTEN) { expect(ANLEITUNGEN[a], a).toBeTruthy(); expect(ANLEITUNGEN[a][1].length, a).toBeLessThanOrEqual(115); expect(["wischen", "tippen", "legen", "tauschen", "verbinden", "rubbeln"]).toContain(ANLEITUNGEN[a][0]); }
  });
});
