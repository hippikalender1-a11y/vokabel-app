// 628: die Weltraumkatze (vom Nutzer gewählt: Stil „Mochi“, runder Helm, großer Kopf, kleiner Körper). Eine Zeichnung für alle Spiele.
// Jede Form ist eine eigene Kurve, gezeichnet in Lagen: Schwanz – Rucksack – Beine – Arme – Rumpf – Helm – Ohren – Kopf – Augen – Nase/Mund.
// Umrisse stehen nur für die rechte Hälfte da und werden gespiegelt. Maß im Kopf: 1 ≈ halbe Kopfbreite, Mitte 0/0, y nach unten.
import { clamp, lerp } from "./spielbau.js";

/** Felle: Grund, dunkel (Zeichnung), Linie (Umriss), hell (Schnauze), Farbe am Anzug. FELLE[0] = DIE Weltraumkatze, die anderen sind ihre Freunde. */
export const FELLE = [
  { name: "Rot", fell: "#f2a055", dunkel: "#cf6a2a", linie: "#8a3f1c", hell: "#fff1dc", akzent: "#00c9ba", streifen: true },
  { name: "Grau", fell: "#a3aeca", dunkel: "#6c7899", linie: "#465072", hell: "#f3f6ff", akzent: "#ff7fa8", streifen: true },
  { name: "Creme", fell: "#fbeedb", dunkel: "#e3c49c", linie: "#a88358", hell: "#ffffff", akzent: "#ff9f43" },
  { name: "Schwarz", fell: "#3a3b5c", dunkel: "#24253f", linie: "#15162b", hell: "#6d6f97", akzent: "#8b7bff", nacht: true },
];

const OHR = [["M", .17, -.5], ["C", .24, -.82, .45, -1.05, .73, -1.13], ["Q", .88, -1.17, .945, -1.03], ["C", 1.05, -.8, 1.09, -.5, 1.03, -.14]];
const MUSCHEL = [["M", .43, -.58], ["C", .48, -.77, .61, -.91, .79, -.97], ["C", .91, -.8, .96, -.58, .91, -.34]];
const KOPF = [["M", 0, -.69], ["C", .34, -.69, .66, -.62, .88, -.41], ["C", 1.08, -.21, 1.17, .03, 1.17, .23], ["C", 1.17, .36, 1.11, .46, 1.0, .56], ["C", .77, .77, .42, .905, 0, .905]];
const HELM = [["M", 0, -1.3], ["C", .72, -1.3, 1.3, -.76, 1.3, -.16], ["C", 1.3, .46, .78, .98, 0, .98]];
const WEISS = "#f4f6ff", KANTE = "#6f7bb0", PI = Math.PI;

