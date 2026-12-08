// 443: schnelle Tests der zentralen Zählung (npm test) – ohne Browser, mit fester Uhrzeit
import { describe, expect, it } from "vitest";
import { quizMenge } from "./quizMenge.ts";
import { paketEndeStand } from "./lernenSessions.jsx";
import { heuteAbgefragt, istFaellig, lernGruppe, vokStand } from "../quiz.jsx";

const JETZT = new Date(2026, 11, 6, 15, 0).getTime();   // 06.12.2026, 15 Uhr (Ortszeit)
const vorTagen = d => new Date(JETZT - d * 86400000).toISOString();
const HEUTE_FRUEH = new Date(2026, 11, 6, 8, 0).toISOString();
const GESTERN_SPAET = new Date(2026, 11, 5, 23, 30).toISOString();
const SCHWELLE = 3;

// Vokabel-Fabrik: art bestimmt den Fortschritt
let naechsteId = 1;
const vok = (art) => {
  const id = `l__${naechsteId++}`;
  const f = {
    neu: null,
    vergessen: { score: -1, letzteAbfrage: vorTagen(5) },
    gewusst: { score: 1, letzteAbfrage: vorTagen(5) },
    faellig: { score: 3, letzteAbfrage: vorTagen(20), stufeSeit: vorTagen(20) },
    gelernt: { score: 3, letzteAbfrage: vorTagen(1), stufeSeit: vorTagen(1) },
    hVergessen: { score: -1, letzteAbfrage: HEUTE_FRUEH },
    hGewusst: { score: 1, letzteAbfrage: HEUTE_FRUEH },
    hGelernt: { score: 3, letzteAbfrage: HEUTE_FRUEH, stufeSeit: vorTagen(1) },
  }[art];
  return { id, art, ...(f ? { fortschritt: f } : {}) };
};
const viele = (n, art) => Array.from({ length: n }, () => vok(art));
const fp = voks => ({ eigene: voks.filter(v => (v.fortschritt?.score ?? -Infinity) >= SCHWELLE && istFaellig(v.fortschritt, JETZT)), fremde: [] });
const menge = (voks, opt = {}) => quizMenge({ voks, schwelle: SCHWELLE, heuteSperre: true, jetzt: JETZT, stufe: "faellig", ...fp(voks), ...opt });
const summeTeile = m => m.teile.reduce((a, [, n]) => a + n, 0);

describe("lernGruppe / vokStand", () => {
  it("teilt jede Vokabel genau einer Gruppe zu", () => {
    expect(lernGruppe(undefined, 3)).toBe("nie");
    expect(lernGruppe({ letzteAbfrage: HEUTE_FRUEH }, 3)).toBe("nie");   // Fortschritt ohne Score = Neu
    expect(lernGruppe({ score: -2 }, 3)).toBe("negativ");
    expect(lernGruppe({ score: 0 }, 3)).toBe("arbeit");
    expect(lernGruppe({ score: 2 }, 3)).toBe("arbeit");
    expect(lernGruppe({ score: 3 }, 3)).toBe("gelernt");
    expect(lernGruppe({ score: 5 }, 0)).toBe("arbeit");   // ohne Gelernt-Schwelle gibt es keine Gelernten
  });
  it("vokStand: fällig nur bei Gelernten, heute nach Ortsdatum", () => {
    expect(vokStand({ score: 3, stufeSeit: vorTagen(20) }, 3, JETZT)).toMatchObject({ gruppe: "gelernt", stufe: 1, faellig: true });
    expect(vokStand({ score: 3, stufeSeit: vorTagen(1) }, 3, JETZT).faellig).toBe(false);
    expect(heuteAbgefragt({ letzteAbfrage: HEUTE_FRUEH }, JETZT)).toBe(true);
    expect(heuteAbgefragt({ letzteAbfrage: GESTERN_SPAET }, JETZT)).toBe(false);
  });
});

