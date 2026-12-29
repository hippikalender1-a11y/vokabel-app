// 700 Bilder der kleinen Welten: eine Zeichenfläche der Grafikkarte für die ganze Laufzeit (das Einrichten kostet Zeit). Kleine Planeten und die Landschaft des
// Startbilds werden einmal gemalt und gemerkt; nur der große Planet der Tagesansicht läuft live (PlanetLive.jsx).
import { landDinge, landSicht, landschaft } from "./landschaft.js";
import { baueMaler } from "./maler.js";
import { hex } from "./rauschen.js";
import { weltVon } from "./tag.js";
import { palette } from "./themen.js";
import { BROCKEN_SICHT, weitVon, bauplan, brocken, dinge, flugLage, kreist, lage, sichtbar } from "./welt.js";

let MALER = null, versucht = 0; const bilder = new Map();
/** null, wenn das Gerät kein WebGL 2 kann */
export function holeMaler() {
  if (MALER || versucht > 2) return MALER; versucht++;
  try { MALER = baueMaler(); } catch (e) { console.warn("Welten ohne WebGL:", e); MALER = null; versucht = 9; }
  MALER?.cv.addEventListener("webglcontextlost", e => { e.preventDefault(); MALER?.cv.remove(); MALER = null; });
  return MALER;
}
const merke = (key, c) => { if (bilder.size > 90) bilder.clear(); bilder.set(key, c); return c; };
/** einfache Kugel für Geräte ohne WebGL 2: ruhig, aber in den Farben der Welt */
export function malEinfach(cv, px, weit, plan, n, monde = 0) {
  const P = palette(plan.thema, plan.ton), g = cv.getContext("2d"), r = px / 2 / weit, m = px / 2; cv.width = cv.height = px; const v = g.createRadialGradient(m - r * .4, m - r * .45, r * .1, m, m, r * 1.05), [a, b, c] = P.boden; v.addColorStop(0, n < 3 ? "#ffffff" : c); v.addColorStop(.5, n < 3 ? "#dfe4ff" : b); v.addColorStop(1, n < 3 ? "#7c84c4" : a); g.fillStyle = v; g.beginPath(); g.arc(m, m, r, 0, 7); g.fill();
  if (n >= 6) { g.save(); g.clip(); g.fillStyle = `rgba(${hex(P.natur)},.55)`; for (let i = 0; i < dinge(n) / 2; i++) { const w = i * 2.4 + plan.saat, d = Math.sqrt((i + .5) / 24) * r; g.beginPath(); g.ellipse(m + Math.cos(w) * d, m + Math.sin(w) * d, r * .16, r * .1, w, 0, 7); g.fill(); } g.restore(); }
  for (let i = 0; i < monde; i++) { const w = plan.saat + i * 2.4; g.fillStyle = "#dfe4ff"; g.beginPath(); g.arc(m + Math.cos(w) * r * 1.6, m + Math.sin(w) * r * .6, r * .12, 0, 7); g.fill(); }
}
/** Planet eines Tages als stehendes Bild: n = Vokabeln (so viel wächst darauf), px = Kantenlänge, weit = halbe Bildbreite in Planetenradien, mehr = Vokabeln über das Wachsen hinaus (Monde) */
export function weltBild(ordnerId, { datum, n, mehr = 0 }, px, weit = weitVon(n)) {
  const key = `${ordnerId}|${datum}|${n}|${mehr}|${px}|${weit}`, alt = bilder.get(key); if (alt) return alt;
  const c = document.createElement("canvas"), plan = weltVon(ordnerId, datum), m = holeMaler(); c.width = c.height = px;
  if (m) { const b = bauplan(plan, n, kreist(mehr)), w = m.lade(b); m.male(w, px, weit, lage(b.start), q => flugLage(q, 0), sichtbar(b, n, mehr)); c.getContext("2d").drawImage(m.cv, 0, 0); m.wirfWeg(w); } else malEinfach(c, px, weit, plan, n, kreist(mehr));
  return merke(key, c);
}
/** 705: Brocken eines leeren Tages als stehendes Bild (Kantenlänge px, füllt es fast) */
export const brockenVon = datum => [...String(datum)].reduce((s, c) => (s * 31 + c.charCodeAt(0)) >>> 0, 7);
export function brockenBild(datum, px) {
  const key = `brocken|${datum}|${px}`, alt = bilder.get(key); if (alt) return alt; const c = document.createElement("canvas"), m = holeMaler(), b = brocken(brockenVon(datum)); c.width = c.height = px;
  if (m) { const w = m.lade(b); m.male(w, px, 1.12, lage(b.start), () => null, { ...BROCKEN_SICHT, ding: b.enden[1] }); c.getContext("2d").drawImage(m.cv, 0, 0); m.wirfWeg(w); } else malBrocken(c, px);
  return merke(key, c);
}
/** Brocken ohne Grafikkarte: ein einfacher grauer Stein */
export function malBrocken(cv, px) { const g = cv.getContext("2d"), m = px / 2; cv.width = cv.height = px; const v = g.createLinearGradient(m * .5, m * .3, m * 1.5, m * 1.7); v.addColorStop(0, "#7b7f94"); v.addColorStop(1, "#2c2e42"); g.fillStyle = v; g.beginPath(); [.92, .8, .95, .78, .9, .82, .96, .8].forEach((r, i) => { const w = i / 8 * 6.283; g.lineTo(m + Math.cos(w) * r * m, m + Math.sin(w) * r * m * .84); }); g.fill(); }
export const LAND_OBEN = 214;   // so viel Himmel gehört zum Bild der Landschaft (hohe Berge und Türme)
/**
 * Landschaft des Startbilds: der Horizont des Planeten, auf dem die Rakete steht, von ganz nah. b = Breite und R = Kugelradius in Einheiten, dpr = Bildpunkte je Einheit, frei = { x, halb } der Rakete (dort steht nichts).
 * → { cv, luft, boden, dinge } – cv ist b × b Einheiten groß und beginnt LAND_OBEN über dem Horizont; null ohne WebGL
 */
