// Schnelle Tests der Statistik-Zahlen (npm test) – Lernstand-Balken, Filter, Langzeitgedächtnis, mit fester Uhrzeit
import { describe, expect, it } from "vitest";
import { statistikZahlen } from "./statistik.ts";

const JETZT = new Date(2026, 11, 7, 12, 0).getTime();
const vorTagen = d => new Date(JETZT - d * 86400000).toISOString();
let nr = 0;
const v = score => ({ id: `l__${++nr}`, ...(score === null ? {} : { fortschritt: { score, letzteAbfrage: vorTagen(1), ...(score >= 3 ? { stufeSeit: vorTagen(1) } : {}) } }) });
const faellig = score => ({ id: `l__${++nr}`, fortschritt: { score, letzteAbfrage: vorTagen(90), stufeSeit: vorTagen(90) } });
const ALLE = new Set(["negativ", "nie", "arbeit", "gelernt"]);
// 2 neu, Vergessen: −5, −2, −1, Gewusst: 0, 1, 1, 2, Gelernt: 3, 3 (fällig), 4, 6 (fällig)
const voks = () => [v(null), v(null), v(-5), v(-2), v(-1), v(0), v(1), v(1), v(2), v(3), faellig(3), v(4), faellig(6)];

describe("Statistik-Zahlen", () => {
  it("Gruppen und Lernstand-Balken über alle Vokabeln", () => {
    const z = statistikZahlen(voks(), 3, ALLE, "uebersetzung", JETZT);
    expect(z.gruppen).toEqual({ nie: 2, negativ: 3, arbeit: 4, gelernt: 4 });
    expect(z.negativ).toEqual([1, 2]);   // −4 … −6 | −1 … −3
    expect(z.arbeit).toEqual([1, 2, 1]);   // Score 0 | 1 | 2
    expect(z.gelernt).toBe(4);
    expect(z.basis).toBe(13);
    expect([z.nie, z.abgefragt]).toEqual([2, 11]);
    expect(z.alleFilterAktiv).toBe(true);
    expect(z.eingeblendeteVoks).toHaveLength(13);
  });
  it("Neu ausgeblendet: die drei Balken beziehen sich nur auf die abgefragten", () => {
    const z = statistikZahlen(voks(), 3, new Set(["negativ", "arbeit", "gelernt"]), "uebersetzung", JETZT);
    expect(z.nieAus).toBe(true);
    expect(z.basis).toBe(11);
    expect(z.eingeblendeteVoks).toHaveLength(11);
  });
  it("Langzeit: Stufen ◇◇◇ … ◆◆◆, fällige hohl; ausgeblendete Stufe fällt aus der Liste", () => {
    const z = statistikZahlen(voks(), 3, new Set([...ALLE, "ohne3"]), "uebersetzung", JETZT);
    expect(z.langzeit.map(x => [x.stufe, x.n, x.faellig, x.aus])).toEqual([[3, 2, 1, true], [4, 1, 0, false], [5, 0, 0, false], [6, 1, 1, false]]);
    expect(z.faellig).toBe(2);
    expect(z.alleFilterAktiv).toBe(false);
    expect(z.eingeblendeteVoks).toHaveLength(11);   // die zwei mit Score 3 fehlen
  });
  it("Langzeit nur in der Übersetzung mit Gelernt-Schwelle", () => {
    expect(statistikZahlen(voks(), 3, ALLE, "diktat", JETZT).langzeitAn).toBe(false);
    expect(statistikZahlen(voks(), 0, ALLE, "uebersetzung", JETZT).langzeitAn).toBe(false);
    expect(statistikZahlen(voks(), 0, ALLE, "uebersetzung", JETZT).gruppen.gelernt).toBe(0);   // ohne Schwelle keine Gelernten
  });
  it("Gelernte ausgeblendet: Liste ohne sie, Langzeit-Balken alle aus", () => {
    const z = statistikZahlen(voks(), 3, new Set(["negativ", "nie", "arbeit"]), "uebersetzung", JETZT);
    expect(z.eingeblendeteVoks).toHaveLength(9);
    expect(z.langzeit.every(x => x.aus)).toBe(true);
  });
});
