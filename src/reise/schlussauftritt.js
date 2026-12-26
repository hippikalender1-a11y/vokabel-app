// 679 Auftritt der Katze im Schlussbild, wenn sie im Spiel gerade weggeflogen oder an Bord gegangen ist (Tauschen, Weltraumkatze): sie kommt aus der Mitte nach vorn.
// hinten = hinter der Katze, vorn = überdeckt den Augenblick, in dem sie erscheint; groesse = 0..1; ab = Sekunden, bis sie da ist. t = Sekunden seit dem Schluss, m = Maße wie in schlusseffekte.js
import { clamp, licht } from "./spielbau.js";

const PI = Math.PI, weich = u => u * u * (3 - 2 * u), zuf = n => { const x = Math.sin(n * 127.1 + 3.7) * 43758.5; return x - Math.floor(x); }, glocke = (t, a, h, b) => t < a || t > b ? 0 : t < h ? weich((t - a) / (h - a)) : 1 - weich((t - h) / (b - h));
const zacken = (g, x, y, r, q, al, w = 0) => { if (al <= 0 || r <= .5) return; g.save(); g.translate(x, y); g.rotate(w); g.fillStyle = `rgba(255,250,240,${al})`; g.beginPath(); g.moveTo(0, -r); for (let k = 1; k <= 4; k++) { const l = k % 2 ? r * q : r, v = -PI / 2 + k * PI / 2; g.quadraticCurveTo(Math.cos(v - PI / 4) * r * .07, Math.sin(v - PI / 4) * r * .07, Math.cos(v) * l, Math.sin(v) * l); } g.fill(); g.restore(); };
/** Größe der Katze 0..1: ab t0 in s Sekunden nach vorn, ganz leicht über das Ziel und zurück */
const kommt = (t, t0, s) => { const u = clamp((t - t0) / s); return u <= 0 ? 0 : 1 + 1.35 * (u - 1) ** 3 + .35 * (u - 1) ** 2; };
const Y = m => m.cy + m.r * .8;
export const AUFTRITTE = {
  blitz: { ab: 1.0, groesse: t => kommt(t, .3, .85),
    hinten(g, m, t) { const a = glocke(t, .1, .42, 1.3); licht(g, m.cx, Y(m), m.e * (.12 + .45 * clamp(t / .6)), "255,205,150", .75 * a); },
    vorn(g, m, t) { const a = glocke(t, 0, .36, .85); licht(g, m.cx, Y(m), m.e * .26 * (.3 + .7 * a), "255,245,225", a); zacken(g, m.cx, Y(m), m.e * .3 * a, .6, .8 * a, .12); zacken(g, m.cx, Y(m), m.e * .11 * a, 1, .8 * a, .12 + PI / 4); } },
  portal: { ab: 1.15, groesse: t => kommt(t, .42, .9),
    hinten(g, m, t) {
      const auf = weich(clamp(t / .5)) * (1 - weich(clamp((t - 1.15) / .55))), R = m.e * .27 * m.ku * auf, y = Y(m); if (R < 1) return; licht(g, m.cx, y, R * 1.9, "130,110,255", .7 * auf);
      g.save(); g.translate(m.cx, y); g.scale(.86, 1); const v = g.createRadialGradient(0, 0, 0, 0, 0, R); v.addColorStop(0, "rgba(255,246,225,.95)"); v.addColorStop(.28, "rgba(255,190,205,.8)"); v.addColorStop(.58, "rgba(140,95,235,.7)"); v.addColorStop(.8, "rgba(60,180,235,.45)"); v.addColorStop(1, "rgba(60,190,235,0)"); g.fillStyle = v; g.beginPath(); g.arc(0, 0, R, 0, 7); g.fill();
      for (let i = 0; i < 5; i++) { g.save(); g.rotate(i * 1.257 - t * 3.4); const f = g.createLinearGradient(R * .1, 0, R * .95, 0); f.addColorStop(0, "rgba(255,255,255,0)"); f.addColorStop(.6, i % 2 ? "rgba(170,235,255,.5)" : "rgba(255,205,235,.5)"); f.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = f; g.beginPath(); g.moveTo(R * .08, 0); g.bezierCurveTo(R * .4, -R * .1, R * .75, R * .12, R * .8, R * .56); g.bezierCurveTo(R * .62, R * .3, R * .36, R * .12, R * .08, 0); g.fill(); g.restore(); } g.restore(); },
    vorn(g, m, t) { const a = glocke(t, .25, .5, .95); licht(g, m.cx, Y(m), m.e * .17 * (.4 + .6 * a), "255,246,230", .95 * a); } },
  tunnel: { ab: 1.05, groesse: t => kommt(t, .28, .95),
    hinten(g, m, t) { const a = glocke(t, 0, .35, 1.25), y = Y(m); licht(g, m.cx, y, m.e * .3, "120,140,255", .6 * a); for (let i = 0; i < 46; i++) { const w = i * 2.4, u = (t * (1.1 + .5 * zuf(i)) + zuf(i + 7)) % 1, l0 = m.e * (.05 + .5 * u * u), l1 = l0 + m.e * (.02 + .16 * u), c = ["255,220,190", "175,205,255", "235,175,255"][i % 3], al = a * Math.sin(PI * u); g.strokeStyle = `rgba(${c},${.85 * al})`; g.lineWidth = .8 + 2 * u; g.lineCap = "round"; g.beginPath(); g.moveTo(m.cx + Math.cos(w) * l0, y + Math.sin(w) * l0); g.lineTo(m.cx + Math.cos(w) * l1, y + Math.sin(w) * l1); g.stroke(); } },
    vorn(g, m, t) { const a = glocke(t, .1, .34, .75); licht(g, m.cx, Y(m), m.e * .15 * (.4 + .6 * a), "255,248,235", a); } },
};