describe("quizMenge – Regeln des Nutzers", () => {
  const liste = () => [...viele(40, "neu"), ...viele(30, "vergessen"), ...viele(45, "gewusst"), ...viele(22, "faellig"), ...viele(20, "gelernt"),
    ...viele(10, "hVergessen"), ...viele(10, "hGewusst"), ...viele(5, "hGelernt")];

  it("Gesamtzahl = abgefragt + Summe der Aufschlüsselung", () => {
    const m = menge(liste());
    expect(m.gesamt).toBe(m.abgefragt + m.offen);
    expect(summeTeile(m)).toBe(m.offen);
  });
  it("Beispiel: Vergessen · Gewusst, Fällige an, Heute aus → 75 zu lernen + 22 fällig = 97", () => {
    const m = menge(liste(), { lernFilter: ["negativ", "arbeit"] });
    expect(Object.fromEntries(m.teile)).toEqual({ zuLernen: 75, faellig: 22 });
    expect(m.gesamt).toBe(97);
    expect(m.k.heute.length).toBe(25);   // 457: Heute = alle heute abgefragten (auch die Gelernten)
    expect(m.heuteAus).toBe(25);
  });
  it("457: Heute ist eine feste Zahl – alle heute abgefragten, egal welche Gruppen eingeschaltet sind", () => {
    const nurGewusst = menge(liste(), { lernFilter: ["arbeit"], stufe: "aus", heuteAn: true });
    const alles = menge(liste(), { stufe: "gelernt", heuteAn: true });
    const ohneZuLernen = menge(liste(), { grund: false, stufe: "aus", heuteAn: true });
    expect([nurGewusst, alles, ohneZuLernen].map(m => m.k.heute.length)).toEqual([25, 25, 25]);
    expect(Object.fromEntries(ohneZuLernen.teile)).toEqual({ heute: 25 });
  });
  it("Stufe Gelernte: fällig > heute > gelernt, nichts doppelt", () => {
    const m = menge(liste(), { stufe: "gelernt", heuteAn: true });
    expect(Object.fromEntries(m.teile)).toEqual({ zuLernen: 115, faellig: 22, heute: 25, gelernt: 20 });
    const ids = [...m.neue, ...m.faelligQ].map(v => v.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
  it("Fällige-Anteil bezogen auf „Zu lernen“; null = alle; ohne „Zu lernen“ alle", () => {
    expect(menge(liste(), { lernFilter: ["negativ", "arbeit"], eigeneAnteil: 20 }).k.faellig.length).toBe(15);   // 20 % von 75
    expect(menge(liste(), { eigeneAnteil: null }).k.faellig.length).toBe(22);
    expect(menge(liste(), { grund: false, eigeneAnteil: 10 }).k.faellig.length).toBe(22);
  });
  it("schon Abgefragte zählen nur als „abgefragt“", () => {
    const voks = liste(), abg = voks.filter(v => v.art === "vergessen").slice(0, 3).map(v => v.id);
    const m = menge(voks, { lernFilter: ["negativ", "arbeit"], abgefragt: abg, zuLernenAbgefragt: abg });
    expect(m.abgefragt).toBe(3);
    expect(m.k.zuLernen.length).toBe(72);
    expect(m.gesamt).toBe(97);
  });
  it("Langzeit: Anteil von „Zu lernen“ + eigenen Fälligen, höchstens die vorhandenen", () => {
    const voks = [...viele(8, "neu"), ...viele(2, "faellig")], fremde = viele(5, "faellig");
    const m = quizMenge({ voks, schwelle: SCHWELLE, heuteSperre: true, jetzt: JETZT, stufe: "faellig", eigene: fp(voks).eigene, fremde, fremdeAn: true, fremdeAnteil: 25 });
    expect(m.k.langzeit.length).toBe(3);   // 25 % von (8 + 2) = 2,5 → 3
    expect(m.gesamt).toBe(13);
  });
  it("450: Langzeit-Grundlage = alles Eingeschaltete, auch ohne „Zu lernen“ (Gelernte, Heute)", () => {
    const voks = [...viele(8, "neu"), ...viele(6, "gelernt"), ...viele(2, "faellig"), ...viele(4, "hGewusst")], fremde = viele(20, "faellig");
    const m = quizMenge({ voks, schwelle: SCHWELLE, heuteSperre: true, jetzt: JETZT, grund: false, stufe: "gelernt", heuteAn: true, eigene: fp(voks).eigene, fremde, fremdeAn: true, fremdeAnteil: 50 });
    expect(m.k.zuLernen.length).toBe(0);
    expect(m.k.langzeit.length).toBe(6);   // gelernt 6 + fällig 2 + heute 4 (457: Heute auch ohne „Zu lernen“) = 12 → 50 % = 6
    const mitHeute = quizMenge({ voks, schwelle: SCHWELLE, heuteSperre: true, jetzt: JETZT, stufe: "faellig", heuteAn: true, eigene: fp(voks).eigene, fremde, fremdeAn: true, fremdeAnteil: 50 });
    expect(mitHeute.k.langzeit.length).toBe(7);   // 8 zu lernen + 4 heute + 2 fällig = 14 → 7
  });
  it("455/457: heute gelernt gewordene stehen in „Heute“ – erreichbar ohne den Gelernte-Schalter", () => {
    const voks = [...viele(15, "gewusst"), ...viele(4, "hGewusst"), ...viele(6, "hGelernt")];
    const aus = menge(voks, { stufe: "aus" });
    expect(Object.fromEntries(aus.teile)).toEqual({ zuLernen: 15 });
    expect(aus.k.heute.length).toBe(10);     // 457: 4 + 6 heute abgefragte, auch bei Gelernte aus
    expect(aus.anz.gelernt).toBe(0);         // offene Gelernte: keine → Knopf 0, gesperrt
    const an = menge(voks, { stufe: "aus", heuteAn: true });
    expect(Object.fromEntries(an.teile)).toEqual({ zuLernen: 15, heute: 10 });   // Heute an: alle 25
    expect(an.gesamt).toBe(25);
  });
  it("450: kleiner Anteil ergibt mindestens 1 Fällige bzw. 1 Langzeit", () => {
    const voks = [...viele(3, "neu"), ...viele(5, "faellig")], fremde = viele(5, "faellig");
    const m = quizMenge({ voks, schwelle: SCHWELLE, heuteSperre: true, jetzt: JETZT, stufe: "faellig", eigeneAnteil: 10, eigene: fp(voks).eigene, fremde, fremdeAn: true, fremdeAnteil: 5 });
    expect(m.k.faellig.length).toBe(1);    // 10 % von 3 = 0,3 → mindestens 1
    expect(m.k.langzeit.length).toBe(1);   // 5 % von (3 + 1) = 0,2 → mindestens 1
    const ohneFremde = quizMenge({ voks, schwelle: SCHWELLE, heuteSperre: true, jetzt: JETZT, stufe: "faellig", eigeneAnteil: 10, eigene: fp(voks).eigene, fremde: [], fremdeAn: true, fremdeAnteil: 5 });
    expect(ohneFremde.k.langzeit.length).toBe(0);   // keine vorhanden → keine
  });
});

describe("Durchlauf-Simulation: Gesamtzahl springt nie, nichts geht verloren", () => {
  // Zufall mit Startwert, damit ein Fehlschlag wiederholbar ist
  const zufall = s => () => ((s = (s * 1103515245 + 12345) % 2147483648) / 2147483648);
  for (let lauf = 1; lauf <= 40; lauf++) {
    it(`Lauf ${lauf}`, () => {
      const r = zufall(lauf * 7919);
      const arten = ["neu", "vergessen", "gewusst", "faellig", "gelernt", "hVergessen", "hGewusst", "hGelernt"];
      const voks = Array.from({ length: 5 + Math.floor(r() * 60) }, () => vok(arten[Math.floor(r() * arten.length)]));
      const opt = { lernFilter: [["nie", "negativ", "arbeit"], ["negativ", "arbeit"], ["nie"]][Math.floor(r() * 3)], stufe: ["faellig", "gelernt", "aus"][Math.floor(r() * 3)],
        heuteAn: r() < 0.5, eigeneAnteil: r() < 0.5 ? null : 10 + Math.floor(r() * 90), grund: r() < 0.8,
        fremdeAn: r() < 0.6, fremdeAnteil: 5 + Math.floor(r() * 60) };
      // 450: Langzeit – fällige anderer Listen; wie in der App nur die gerade noch fälligen übergeben
      const fremdeAlle = viele(Math.floor(r() * 15), "faellig");
      const fremdeJetzt = () => fremdeAlle.filter(v => istFaellig(v.fortschritt, JETZT));
      opt.fremde = fremdeJetzt();
      const groesse = 1 + Math.floor(r() * 12);
      const slot = { abgefragt: [], faelligIds: [], zuLernenIds: [] };
      const start = menge(voks, opt);
      let m = start, pakete = 0;
      const gefragt = [];
      while (m.offen > 0 && pakete < 500) {
        // ein Paket: so wie starteQuiz – reguläre und Fällige gemischt, höchstens die Paketgröße
        const zl = new Set(m.k.zuLernen.map(v => v.id)), fa = new Set(m.faelligQ.map(v => v.id));
        const paket = [...m.faelligQ, ...m.neue].sort(() => r() - 0.5).slice(0, groesse);
        paket.forEach(v => {   // beantworten: heute abgefragt, Fällige nicht mehr fällig
          gefragt.push(v.id);
          slot.abgefragt.push(v.id);
          if (fa.has(v.id)) slot.faelligIds.push(v.id);
          if (zl.has(v.id)) slot.zuLernenIds.push(v.id);
          v.fortschritt = { ...(v.fortschritt || {}), score: Math.min(6, (v.fortschritt?.score ?? 0) + 1), letzteAbfrage: new Date(JETZT).toISOString(), stufeSeit: new Date(JETZT).toISOString() };
        });
        pakete++;
        m = menge(voks, { ...opt, fremde: fremdeJetzt(), abgefragt: slot.abgefragt, faelligAbgefragt: slot.faelligIds, zuLernenAbgefragt: slot.zuLernenIds });
        expect(m.gesamt).toBe(start.gesamt);   // Gesamtzahl bleibt über den ganzen Durchlauf gleich
        expect(paketEndeStand(slot, { quizGesamt: start.gesamt, abgebrochen: true }).rest).toBe(m.offen);
      }
      expect(m.offen).toBe(0);
      expect(gefragt.length).toBe(start.gesamt);
      expect(new Set(gefragt).size).toBe(gefragt.length);   // keine Vokabel doppelt
    });
  }
});

describe("paketEndeStand", () => {
  it("Ende, sobald nichts mehr offen ist – auch wenn heute schon abgefragte ausgelassen wurden (460)", () => {
    const slot = { abgefragt: ["a", "b"] };
    expect(paketEndeStand(slot, { quizGesamt: 5, sessionVokIds: ["c", "d", "e"] })).toMatchObject({ abgefragt: 5, rest: 0, letzte: true });
    expect(paketEndeStand(slot, { quizGesamt: 5, sessionVokIds: ["c", "d", "e"], heuteGesperrt: 2 })).toMatchObject({ letzte: true, heute: 2 });
    expect(paketEndeStand(slot, { quizGesamt: 9, sessionVokIds: ["c"] })).toMatchObject({ abgefragt: 3, rest: 6, letzte: false });
  });
  it("Pause: der Slot enthält schon die beantworteten – das laufende Paket zählt nicht ganz", () => {
    expect(paketEndeStand({ abgefragt: ["a", "b", "c"] }, { quizGesamt: 97, sessionVokIds: Array.from({ length: 20 }, (_, i) => `p${i}`), abgebrochen: true }))
      .toMatchObject({ abgefragt: 3, gesamt: 97, pct: 3 });
  });
});
