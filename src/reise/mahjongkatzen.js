// 671 Vier Katzenhimmel für Mahjong (Auswahl des Nutzers): der Katzenkopf ist eine schlichte Wolke, ohne Outline und ohne Comic-Augen. v = 0 … 1 = wie weit freigeräumt
import { lerp, machSterne, sterneMalen } from "./spielbau.js";
import { licht } from "./spielrahmen.js";
import { funkel, himmel, nach, zufall as z } from "./strombild.js";
import { lager } from "./mahjongwelten.js";

// Umriss des Kopfs in Anteilen von b × h, im Uhrzeigersinn ab der linken Wange
const S = [[[-.49, .06], [-.49, -.08], [-.465, -.16], [-.44, -.24]], [[-.44, -.24], [-.437, -.36], [-.425, -.44], [-.4, -.5]], [[-.4, -.5], [-.31, -.44], [-.23, -.37], [-.17, -.29]], [[-.17, -.29], [-.06, -.315], [.06, -.315], [.17, -.29]], [[.17, -.29], [.23, -.37], [.31, -.44], [.4, -.5]], [[.4, -.5], [.425, -.44], [.437, -.36], [.44, -.24]], [[.44, -.24], [.465, -.16], [.49, -.08], [.49, .06]], [[.49, .06], [.49, .29], [.26, .43], [0, .43]], [[0, .43], [-.26, .43], [-.49, .29], [-.49, .06]]];
const RAND = S.flatMap(([a, b, c, d]) => Array.from({ length: 24 }, (_, i) => { const t = i / 24, u = 1 - t; return [0, 1].map(k => u ** 3 * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t ** 3 * d[k]); }));
const umriss = (g, b, h) => { RAND.forEach(([x, y], i) => i ? g.lineTo(x * b, y * h) : g.moveTo(x * b, y * h)); g.closePath(); };
/** Bäusche entlang des Umrisses; an den Ohrspitzen klein. tief < 0: nach innen, > 0: nach außen */
function baeusche(g, b, h, dick, saat, klein, abstand, tief) {
  let weit = 9, alt = null, k = 0;
  for (const [x, y] of RAND) { if (alt) weit += Math.hypot((x - alt[0]) * b, (y - alt[1]) * h); alt = [x, y]; const ohr = Math.min(1, Math.hypot(Math.abs(x) - .4, y + .5) / .3), r = b * dick * lerp(klein, 1, ohr) * (.72 + .56 * z(saat * 31 + k)); if (weit < r * abstand) continue; weit = 0; k++; const l = Math.hypot(x, y + .02), X = x * b + x / l * r * tief, Y = y * h + y / l * r * tief; g.moveTo(X + r, Y); g.arc(X, Y, r, 0, 7); }
}
const kopfWolke = (g, b, h, dick, saat) => { g.beginPath(); umriss(g, b, h); baeusche(g, b, h, dick, saat, .3, 1.12, -.42); };
const bank = (g, W, y, k, r, f, unten) => { g.fillStyle = f; g.beginPath(); for (let i = 0, x = -r; x < W + r; i++) { const q = r * (.6 + .75 * z(k + i)); g.moveTo(x + q, y); g.arc(x, y + r * .35 * z(k + i * 7), q, 0, 7); x += q * 1.05; } g.rect(-2, y, W + 4, unten - y); g.fill(); };
/** kleine Wolke mit flachem Boden */
const woelkchen = (g, x, y, r, f, k = 1) => { g.save(); g.beginPath(); g.rect(x - r * 4, y - r * 4, r * 8, r * 4.35); g.clip(); g.fillStyle = f; g.beginPath(); for (const [a, b, c] of [[-1.7, .1, .55], [-.8, -.25, .85], [.25, -.5, 1.1 + .2 * z(k)], [1.25, -.1, .8], [2, .15, .5]]) { g.moveTo(x + a * r + c * r, y + b * r); g.arc(x + a * r, y + b * r, c * r, 0, 7); } g.rect(x - r * 1.75, y, r * 3.8, r * .35); g.fill(); g.restore(); };
const nase = (g, b, h, f) => { g.fillStyle = f; g.beginPath(); g.moveTo(-b * .03, h * .1); g.quadraticCurveTo(0, h * .085, b * .03, h * .1); g.quadraticCurveTo(b * .024, h * .128, 0, h * .135); g.quadraticCurveTo(-b * .024, h * .128, -b * .03, h * .1); g.fill(); };
const ohren = (g, b, h, f) => { for (const s of [-1, 1]) { g.save(); g.scale(s, 1); g.fillStyle = f; g.beginPath(); g.moveTo(b * .375, -h * .4); g.quadraticCurveTo(b * .29, -h * .345, b * .235, -h * .265); g.quadraticCurveTo(b * .33, -h * .27, b * .395, -h * .2); g.quadraticCurveTo(b * .4, -h * .32, b * .375, -h * .4); g.fill(); g.restore(); } };
/** Weichzeichnen ohne Filter (den kennt Safari nicht): sehr klein malen und stufenweise vergrößern */
function weichBild(q, W, H, k, mal) { let c = document.createElement("canvas"); c.width = Math.ceil(W / k); c.height = Math.ceil(H / k); const g = c.getContext("2d"); g.scale(c.width / W, c.height / H); mal(g); const o = document.createElement("canvas"); o.width = c.width; o.height = c.height; const f = o.getContext("2d"); for (let i = 0; i < 16; i++) { f.globalCompositeOperation = "lighter"; f.globalAlpha = 1 / 16; f.drawImage(c, Math.cos(i * 2.4) * Math.sqrt(i) * .55, Math.sin(i * 2.4) * Math.sqrt(i) * .55); } c.width = 0; c = o; while (c.width * 2 < W) { const d = document.createElement("canvas"); d.width = c.width * 2; d.height = c.height * 2; const e = d.getContext("2d"); e.imageSmoothingQuality = "high"; e.drawImage(c, 0, 0, d.width, d.height); c.width = 0; c = d; } q.imageSmoothingQuality = "high"; q.drawImage(c, 0, 0, W, H); c.width = 0; }
const ort = m => { const b = Math.min(m.W * .88, 540, (m.unten - m.oben) * .78); return { b, h: b * 1.02, x: m.W / 2, y: m.oben + (m.unten - m.oben) * .49 }; }, ziel = m => { const o = ort(m); return [o.x, o.y]; };
const lage = (g, o, dy, s, f, dick, saat) => { g.save(); g.translate(o.x, o.y + dy); g.scale(s, s); kopfWolke(g, o.b, o.h, dick, saat); g.fillStyle = f; g.fill(); g.restore(); };

