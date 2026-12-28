// 650 Gemeinsames Bild der Paarspiele mit Steinen (Mahjong): Text auf einem Stein, Funken und unten der Streifen mit Katze,
// Sprechblase, Fortschritt und Tipp. Alles auf der einen Zeichenfläche des Spiels.
import { FELLE, katzeMalen } from "./weltraumkatze.js";
import { SCHRIFT, clamp } from "./spielbau.js";
import { HOCH, hilfeKnopf, sprechblase } from "./knopf.js";

export const UNTEN = 92, tippOrt = (W, H, ohneKatze) => [Math.min(W - 12, 60 + 310 + 8 + HOCH) - HOCH / 2, ohneKatze ? H - 39 : H - UNTEN + 6 + HOCH / 2], weich = u => u * u * (3 - 2 * u);
/** Text mittig in ein Feld b × h; Umbruch und Größe werden je Feldgröße nur einmal gesucht (o.satz) */
export function steinText(g, o, t, b, h, farbe, max = 18) {
  if (o.satz?.b !== b || o.satz.h !== h) {
    const w = String(t).split(/\s+/); let f = max, z = [];
    for (; f > 8; f -= .5) { g.font = `800 ${f}px ${SCHRIFT}`; z = []; for (const x of w) { const p = z.length ? z.at(-1) + " " + x : x; if (z.length && g.measureText(p).width <= b) z[z.length - 1] = p; else z.push(x); } if (z.every(x => g.measureText(x).width <= b) && z.length * f * 1.12 <= h) break; }
    o.satz = { b, h, f, z };
  }
  const { f, z } = o.satz; g.font = `800 ${f}px ${SCHRIFT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = farbe; z.forEach((x, i) => g.fillText(x, 0, 1 + (i - (z.length - 1) / 2) * f * 1.12)); g.textBaseline = "alphabetic";
}
/** gut lesbare Paare zuerst (kein Wort länger als 11 Zeichen), sonst bleibt die Reihenfolge */
export const kurzeZuerst = paare => { const lang = p => [p.frage, p.antwort].some(t => t.length > 20 || t.split(/\s+/).some(w => w.length > 11)); return [...paare].sort((a, b) => lang(a) - lang(b)); };

/** Funken, die aus einem Punkt aufsteigen und verlöschen */
export function machFunken() {
  const l = [];
  return {
    streue(x, y, h, n = 16, weit = 1) { for (let i = 0; i < n && l.length < 260; i++) { const w = Math.random() * 6.3, v = (20 + Math.random() * 90) * weit; l.push({ x, y, vx: Math.cos(w) * v, vy: Math.sin(w) * v - 24, t: 0, d: .5 + Math.random() * .7, r: .8 + Math.random() * 2.2, h: h + Math.random() * 30 - 15 }); } },
    male(g, dt) { for (let i = l.length - 1; i >= 0; i--) { const p = l[i]; p.t += dt; if (p.t > p.d) { l.splice(i, 1); continue; } const q = 1 - dt * 2.2; p.vx *= q; p.vy *= q; p.x += p.vx * dt; p.y += p.vy * dt; const u = 1 - p.t / p.d; g.fillStyle = `hsla(${p.h},100%,${72 + u * 18}%,${u})`; g.beginPath(); g.arc(p.x, p.y, p.r * (.5 + u * .5), 0, 7); g.fill(); } },
  };
}

const boden = (x, W, H) => H - 24 - 9 * Math.sin((x / W + .12) * Math.PI) - 2.5 * Math.sin(x / W * 13);
/** wo die Katze im Streifen steht: [x, y, r] – von hier fliegt sie ins Schlussbild */
export const katzenPlatz = (W, H) => [30, boden(30, W, H) + 4 - 14 * 2.9, 14];
/**
 * Streifen unten, in allen Spielen gleich (673): Katze mit Sprechblase, Fortschritt; rechts daneben, oben bündig, der weiße Kreis „?“ (696).
 * o: { text, seit (Sekunden, seit der Text da ist), froh, uff, tipp: Knopf zeigen, punkte: [true gold | false mit Fehler oder Tipp | "jetzt" | "offen"], blick,
 *      katze: false = sie spielt schon groß mit, dann nur Punkte und Tipp ohne Boden – sagt sie etwas, taucht sie unten kurz auf (696); tippOrt: eigener Platz;
 *      ende: Schlussbild steht, nur noch der Boden }
 */
export function leiste(g, W, H, UHR, o) {
  const kr = 14, [kx, ky] = katzenPlatz(W, H), bo = x => boden(x, W, H); if (o.katze !== false) { const v = g.createLinearGradient(0, H - 40, 0, H); v.addColorStop(0, "#39337c"); v.addColorStop(1, "#15133f"); g.fillStyle = v; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W + 6; x += 6) g.lineTo(x, bo(x)); g.lineTo(W, H); g.fill(); } if (o.ende) return;
  if (o.katze !== false) { g.save(); g.translate(kx, ky + (o.froh ? -Math.abs(Math.sin(UHR * 6)) * 4 : 0)); katzeMalen(g, kr, FELLE[0], { t: UHR, freut: o.froh, winkt: o.froh, sorge: o.uff ? .45 : 0, blinzelt: UHR % 3.7 < .12, blick: o.blick || [.6, -.8], schweif: -1 }); g.restore(); }
  const ohne = o.katze === false, u = o.text ? weich(clamp(o.seit / .25)) : 0;
  if (ohne && o.text) { g.save(); g.translate(kx + 2, H - 47 + (1 - u) * 60); katzeMalen(g, kr, FELLE[0], { t: UHR, blinzelt: UHR % 3.7 < .12, blick: [.6, -.8], schweif: -1 }); g.restore(); }
  if (o.text) { const x = kx + 30, b = Math.min(W - x - 12 - HOCH - 8, 310); sprechblase(g, o.text, x, ohne ? H - 62 : H - UNTEN + 6, b, HOCH, u, x - 10, ohne ? H - 40 : H - UNTEN + 38); }
  if (o.tipp) hilfeKnopf(g, ...(o.tippOrt || tippOrt(W, H, ohne)));
  if (ohne && o.text) return;   // die Sprechblase steht dort, wo sonst der Fortschritt ist
  const n = o.punkte.length, d = Math.min(15, (W - 190) / n); o.punkte.forEach((p, i) => { g.fillStyle = p === true ? "#ffd76a" : p === "jetzt" ? "#ffffff" : p === "offen" ? "rgba(160,170,240,.35)" : "#8fa0dc"; g.beginPath(); g.arc(W / 2 - 4 + (i - (n - 1) / 2) * d, H - 12, p === "offen" ? 2.8 : p === "jetzt" ? 3.2 : 3.8, 0, 7); g.fill(); });
}
export const tippGetroffen = (W, H, x, y, ohneKatze) => { const [a, b] = tippOrt(W, H, ohneKatze); return Math.hypot(x - a, y - b) < HOCH / 2 + 7; };
