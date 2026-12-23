// 630 Startrampe: der gezeichnete Startbildschirm des Schulordners (Bedienung in RampeAnsicht.jsx).
// Rakete mit Startring (Fenster = Startknopf, Gold = geschafft) und drei Buchstabenröhren (türkis = noch an Bord, gold = geschafft),
// daneben das Zauberbuch (Buchstaben fliegen in die Rakete), die Weltraumkatze, am Himmel das Sternbild und der Planet des Ordners.
import { FELLE, katzeMalen, kopfMalen } from "./weltraumkatze.js";
import { baueRinge } from "./ringe.js";
import { SCHRIFT, clamp, hsl, lerp, starteLeinwand } from "./spielbau.js";
import { zufall } from "./sterne.js";

const TUERKIS = "#19e6d8", GOLD = "#ffcf5a", PI = Math.PI, ABC = [..."wortschablefunkmdig"];
const glatt = (a, b, v) => { const u = clamp((v - a) / (b - a)); return u * u * (3 - 2 * u); };
export const FLUG_S = 4.3;   // Dauer des Starts in Sekunden
const FENSTER = [0, -61.4, 12.2], DOSE = [16.5, -23];   // an der Rakete (Fuß 0/0, 100 hoch)

/** Anordnung in Einheiten (Breite 390): S = Bildpunkte je Einheit; feld = Höhe der Balken unten */
export function rampeMasse(b, h) {
  const S = Math.max(.6, Math.min(b / 390, h / 640)), W = b / S, H = h / S, feld = clamp(H * .285, 200, 250), fuss = H - feld - 54, rh = clamp(fuss - 172, 150, 350), rx = W / 2 + Math.min(42, W * .1);
  return { S, W, H, feld, fuss, h: rh, rx, boden: fuss - 46, kx: Math.max(58, rx - rh * .5 - 12), kr: rh * .112, bx: Math.min(W - 40, rx + rh * .46), stern: [98, 104], planet: [W - 66, 116] };
}