// ── Wolkenkatze: drei ruhige Farbstufen; die Augen sind Lücken in der Wolke, mit den Paaren öffnen sie sich ──
function wolkenkatze(R, g) {
  const ST = machSterne(120);
  return { toene: [276, 226], ziel, hinter(m, v) {
    const { W, H } = m, t = R.UHR, o = ort(m), { b, h, x } = o, q = .5 + .5 * v; o.y += Math.sin(t * .5) * 3; himmel(g, m, [0, "#0d0b34"], [.55, "#241560"], [1, "#130d40"]); sterneMalen(g, W, H, ST, t); licht(g, x, o.y, b * .95, "150,90,240", .34 * q); woelkchen(g, W * .12 + Math.sin(t * .11) * 8, H * .16, 20, "#31207a"); woelkchen(g, W * .9 + Math.sin(t * .09 + 2) * 8, H * .8, 26, "#2f1f76", 3); woelkchen(g, W * .1 + Math.sin(t * .1 + 4) * 8, H * .82, 17, "#3a2787", 5);
    g.globalAlpha = q; lage(g, o, 0, 1.09, nach(g, 0, -h / 2, 0, h / 2, [0, "#4a2f9e"], [1, "#2d2180"]), .1, 1); lage(g, o, 3, .985, nach(g, 0, -h / 2, 0, h / 2, [0, "#8a55cf"], [1, "#4c3cb4"]), .09, 4); lage(g, o, 16, .84, nach(g, 0, -h / 2, 0, h / 2, [0, "#c987dd"], [1, "#6d5bd2"]), .085, 8);
    g.translate(x, o.y + 8); ohren(g, b * .96, h * .96, "rgba(240,160,220,.5)"); const zu = t % 5.1 < .15 ? .12 : 1; for (const s of [-1, 1]) { g.fillStyle = "#2a1a6c"; g.beginPath(); g.ellipse(s * b * .17, h * .02, b * .034, b * .05 * lerp(.16, 1, Math.min(1, v * 1.4)) * zu, 0, 0, 7); g.fill(); } nase(g, b, h, "#ffc4e4"); g.translate(-x, -o.y - 8); g.globalAlpha = 1;
  } };
}
// ── Schlafende Wolke: eine Wolke mit weichem Verlauf im Abendhimmel; sie wird heller und atmet ──
function schlafwolke(R, g) {
  const ST = machSterne(120);
  return { toene: [330, 262], ziel, hinter(m, v) {
    const { W, H } = m, t = R.UHR, o = ort(m), { b, h, x } = o, q = .5 + .5 * v, a = 1 + Math.sin(t * 1.1) * .008; himmel(g, m, [0, "#101040"], [.5, "#2c1a70"], [1, "#5a2f86"]); sterneMalen(g, W, H, ST, t); licht(g, x, H, W * 1.1, "240,120,190", .28); licht(g, x, o.y, b * .9, "210,130,255", .3 * q);
    g.globalAlpha = q; lage(g, o, 10, 1.05 * a, nach(g, 0, -h * .5, 0, h * .5, [0, "#5a3fb4"], [1, "#7d459f"]), .1, 12); lage(g, o, 0, a, nach(g, -b * .2, -h * .5, b * .2, h * .5, [0, "#b9a4f5"], [.5, "#c78fe2"], [1, "#e58bc0"]), .1, 3);
    g.save(); g.translate(x, o.y); g.scale(a, a); ohren(g, b, h, "rgba(255,190,225,.55)"); g.lineCap = "round"; g.strokeStyle = "#5b3a9c"; g.lineWidth = b * .014; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * b * .105, h * .02); g.quadraticCurveTo(s * b * .17, h * .068, s * b * .235, h * .02); g.stroke(); } nase(g, b, h, "#7a4aa8"); g.restore(); g.globalAlpha = 1;
    bank(g, W, H * .84, 5, 34, "rgba(122,72,160,.75)", H); bank(g, W, H * .9, 9, 40, "#5b3a92", H);
  } };
}
// ── Weiches Leuchten: nur Licht in Kopfform, ohne jede Kante; zwei Lichtpunkte werden heller ──
function leuchtkatze(R, g) {
  const ST = machSterne(150), L = lager();
  return { toene: [322, 218], raeume: L.leer, ziel, hinter(m, v) {
    const { W, H } = m, t = R.UHR, { b, h, x, y } = ort(m), q = .4 + .6 * v, N = b * 1.7; himmel(g, m, [0, "#0a0828"], [.5, "#1c0f4c"], [1, "#0c0930"]);
    const c = L.hol("kopf", N, N, k => { for (const [bl, s, c0, c1] of [[34, 1.1, "rgba(120,70,230,.55)", "rgba(60,80,220,.5)"], [17, .98, "rgba(235,120,215,.6)", "rgba(90,110,245,.6)"], [23, .68, "rgba(255,190,230,.4)", "rgba(150,150,255,.3)"]]) weichBild(k, N, N, bl * .42 * b / 343, f => { f.translate(N / 2, N / 2); f.scale(s, s); kopfWolke(f, b, h, .06, 6); f.fillStyle = nach(f, 0, -h / 2, 0, h / 2, [0, c0], [1, c1]); f.fill(); }); }), a = 1 + Math.sin(t * .7) * .01;
    g.globalAlpha = q; g.drawImage(c, x - N / 2 * a, y - N / 2 * a, N * a, N * a); g.globalAlpha = 1; sterneMalen(g, W, H, ST, t); g.globalAlpha = .25 + .75 * v; const p = .92 + .08 * Math.sin(t * 1.4); for (const s of [-1, 1]) { licht(g, x + s * b * .175, y + h * .01, b * .13 * p, "255,225,245", .75); licht(g, x + s * b * .175, y + h * .01, b * .055, "255,250,255", 1); } licht(g, x, y + h * .125, b * .05, "255,170,220", .8); g.globalAlpha = 1;
  } };
}
// ── Fenster im Himmel: die Wolken lassen eine Lücke in Kopfform, sie geht mit jedem Paar weiter auf; dahinter zwei dunkle Planeten als Augen und die Schnauze aus Licht ──
const BAENKE = [[1, .215, 21, 1.25, "#9068d6", "#8159ca", 9, .16], [1, .13, 34, 1.05, "#7d54c6", "#6c45b6", 7, .21], [1, .052, 47, .95, "#6a43b4", "#583699", 5, .27], [0, .765, 55, 1.2, "#c57fc4", "#b066b6", 9, .15], [0, .845, 63, 1.1, "#ae68b8", "#9a55ac", 7, .2], [0, .925, 78, 1, "#975aae", "#7c469c", 5, .26]];   // oben?, Höhe, Saat, Größe, Rand, Tiefe, Drift, Tempo
function himmelsfenster(R, g) {
  const ST = machSterne(260), LEUCHT = "255,226,246", ROSA = "255,140,215";
  const planet = (r, s, q, t) => {   // dunkle Kugel, Lichtsaum rundum, der Stern dahinter blitzt oben rechts hervor
    licht(g, 0, 0, r * 2.2, ROSA, .3 * q); const D = g.createRadialGradient(r * .45, -r * .45, r * .1, 0, 0, r); D.addColorStop(0, "#47256f"); D.addColorStop(.55, "#251050"); D.addColorStop(1, "#160a3a"); g.fillStyle = D; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill();
    for (const [w, a] of [[11, .1], [5.5, .24], [1.9, 1]]) { g.lineWidth = w * r / 34; g.strokeStyle = nach(g, -r, r, r, -r, [0, `rgba(130,115,255,${a * q})`], [.55, `rgba(255,140,220,${a * q})`], [1, `rgba(255,232,246,${a * q})`]); g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); } funkel(g, r * .7, -r * .7, r * 1.35 * (.9 + .1 * Math.sin(t * 1.5 + s)), .95 * q, LEUCHT); };
  return { toene: [318, 190], ziel, hinter(m, v) {
    const { W, H } = m, t = R.UHR, { b, h, x, y } = ort(m), auf = lerp(.66, 1, v), q = .45 + .55 * v; himmel(g, m, [0, "#0a1246"], [.6, "#141a66"], [1, "#0b0f40"]); licht(g, x, y, b * .6, "70,110,255", .4 * q); sterneMalen(g, W, H, ST, t);
    g.save(); g.translate(x, y); g.scale(auf, auf); for (const s of [-1, 1]) { g.save(); g.translate(s * b * .19, -h * .015); planet(b * .088, s, q, t); g.restore(); }
    licht(g, 0, h * .125, b * .08, ROSA, .75 * q); licht(g, 0, h * .12, b * .03, LEUCHT, .95 * q); g.lineCap = "round"; for (const [w, a] of [[6, .16], [2.1, .85]]) { g.lineWidth = w * b / 343; g.strokeStyle = `rgba(255,200,236,${a * q})`; g.beginPath(); g.moveTo(-b * .082, h * .17); g.quadraticCurveTo(-b * .044, h * .206, 0, h * .152); g.quadraticCurveTo(b * .044, h * .206, b * .082, h * .17); g.stroke(); } g.restore();
    const wolken = (s, dick, saat, f, dx) => { g.save(); g.translate(x + Math.sin(t * .35 + saat) * dx, y); g.scale(s * auf, s * auf); g.fillStyle = f; g.beginPath(); g.rect(-3 * W, -3 * H, 6 * W, 6 * H); umriss(g, b, h); g.fill("evenodd"); g.beginPath(); baeusche(g, b, h, dick, saat, .35, 1.15, .55); { const r = b * dick, X = -.49 * b - r * .5, Y = h * .06; g.moveTo(X + r, Y); g.arc(X, Y, r, 0, 7); } g.fill(); g.restore(); };   // letzter Bausch schließt die Naht an der linken Wange
    wolken(1.02, .085, 2, "#3b2a92", 1.5); wolken(1.13, .1, 5, nach(g, 0, -H / 2, 0, H / 2, [0, "#5a3bb0"], [1, "#7a4aae"]), 2.5); wolken(1.27, .12, 9, nach(g, 0, -H / 2, 0, H / 2, [0, "#7f55c8"], [1, "#b265b4"]), 3.5);
    // 673: außerhalb des Fensters liegen weitere Wolkenbänke, oben und unten je drei, Farben nah am Grundton
    g.save(); g.beginPath(); g.rect(0, 0, W, H); RAND.forEach(([X, Y], i) => { const q = 1.27 * auf; g[i ? "lineTo" : "moveTo"](x + X * b * q, y + Y * h * q); }); g.closePath(); g.clip("evenodd"); const R0 = Math.min(W, 620) * .115;
    for (const [oben, y0, k, r, c0, c1, dx, w] of BAENKE) { g.save(); g.translate(Math.sin(t * w + k) * dx, y0 * H); if (oben) g.scale(1, -1); bank(g, W, 0, k, R0 * r, nach(g, 0, -R0 * r, 0, R0 * r * 2.4, [0, c0], [1, c1]), H * .4); g.restore(); }
    g.restore();
  } };
}
export const KATZEN = { wolkenkatze, schlafwolke, leuchtkatze, himmelsfenster };
