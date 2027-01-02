// 698 Welche Welt gehört zu welchem Tag? Jeder Schulordner hat eine eigene Folge: zwölf Tage lang jedes Thema einmal, dann neu gemischt. Fest aus Ordner und
// Datum berechnet – es muss nichts gespeichert werden, und auch frühere Tage haben ihre Welt.
import { SK, lsGet, lsLesen, lsSet } from "../speicher.js";
import { rng } from "./rauschen.js";
import { THEMEN } from "./themen.js";
export const NAMEN = { wiese: "Wiesenwelt", winter: "Winterwelt", wueste: "Wüstenwelt", vulkan: "Vulkanwelt", meer: "Inselwelt", mond: "Mondstation", zauber: "Zauberwald", bonbon: "Bonbonwelt", hightech: "Hightech-Welt", kolonie: "Raumkolonie", stadt: "Sternenstadt", katzen: "Katzenwelt" };
const ALLE = Object.keys(THEMEN), TOENE = [0, 0, 0, 40, 90, 135, 190, -45, -80], hash = s => { let x = 2166136261; for (let i = 0; i < s.length; i++) { x ^= s.charCodeAt(i); x = Math.imul(x, 16777619); } return x >>> 0; };
const block = (h, b) => { const z = rng((h ^ Math.imul(b + 7, 2654435761)) >>> 0 || 1), l = [...ALLE]; z(); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(z() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
/** 729: je Tag fünf Landschaften: derselbe Planet mit denselben Dingen und Bergen, nur anders angeordnet (stamm = der Planet selbst, saat = die Anordnung) – antippen wechselt, gemerkt wird nur die Nummer */
export const LANDSCHAFTEN = 5, landschaftNr = (ordnerId, datum) => { const v = lsLesen(SK.planeten(ordnerId))?.[datum]; return v > 0 && v < LANDSCHAFTEN ? Math.floor(v) : 0; };
export function naechsteLandschaft(ordnerId, datum) { const v = (landschaftNr(ordnerId, datum) + 1) % LANDSCHAFTEN, alle = { ...lsGet(SK.planeten(ordnerId), {}) }; if (v) alle[datum] = v; else delete alle[datum]; lsSet(SK.planeten(ordnerId), alle); return v; }
export function weltVon(ordnerId, datum, nr = landschaftNr(ordnerId, datum)) {
  const h = hash(String(ordnerId)), tag = Math.floor(Date.parse(`${datum}T00:00:00Z`) / 864e5), n = ALLE.length, b = Math.floor(tag / n), i = tag - b * n, l = block(h, b), vor = block(h, b - 1); if (l[0] === vor[n - 1]) [l[0], l[1]] = [l[1], l[0]];   // nie zweimal hintereinander
  const z = rng(hash(`${ordnerId}|${datum}`)); z(); z(); const s = 1 + Math.floor(z() * 99999); return { thema: l[i], stamm: s, saat: nr ? 1 + hash(`${ordnerId}|${datum}|${nr}`) % 99999 : s, ton: TOENE[Math.floor(z() * TOENE.length)], ring: z() < .2 };
}
