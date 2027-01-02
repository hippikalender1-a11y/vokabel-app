// 720/721 Berge, Kleinkram und Mondfarben der kleinen Welten
import { describe, expect, it } from "vitest";
import { VOLL } from "../logik/flug.js";
import { mondFarben } from "./modelle.js";
import { hex } from "./rauschen.js";
import { BERGE, bodenNetz } from "./relief.js";
import { THEMEN, palette } from "./themen.js";
import { bauplan, bodenHoehe, versatz } from "./welt.js";
const RICHT = Array.from({ length: 900 }, (_, i) => { const y = 1 - (i + .5) / 450, r = Math.sqrt(1 - y * y), w = i * 2.39996; return [Math.cos(w) * r, y, Math.sin(w) * r]; });

describe("720 kleine Welten mit Bergen", () => {
  for (const thema of Object.keys(THEMEN)) it(`${thema}: Berge an Land, Wasser und Landeplatz eben, Dinge stehen auf dem Boden`, () => {
    const saat = 4711, b = bauplan({ thema, saat }, VOLL, 0), r = b.relief, P = palette(thema), H = bodenHoehe(versatz(saat), P), h = RICHT.map(p => r.h(p));
    expect(Math.max(...h)).toBeGreaterThan(BERGE[thema].a * .3); expect(Math.max(...h)).toBeLessThan(.5); expect(Math.min(...h)).toBeGreaterThan(-.15); expect(r.berge).toBeGreaterThan(2);
    if (P.see) RICHT.forEach((p, i) => { if (H(p) >= 0 && H(p) < P.see - .08) expect(Math.abs(h[i])).toBeLessThan(.06); });   // Seen liegen auf 0 (am Ufer darf ein Ding den Rand etwas heben)
    for (const w of [0, 1, 2, 3, 4]) expect(Math.abs(r.h([Math.sin(.12) * Math.cos(w), Math.cos(.12), Math.sin(.12) * Math.sin(w)]))).toBeLessThan(.03);
    b.orte.forEach(o => { const l = Math.hypot(...o); expect(Math.abs(r.h(o.map(v => v / l)) - (l - .99))).toBeLessThan(.035); });
    expect(b.orte.length).toBeGreaterThan(17);
    const n = bodenNetz(r); expect(n.every(Number.isFinite)).toBe(true); expect(n.length).toBe(6 * (r.N + 1) ** 2 * 12);
  }, 20000);
  it("dieselbe Welt sieht immer gleich aus", () => { const a = bauplan({ thema: "wiese", saat: 9 }, 60, 0), b = bauplan({ thema: "wiese", saat: 9 }, 60, 0); expect(a.ding).toEqual(b.ding); expect(a.relief.H).toEqual(b.relief.H); });
  it("vier verschiedene Mondfarben aus den Farben der Welt", () => { for (const t of Object.keys(THEMEN)) for (const ton of [0, 90]) { const P = palette(t, ton), l = mondFarben(P), alle = Object.values(P).flat(); expect(new Set(l).size).toBe(4); for (const c of l) expect(alle).toContain(c); for (let i = 0; i < 4; i++) for (let j = 0; j < i; j++) expect(Math.hypot(...hex(l[i]).map((v, k) => v - hex(l[j])[k]))).toBeGreaterThan(40); } });
});
