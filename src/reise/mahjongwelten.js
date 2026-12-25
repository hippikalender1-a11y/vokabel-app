// 671 Himmel hinter dem Mahjong-Stapel (die vier Katzenhimmel stehen in mahjongkatzen.js). Jeder wird mit jedem Paar heller oder bunter (v = 0 … 1); toene = [Farbton der Steine, Farbton von Licht und Funken]; ziel = wohin das Licht eines Paares fliegt
import { clamp, hsl, lerp, machSterne, sterneMalen } from "./spielbau.js";
import { kugel, licht, tonRgb } from "./spielrahmen.js";
import { funkel, himmel, nach, weg, zufall as z } from "./strombild.js";
import { drehe, felsKoerper, maleFels, maleKristall, wende } from "./felsen.js";

/** einmal gezeichnete Bilder, je Größe */
export function lager() { const m = new Map(); return { hol(k, b, h, mal) { const key = `${k}|${b | 0}|${h | 0}`; let c = m.get(key); if (!c) { for (const [q, x] of m) if (q.startsWith(k + "|")) { x.width = 0; m.delete(q); } c = document.createElement("canvas"); c.width = Math.max(1, b * 1.5); c.height = Math.max(1, h * 1.5); const g = c.getContext("2d"); g.scale(1.5, 1.5); mal(g, b, h); m.set(key, c); } return c; }, leer() { for (const c of m.values()) c.width = 0; m.clear(); } }; }
const mitte = m => (m.oben + m.unten) / 2;
const blinker = (g, m, L, t) => { for (const [x, y, r, c] of L) funkel(g, x * m.W, y * m.H, r * (.75 + .25 * Math.sin(t * 1.7 + x * 9)), .55 + .4 * Math.sin(t * 1.3 + y * 20), c); };
const schnuppe = (g, m, t, alle = 7) => { const k = Math.floor(t / alle), u = (t % alle) / 1.1; if (u > 1) return; const x = m.W * (.25 + .6 * z(k + 2)) + u * 130, y = m.H * (.06 + .12 * z(k)) + u * 42, a = Math.sin(u * Math.PI); g.strokeStyle = nach(g, x - 74, y - 24, x, y, [0, "rgba(120,200,255,0)"], [1, `rgba(220,245,255,${a})`]); g.lineWidth = 2; g.lineCap = "round"; g.beginPath(); g.moveTo(x - 74, y - 24); g.lineTo(x, y); g.stroke(); licht(g, x, y, 9, "210,240,255", a); };
/** Kugel mit Wolkenbändern; hell = Tagseite */
function bandPlanet(g, r, k, [h0, h1, h2], hell) {
  g.save(); g.translate(r + 2, r + 2); g.beginPath(); g.arc(0, 0, r, 0, 7); g.clip(); g.fillStyle = hsl(h0, 66, hell ? 36 : 12); g.fillRect(-r, -r, 2 * r, 2 * r); g.rotate(-.28);
  for (let i = 0; i < 46; i++) { const y = (z(k + i) * 2 - 1) * r, b = Math.sqrt(Math.max(0, r * r - y * y)), x = (z(k + i * 3) * 2 - 1) * b * .8, l = b * (.3 + .8 * z(k + i * 5)), d = r * (.012 + .045 * z(k + i * 7)); g.fillStyle = hsl([h0, h1, h2][i % 3], hell ? 80 : 60, (hell ? 46 : 17) + 18 * z(k + i * 11), .32); g.beginPath(); g.moveTo(x - l, y); g.bezierCurveTo(x - l * .4, y - d * 2.4, x + l * .3, y + d * 1.2, x + l, y - d * .4); g.bezierCurveTo(x + l * .4, y + d * 2.8, x - l * .3, y + d * .6, x - l, y); g.fill(); }
  for (let i = 0; i < 5; i++) { const w = z(k + i * 17) * 6.3, d = r * (.25 + .5 * z(k + i * 19)), q = r * (.05 + .06 * z(k + i)); for (let j = 3; j; j--) { g.fillStyle = hsl(j % 2 ? h1 : h2, 80, hell ? 58 : 26, .28); g.beginPath(); g.ellipse(Math.cos(w) * d, Math.sin(w) * d * .8, q * j * .75, q * j * .3, 0, 0, 7); g.fill(); } } g.restore();
}
const scheibe = (g, x, y, r, f) => { g.fillStyle = f; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
/** Lichtsaum am Rand einer Kugel: Farbe c, Richtung w, Stärke a */
function saum(g, x, y, r, c, w, a) { g.save(); g.beginPath(); g.arc(x, y, r, 0, 7); g.clip(); const X = x - Math.cos(w) * r * .16, Y = y - Math.sin(w) * r * .16, v = g.createRadialGradient(X, Y, r * .86, X, Y, r * 1.17); v.addColorStop(0, `rgba(${c},0)`); v.addColorStop(.6, `rgba(${c},${a * .35})`); v.addColorStop(1, `rgba(${c},${a})`); g.fillStyle = v; g.fillRect(x - r, y - r, 2 * r, 2 * r); g.restore(); }
function ring(g, x, y, r, w, c0, c1, vorn) { g.save(); g.translate(x, y); g.rotate(w); for (const [q, b, a] of [[1.62, .17, .8], [1.95, .07, .5]]) { g.lineWidth = r * b; g.strokeStyle = nach(g, -r * q, 0, r * q, 0, [0, c0], [.5, c1], [1, c0]); g.globalAlpha = a; g.beginPath(); if (vorn) g.ellipse(0, 0, r * q, r * q * .23, 0, -.08, Math.PI + .08); else g.ellipse(0, 0, r * q, r * q * .23, 0, Math.PI + .08, 6.2); g.stroke(); } g.restore(); }

// ── 1 Der große Planet: erst liegt er in der Nacht, mit jedem Paar wird es auf ihm Tag ──
function planet(R, g) {
  const ST = machSterne(150), L = lager();
  return { toene: [262, 184], raeume: L.leer, ziel: m => [m.W / 2, mitte(m)],
    hinter(m, v) {
      const { W, H, bb } = m, t = R.UHR, r = Math.min(bb * .53, (m.unten - m.oben) * .48), x = W / 2, y = mitte(m) + 2; himmel(g, m, [0, "#0b0a3c"], [.4, "#1a1466"], [.78, "#32208a"], [1, "#100c3c"]); licht(g, W * .95, H * .45, bb * .7, "120,70,240", .3); licht(g, W * .02, H * .75, bb * .6, "60,90,240", .28); sterneMalen(g, W, H, ST, t); schnuppe(g, m, t);
      licht(g, x, y - r * .3, r * 1.75, "50,170,255", .32 + .3 * v); licht(g, x, y + r * .5, r * 1.5, "190,80,255", .28 + .16 * v); const N = 2 * r + 4, a = L.hol("nacht", N, N, q => bandPlanet(q, r, 3, [244, 226, 268], false)), b = L.hol("tag", N, N, q => bandPlanet(q, r, 3, [214, 186, 272], true)); g.drawImage(a, x - r - 2, y - r - 2, N, N); g.globalAlpha = v; g.drawImage(b, x - r - 2, y - r - 2, N, N); g.globalAlpha = 1; saum(g, x, y, r, "80,215,255", -1.75, 1); saum(g, x, y, r, "255,130,240", 1.45, .85); 
      const sr = bb * .085, sx = W * .14, sy = H * .15 + Math.sin(t * .4) * 3; ring(g, sx, sy, sr, -.32, "rgba(110,90,230,.1)", "#b9a5ff", false); kugel(g, sx, sy, sr, 258, 55, 56); ring(g, sx, sy, sr, -.32, "rgba(110,90,230,.1)", "#d9ccff", true); kugel(g, W * .92, m.unten - 18 + Math.sin(t * .5 + 2) * 3, bb * .055, 272, 45, 52); blinker(g, m, [[.9, .13, 13, "255,214,130"], [.06, .42, 9], [.94, .56, 9], [.3, .1, 8]], t);
    } };
}
// ── 2 Eismond: Polarlichter steigen über dem Horizont auf, immer mehr Bänder und Farben ──
function eismond(R, g) {
  const ST = machSterne(190), L = lager();
  const vorhang = (m, k, h0, h1, x0, a) => { const t = R.UHR, n = Math.ceil(m.W / 7) + 2, fuss = m.H * (.8 - k * .1); g.save(); g.globalCompositeOperation = "lighter"; for (let i = 0; i < n; i++) { const u = i / n, x = i * 7 - 6, w = Math.sin(u * 5 + t * .22 + k * 2.1) * .5 + Math.sin(u * 11 - t * .3 + k) * .22, y = fuss + w * m.H * .1 + (u - .5) * x0 * m.H, l = m.H * (.42 + .16 * Math.sin(u * 8 + t * .35 + k * 3)), q = a * (.45 + .55 * Math.sin(u * 19 + t * .5 + k * 5) ** 2) * Math.sin(clamp(u * 1.1) * 3.1); if (q <= .01) continue; g.fillStyle = nach(g, 0, y - l, 0, y + 22, [0, hsl(h1, 90, 55, 0)], [.5, hsl(h1, 85, 50, q * .38)], [.88, hsl(h0, 95, 58, q * .75)], [1, hsl(h0, 95, 60, 0)]); g.fillRect(x, y - l, 8, l + 22); } g.restore(); };
  return { toene: [168, 268], raeume: L.leer, ziel: m => [m.W / 2, m.H * .3],
    hinter(m, v) {
      const { W, H, bb } = m, t = R.UHR; himmel(g, m, [0, "#04102e"], [.5, "#0a2350"], [.85, "#12406e"], [1, "#0a2140"]); sterneMalen(g, W, H * .8, ST, t); schnuppe(g, m, t, 9);
      vorhang(m, 0, 152, 200, .06, .75); vorhang(m, 1, 176, 262, -.1, .15 + .8 * clamp(v * 2)); vorhang(m, 2, 312, 280, .14, .95 * clamp(v * 2 - .8)); const mr = bb * .1; licht(g, W * .84, H * .14, mr * 2.6, "180,220,255", .35); kugel(g, W * .84, H * .14, mr, 208, 40, 74); saum(g, W * .84, H * .14, mr, "255,255,255", -2.3, .5);
      const hz = H * .8, c = L.hol("eis", W, H - hz + 70, (q, w, h) => { for (const [k, y, hoch, f0, f1] of [[1, 44, 46, "#2f6f9d", "#123a62"], [2, 72, 34, "#1f5482", "#0a2647"]]) { const P = [[-10, h]]; const n = Math.max(5, Math.round(w / 62)); for (let i = 0; i <= 2 * n; i++) P.push([i / (2 * n) * (w + 20) - 10, y - (i % 2 ? hoch * (.4 + .6 * z(k * 31 + i)) : 0)]); P.push([w + 10, h]); q.fillStyle = nach(q, 0, y - hoch, 0, y + 40, [0, f0], [1, f1]); weg(q, P); q.fill(); for (let i = 1; i < P.length - 1; i++) if ((i - 1) % 2) { const [x, b] = P[i], [x1] = P[i + 1], [x0] = P[i - 1]; q.fillStyle = nach(q, 0, b, 0, y, [0, "rgba(6,26,60,.5)"], [1, "rgba(6,26,60,.08)"]); weg(q, [[x, b], [x1, y], [x + (x0 - x) * .22, y]]); q.fill(); q.fillStyle = "rgba(205,245,255,.5)"; weg(q, [[x, b], [x + (x1 - x) * .3, b + (y - b) * .3], [x + (x1 - x) * .04, b + (y - b) * .24], [x + (x0 - x) * .14, b + (y - b) * .38], [x + (x0 - x) * .28, b + (y - b) * .28]]); q.fill(); } } q.fillStyle = nach(q, 0, 78, 0, h, [0, "#3a7aa8"], [.12, "#1c4a78"], [1, "#081c38"]); q.beginPath(); q.moveTo(0, h); q.lineTo(0, 88); q.quadraticCurveTo(w / 2, 64, w, 92); q.lineTo(w, h); q.fill(); }); g.drawImage(c, 0, hz - 70, W, H - hz + 70); licht(g, W / 2, hz + 40, bb * .7, "110,255,220", .12 + .22 * v); blinker(g, m, [[.12, .12, 10], [.45, .08, 8], [.06, .5, 8]], t);
    } };
}
// ── 3 Galaxie: eine Spirale dreht sich hinter den Steinen, ihre Arme füllen sich mit Sternen ──
function galaxie(R, g) {
  const ST = machSterne(150), L = lager();
  const arme = (q, N, n, k, hell) => { q.translate(N / 2, N / 2); for (let i = 0; i < n; i++) { const u = z(k + i) ** .62, arm = i % 2 * Math.PI, w = arm + u * 5.1 + (z(k + i * 3) - .5) * (1.05 - u * .45), r = u * N * .48, x = Math.cos(w) * r, y = Math.sin(w) * r, h = u < .3 ? 38 : u < .6 ? 315 : 226, gr = hell ? .5 + 1.5 * z(k + i * 7) ** 3 : N * (.022 + .034 * z(k + i * 5)); if (hell) { q.fillStyle = hsl(h + 20 * z(i), 90, 86, .5 + .5 * z(i * 5)); q.beginPath(); q.arc(x, y, gr, 0, 7); q.fill(); } else licht(q, x, y, gr * 2.2, tonRgb(h), .17 * (1.15 - u)); } };
  return { toene: [44, 258], raeume: L.leer, ziel: m => [m.W / 2, mitte(m)],
    hinter(m, v) {
      const { W, H, bb } = m, t = R.UHR, N = Math.min(bb * 1.62, 860), x = W / 2, y = mitte(m); himmel(g, m, [0, "#090726"], [.5, "#170e4a"], [1, "#0b0830"]); sterneMalen(g, W, H, ST, t); licht(g, x, y, bb * .85, "120,60,220", .36);
      const a = L.hol("staub", N, N, q => arme(q, N, 420, 5, false)), b = L.hol("sterne", N, N, q => arme(q, N, 900, 90, true)), c = L.hol("mehr", N, N, q => { arme(q, N, 1500, 900, true); }); g.save(); g.translate(x, y); g.rotate(-.42); g.scale(1, .74); g.rotate(t * .025); g.globalCompositeOperation = "lighter"; g.globalAlpha = .62 + .38 * v; g.drawImage(a, -N / 2, -N / 2, N, N); g.globalAlpha = .8; g.drawImage(b, -N / 2, -N / 2, N, N); g.globalAlpha = v; g.drawImage(c, -N / 2, -N / 2, N, N); g.restore(); licht(g, x, y, bb * (.24 + .12 * v), "255,226,170", .7 + .3 * v); schnuppe(g, m, t, 8); blinker(g, m, [[.1, .13, 12, "255,220,160"], [.9, .2, 9], [.93, .78, 11], [.08, .72, 9]], t);
    } };
}
// ── 4 Sonnenfinsternis: der dunkle Mond gibt die Sonne Stück für Stück frei ──
function finsternis(R, g) {
  const ST = machSterne(120), L = lager();
  return { toene: [24, 202], schein: "255,170,110", daemmer: .1, raeume: L.leer, ziel: m => [m.W / 2 + m.bb * .3, m.oben + m.bb * .2],
    hinter(m, v) {
      const { W, H, bb } = m, t = R.UHR, r = Math.min(bb * .43, (m.unten - m.oben) * .4), x = W / 2, y = mitte(m) - 4, N = r * 4.6; himmel(g, m, [0, "#0a0b30"], [.5, "#2a1550"], [.85, "#5a2456"], [1, "#1a1036"]); sterneMalen(g, W, H, ST, t);
      licht(g, x, y, r * 2.5, "255,120,90", .4 + .25 * v); const k = L.hol("kranz", N, N, q => { q.translate(N / 2, N / 2); q.globalCompositeOperation = "lighter"; for (let i = 0; i < 130; i++) { const w = i / 130 * 6.283 + z(i) * .05, l = r * (1.16 + .95 * z(i * 3) ** 2.2), b = .035 + .05 * z(i * 7); q.fillStyle = (() => { const f = q.createRadialGradient(0, 0, r * .95, 0, 0, l); f.addColorStop(0, "rgba(255,214,160,.32)"); f.addColorStop(1, "rgba(255,130,110,0)"); return f; })(); q.beginPath(); q.moveTo(Math.cos(w - b) * r * .9, Math.sin(w - b) * r * .9); q.lineTo(Math.cos(w) * l, Math.sin(w) * l); q.lineTo(Math.cos(w + b) * r * .9, Math.sin(w + b) * r * .9); q.fill(); } });
      g.save(); g.translate(x, y); g.rotate(t * .02); g.globalAlpha = .75 + .25 * Math.sin(t * .8); g.drawImage(k, -N / 2, -N / 2, N, N); g.restore(); const f = g.createRadialGradient(x, y, r * .2, x, y, r * 1.02); f.addColorStop(0, "#fff6d8"); f.addColorStop(.75, "#ffd685"); f.addColorStop(1, "#ff9d5c"); scheibe(g, x, y, r * 1.015, f);
      const d = r * (.02 + 1.0 * v), mx = x - d * .72, my = y + d * .62, mo = L.hol("mond", 2 * r + 4, 2 * r + 4, q => { q.translate(r + 2, r + 2); q.beginPath(); q.arc(0, 0, r, 0, 7); q.clip(); q.fillStyle = nach(q, -r, r, r, -r, [0, "#120c33"], [.6, "#221747"], [1, "#4a2a5e"]); q.fillRect(-r, -r, 2 * r, 2 * r); for (let i = 0; i < 24; i++) { const w = z(i * 3) * 6.3, e = Math.sqrt(z(i * 5 + 1)) * r * .9, s = r * (.03 + .13 * z(i * 7) ** 2), X = Math.cos(w) * e, Y = Math.sin(w) * e; q.fillStyle = "rgba(255,190,190,.09)"; q.beginPath(); q.arc(X - s * .1, Y + s * .1, s, 0, 7); q.fill(); q.fillStyle = "rgba(10,6,34,.42)"; q.beginPath(); q.arc(X + s * .06, Y - s * .06, s * .92, 0, 7); q.fill(); } }); g.drawImage(mo, mx - r - 2, my - r - 2, 2 * r + 4, 2 * r + 4); saum(g, mx, my, r, "255,190,140", -.74, .5 + .4 * v);
      const w = -.74, px = x + Math.cos(w) * r, py = y + Math.sin(w) * r; licht(g, px, py, r * (.35 + .55 * v), "255,240,205", .95); funkel(g, px, py, r * (.45 + .4 * v) * (.92 + .08 * Math.sin(t * 2)), .9, "255,246,220"); blinker(g, m, [[.1, .1, 9], [.92, .84, 10, "255,210,170"], [.07, .8, 8]], t);
    } };
}
// ── 5 Kristallfeld: Felsen treiben langsam vorbei und drehen sich dabei, auf ihnen gehen Kristalle an ──
function kristalle(R, g) {
  // je Fels: Platz (x, y), Halbmesser, Form, Tempo in Breiten je Sekunde (Nachbarn gleich schnell, damit keiner über den anderen treibt), Drehung je Sekunde
  const ST = machSterne(160), F = [[.12, .13, .15, 5, .007, .16], [.86, .2, .12, 9, .007, -.21], [.5, .355, .17, 3, -.005, -.13], [.06, .53, .12, 14, .006, .2], [.92, .58, .17, 12, .006, .12], [.46, .715, .14, 7, -.007, -.18], [.1, .84, .17, 2, -.007, .14], [.84, .87, .13, 6, -.007, .19]], TON = [188, 292, 210, 322, 176, 270, 200, 300], SCHIEF = Math.hypot(.32, .24, .92);
  const felsen = F.map(([x, y, r, k, v, w], i) => { const a = [.32 * (i % 2 ? 1 : -1) / SCHIEF, .24 / SCHIEF, .92 / SCHIEF], q = [a[2], 0, -a[0]], l = Math.hypot(...q); return { x, y, r, v, w, a, K: felsKoerper(k), kd: q.map(e => e / l), ph: i * 1.3, c: document.createElement("canvas"), M: null }; }); let bild = 0;
  return { toene: [194, 296], raeume: () => felsen.forEach(f => { f.c.width = 0; }), ziel: m => [m.W * .5, m.H * .34],
    hinter(m, v) {
      const { W, H, bb } = m, t = R.UHR, d = Math.min(2, window.devicePixelRatio || 1); bild++; himmel(g, m, [0, "#0a0c3a"], [.42, "#251662"], [.75, "#4b2180"], [1, "#160d40"]); licht(g, W * .8, H * .1, bb * .9, "120,120,255", .3); licht(g, W * .2, H * .7, bb * .8, "240,90,200", .2 + .12 * v); sterneMalen(g, W, H, ST, t); schnuppe(g, m, t, 8);
      for (let i = 0; i < 26; i++) { const x = ((z(i) + t * .012 * (.5 + z(i * 3))) % 1.1 - .05) * W, y = (.06 + .84 * z(i * 7)) * H + Math.sin(t * .3 + i) * 4, r = 2 + 5 * z(i * 5); g.save(); g.translate(x, y); g.rotate(t * (.25 + .4 * z(i * 9)) * (i % 2 ? 1 : -1) + i); g.fillStyle = hsl(272, 34, 24 + 22 * z(i * 11)); weg(g, [[-r, -r * (.1 + .4 * z(i))], [-r * .2, -r * .9], [r * .9, -r * (.2 + .5 * z(i * 2))], [r * .7, r * .6], [-r * .4, r * .8]]); g.fill(); g.restore(); }
      felsen.forEach((f, i) => {
        const r = f.r * bb, N = Math.ceil(r * 2.8), x = ((((f.x + .3 + t * f.v) % 1.6) + 1.6) % 1.6 - .3) * W, y = f.y * H + Math.sin(t * .16 + f.ph) * 10;
        if (!f.M || f.N !== N || (bild + i) % 3 === 0) { f.M = drehe(f.a, t * f.w + f.ph); if (f.N !== N) { f.N = N; f.c.width = f.c.height = N * d; } const q = f.c.getContext("2d"); q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, N * d, N * d); q.setTransform(d, 0, 0, d, N * d / 2, N * d / 2); maleFels(q, f.K, f.M, r); }   // jeder Fels wird nur in jedem dritten Bild neu gemalt
        const an = clamp(v * 8.6 - (i * 5) % 8), k = wende(f.M, f.kd), hinten = k[2] < .1; g.save(); g.translate(x, y); if (an) licht(g, k[0] * r, k[1] * r, r * 1.7, tonRgb(TON[i]), .75 * an);
        if (hinten) maleKristall(g, k, r * .72, r * .74, TON[i], an); g.drawImage(f.c, -N / 2, -N / 2, N, N); if (!hinten) maleKristall(g, k, r * .72, r * .74, TON[i], an); if (an) { g.save(); g.beginPath(); g.arc(0, 0, r * .82, 0, 7); g.clip(); licht(g, k[0] * r * .8, k[1] * r * .8, r * .9, tonRgb(TON[i]), .42 * an); g.restore(); } g.restore();
      }); blinker(g, m, [[.62, .09, 11], [.3, .56, 8], [.7, .6, 8]], t);
    } };
}
export const HIMMEL = { planet, polarlicht: eismond, galaxie, finsternis, kristallfeld: kristalle };