// ── Werkzeug ──
function halb(form) { const p = new Path2D(); for (const [k, ...q] of form) { if (k === "M") p.moveTo(...q); else if (k === "C") p.bezierCurveTo(...q); else p.quadraticCurveTo(...q); } p.closePath(); return p; }
function ganz(form) {   // rechte Hälfte + gespiegelt zurück = geschlossener Umriss
  const p = new Path2D(), pkt = []; let c = null; for (const [k, ...q] of form) { if (k === "M") { c = q; p.moveTo(...q); continue; } p.bezierCurveTo(...q); pkt.push([c, q]); c = q.slice(-2); }
  for (const [von, q] of pkt.reverse()) p.bezierCurveTo(-q[2], q[3], -q[0], q[1], -von[0], von[1]); p.closePath(); return p;
}
let formen = null; const pfade = () => formen ||= { ohr: halb(OHR), muschel: halb(MUSCHEL), kopf: ganz(KOPF), helm: ganz(HELM) };   // erst beim Zeichnen: Path2D gibt es nur im Browser
/** spitz zulaufender Strich (Fellstreifen, Schnurrhaar) von (x0,y0) breit nach (x1,y1) spitz */
function keil(g, x0, y0, x1, y1, b, bauch = 0) { const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, mx = (x0 + x1) / 2 + nx * bauch, my = (y0 + y1) / 2 + ny * bauch; g.beginPath(); g.moveTo(x0 + nx * b, y0 + ny * b); g.quadraticCurveTo(mx + nx * b, my + ny * b, x1, y1); g.quadraticCurveTo(mx - nx * b, my - ny * b, x0 - nx * b, y0 - ny * b); g.quadraticCurveTo(x0 - dx * .08, y0 - dy * .08, x0 + nx * b, y0 + ny * b); g.fill(); }
const verlauf = (g, y0, y1, ...f) => { const v = g.createLinearGradient(0, y0, 0, y1); f.forEach((c, i) => v.addColorStop(i / (f.length - 1), c)); return v; };
const deck = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${n >> 8 & 255},${n & 255},${a})`; };

// ── Kopf ──
function auge(g, f, o, m) {
  const w = .13, h = .17, so = o.sorge || 0, dunkel = f.nacht ? "#0f1020" : "#3b2430", bl = o.blick || [0, 0]; g.save(); g.translate(m * .46 + bl[0] * .045, .16 + bl[1] * .04); g.scale(m, 1); g.lineCap = "round";
  if (o.freut || o.blinzelt) { g.strokeStyle = f.nacht ? "#fff08a" : dunkel; g.lineWidth = .075; g.beginPath(); if (o.freut) { g.moveTo(-.17, h * .28); g.quadraticCurveTo(0, -.21, .18, h * .2); } else { g.moveTo(-.17, 0); g.quadraticCurveTo(0, .16, .18, -.01); } g.stroke(); g.restore(); return; }
  const v = 1 + so * .25; g.fillStyle = f.nacht ? "#fff3c4" : dunkel; g.beginPath(); g.ellipse(0, 0, w * v, h * v, 0, 0, 7); g.fill(); if (f.nacht) { g.fillStyle = dunkel; g.beginPath(); g.ellipse(.01, .01, w * .62, h * .72, 0, 0, 7); g.fill(); }
  g.fillStyle = "#fff"; g.beginPath(); g.ellipse(-w * .3 * m, -h * .36, w * .36, h * .3, 0, 0, 7); g.fill(); g.beginPath(); g.arc(w * .3 * m, h * .4, w * .17, 0, 7); g.fill(); g.restore();
}
function kopf(g, f, o) {
  const P = pfade(), t = o.t || 0, so = o.sorge || 0, n = .3; g.save(); g.lineJoin = g.lineCap = "round";
  const zuck = Math.max(0, Math.sin(t * 1.3)) ** 24 * .16, ohr = (m, male) => { g.save(); g.scale(m, 1); g.translate(.62, -.5); g.rotate(so * .42 + (m > 0 ? zuck : 0)); g.scale(1, 1 - so * .16); g.translate(-.62, .5); male(); g.restore(); };   // bei Angst zur Seite gelegt
  // Umriss zuerst rundum, dann die Flächen darüber: so gibt es keine Linie zwischen Ohr und Kopf
  g.strokeStyle = f.linie; g.lineWidth = .085; for (const m of [-1, 1]) ohr(m, () => g.stroke(P.ohr)); g.stroke(P.kopf);
  for (const m of [-1, 1]) ohr(m, () => { g.fillStyle = verlauf(g, -1.4, -.4, f.dunkel, f.fell, f.fell); g.fill(P.ohr); g.fillStyle = verlauf(g, -1.3, -.4, "#e88a9c", "#ffc4cb"); g.fill(P.muschel); });
  g.fillStyle = f.fell; g.fill(P.kopf); g.save(); g.clip(P.kopf);
  if (f.streifen) { g.fillStyle = f.dunkel; keil(g, 0, -.7, 0, -.264, .075); for (const m of [-1, 1]) { keil(g, m * .22, -.72, m * .15, -.324, .065, m * .03); for (const [y, l] of [[.14, .22], [.36, .24]]) keil(g, m * 1.3, y, m * (1.02 - l), y + .06, .05, m * .03); } }
  g.fillStyle = f.hell; g.beginPath(); g.moveTo(0, n - .08); g.bezierCurveTo(.3, n - .12, .5, n + .12, .46, n + .34); g.bezierCurveTo(.4, .9, -.4, .9, -.46, n + .34); g.bezierCurveTo(-.5, n + .12, -.3, n - .12, 0, n - .08); g.fill();   // Schnauze
  g.fillStyle = verlauf(g, .35, 1, deck(f.dunkel, 0), deck(f.dunkel, .3)); g.fillRect(-1.5, .3, 3, .8); const li = g.createRadialGradient(-.3, -.6, .05, -.3, -.5, .9); li.addColorStop(0, "rgba(255,255,255,.34)"); li.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = li; g.fillRect(-1.5, -1.2, 3, 2);
  for (const m of [-1, 1]) { const x = m * .76, y = .38, r = g.createRadialGradient(x, y, 0, x, y, .2); r.addColorStop(0, "rgba(255,110,130,.6)"); r.addColorStop(1, "rgba(255,110,130,0)"); g.fillStyle = r; g.beginPath(); g.ellipse(x, y, .2, .14, 0, 0, 7); g.fill(); }   // Bäckchen
  g.restore(); for (const m of [-1, 1]) auge(g, f, o, m);
  // Nase: kleines weiches Dreieck; Mund dicht darunter
  g.fillStyle = "#ef7f93"; g.beginPath(); g.moveTo(0, n + .085); g.bezierCurveTo(-.03, n + .07, -.1, n + .01, -.095, n - .03); g.bezierCurveTo(-.09, n - .06, -.04, n - .055, 0, n - .05); g.bezierCurveTo(.04, n - .055, .09, n - .06, .095, n - .03); g.bezierCurveTo(.1, n + .01, .03, n + .07, 0, n + .085); g.fill(); g.fillStyle = "rgba(255,255,255,.6)"; g.beginPath(); g.ellipse(-.03, n - .022, .028, .013, -.1, 0, 7); g.fill();
  const b = .12, y = n + .15; g.strokeStyle = f.nacht ? "#0d0e1c" : "#5a3340"; g.lineWidth = .042;
  if (so > .7) { g.fillStyle = "#8f3a4c"; g.beginPath(); g.ellipse(0, y + .07, .07, .085, 0, 0, 7); g.fill(); g.stroke(); }
  else if (so > .35) { g.beginPath(); g.moveTo(-b * .8, y + .05); g.quadraticCurveTo(-b * .4, y - .03, 0, y + .03); g.quadraticCurveTo(b * .4, y + .09, b * .8, y + .02); g.stroke(); }
  else {
    if (o.freut) { g.fillStyle = "#a8394f"; g.beginPath(); g.moveTo(-b * .72, y + .035); g.quadraticCurveTo(0, y + .07, b * .72, y + .035); g.quadraticCurveTo(b * .55, y + .27, 0, y + .27); g.quadraticCurveTo(-b * .55, y + .27, -b * .72, y + .035); g.fill(); g.fillStyle = "#ff9fb0"; g.beginPath(); g.ellipse(0, y + .22, b * .36, .055, 0, 0, 7); g.fill(); }
    g.beginPath(); g.moveTo(0, n + .08); g.lineTo(0, y); g.moveTo(-b, y - .02); g.quadraticCurveTo(-b * .62, y + .1, 0, y); g.quadraticCurveTo(b * .62, y + .1, b, y - .02); g.stroke();
  }
  g.fillStyle = f.nacht ? "rgba(235,238,255,.8)" : deck(f.linie, .5); for (const m of [-1, 1]) for (const [y0, y1] of [[.34, .3], [.46, .48]]) keil(g, m * .84, y0, m * 1.3, y1, .014);   // Schnurrhaare
  g.restore();
}
/** nur der Kopf (Mitte 0/0), z. B. hinter einem Fenster mit Radius r / 0,84. o: { t, sorge 0..1, freut, blinzelt, blick } */
export function kopfMalen(g, r, f, o = {}) { g.save(); g.scale(r * .9, r * .9); kopf(g, f, o); g.restore(); }

// ── ganze Katze ──
function pfote(g, x, y, r, w, f) { g.save(); g.translate(x, y); g.rotate(w); g.strokeStyle = KANTE; g.lineWidth = r * .16; g.fillStyle = f.akzent; g.beginPath(); g.moveTo(-r * .82, -r * .5); g.bezierCurveTo(-r * 1.2, r * .1, -r * 1.1, r * .86, -r * .5, r * .84); g.quadraticCurveTo(-r * .25, r * 1.04, 0, r * .9); g.quadraticCurveTo(r * .25, r * 1.04, r * .5, r * .84); g.bezierCurveTo(r * 1.1, r * .86, r * 1.2, r * .1, r * .82, -r * .5); g.closePath(); g.stroke(); g.fill(); g.strokeStyle = "rgba(20,24,70,.4)"; g.lineWidth = r * .13; g.beginPath(); for (const m of [-1, 1]) { g.moveTo(m * r * .3, r * .46); g.lineTo(m * r * .26, r * .84); } g.stroke(); g.fillStyle = "rgba(255,255,255,.3)"; g.beginPath(); g.ellipse(-r * .4, -r * .02, r * .24, r * .34, .4, 0, 7); g.fill(); g.restore(); }
const RUMPF = g => verlauf(g, .8, 2.3, "#ffffff", "#e3e8fb", "#b9c3e8"), ARM = .33;
const strich = (g, p, farbe, b) => { g.lineCap = "round"; g.strokeStyle = farbe; g.lineWidth = b; g.beginPath(); g.moveTo(p[0], p[1]); g.quadraticCurveTo(p[2], p[3], p[4], p[5]); g.stroke(); };
/** Arm über dem Rumpf in dessen Farbe (der Umriss liegt schon darunter), dazu bei hängendem Arm eine Falte an der Innenseite */
function arm(g, p, f, winkel, falte) {
  strich(g, p, RUMPF(g), ARM);
  if (falte) { const L = [], m = Math.sign(p[0]); for (let i = 0; i <= 12; i++) { const u = lerp(.3, 1, i / 12), v = 1 - u, x = v * v * p[0] + 2 * v * u * p[2] + u * u * p[4], y = v * v * p[1] + 2 * v * u * p[3] + u * u * p[5], dx = 2 * v * (p[2] - p[0]) + 2 * u * (p[4] - p[2]), dy = 2 * v * (p[3] - p[1]) + 2 * u * (p[5] - p[3]), l = Math.hypot(dx, dy) || 1, d = ARM / 2 + .012; L.push([x - dy / l * d * m, y + dx / l * d * m, .004 + .034 * Math.min(1, i / 6)]); }
    g.fillStyle = KANTE; g.beginPath(); L.forEach((q, i) => i ? g.lineTo(q[0] - q[2] * m * .5, q[1] + q[2] * .5) : g.moveTo(q[0], q[1])); [...L].reverse().forEach(q => g.lineTo(q[0] + q[2] * m * .5, q[1] - q[2] * .5)); g.closePath(); g.fill(); }
  pfote(g, p[4], p[5], .2, winkel, f);
}
function schwanz(g, f, t, so) {   // geschwungen, in der Mitte buschig, Spitze rund
  const n = 44, L = [], sw = Math.sin(t * 1.9) * .14, bu = .19 * (1 + so * .5), P = [[.36, 2.0], [1.15, 2.5], [1.75 + sw, 1.7], [1.25 + sw * 1.6, .95 + Math.cos(t * 1.9) * .06]];
  const bei = u => { const v = 1 - u; return [0, 1].map(i => v ** 3 * P[0][i] + 3 * v * v * u * P[1][i] + 3 * v * u * u * P[2][i] + u ** 3 * P[3][i]); }, dick = u => bu * (.62 + .55 * Math.sin(Math.min(1, u * 1.08) * PI * .78));
  for (let i = 0; i <= n; i++) { const u = i / n, a = bei(u), b = bei(Math.min(1, u + .01)), c = bei(Math.max(0, u - .01)), dx = b[0] - c[0], dy = b[1] - c[1], l = Math.hypot(dx, dy) || 1, d = dick(u); L.push([a[0] - dy / l * d, a[1] + dx / l * d, a[0] + dy / l * d, a[1] - dx / l * d]); }
  const R = [...L.map(p => [p[0], p[1]]), ...[...L].reverse().map(p => [p[2], p[3]])]; g.beginPath(); R.forEach((p, i) => { const q = R[(i + 1) % R.length], mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2; if (!i) g.moveTo(mx, my); else g.quadraticCurveTo(p[0], p[1], mx, my); }); g.closePath(); const e = bei(1), d = dick(1); g.moveTo(e[0] + d, e[1]); g.arc(e[0], e[1], d, 0, 2 * PI, true);
  g.strokeStyle = f.linie; g.lineWidth = .085; g.lineJoin = "round"; g.stroke(); g.fillStyle = f.fell; g.fill(); g.save(); g.clip();
  if (f.streifen) { g.strokeStyle = f.dunkel; g.lineWidth = .1; for (const u of [.36, .52, .68]) { const a = bei(u), b = bei(u + .02), w = Math.atan2(b[1] - a[1], b[0] - a[0]) + PI / 2; g.beginPath(); g.moveTo(a[0] - Math.cos(w) * .4, a[1] - Math.sin(w) * .4); g.lineTo(a[0] + Math.cos(w) * .4, a[1] + Math.sin(w) * .4); g.stroke(); } }
  const s = bei(.97); g.fillStyle = f.streifen ? f.dunkel : f.hell; g.beginPath(); g.arc(s[0], s[1], .27, 0, 7); g.fill(); g.restore();
}
// Maße: Füße bei 2,9 r, Helm oben bei etwa −0,95 r. Der kleine Körper (KX, KY) hängt am Kragen; HOCH = Helmmitte über den Füßen.
const GROSS = 1.12, KX = .718, KY = .7, HOCH = 2.9 / GROSS - .06 - (.92 + 1.7 * KY);
const HALT = { seite: [-.6, 1.14, -1.2, 1.5, -1.78, 1.22], oben: [-.6, 1.2, -1.95, 1.5, -2.06, -.3] };
/** Hand am Seil, in Vielfachen von r (Ursprung wie bei katzeMalen) */
export const handOrt = oben => { const p = HALT[oben ? "oben" : "seite"]; return [p[4] * KX * GROSS, (HOCH + .92 + (p[5] - .92) * KY) * GROSS]; };
/** Katze im Raumanzug; r = Maß, Füße bei y = 2,9 r. o: { t, sorge, freut, blinzelt, blick, haelt: true (Seil seitlich) | "oben", winkt, frei (beide Arme rudern), geht (Schrittphase), schweif (1 rechts … -1 links) } */
export function katzeMalen(g, r, f, o) {
  const t = o.t || 0, so = clamp(o.sorge || 0); g.save(); g.scale(r * GROSS, r * GROSS); g.translate(0, HOCH); g.lineJoin = g.lineCap = "round";
  g.save(); g.translate(0, .92); g.scale(KX, KY); g.translate(0, -.92); g.save(); g.scale(o.schweif ?? 1, 1); schwanz(g, f, t, so); g.restore();
  g.strokeStyle = KANTE; g.lineWidth = .08; g.fillStyle = "#8894c6"; g.beginPath(); g.moveTo(-.86, 1.15); g.bezierCurveTo(-1.02, 1.5, -.98, 1.95, -.8, 2.08); g.lineTo(.8, 2.08); g.bezierCurveTo(.98, 1.95, 1.02, 1.5, .86, 1.15); g.bezierCurveTo(.5, .8, -.5, .8, -.86, 1.15); g.stroke(); g.fill();   // Rucksack
  const zap = so * Math.sin(t * 9) * .05; for (const m of [-1, 1]) { const ge = o.geht, sx = ge == null ? 0 : Math.sin(ge + (m > 0 ? PI : 0)) * .42, sy = ge == null ? 0 : Math.max(0, Math.cos(ge + (m > 0 ? PI : 0))) * .3, p = [m * .3, 2.0, m * .36 + sx * .4, 2.2 - sy * .5, m * (.37 + zap) + sx, 2.36 - sy]; strich(g, p, KANTE, .495); strich(g, p, WEISS, .42); pfote(g, p[4], p[5], .23, -m * .08, f); }
  // Arme: hängen locker, winken oder halten das Seil (677: kurz; nur wer etwas hält, streckt sie)
  const wi = Math.sin(t * 9) * .13, sch = Math.sin(t * 1.4) * .02, hoch = m => [m * .6, 1.18, m * 1.0, 1.36, m * (1.3 + wi), 1.16], ga = o.geht == null ? 0 : Math.sin(o.geht) * .3, hin = m => [m * .6, 1.14, m * .98, 1.34, m * (1.0 - sch) + ga, 1.44 - so * .5 - Math.abs(ga) * .3];
  const li = o.haelt ? HALT[o.haelt === "oben" ? "oben" : "seite"] : o.frei ? hoch(-1) : hin(-1), re = o.winkt || o.frei ? hoch(1) : hin(1); strich(g, li, KANTE, ARM + .075); strich(g, re, KANTE, ARM + .075);
  g.fillStyle = RUMPF(g); g.strokeStyle = KANTE; g.lineWidth = .075; g.beginPath(); g.moveTo(-.46, .84); g.bezierCurveTo(-.86, 1.12, -.94, 1.72, -.68, 2.06); g.bezierCurveTo(-.4, 2.32, .4, 2.32, .68, 2.06); g.bezierCurveTo(.94, 1.72, .86, 1.12, .46, .84); g.closePath(); g.stroke(); g.fill();   // Rumpf
  g.strokeStyle = f.akzent; g.lineWidth = .11; g.beginPath(); g.moveTo(-.78, 1.78); g.quadraticCurveTo(0, 2.1, .78, 1.78); g.stroke();
  g.fillStyle = "#2f3a78"; g.beginPath(); g.arc(0, 1.4, .235, 0, 7); g.fill(); g.fillStyle = "#ffd76a"; g.beginPath(); g.moveTo(0, 1.37); g.bezierCurveTo(.09, 1.37, .15, 1.47, .1, 1.52); g.bezierCurveTo(.06, 1.555, .03, 1.53, 0, 1.53); g.bezierCurveTo(-.03, 1.53, -.06, 1.555, -.1, 1.52); g.bezierCurveTo(-.15, 1.47, -.09, 1.37, 0, 1.37); g.fill(); for (const [x, y] of [[-.125, 1.37], [-.045, 1.29], [.045, 1.29], [.125, 1.37]]) { g.beginPath(); g.ellipse(x, y, .032, .042, x * 2, 0, 7); g.fill(); }   // Abzeichen: Pfote
  arm(g, li, f, o.haelt === "oben" ? PI : o.haelt ? 1.95 : o.frei ? PI - .1 : .3, !o.haelt && !o.frei); arm(g, re, f, o.winkt || o.frei ? PI + .1 + wi : -.3, !o.winkt && !o.frei);
  g.fillStyle = f.akzent; g.strokeStyle = KANTE; g.lineWidth = .06; g.beginPath(); g.ellipse(0, .9, .62, .17, 0, 0, 7); g.stroke(); g.fill(); g.restore();   // Kragen
  // Helm: Rückwand – Kopf – Spiegelung; er wiegt sich leicht
  const H = pfade().helm; g.translate(0, Math.sin(t * 2) * .018 - .04); g.rotate(Math.sin(t * .9) * .025);
  g.strokeStyle = KANTE; g.lineWidth = .17; g.stroke(H); g.strokeStyle = "#f7f9ff"; g.lineWidth = .11; g.stroke(H); const v = g.createRadialGradient(0, .1, .3, 0, -.2, 1.6); v.addColorStop(0, "#3b4ea8"); v.addColorStop(1, "#1a2160"); g.fillStyle = v; g.fill(H);
  g.save(); g.clip(H); g.save(); g.translate(0, .11); g.scale(.86, .86); kopf(g, f, o); g.restore(); g.fillStyle = "rgba(200,225,255,.16)"; g.beginPath(); g.moveTo(-1.4, .1); g.bezierCurveTo(-1.0, -.7, -.5, -1.15, .1, -1.3); g.lineTo(-1.4, -1.8); g.fill(); g.restore();
  g.strokeStyle = "rgba(255,255,255,.9)"; g.lineWidth = .075; g.beginPath(); g.moveTo(-1.13, .1); g.quadraticCurveTo(-1.2, -.18, -1.1, -.46); g.stroke(); g.beginPath(); g.moveTo(-1.05, -.64); g.lineTo(-1.04, -.67); g.stroke(); g.strokeStyle = "rgba(255,255,255,.35)"; g.beginPath(); g.moveTo(1.13, .28); g.quadraticCurveTo(1.04, .56, .8, .7); g.stroke();
  g.restore();
}
