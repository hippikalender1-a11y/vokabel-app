// 698 Welche Welt gehört zu welchem Tag? Jeder Schulordner hat eine eigene Folge: zwölf Tage lang jedes Thema einmal, dann neu gemischt. Fest aus Ordner und
// Datum berechnet – es muss nichts gespeichert werden, und auch frühere Tage haben ihre Welt.
import { rng } from "./rauschen.js";
import { THEMEN } from "./themen.js";
export const NAMEN = { wiese: "Wiesenwelt", winter: "Winterwelt", wueste: "Wüstenwelt", vulkan: "Vulkanwelt", meer: "Inselwelt", mond: "Mondstation", zauber: "Zauberwald", bonbon: "Bonbonwelt", hightech: "Hightech-Welt", kolonie: "Raumkolonie", stadt: "Sternenstadt", katzen: "Katzenwelt" };
const ALLE = Object.keys(THEMEN), TOENE = [0, 0, 0, 40, 90, 135, 190, -45, -80], hash = s => { let x = 2166136261; for (let i = 0; i < s.length; i++) { x ^= s.charCodeAt(i); x = Math.imul(x, 16777619); } return x >>> 0; };
const block = (h, b) => { const z = rng((h ^ Math.imul(b + 7, 2654435761)) >>> 0 || 1), l = [...ALLE]; z(); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(z() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
export function weltVon(ordnerId, datum) {
  const h = hash(String(ordnerId)), tag = Math.floor(Date.parse(`${datum}T00:00:00Z`) / 864e5), n = ALLE.length, b = Math.floor(tag / n), i = tag - b * n, l = block(h, b), vor = block(h, b - 1); if (l[0] === vor[n - 1]) [l[0], l[1]] = [l[1], l[0]];   // nie zweimal hintereinander
  const z = rng(hash(`${ordnerId}|${datum}`)); z(); z(); return { thema: l[i], saat: 1 + Math.floor(z() * 99999), ton: TOENE[Math.floor(z() * TOENE.length)], ring: z() < .2 };
}
/** Halbmesser 0 … 1,08: feste Größe je Wörterzahl (nicht im Vergleich zum stärksten Tag), wächst am Anfang schnell und ab 200 kaum noch */
export const groesse = n => n <= 0 ? 0 : n <= 200 ? Math.max(.26, Math.pow(n / 200, .3)) : 1 + .08 * Math.min(1, (n - 200) / 400);
export const ZIEL_SONST = 100;   // Tage, deren Tagesziel nicht bekannt ist: ab hier kreisen Monde