export function landBild(ordnerId, datum, tag, alle, b, R, dpr, frei) {
  const plan = weltVon(ordnerId, datum), P = palette(plan.thema, plan.ton), n = landDinge(tag, alle), farben = { luft: hex(P.luft), boden: P.boden.map(hex), thema: plan.thema, dinge: n };
  const px = Math.min(1600, Math.round(b * dpr)), key = `land|${ordnerId}|${datum}|${n}|${px}|${Math.round(R)}|${frei ? Math.round(frei.halb * 999) : 0}`, alt = bilder.get(key); if (alt) return alt;
  const m = holeMaler(); if (!m) return { cv: null, ...farben };
  const weit = b / 2 / R, l = landschaft(plan, weit, n, frei), w = m.lade(l), cv = document.createElement("canvas"); cv.width = cv.height = px; m.male(w, px, weit, l.M, () => null, landSicht(l, n), [0, 1 - weit + LAND_OBEN / R]); const g = cv.getContext("2d"); g.drawImage(m.cv, 0, 0); m.wirfWeg(w);
  g.globalCompositeOperation = "source-atop"; const d = g.createLinearGradient(0, 0, 0, px * .75); d.addColorStop(0, "rgba(58,40,140,.5)"); d.addColorStop(.62, "rgba(58,40,140,.3)"); d.addColorStop(1, "rgba(52,34,132,.12)"); g.fillStyle = d; g.fillRect(0, 0, px, px);   // Abendluft: die Ferne tritt zurück, Rakete und Katze stehen davor
  g.globalCompositeOperation = "destination-out"; const u = g.createLinearGradient(0, px * .7, 0, px * .99); u.addColorStop(0, "rgba(0,0,0,0)"); u.addColorStop(1, "rgba(0,0,0,1)"); g.fillStyle = u; g.fillRect(0, px * .7, px, px * .3 + 1);   // 703: läuft nach unten in den gemalten Boden aus
  return merke(key, { cv, ...farben });
}
