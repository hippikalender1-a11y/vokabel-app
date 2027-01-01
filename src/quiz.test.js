// 446: schnelle Tests der Score-Regeln, Stufen, Fälligkeit und des Tagesanteils (npm test)
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { berechneDiktatScore, berechneNeuenScore, heuteAnteil, istFaellig, stufeVon, vokStand, wiederholTage, memoryPaare, memoryRaster, memoryZeit, satzFindenWoerter } from "./quiz.jsx";

const JETZT = new Date(2026, 11, 6, 15, 0).getTime();
const vorTagen = d => new Date(JETZT - d * 86400000).toISOString();
beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(JETZT); });
afterEach(() => { vi.useRealTimers(); });

describe("Score-Regeln (Übersetzung)", () => {
  it("richtig +1, falsch −1 (nur mit Abzug), aufgedeckt −1 nur im Modus Schwer", () => {
    expect(berechneNeuenScore({ score: 1 }, "richtig", "schwer").score).toBe(2);
    expect(berechneNeuenScore({ score: 1 }, "falsch", "schwer").score).toBe(0);
    expect(berechneNeuenScore({ score: 1 }, "falsch", "schwer", false).score).toBe(1);
    expect(berechneNeuenScore({ score: 1 }, "aufgedeckt", "schwer").score).toBe(0);
    expect(berechneNeuenScore({ score: 1 }, "aufgedeckt", "einfach").score).toBe(1);
    expect(berechneNeuenScore(null, "richtig", "schwer").score).toBe(1);   // neue Vokabel
  });
  it("jede Antwort setzt die letzte Abfrage auf jetzt", () => {
    expect(Date.parse(berechneNeuenScore({ score: 0 }, "falsch", "schwer").letzteAbfrage)).toBe(JETZT);
  });
  it("aus dem Negativen: richtig springt auf 0 (ab −4 auf −3); nach unten höchstens bis zur Grenze", () => {
    expect(berechneNeuenScore({ score: -2 }, "richtig", "schwer").score).toBe(0);
    expect(berechneNeuenScore({ score: -5 }, "richtig", "schwer").score).toBe(-3);
    let f = { score: 0 };
    for (let i = 0; i < 20; i++) f = berechneNeuenScore(f, "falsch", "schwer");
    expect(f.score).toBe(-6);
  });
  it("gelernt (Score 3): normales Üben hebt nicht weiter, zählt „zusätzlich gewusst“", () => {
    const f = berechneNeuenScore({ score: 3, stufeSeit: vorTagen(1) }, "richtig", "schwer");
    expect(f.score).toBe(3);
    expect(f.extraGewusst).toBe(1);
  });
  it("erstes Erreichen von 3: Stufe 1 beginnt jetzt", () => {
    const f = berechneNeuenScore({ score: 2 }, "richtig", "schwer");
    expect(f.score).toBe(3);
    expect(Date.parse(f.stufeSeit)).toBe(JETZT);
  });
  it("fällig + gewusst: nächste Stufe (höchstens Stufe 4 = Score 6)", () => {
    const f = berechneNeuenScore({ score: 3, stufeSeit: vorTagen(wiederholTage()[0]) }, "richtig", "schwer");
    expect(f.score).toBe(4);
    expect(Date.parse(f.stufeSeit)).toBe(JETZT);
    expect(berechneNeuenScore({ score: 6, stufeSeit: vorTagen(400) }, "richtig", "schwer").score).toBe(6);
  });
  it("gelernt + nicht gewusst: eine Stufe zurück; unter 3 nicht mehr gelernt (ohne Stufen-Datum)", () => {
    const f = berechneNeuenScore({ score: 4, stufeSeit: vorTagen(50) }, "falsch", "schwer");
    expect(f.score).toBe(3);
    expect(Date.parse(f.stufeSeit)).toBe(JETZT);
    const g = berechneNeuenScore({ score: 3, stufeSeit: vorTagen(5) }, "falsch", "schwer");
    expect(g.score).toBe(2);
    expect(g.stufeSeit).toBeUndefined();
  });
  it("Diktat: aufgedeckt kostet einen Punkt (mit Abzug), falsch nicht", () => {
    expect(berechneDiktatScore({ score: 1 }, "aufgedeckt").score).toBe(0);
    expect(berechneDiktatScore({ score: 1 }, "aufgedeckt", false).score).toBe(1);
    expect(berechneDiktatScore({ score: 1 }, "richtig").score).toBe(2);
  });
});

