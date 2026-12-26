import { describe, expect, it } from "vitest";
import { baueKarten, machWertung, waehlePaare, wertungOk } from "./paarspiel.js";
import { L_PAARE, L_SPALTEN, bauePlatine } from "./leitungen.js";
import { mischeZeilen, zeile } from "./tausch.js";

describe("640 Paarspiele", () => {
  it("Wertung: der erste Fehler ist frei, der zweite zählt; mit Tipp zählt nichts", () => {
    const w = machWertung(["a", "b", "c", "d", "e"]); w.falsch("a"); w.richtig("a"); w.falsch("b"); w.falsch("b"); w.richtig("b"); w.tipp("c"); w.richtig("c"); w.richtig("d"); w.falsch("d");
    expect(w.ergebnis()).toEqual([{ key: "a", ok: true }, { key: "b", ok: false }, { key: "c", ok: null }, { key: "d", ok: true }]); expect(w.sauber()).toBe(1);
  });
  it("Paare: keine doppelte Frage oder Antwort", () => {
    const p = (frage, antwort) => ({ key: frage + antwort, frage, antwort });
    expect(waehlePaare([p("Bank", "bench"), p("Bank", "bank"), p("Ufer", "bank"), p("Damm", "Bank"), p("Name", "name"), p("Hut", "hat")], 5).map(x => x.antwort)).toEqual(["bench", "hat"]);
  });
  it("Dobble: benachbarte Karten teilen genau ein Wort, nie zweimal hintereinander dasselbe Ziel", () => {
    expect(baueKarten(10, 6, 6)).toBe(null);
    for (const [n, je] of [[5, 3], [7, 4], [11, 6], [14, 6]]) for (let v = 0; v < 40; v++) { const { karten, ziele } = baueKarten(n, je, 6); expect(karten.length).toBe(7);
      ziele.forEach((z, i) => { expect(karten[i].filter(x => karten[i + 1].includes(x))).toEqual([z]); expect(new Set(karten[i]).size).toBe(je); if (i) expect(z).not.toBe(ziele[i - 1]); }); }
  });
  it("Leitungen: jede Platine geht auf, ohne dass sich Kabel kreuzen", () => {
    for (const R of [6, 7, 9, 11]) for (let v = 0; v < 6; v++) { const n = R < 7 ? 4 : L_PAARE, b = bauePlatine(n, R); expect(b).toBeTruthy(); const zu = new Set(), leg = (r, c) => { const k = r * 100 + c; expect(zu.has(k)).toBe(false); expect(r >= 0 && r < R && c >= 0 && c < L_SPALTEN).toBe(true); zu.add(k); };
      b.buchsen.forEach(q => { leg(q.r, q.c); leg(q.r, q.c + 1); }); b.loesung.forEach((w, p) => { expect(w.length).toBeGreaterThan(0); w.forEach(([r, c], i) => { leg(r, c); if (i) expect(Math.abs(r - w[i - 1][0]) + Math.abs(c - w[i - 1][1])).toBe(1); }); for (const [q, f] of [[b.buchsen[2 * p], w[0]], [b.buchsen[2 * p + 1], w.at(-1)]]) expect([q.c, q.c + 1].some(c => Math.abs(f[0] - q.r) + Math.abs(f[1] - c) === 1)).toBe(true); }); }
  });
  it("Tauschen: dieselben Buchstaben, höchstens wenige schon richtig; leicht = nur in der Zeile", () => {
    const w = [{ wort: "school" }, { art: "the", wort: "neighbour" }, { wort: "T-shirt" }], sort = l => [...l].sort().join();
    for (let v = 0; v < 40; v++) for (const ueberall of [true, false]) { const { feld, ziel } = mischeZeilen(w, ueberall); expect(ziel).toEqual(w.map(zeile)); expect(feld[2][1]).toBe("-"); if (ueberall) expect(sort(feld.flat())).toBe(sort(ziel.flat())); else feld.forEach((z, r) => expect(sort(z)).toBe(sort(ziel[r]))); expect(feld.some((z, r) => z.join() === ziel[r].join())).toBe(false); }
  });
});

it("673: in allen Spielen ist der erste Fehler frei, der zweite zählt, mit Tipp zählt es nicht", () => {
  expect([[0, false], [1, false], [2, false], [0, true], [1, true], [2, true]].map(([f, t]) => wertungOk(f, t))).toEqual([true, true, false, null, null, false]);
  const w = machWertung(["a", "b"]); w.falsch("a"); w.richtig("a"); w.richtig("b"); expect([w.rein("a"), w.rein("b"), w.sauber()]).toEqual([false, true, 1]);
});