export function starteRampe(cv, start, cb = {}) {
  let Z = start, W = 390, H = 780, m = rampeMasse(390, 780), t = 0, flug = null, tempo = 1, halt = 0;
  const g = cv.getContext("2d");
  const quer = (x0, x1, ...f) => { const v = g.createLinearGradient(x0, 0, x1, 0); f.forEach((c, i) => v.addColorStop(i / (f.length - 1), c)); return v; };
  const hoch = (y0, y1, ...f) => { const v = g.createLinearGradient(0, y0, 0, y1); f.forEach((c, i) => v.addColorStop(i / (f.length - 1), c)); return v; };
  const schein = (x, y, r, rgb, a) => { if (a <= 0 || r <= 0) return; const v = g.createRadialGradient(x, y, 0, x, y, r); v.addColorStop(0, `rgba(${rgb},${a})`); v.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = v; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  const kreis = (x, y, r, f) => { g.fillStyle = f; g.beginPath(); g.arc(x, y, Math.max(0, r), 0, 7); g.fill(); };
  const buchstabe = (x, y, gr, z, farbe, a = 1, dreh = 0) => { g.save(); g.globalAlpha *= a; g.translate(x, y); g.rotate(dreh); g.fillStyle = farbe; g.font = `800 ${gr}px ${SCHRIFT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(z, 0, 0); g.restore(); };
  const ringe = baueRinge(g, schein), STERNE = (() => { const z = zufall(77); return Array.from({ length: 220 }, () => [z(), z(), z(), z()]); })();

  // ── Himmel, Planet, Boden ──
  function himmel(kam) {
    const bis = m.boden + 40 + kam * .6, f = ["#050820", "#12114e", "#33238a", "#6b3f9e"], v = g.createLinearGradient(0, 0, 0, bis); f.forEach((c, i) => v.addColorStop(i / 3, misch(c, "#080a2c", clamp(kam / 900) * (i / 4 + .25)))); g.fillStyle = v; g.fillRect(0, 0, W, H);
    for (const [x, y, r, p] of STERNE) { g.globalAlpha = (.25 + .6 * r) * (.65 + .35 * Math.sin(t * (.6 + r) + p * 20)); kreis(x * W, y * bis, .5 + r * r * 1.1, "#fff"); } g.globalAlpha = 1;
    for (const [x, y, r, rgb] of [[W * .84, H * .22, 230, "150,90,255"], [W * .1, H * .38, 200, "80,110,255"]]) schein(x, y + kam * .12, r, rgb, .17);
  }
  const misch = (a, b, u) => { const h = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)), p = h(a), q = h(b); return `rgb(${p.map((v, i) => Math.round(lerp(v, q[i], u))).join()})`; };
  function boden(y0) {
    const h = 268, HB = H + 40, R = Math.max(W * 1.25, 520), cx = W / 2, cy = y0 + R, y = x => cy - Math.sqrt(R * R - (x - cx) ** 2);
    const sa = g.createRadialGradient(cx, cy, R - 4, cx, cy, R + 60); sa.addColorStop(0, hsl(h, 90, 70, .55)); sa.addColorStop(.25, hsl(h, 90, 60, .22)); sa.addColorStop(1, hsl(h, 90, 60, 0)); g.fillStyle = sa; g.beginPath(); g.arc(cx, cy, R + 60, 0, 7); g.fill();
    g.save(); g.beginPath(); g.arc(cx, cy, R, 0, 7); g.clip(); const v = g.createLinearGradient(0, y0, 0, Math.max(HB, y0 + 260)); v.addColorStop(0, hsl(h + 8, 58, 62)); v.addColorStop(.16, hsl(h, 55, 47)); v.addColorStop(.6, hsl(h - 10, 56, 27)); v.addColorStop(1, hsl(h - 16, 60, 13)); g.fillStyle = v; g.fillRect(0, y0 - 2, W, HB);
    const z = zufall(19); for (let i = 0; i < 26; i++) { const x = z() * W, d = Math.pow(z(), 1.25), yy = y(x) + 14 + d * (HB - y0), q = 9 + d * 34 * (.5 + z()); g.fillStyle = hsl(h - 14, 60, 18, .3); g.beginPath(); g.ellipse(x, yy, q, q * .26, 0, 0, 7); g.fill(); g.strokeStyle = hsl(h + 10, 70, 78, .28); g.lineWidth = 1.6; g.beginPath(); g.ellipse(x, yy, q, q * .26, 0, .2, 2.9); g.stroke(); } g.restore();
  }
  function planet(x, y, r, { h, nr }) { planetMalen(g, ringe, schein, x, y, r, h, nr, t); }
  // Sternbild: an[i] = Stern leuchtet golden, sonst noch blass mit gestrichelten Linien; ruhig = fertiges Bild von früher
  function sternbild(y0) {
    const b = Z.stern; if (!b?.S?.length) return; const [x, y1] = m.stern, y = y1 + y0, r = 50, P = b.S.map(([u, v]) => [x + (u - 108) / 79 * r, y + (v - 105) / 86 * r]); schein(x, y, 92, "110,130,255", .2 + .05 * Math.sin(t * 1.6));
    for (const [i, j] of b.L || []) { if (!P[i] || !P[j]) continue; const an = b.an?.[i] && b.an?.[j]; g.strokeStyle = an ? "rgba(255,214,120,.95)" : b.ruhig ? "rgba(185,205,255,.7)" : "rgba(160,185,255,.42)"; g.lineWidth = an ? 1.8 : 1.2; g.setLineDash(an || b.ruhig ? [] : [2.5, 4]); g.beginPath(); g.moveTo(...P[i]); g.lineTo(...P[j]); g.stroke(); } g.setLineDash([]);
    P.forEach(([u, v], i) => { const an = b.an?.[i], f = .75 + .25 * Math.sin(t * 2.4 + i * 1.7); schein(u, v, an ? 9 : 7, an ? "255,214,120" : "170,195,255", (an ? .9 : .6) * f); kreis(u, v, an ? 2.5 : 1.8, an ? "#fff3cf" : "#dbe5ff"); });
    const u = t % 5 / 1.1; if (u < 1) { const [a, c] = P[Math.floor(t / 5) % P.length], q = Math.sin(u * PI); g.globalAlpha = q; g.fillStyle = "#fff"; g.beginPath(); for (let i = 0; i < 8; i++) { const w = i * PI / 4, d = (i % 2 ? .22 : 1) * 13 * q; g.lineTo(a + Math.cos(w) * d, c + Math.sin(w) * d); } g.fill(); g.globalAlpha = 1; }
  }

  // ── Rakete ──
  function fenster(o) {
    const [x, y, r] = FENSTER, R = r * 1.155, matt = o.matt; if (!o.katze && !matt) schein(x, y, r * 1.9, "25,230,216", .22 + .14 * Math.sin(t * 3));
    kreis(x, y + r * .06, r * 1.27, "rgba(30,38,96,.28)"); kreis(x, y, r * 1.25, quer(x - r, x + r, "#ffffff", "#c6d0f4", "#7f8dc9"));
    // Ring: Gold = geschafft, ein türkises Licht kreist
    g.lineCap = "round"; g.lineWidth = r * .105; g.strokeStyle = "#232c70"; g.beginPath(); g.arc(x, y, R, 0, 7); g.stroke(); if (!matt) for (let i = 0; i < 16; i++) { const w = t * 1.5 - i * .1; g.strokeStyle = `rgba(25,230,216,${(1 - i / 16) * .95})`; g.beginPath(); g.arc(x, y, R, w - .1, w); g.stroke(); } if (o.anteil > 0) { g.strokeStyle = GOLD; g.beginPath(); g.arc(x, y, R, -PI / 2, -PI / 2 + o.anteil * 2 * PI); g.stroke(); }
    const q = r * 1.04; g.save(); g.beginPath(); g.arc(x, y, q, 0, 7); g.clip();
    if (o.katze) { g.fillStyle = hoch(y - r, y + r, "#4a63c8", "#1b2468"); g.fillRect(x - q, y - q, 2 * q, 2 * q); g.save(); g.translate(x, y + r * (.2 + (1 - o.katze) * 1.6)); kopfMalen(g, r * .8, FELLE[0], { t, freut: o.freut, blick: [.2, -.7] }); g.restore(); }
    else {
      const v = g.createRadialGradient(x - q * .35, y - q * .5, q * .1, x, y, q * 1.15); v.addColorStop(0, "#31489f"); v.addColorStop(.55, "#17205f"); v.addColorStop(1, "#0a0f38"); g.fillStyle = v; g.fillRect(x - q, y - q, 2 * q, 2 * q);
      const z = zufall(23); for (let i = 0; i < 14; i++) { const w = z() * 6.28, d = Math.sqrt(z()) * q * .88; g.globalAlpha = .35 + .5 * Math.abs(Math.sin(t * (.5 + z()) + i)); kreis(x + Math.cos(w) * d, y + Math.sin(w) * d, q * (.018 + z() * .025), "#fff"); } g.globalAlpha = 1;
      const p = matt ? 0 : .5 + .5 * Math.sin(t * 3), s = q * .4 * (1 + p * .05); schein(x, y, q * .95, "25,230,216", matt ? .12 : .32 + .25 * p); g.lineJoin = "round"; g.fillStyle = g.strokeStyle = matt ? "rgba(214,224,255,.75)" : hoch(y - s, y + s, "#ffffff", "#7ffff3", TUERKIS); g.lineWidth = s * .52; g.beginPath(); g.moveTo(x - s * .5, y - s * .78); g.lineTo(x + s * .84, y); g.lineTo(x - s * .5, y + s * .78); g.closePath(); g.stroke(); g.fill();
    }
    g.fillStyle = "rgba(255,255,255,.13)"; g.beginPath(); g.ellipse(x - r * .3, y - r * .75, r * 1.05, r * .55, -.4, 0, 7); g.fill(); g.restore(); g.strokeStyle = "rgba(255,255,255,.8)"; g.lineWidth = r * .06; g.beginPath(); g.arc(x, y, r * .87, 3.55, 4.2); g.stroke();
  }
  function roehren(o) {
    for (const y of [-43.4, -13.6]) { g.fillStyle = quer(-13, 13, "#8f9cd4", "#e9eeff", "#6a77b8"); g.beginPath(); g.roundRect(-13, y - 1.5, 26, 3, 1.5); g.fill(); }
    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * 8.4, b = 3.35, o0 = -42, u0 = -15, h = u0 - o0, voll = clamp(o.anteil * 3 - i), form = () => { g.beginPath(); g.roundRect(x - b, o0, 2 * b, h, 1.6); }; g.save(); form(); g.fillStyle = "#101650"; g.fill(); g.clip();
      if (!o.leer) { g.fillStyle = hoch(o0, u0, "#5ffff2", "#12c9bd", "#078e8c"); g.fillRect(x - b, o0, 2 * b, h); if (voll > 0) { const y = u0 - h * voll; g.fillStyle = hoch(y, u0, "#ffe9a6", "#ffc13d"); g.beginPath(); g.moveTo(x - b, u0); for (let q = -b; q <= b + .1; q += .6) g.lineTo(x + q, y + (voll < 1 ? Math.sin(q * 1.4 + t * 3) * .45 : 0)); g.lineTo(x + b, u0); g.fill(); }
        for (let j = 0; j < 4; j++) { const u = (j / 4 + t * .05 * (1 + i * .25) + i * .13) % 1, y = u0 + 3 - u * (h + 6), xx = x + Math.sin(t * 1.3 + j * 2 + i) * .5; kreis(xx, y, 2.5, "rgba(255,255,255,.36)"); buchstabe(xx, y + .15, 4.1, ABC[(i * 5 + j * 3) % ABC.length], "#07313a"); } }
      g.fillStyle = "rgba(255,255,255,.42)"; g.beginPath(); g.roundRect(x - b + .8, o0 + 2, 1, h - 7, .5); g.fill(); g.restore(); form(); g.strokeStyle = "rgba(70,84,160,.75)"; g.lineWidth = .55; g.stroke();
    }
  }
  function rakete(o) {
    const f = o.feuer;
    if (f > 0) { const l = 58 * f * (1 + .06 * Math.sin(t * 40)); schein(0, 4, 40 * f, "80,220,255", .7 * f); g.fillStyle = hoch(-6, l, `rgba(235,255,255,${f})`, `rgba(70,215,255,${.85 * f})`, "rgba(120,90,255,0)"); g.beginPath(); g.moveTo(-9, -6); g.quadraticCurveTo(-7, l * .5, 0, l); g.quadraticCurveTo(7, l * .5, 9, -6); g.fill(); for (let i = 0; i < 4; i++) { const u = (t * 2.2 + i / 4) % 1; g.strokeStyle = `rgba(150,240,255,${(1 - u) * f * .9})`; g.lineWidth = 1.6; g.beginPath(); g.ellipse(0, u * l * .8, 11 * (1 - u * .55), 3 * (1 - u * .55), 0, 0, 7); g.stroke(); } }
    for (const s of [-1, 1]) { g.fillStyle = s < 0 ? hoch(-46, 0, "#6f82d8", "#3c4a9a") : hoch(-46, 0, "#4a5ab0", "#28336f"); g.beginPath(); g.moveTo(s * 15, -46); g.bezierCurveTo(s * 24, -39, s * 35, -22, s * 34, 1); g.quadraticCurveTo(s * 32, 3.4, s * 29.5, .6); g.bezierCurveTo(s * 26, -9, s * 19, -12.5, s * 11, -13.5); g.closePath(); g.fill(); g.strokeStyle = TUERKIS; g.lineWidth = 1; g.lineCap = "round"; g.beginPath(); g.moveTo(s * 21.5, -37.5); g.bezierCurveTo(s * 28.5, -28, s * 32, -14, s * 32, -2); g.stroke(); }
    g.fillStyle = "#39447f"; g.beginPath(); g.moveTo(-11, -13); g.lineTo(-13, -4); g.quadraticCurveTo(0, -1, 13, -4); g.lineTo(11, -13); g.fill(); g.fillStyle = f > 0 ? "#dffcff" : "#6fe9ff"; g.beginPath(); g.ellipse(0, -4, 10.5, 2.2, 0, 0, 7); g.fill();
    const rumpf = () => { g.beginPath(); g.moveTo(-14, -11); g.bezierCurveTo(-22, -32, -22, -62, -12, -83); g.bezierCurveTo(-8, -91, -4, -97, 0, -100); g.bezierCurveTo(4, -97, 8, -91, 12, -83); g.bezierCurveTo(22, -62, 22, -32, 14, -11); g.quadraticCurveTo(0, -7, -14, -11); g.closePath(); };
    g.fillStyle = quer(-20, 20, "#dbe3ff", "#ffffff", "#eef2ff", "#a8b5e4", "#6675b8"); rumpf(); g.fill(); g.save(); rumpf(); g.clip(); g.fillStyle = quer(-14, 14, "#5b6dd0", "#2f3c90", "#181f58"); g.beginPath(); g.moveTo(-30, -79); g.quadraticCurveTo(0, -86, 30, -79); g.lineTo(30, -110); g.lineTo(-30, -110); g.fill(); g.strokeStyle = TUERKIS; g.lineWidth = 1.1; g.beginPath(); g.moveTo(-30, -78.6); g.quadraticCurveTo(0, -85.6, 30, -78.6); g.stroke(); g.fillStyle = "rgba(255,255,255,.35)"; g.beginPath(); g.ellipse(-4, -91, 1.2, 4.2, .35, 0, 7); g.fill(); roehren(o); g.restore();
    fenster(o);
  }
  function platte(x, y, b, an) {
    const d = 9, q = b * .2; g.fillStyle = "rgba(14,12,50,.5)"; g.beginPath(); g.ellipse(x, y + d + 3, b * 1.06, q * 1.06, 0, 0, 7); g.fill(); g.fillStyle = quer(x - b, x + b, "#5f6bab", "#8f9bd6", "#3f4a8a"); g.beginPath(); g.moveTo(x - b, y); g.lineTo(x - b, y + d); g.ellipse(x, y + d, b, q, 0, PI, 0, true); g.lineTo(x + b, y); g.ellipse(x, y, b, q, 0, 0, PI); g.fill();
    g.fillStyle = quer(x - b, x + b, "#c9d2f6", "#9aa6dc", "#6470b2"); g.beginPath(); g.ellipse(x, y, b, q, 0, 0, 7); g.fill(); g.fillStyle = "#1b2263"; g.beginPath(); g.ellipse(x, y, b * .86, q * .84, 0, 0, 7); g.fill(); for (let i = 0; i < 3; i++) { const u = (t * .35 + i / 3) % 1; g.strokeStyle = `rgba(25,230,216,${Math.sin(u * PI) * (an ? .9 : .3)})`; g.lineWidth = 2; g.beginPath(); g.ellipse(x, y, b * .84 * (1 - u * .75), q * .82 * (1 - u * .75), 0, 0, 7); g.stroke(); }
  }
  function buch(x, y, k, dose, ab) {
    g.save(); g.translate(x, y); g.scale(k, k); schein(0, -20, 46, "255,220,140", .4 + .08 * Math.sin(t * 2.3)); g.lineJoin = "round"; g.fillStyle = "#6a4bd8"; g.beginPath(); g.moveTo(0, 2); g.lineTo(-34, -5); g.lineTo(-31, -25); g.lineTo(0, -15); g.lineTo(31, -25); g.lineTo(34, -5); g.closePath(); g.fill(); g.strokeStyle = "#6a4bd8"; g.lineWidth = 4; g.stroke();
    for (const s of [-1, 1]) { for (let i = 2; i >= 0; i--) { const d = i * 1.6; g.fillStyle = i ? "#dfe0f6" : s < 0 ? "#ffffff" : "#eef0ff"; g.beginPath(); g.moveTo(0, d - 3); g.bezierCurveTo(s * 9, d - 10, s * 21, d - 11, s * 31, d - 8); g.lineTo(s * 28, d - 29); g.bezierCurveTo(s * 19, d - 32, s * 8, d - 30, 0, d - 21); g.closePath(); g.fill(); } g.strokeStyle = "#a9afe0"; g.lineWidth = 1.5; g.lineCap = "round"; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(s * 7, i * 5 - 22.4); g.quadraticCurveTo(s * 15, i * 5 - 24.5, s * (i === 2 ? 18 : 25), i * 5 - 23.6); g.stroke(); } } g.restore();
    const a = [x - 3 * k, y - 24 * k], b = [x - 10 * k, y - 112 * k], n = 6; for (let i = 0; i < n; i++) { const u = (t * .22 + i / n) % 1, v = 1 - u, X = v * v * a[0] + 2 * v * u * b[0] + u * u * dose[0], Y = v * v * a[1] + 2 * v * u * b[1] + u * u * dose[1], al = Math.sin(u * PI) ** .5 * (1 - ab), nr = (i * 4 + Math.floor(t * .22 + i / n) * 3) % ABC.length; schein(X, Y, 11 * k, "255,226,150", .55 * al); buchstabe(X, Y, lerp(15, 9, u) * k, ABC[nr], "#fff6d6", al, Math.sin(t * 2 + i * 2) * .4); }
  }

  function zeichne(dt) {
    t += dt; if (flug != null) flug += dt * tempo; const u = flug ?? -1, fliegt = u >= 0, k = m.h / 100, { fuss } = m; g.save(); g.scale(m.S, m.S);
    const auf = u < 1.25 ? 0 : 60 * (u - 1.25) ** 2 + 250 * Math.max(0, u - 1.5) ** 2.4, kam = Math.max(0, auf - m.h * .2), weg = glatt(2.9, FLUG_S, u), feuer = fliegt ? glatt(.62, 1.15, u) : 0;   // Kamera folgt der Rakete, der Boden bleibt zurück
    himmel(kam);
    if (u > 1.6) { const z = zufall(5), v = glatt(1.6, 2.9, u); g.strokeStyle = `rgba(210,225,255,${.55 * v * (1 - weg)})`; g.lineWidth = 1.4; for (let i = 0; i < 34; i++) { const x = z() * W, y = (z() * H * 1.4 + t * (500 + z() * 600)) % (H * 1.4) - H * .2, l = 24 + 60 * v * z(); g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + l); g.stroke(); } }
    sternbild(kam * .35); const [p0, p1] = m.planet, px = lerp(p0, W / 2, glatt(1.7, 3.4, u)), py = lerp(p1, H * .3, glatt(1.7, 3.4, u)), pr = lerp(29, 92, glatt(1.8, FLUG_S, u)); planet(px, py, pr, Z.planet);
    if (kam < H) { g.save(); g.translate(0, kam); boden(m.boden); platte(m.rx, fuss + 2, m.h * .3, !fliegt);
      if (feuer > 0) { const z = zufall(9); for (let i = 0; i < 26; i++) { const a = z() * 6.28, d = z(), v = clamp((u - .7) / 1.6), r = (14 + 34 * z()) * v * (m.h / 330), x = m.rx + Math.cos(a) * d * 150 * v, y = fuss + 6 + Math.sin(a) * 16 * v - z() * 14 * v; schein(x, y, r * 1.5 + 1, "165,225,255", .34 * (1 - glatt(1.9, 3, u))); } } g.restore(); }
    const hop = fliegt ? clamp(u / .55) : 0, x = m.rx + Math.sin(t * 71) * feuer * (u < 1.8 ? 1.4 : .5), y = fuss - 3 - (auf - kam);
    g.save(); if (weg > 0) { const s = lerp(1, .06, weg); g.translate(lerp(x, px, weg), lerp(y, py + pr * .3, weg)); g.rotate(Math.sin(weg * PI) * .16); g.scale(k * s, k * s); } else { g.translate(x, y); g.scale(k * (fliegt && u < .12 ? .97 : 1), k); }
    if (!fliegt && !Z.matt) schein(0, -50, 78, "90,220,255", .16 + .07 * Math.sin(t * 3)); rakete({ anteil: clamp(Z.ziel ? Z.n / Z.ziel : 0), leer: !Z.ziel, matt: Z.matt, feuer: feuer * lerp(.34, 1, glatt(4, 130, auf)), katze: hop >= 1 ? glatt(.55, .8, u) : 0, freut: u > 1.2 && u < 2.4 }); g.restore();
    if (kam < H) { g.save(); g.translate(0, kam); buch(m.bx, fuss + 32, m.h / 330 * .98, [m.rx + DOSE[0] * k, fuss + DOSE[1] * k], fliegt ? glatt(0, .45, u) : 0); g.restore(); }
    if (hop < 1) {   // Katze: winkt, hüpft beim Start ins Fenster
      const r0 = m.kr * .853, e = hop * hop * (3 - 2 * hop), schlaf = Z.laune === "schlaeft", froh = Z.laune === "froh", wi = !Z.laune && t % 5 < 2.4, kx = lerp(m.kx, m.rx, e), ky = lerp(fuss + 22 - 2.9 * r0, fuss + FENSTER[1] * k - m.kr * .2, e) - Math.sin(hop * PI) * 70 - (froh ? Math.abs(Math.sin(t * 4)) * 7 : 0);
      if (!fliegt) { g.save(); g.translate(m.kx, fuss + 22); g.scale(1, .2); schein(0, 0, m.kr * 1.5, "8,6,34", .5); g.restore(); } g.save(); g.translate(kx, ky); g.rotate(hop * .5); katzeMalen(g, r0 * lerp(1, .42, e), FELLE[0], { t, sorge: Z.laune === "uff" ? .5 : 0, winkt: wi || fliegt, freut: wi || froh || fliegt, blinzelt: schlaf || t % 3.7 < .13, blick: [.6, -.3 + Math.sin(t * .5) * .3] }); g.restore();
      if (schlaf && !fliegt) for (let i = 0; i < 3; i++) { const v = (t * .3 + i / 3) % 1; buchstabe(m.kx + 34 + v * 24 + Math.sin(v * 7) * 4, ky - 24 - v * 36, 11 + v * 11, "z", "#dfe6ff", Math.sin(v * PI)); }
    }
    if (u > FLUG_S - .55) { g.fillStyle = `rgba(255,255,255,${clamp((u - FLUG_S + .55) / .5)})`; g.fillRect(0, 0, W, H); }
    g.restore();
    if (u > FLUG_S && !halt) { halt = t; cb.ende?.(); }
    if (halt && t - halt > 4) { flug = null; halt = 0; cb.zurueck?.(); }   // es ging doch nicht los: Rampe wieder zeigen
  }
  const lw = starteLeinwand(cv, { groesse(b, h) { m = rampeMasse(b, h); W = m.W; H = m.H; cb.groesse?.(b, h); }, zeichne }); lw.los();
  return { stop: lw.stop, setze(z) { Z = z; }, starte(schnell) { if (flug == null) { flug = 0; tempo = schnell ? 1.7 : 1; } }, springe() { if (flug != null && !halt) flug = Math.max(flug, FLUG_S - .3); }, fliegt: () => flug != null };
}
/** Planet eines Schulordners (auch für die Ordnerwahl) */
export function planetMalen(g, ringe, schein, x, y, r, h, nr, t = 1) {
  schein(x, y, r * 1.75, `${hslRgb(h)}`, .3); ringe(x, y, r, h, true, nr, 0, 1, "gemischt", t); g.save(); g.beginPath(); g.arc(x, y, r, 0, 7); g.clip();
  const v = g.createRadialGradient(x - r * .42, y - r * .48, r * .08, x - r * .1, y - r * .1, r * 1.25); v.addColorStop(0, hsl(h + 14, 80, 82)); v.addColorStop(.38, hsl(h, 68, 60)); v.addColorStop(.8, hsl(h - 12, 68, 34)); v.addColorStop(1, hsl(h - 20, 68, 18)); g.fillStyle = v; g.fillRect(x - r, y - r, 2 * r, 2 * r); const z = zufall(nr * 31 + h * 7 + 5);
  if (nr % 2) for (let i = 0; i < 6; i++) { const yy = y - r + (i + .5 + z() * .4) * r / 3; g.strokeStyle = hsl(h + (z() - .5) * 40, 68, z() < .5 ? 78 : 36, .17); g.lineWidth = r * (.08 + z() * .14); g.beginPath(); g.ellipse(x, yy - r * .3, r * 1.3, r * .36, -.12, 0, PI); g.stroke(); }
  else for (let i = 0; i < 9; i++) { const w = z() * 6.28, d = Math.sqrt(z()) * r * .86, q = r * (.07 + z() * .14), cx = x + Math.cos(w) * d, cy = y + Math.sin(w) * d; g.fillStyle = hsl(h - 14, 68, 22, .26); g.beginPath(); g.ellipse(cx, cy, q, q * .82, w, 0, 7); g.fill(); g.strokeStyle = hsl(h + 10, 68, 84, .28); g.lineWidth = q * .16; g.beginPath(); g.ellipse(cx, cy, q, q * .82, w, .3, 2.6); g.stroke(); }
  g.restore(); ringe(x, y, r, h, true, nr, 1, 1, "gemischt", t);
}
function hslRgb(h) { const a = .9 * .4, f = n => { const k = (n + h / 30) % 12; return Math.round(255 * (.6 - a * Math.max(-1, Math.min(k - 3, Math.min(9 - k, 1))))); }; return `${f(0)},${f(8)},${f(4)}`; }
/** kleines Bild eines Planeten auf eine eigene Leinwand */
export function planetBild(cv, h, nr) {
  const g = cv.getContext("2d"), d = 2, b = cv.width / d, k = cv.height / d; g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, b, k);
  const schein = (x, y, r, rgb, a) => { const v = g.createRadialGradient(x, y, 0, x, y, r); v.addColorStop(0, `rgba(${rgb},${a})`); v.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = v; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }; planetMalen(g, baueRinge(g, schein), schein, b / 2, k / 2, k * .28, h, nr);
}
/** Sternbild auf eine eigene Leinwand (Statistik) */
export function sternbildBild(cv, bild) {
  const g = cv.getContext("2d"), d = 2, b = cv.width / d, h = cv.height / d; g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, b, h); const r = h * .4, P = bild.S.map(([u, v]) => [b / 2 + (u - 108) / 79 * r, h / 2 + (v - 105) / 86 * r]);
  g.strokeStyle = "rgba(255,214,140,.75)"; g.lineWidth = 1.2; for (const [i, j] of bild.L || []) if (P[i] && P[j]) { g.beginPath(); g.moveTo(...P[i]); g.lineTo(...P[j]); g.stroke(); } P.forEach(([x, y], i) => { const hell = !bild.z || bild.z[i] === "h"; g.fillStyle = "rgba(255,226,160,.25)"; g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); g.fillStyle = hell ? "#fff3cf" : "#9fb0e6"; g.beginPath(); g.arc(x, y, hell ? 2 : 1.4, 0, 7); g.fill(); });
}