describe("Stufen und Fälligkeit", () => {
  it("Stufe aus dem Score", () => {
    expect([2, 3, 4, 5, 6, 9].map(stufeVon)).toEqual([0, 1, 2, 3, 4, 4]);
  });
  it("fällig nach dem Abstand der Stufe (Standard 3 · 10 · 30 · 60 Tage)", () => {
    const [t1, t2] = wiederholTage();
    expect(istFaellig({ score: 3, stufeSeit: vorTagen(t1) })).toBe(true);
    expect(istFaellig({ score: 3, stufeSeit: vorTagen(t1 - 1) })).toBe(false);
    expect(istFaellig({ score: 4, stufeSeit: vorTagen(t2 - 1) })).toBe(false);
    expect(istFaellig({ score: 3 })).toBe(false);   // ohne Datum (z. B. importiert) nicht fällig
  });
  it("vokStand: ohne Gelernt-Schwelle gibt es keine Gelernten und keine Fälligen", () => {
    expect(vokStand({ score: 3, stufeSeit: vorTagen(30) }, 3).faellig).toBe(true);
    expect(vokStand({ score: 3, stufeSeit: vorTagen(30) }, 0)).toMatchObject({ gruppe: "arbeit", faellig: false });
  });
});

describe("Tagesanteil (heute abgefragt / was heute ansteht)", () => {
  const v = f => ({ fortschritt: f });
  const heute = new Date(JETZT - 3600000).toISOString();
  it("ruhende Gelernte zählen nicht mit, fällige schon", () => {
    const voks = [v({ score: 1, letzteAbfrage: heute }), v({ score: 1, letzteAbfrage: vorTagen(2) }),
      v({ score: 3, letzteAbfrage: vorTagen(1), stufeSeit: vorTagen(1) }),    // ruht
      v({ score: 3, letzteAbfrage: vorTagen(20), stufeSeit: vorTagen(20) })];   // fällig
    expect(heuteAnteil(voks, "fortschritt", 3, false, false, JETZT)).toBe(33);   // 1 von 3
  });
  it("alles gelernt und nichts fällig: 100 % (fertigVoll), sonst 0", () => {
    const voks = [v({ score: 3, letzteAbfrage: vorTagen(1), stufeSeit: vorTagen(1) })];
    expect(heuteAnteil(voks, "fortschritt", 3, false, true, JETZT)).toBe(100);
    expect(heuteAnteil(voks, "fortschritt", 3, false, false, JETZT)).toBe(0);
  });
});

describe("586 Memory als Rechteck", () => {
  it("rundet die Einstellung ab und teilt den Rest passend", () => {
    expect(memoryPaare(5, 20)).toBe(4);
    expect(memoryPaare(7, 20)).toBe(6);
    expect(memoryPaare(8, 20)).toBe(8);
    expect(memoryPaare(12, 20)).toBe(8);
    expect(memoryPaare(4, 5)).toBe(3);
    expect(memoryPaare(6, 7)).toBe(4);
    expect(memoryPaare(8, 9)).toBe(6);
    expect(memoryPaare(8, 2)).toBe(2);
    expect(memoryPaare(8, 1)).toBe(1);
    expect(memoryPaare(8, 0)).toBe(0);
  });
  it("jede Folge von Runden nutzt nur passende Zahlen", () => {
    for (const soll of [3, 4, 5, 6, 7, 8]) for (let n = 2; n <= 60; n++) {
      let r = n;
      while (r > 0) { const k = memoryPaare(soll, r); expect([2, 3, 4, 6, 8]).toContain(k); expect(k).toBeLessThanOrEqual(Math.max(2, soll)); r -= k; }
    }
  });
  it("Spalten ergeben ein volles Rechteck", () => {
    for (const p of [2, 3, 4, 6, 8]) expect((p * 2) % memoryRaster(p * 2).sp).toBe(0);
    expect(memoryRaster(6).sp).toBe(2); expect(memoryRaster(8).sp).toBe(2); expect(memoryRaster(12).sp).toBe(3); expect(memoryRaster(16).sp).toBe(4);
    expect(memoryRaster(8, 844, 500).sp).toBe(4);   // quer
    expect(memoryZeit("dog", "Hund")).toBe(2000); expect(memoryZeit("to post", "online stellen; posten")).toBeGreaterThan(3000); expect(memoryZeit("x".repeat(60), "y".repeat(60))).toBe(5200);
  });
});

describe("585 Satz finden – Absicherung", () => {
  const satz = s => ({ woerter: s.split(" ").map(w => ({ text: w.replace(/\*/g, ""), ziel: w.includes("*") })) });
  it("gleiches Wort ein zweites Mal im Satz zählt auch", () => {
    const sw = satzFindenWoerter(satz("The *dog* saw another dog."), "dog");
    expect(sw.map(w => !!(w.ziel || w.passt))).toEqual([false, true, false, false, true]);
  });
  it("Satz ohne Markierung: Wort = Form der Lösung", () => {
    const sw = satzFindenWoerter(satz("He's a bit deaf in one ear."), "deaf; hard of hearing");
    expect(sw.filter(w => w.passt).map(w => w.text)).toEqual(["deaf"]);
  });
  it("andere Wörter passen nicht", () => {
    const sw = satzFindenWoerter(satz("Bring your *racquet* to the PE lesson."), "racquet");
    expect(sw.filter(w => w.passt).length).toBe(0);
    expect(sw[0].ziel || sw[0].passt).toBeFalsy();
  });
});
