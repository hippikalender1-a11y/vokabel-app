// 660 Welt „Sternbilder“: jedes Wort steht in einem leuchtenden Sternbild; die Funde zeichnen Stern für Stern eine Katze oder eine Rakete an den Himmel
import { clamp, hsl, lerp, machSterne, sterneMalen, textFeld } from "./spielbau.js";
import { weich } from "./paarbuehne.js";
import { licht, tonRgb } from "./spielrahmen.js";
import { bahn, funkel, hellText, himmel, nach, sechseck, strahlen, weg, zufall } from "./strombild.js";

function leuchtlinie(g, h, a = 1) { g.lineJoin = "round"; for (const [w, al, l] of [[9, .1, 60], [4.5, .26, 66], [1.7, 1, 86]]) { g.lineWidth = w; g.strokeStyle = hsl(h, 100, l, al * a); g.stroke(); } }
const FIGUREN = [
  [[-.78, -.2], [-.72, -.95], [-.28, -.55], [.28, -.55], [.72, -.95], [.78, -.2], [.62, .4], [.24, .74], [-.24, .74], [-.62, .4]],                 // Katze
  [[0, -1], [.33, -.45], [.33, .25], [.72, .78], [.24, .58], [0, .98], [-.24, .58], [-.72, .78], [-.33, .25], [-.33, -.45]],                        // Rakete
];
/** Figur mit n Sternen: die jeweils längste Strecke bekommt in der Mitte einen Stern dazu; für weniger fällt die unauffälligste Ecke weg (696) */
export function teile(P, n) { const L = [...P]; while (L.length > Math.max(3, n)) { let i = 0, d = Infinity; L.forEach((q, k) => { const a = L.at(k - 1), c = L[(k + 1) % L.length], f = Math.abs((a[0] - q[0]) * (c[1] - q[1]) - (a[1] - q[1]) * (c[0] - q[0])); if (f < d) { d = f; i = k; } }); L.splice(i, 1); } while (L.length < n) { let i = 0, d = -1; L.forEach((p, k) => { const q = L[(k + 1) % L.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l > d + 1e-9) { d = l; i = k; } }); const q = L[(i + 1) % L.length]; L.splice(i + 1, 0, [(L[i][0] + q[0]) / 2, (L[i][1] + q[1]) / 2]); } return L; }
export function sternbilder(R, g) {
  const ST = machSterne(190), H4 = [228, 286, 202, 312], ton = s => H4[s.i % 4], W0 = Math.random() * 2 | 0, bildF = new Map(), F = n => { if (!bildF.has(n)) bildF.set(n, teile(FIGUREN[W0], n)); return bildF.get(n); }, r = m => Math.min(m.bb * .33, m.H * .2), platz = (m, i) => { const L = F(m.n), q = L[i % L.length]; return [m.W / 2 + q[0] * r(m), m.H * .43 + q[1] * r(m)]; };
  /** unregelmäßiges Sternbild um das Wort; Ecken bewegen sich kaum merklich */
  const ecken = (b, h, k) => [[-.5, .02], [-.4, -.4], [.02, -.47], [.36, -.5], [.5, -.08], [.4, .42], [-.32, .48]].filter((_, i) => i !== 2 || k % 3 === 0).map(([x, y], i) => [x * b + (zufall(k * 7 + i) - .5) * b * .07 + Math.sin(R.UHR * .8 + k + i * 2) * 1.2, y * h + (zufall(k * 5 + i + 3) - .5) * h * .2 + Math.cos(R.UHR * .7 + k + i) * 1.2]);
  function bild(b, h, k, hue) {
    const P = ecken(b, h, k); g.save(); g.scale(1, .5); licht(g, 0, 0, b * .78, tonRgb(hue), .34); g.restore(); const v = g.createRadialGradient(0, 0, 0, 0, 0, b * .55); v.addColorStop(0, "rgba(10,10,58,.86)"); v.addColorStop(1, hsl(hue, 70, 34, .62)); g.fillStyle = v; weg(g, P); g.fill(); weg(g, P); leuchtlinie(g, hue);
    P.forEach(([x, y], i) => { const f = .8 + .2 * Math.sin(R.UHR * 3 + i * 1.9 + k); licht(g, x, y, 15 * f, tonRgb(hue), .95); g.fillStyle = "#fff"; g.beginPath(); g.arc(x, y, (i % 3 ? 3.3 : 4.5) * f, 0, 7); g.fill(); });
  }
  const berge = (m, y, hoch, G, hell, dunkel, fuss) => {   // G: [Gipfel x, Höhe, halbe Breite]
    for (const [x, h, w] of G) { const X = x * m.W, H0 = y - h * hoch, B = w * Math.max(m.W, 420), k = B * .1; g.fillStyle = nach(g, 0, H0, 0, y + 30, [0, hell], [1, fuss]); g.beginPath(); g.moveTo(X - B, y + 40); g.lineTo(X - B * .42, y - h * hoch * .52); g.lineTo(X - B * .3, y - h * hoch * .58); g.lineTo(X, H0); g.lineTo(X + B * .34, y - h * hoch * .6); g.lineTo(X + B * .46, y - h * hoch * .55); g.lineTo(X + B, y + 40); g.fill();
      g.fillStyle = nach(g, 0, H0, 0, y + 30, [0, dunkel], [1, fuss]); g.beginPath(); g.moveTo(X, H0); g.lineTo(X + B * .34, y - h * hoch * .6); g.lineTo(X + B * .46, y - h * hoch * .55); g.lineTo(X + B, y + 40); g.lineTo(X + k * 1.6, y + 40); g.lineTo(X - k * .6, y - h * hoch * .45); g.lineTo(X + k * .7, y - h * hoch * .72); g.fill(); }
    g.fillStyle = nach(g, 0, y + 20, 0, m.H, [0, fuss], [1, "#070d30"]); g.fillRect(0, y + 38, m.W, m.H);
  };
  return { reihe: .146, zeit: 1.36, auftakt: "Fang die richtige Sternschnuppe!", schluss: "Unser Sternbild ist fertig!", ton, platz, mass: bb => ({ h: 64, b: Math.min(bb * .43, 215) }), ort: (m, s, u) => bahn(m, s, u, 1),
    schild(m, t) { const b = Math.min(m.W - 44, 350), P = sechseck(b, 54); g.save(); g.scale(1, .4); licht(g, 0, 0, b * .62, "120,110,255", .5); g.restore(); g.fillStyle = nach(g, 0, -27, 0, 27, [0, "#4b45a0"], [.5, "#221f66"], [1, "#3b3590"]); weg(g, P); g.fill(); weg(g, P); leuchtlinie(g, 250, .8); textFeld(g, t, 0, 1, b - 66, 46, 27, "#fff", 800); },
    platte(m, t, b, s) { bild(b, m.h, s.i, 45); hellText(g, s, t, b - 40, 26); },
    hinter(m) {
      const { W, H } = m, t = R.UHR; himmel(g, m, [0, "#04072c"], [.5, "#0b1450"], [.8, "#2a56a8"], [.88, "#4d8bd0"], [1, "#0a1240"]); g.save(); g.translate(W * .65, H * .3); g.rotate(-.75); g.scale(1, .22); licht(g, 0, 0, H * .62, "120,120,255", .32); g.restore(); sterneMalen(g, W, H * .82, ST, t);
      for (let i = 0; i < 7; i++) { const f = .5 + .5 * Math.sin(t * .9 + i * 2.2); funkel(g, W * zufall(i + 4), H * (.16 + .55 * zufall(i + 21)), (i % 3 ? 11 : 24) * (.7 + .3 * f), .35 + .6 * f); }
      const e = R.fertig ? weich(clamp((t - R.fertig) / 1.2)) : 0, N = F(m.n).length, P = F(m.n).map((_, i) => platz(m, i)), da = P.map((_, i) => m.wuchs(i)); for (let i = 0; i < N; i++) { const j = (i + 1) % N, k = Math.min(da[i], da[j]); if (k < .02) continue; g.beginPath(); g.moveTo(...P[i]); g.lineTo(lerp(P[i][0], P[j][0], k), lerp(P[i][1], P[j][1], k)); leuchtlinie(g, 46, .5 + .5 * e); }
      P.forEach(([x, y], i) => { const k = da[i]; g.fillStyle = `rgba(190,205,255,${.28 * (1 - k)})`; g.beginPath(); g.arc(x, y, 2.4, 0, 7); g.fill(); if (k > .02) { licht(g, x, y, (18 + 12 * e) * k, "255,220,130", .9); g.fillStyle = "#fff8df"; g.beginPath(); g.arc(x, y, (3.4 + e) * k, 0, 7); g.fill(); } });
      if (e && !W0) for (const d of [-1, 1]) funkel(g, W / 2 + d * r(m) * .27, H * .43 + r(m) * .02, 26 * e, e, "255,240,190");
      berge(m, m.boden + 6, m.H * .15, [[.2, 1, .44], [.93, .72, .4]], "#3e6cbb", "#2c4f9c", "#1d3a80"); berge(m, m.boden + 34, m.H * .14, [[.56, .95, .46], [-.02, .7, .36], [1.06, .62, .3]], "#24458f", "#193270", "#101f56");
    },
    male(m, s, o, t) { strahlen(g, m, o, ton(s), -m.h * .42); bild(m.b, m.h, s.i, ton(s)); hellText(g, s, t, m.b - 40, 26); } };
}

