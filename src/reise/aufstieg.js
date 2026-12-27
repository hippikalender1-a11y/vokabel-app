// 683 Der Weg nach oben im Katzensprung: alles hinter den Schollen liegt an einer festen Stelle der Welt und zieht vorbei, wenn die Kamera der Katze folgt – je näher, desto
// schneller. hoch = wie weit es schon hinaufging (in Bildhöhen des Spielfelds). Unten Nebelmeer mit Felsnadeln, dann Wolken und schwebende Inseln, oben Planeten und Sterne.
import { KOPF_Y, blatt, clamp, hsl, lerp, licht, textFeld } from "./spielbau.js";
import { kugel } from "./spielrahmen.js";
import { nach, weg, zufall } from "./strombild.js";

/** so hoch geht es mit zwölf Sprüngen ungefähr */
export const GIPFEL = 6;
/** Bildhöhe von etwas, das in der Welt auf Höhe `ort` liegt: tiefe 1 = zieht mit den Schollen, 0 = bleibt stehen */
export const lage = (m, hoch, ort, tiefe) => m.H * .42 + (hoch - ort) * m.spanne * tiefe;
/** Stern, der oben wieder hereinkommt, sobald er unten hinausgezogen ist */
export const umlauf = (y, weg, H) => ((y * H + weg) % H + H) % H;
const farbe = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), misch = (a, b, u) => { const A = farbe(a), B = farbe(b); return `rgb(${A.map((x, i) => Math.round(lerp(x, B[i], u))).join(",")})`; };

/** Bild einer Scholle, Ursprung = Mitte der Oberseite: helle Trittfläche, kantige Vorderseite mit Platz für das Wort, nach unten spitz zulaufend */
export function schollenBild(b, k, h, saat, d = 2) {
  const c = blatt(), bw = Math.ceil(b * 1.12), bh = Math.ceil(104 * k); c.width = bw * d; c.height = bh * d; c.mx = bw / 2; c.my = 14 * k; c.b = bw; c.h = bh; const g = c.getContext("2d"); g.scale(d, d); g.translate(c.mx, c.my); g.lineJoin = "round";
  const z = i => zufall(saat * 17.3 + i) - .5, n = 7, O = Array.from({ length: n + 1 }, (_, i) => { const w = Math.PI - i / n * Math.PI; return [Math.cos(w) * b / 2 * (1 + z(i) * .05), Math.sin(w) * 9 * k + z(i + 20) * 3 * k]; }), B = O.map(([x], i) => [x * (.95 + z(i + 40) * .06), (38 + 6 * Math.sin(i / n * Math.PI) + z(i + 60) * 5) * k]), F = O.map(([x], i) => [x * (.52 + z(i + 80) * .2) + z(i + 100) * 10, (i % 2 ? 84 : 62) * k + z(i + 120) * 10 * k]);
  const flaeche = (P, s, l) => { g.fillStyle = g.strokeStyle = hsl(h, s, l); g.lineWidth = .8; weg(g, P); g.fill(); g.stroke(); };
  for (let i = 0; i < n; i++) { const li = 1 - (i + .5) / n, u = z(i + 140) * 7; flaeche([B[i], B[i + 1], F[i + 1], F[i]], 44, 15 + li * 17 + u * .6); }
  for (let i = 0; i < n; i++) { const li = 1 - (i + .5) / n, u = z(i + 160) * 6; flaeche([O[i], O[i + 1], B[i + 1], B[i]], 42, 29 + li * 24 + u); }
  const oben = [...O]; for (let i = 1; i < n; i++) { const w = i / n * Math.PI; oben.push([Math.cos(w) * b / 2 * .97, -Math.sin(w) * 10 * k + z(i + 180) * 3 * k]); } const v = g.createLinearGradient(-b / 2, -8 * k, b / 2, 8 * k); v.addColorStop(0, hsl(h + 14, 78, 88)); v.addColorStop(.55, hsl(h + 6, 58, 72)); v.addColorStop(1, hsl(h, 48, 56)); g.fillStyle = v; weg(g, oben); g.fill();
  g.save(); weg(g, oben); g.clip(); for (let i = 0; i < 5; i++) { g.fillStyle = hsl(h - 4, 45, 48, .3); g.beginPath(); g.ellipse(z(i + 200) * b * .8, z(i + 210) * 12 * k, (6 + 9 * zufall(saat + i)) * k, (2 + 2 * zufall(saat + i * 3)) * k, 0, 0, 7); g.fill(); } g.restore();
  return c;
}

/** 684 Tafel für das gesuchte Wort: aus demselben Fels wie die Schollen, kantig geschliffen, innen dunkles Glas, an den Enden wachsen Kristalle. Ursprung = Mitte */
function tafelBild(b, h, ton, saat) {
  const c = blatt(), d = 2, rx = 16, ob = 26, un = 22; c.b = b + 2 * rx; c.h = h + ob + un; c.mx = b / 2 + rx; c.my = h / 2 + ob; c.width = Math.ceil(c.b * d); c.height = Math.ceil(c.h * d); const g = c.getContext("2d"); g.scale(d, d); g.translate(c.mx, c.my); g.lineJoin = "round";
  const z = i => zufall(saat * 13.7 + i) - .5, n = 9, A = [], I = []; for (let i = 0; i <= n; i++) { const u = i / n * 2 - 1; A.push([u * b * .47, -h / 2 + z(i) * 4]); I.push([u * b * .455, -h / 2 + 8]); } A.push([b / 2 + 3, z(30) * 8]); I.push([b / 2 - 8, 0]); for (let i = 0; i <= n; i++) { const u = 1 - i / n * 2; A.push([u * b * .46, h / 2 + (i % 2 ? 4 + 11 * zufall(saat + i) : 0)]); I.push([u * b * .455, h / 2 - 7]); } A.push([-b / 2 - 3, z(31) * 8]); I.push([-b / 2 + 8, 0]);
  const kristall = (x, y, w, l, br) => { g.save(); g.translate(x, y); g.rotate(w); g.fillStyle = hsl(ton + 45, 95, 84); weg(g, [[0, -l], [-br, -l * .66], [-br * .7, 4], [0, 4]]); g.fill(); g.fillStyle = hsl(ton + 32, 85, 64); weg(g, [[0, -l], [br, -l * .66], [br * .7, 4], [0, 4]]); g.fill(); g.restore(); };
  for (const s of [-1, 1]) { licht(g, s * b * .43, -h / 2 - 4, 26, "255,255,255", .3); for (const [x, w, l, br] of [[.462, .5, 17, 4], [.385, -.25, 14, 3.6], [.425, .12, 23, 5]]) kristall(s * b * x, -h / 2 + 3, s * w, l + 3 * z(s * 5 + 60), br); }
  for (let i = 0; i < A.length; i++) { const j = (i + 1) % A.length, my = (A[i][1] + A[j][1]) / 2 / h, mx = (A[i][0] + A[j][0]) / b; g.fillStyle = g.strokeStyle = hsl(ton + 8 - my * 10, 50 - my * 8, 46 - my * 44 - mx * 7 + z(i + 40) * 9); g.lineWidth = .8; weg(g, [A[i], A[j], I[j], I[i]]); g.fill(); g.stroke(); }
  g.fillStyle = nach(g, 0, -h / 2, 0, h / 2, [0, hsl(ton, 58, 15)], [1, hsl(ton + 10, 55, 27)]); weg(g, I); g.fill(); g.save(); weg(g, I); g.clip(); g.fillStyle = "rgba(255,255,255,.06)"; weg(g, [[-b * .5, -h], [-b * .12, -h], [-b * .24, h], [-b * .5, h]]); g.fill(); weg(g, [[-b * .07, -h], [-b * .03, -h], [-b * .15, h], [-b * .19, h]]); g.fill(); g.restore(); c.innen = I; return c;
}
/** Wolke b breit: weiche Ballen, oben hell, unten ausgeblendet */
function wolke(b, oben, unten, saat) {
  const c = blatt(), h = b * .42, d = 1.5; c.width = Math.ceil(b * d); c.height = Math.ceil(h * d); c.b = b; c.h = h; const g = c.getContext("2d"); g.scale(d, d); g.fillStyle = nach(g, 0, h * .05, 0, h * .8, [0, oben], [1, unten]); g.beginPath();
  for (let i = 0; i < 9; i++) { const u = (i + .5) / 9, r = h * (.13 + .27 * Math.sin(u * Math.PI) * (.55 + .45 * zufall(saat + i))), x = b * (.1 + .8 * u), y = h * .66 - r * .35; g.moveTo(x + r, y); g.arc(x, y, r, 0, 7); } g.fill(); g.globalCompositeOperation = "destination-out"; g.fillStyle = nach(g, 0, h * .35, 0, h * .9, [0, "rgba(0,0,0,0)"], [1, "rgba(0,0,0,1)"]); g.fillRect(0, 0, b, h); return c;
}
/** kleine schwebende Insel aus demselben Fels wie die Schollen; art 0 Kristalle, 1 Tannen, 2 Häuschen mit Licht */
function insel(b, h, saat, art) {
  const k = b / 150, s = schollenBild(b, k, h, saat), c = blatt(), ob = 62 * k, d = 2; c.width = s.width; c.height = Math.ceil((s.h + ob) * d); c.b = s.b; c.h = s.h + ob; const g = c.getContext("2d"); g.scale(d, d); g.drawImage(s, 0, ob, s.b, s.h); s.width = 0; g.translate(s.b / 2, ob + 13 * k); g.scale(k, k);
  for (let i = 0; i < 5; i++) { const x = (i - 2) * 24 + (zufall(saat + i) - .5) * 14, w = .7 + .6 * zufall(saat + i + 9);
    if (art === 0) { const o = 44 * w; g.fillStyle = hsl(h + 50, 90, 78); weg(g, [[x, -o], [x - 8 * w, -o * .6], [x - 5 * w, 2], [x, 2]]); g.fill(); g.fillStyle = hsl(h + 40, 80, 60); weg(g, [[x, -o], [x + 8 * w, -o * .6], [x + 5 * w, 2], [x, 2]]); g.fill(); }
    else if (art === 1 || i % 2) for (const q of [0, 1, 2]) { g.fillStyle = hsl(168, 52, 36 - q * 4); weg(g, [[x, -(46 - q * 13) * w], [x + (8 + q * 3) * w, -(22 - q * 11) * w], [x - (8 + q * 3) * w, -(22 - q * 11) * w]]); g.fill(); }
    else { g.fillStyle = "#ffe3bd"; g.fillRect(x - 9, -20, 18, 22); g.fillStyle = "#d8506e"; weg(g, [[x - 13, -19], [x, -33], [x + 13, -19]]); g.fill(); licht(g, x, -9, 18, "255,190,90", .8); g.fillStyle = "#ffb43c"; g.fillRect(x - 3.5, -13, 7, 8); } }
  return c;
}

/** Tempo, ab dem Sterne Streifen ziehen: schneller als jeder Sprung (höchstens rund 1,2) */
export const eile = v => Math.max(0, Math.abs(v) - 1.3);
/** Kamerafahrt 0..1: fährt sanft an und läuft sanft aus */
export const fahrt = u => { const x = clamp(u); return x * x * x * (x * (6 * x - 15) + 10); };
/** Hintergrund einer Runde. S = Stimmung (sprung.js), nr = welche; male(g, m, hoch, v, t): v = Tempo der Kamera nach oben */
export function machAufstieg(S, nr) {
  const saat = Math.random() * 90, FERN = Array.from({ length: 120 }, () => [Math.random(), Math.random(), .5 + Math.random() ** 3 * 1.3, Math.random() * 6.3]), NAH = Array.from({ length: 34 }, () => [Math.random(), Math.random(), 1 + Math.random() * 1.1, Math.random() * 6.3]), STAUB = Array.from({ length: 26 }, () => [Math.random(), Math.random(), .8 + Math.random() * 1.5, Math.random() * 6.3]), seite = nr % 2 ? -1 : 1, X = x => .5 + (x - .5) * seite;
  // [quer 0..1, Höhe in der Welt, Tiefe, Halbmesser, Farbton, Ring]
  const PLANETEN = [[.88, .5, .16, .1, S.ton[0] + 20, 0], [.1, 2.6, .2, .075, S.ton[1] + 30, 1], [.8, 3.9, .24, .14, S.ton[2] + 14, 0], [.24, 5, .28, .055, 44, 0], [.7, 6.6, .3, .24, S.ton[0] + 40, 1]], INSELN = Array.from({ length: 11 }, (_, i) => ({ x: X([.07, .93, .3, .85, .12, .64, .95, .06, .74, .28, .9][i]), ort: .75 + i * .62, tiefe: [.52, .66, .4][i % 3], b: [92, 122, 62][i % 3], art: (nr + (i % 4 === 3)) % 3, i })), WOLKEN = Array.from({ length: 10 }, (_, i) => ({ x: X([.15, .85, .4, .95, .05, .6, .2, .8, .45, .9][i]), ort: .55 + i * .42 + (i > 5 ? .5 : 0), tiefe: [.8, .58, .72][i % 3], b: [.95, .7, .8][i % 3], i }));
  let bilder = new Map(); const hol = (key, f) => { if (!bilder.has(key)) bilder.set(key, f()); return bilder.get(key); };
  const bildVon = (q, m) => q.art != null ? hol(`i${q.i}/${Math.round(m.k * 20)}`, () => insel(q.b * m.k, S.ton[q.i % 4], q.i + 31, q.art)) : hol(`w${q.i}/${Math.round(m.bb)}`, () => wolke(q.b * m.bb, S.see[2], S.see[0], q.i + saat)), DING = [...INSELN, ...WOLKEN].sort((a, b) => a.tiefe - b.tiefe); let vor = 0;
  const sterne = (g, m, L, weg, v, t, hell) => { g.fillStyle = "#fff"; for (const [x, y, r, ph] of L) { const Y = umlauf(y, weg, m.H + 40) - 20; g.globalAlpha = hell * (.45 + .4 * Math.sin(t * 1.6 + ph)); g.beginPath(); if (v > 6) g.roundRect(x * m.W - r * .7, Y - v / 2, r * 1.4, v + r * 1.4, r * .7); else g.arc(x * m.W, Y, r, 0, 7); g.fill(); } g.globalAlpha = 1; };
  return {
    raeume() { for (const c of bilder.values()) c.width = 0; bilder = new Map(); },
    hinten(g, m, hoch, v, t) {
      const { W, H, bb, spanne } = m, u = clamp(hoch / GIPFEL), px = hoch * spanne, zug = eile(v) * spanne * .045; g.fillStyle = nach(g, 0, 0, 0, H, [0, misch(S.himmel[0], S.oben[0], u)], [.55, misch(S.himmel[1], S.oben[1], u)], [1, misch(S.himmel[2], S.oben[2], u)]); g.fillRect(0, 0, W, H);
      sterne(g, m, FERN, px * .07, zug * .07, t, .5 + .4 * u); [.2, 2.2, 4.2, 6.2].forEach((ort, i) => licht(g, W * X(i % 2 ? .1 : .88), lage(m, hoch, ort, .22), bb * .8, S.schein[i % 2], .3)); sterne(g, m, NAH, px * .2, zug * .2, t, .7 + .3 * u);
      for (const [x, ort, tiefe, r0, h, ring] of PLANETEN) { const y = lage(m, hoch, ort, tiefe), r = r0 * bb; if (y < -r * 2.2 || y > H + r * 2.2) continue; g.save(); g.translate(W / 2 + (X(x) - .5) * Math.max(bb, W * .8), y); licht(g, 0, 0, r * 2, S.schein[0], .3); if (ring) { g.save(); g.rotate(-.35 * seite); g.strokeStyle = nach(g, -r * 1.7, 0, r * 1.7, 0, [0, hsl(h + 30, 90, 84, .9)], [1, hsl(h, 70, 60, .25)]); g.lineWidth = r * .2; g.beginPath(); g.ellipse(0, 0, r * 1.62, r * .42, 0, 0, 7); g.stroke(); g.restore(); } kugel(g, 0, 0, r, h, 46, 45); if (ring) { g.save(); g.rotate(-.35 * seite); g.strokeStyle = nach(g, -r * 1.7, 0, r * 1.7, 0, [0, hsl(h + 30, 90, 84)], [1, hsl(h, 70, 60, .5)]); g.lineWidth = r * .2; g.beginPath(); g.ellipse(0, 0, r * 1.62, r * .42, 0, 0, Math.PI); g.stroke(); g.restore(); } g.restore(); }
      if (px * .3 < H * .7) for (const [i, [x, b, h]] of [[.1, .3, .5], [.36, .2, .3], [.93, .34, .58], [.7, .2, .36]].entries()) {   // Felsnadeln, die aus dem Nebelmeer ragen
        const ti = i % 2 ? .3 : .42, y = H * .93 + px * ti, w = b * bb, o = h * spanne, c = X(x) * W, z = j => (zufall(saat + i * 9 + j) - .5) * w * .22; g.fillStyle = nach(g, 0, y - o, 0, y, [0, misch(S.himmel[1], S.see[1], i % 2 ? .3 : .45)], [1, S.see[i % 2 ? 0 : 1]]); g.globalAlpha = i % 2 ? .5 : .72; weg(g, [[c - w * .5, y + 40], [c - w * .34 + z(1), y - o * .42], [c - w * .16 + z(2), y - o * .55], [c - w * .08 + z(3), y - o], [c + w * .1 + z(4), y - o * .9], [c + w * .2 + z(5), y - o * .5], [c + w * .36 + z(6), y - o * .36], [c + w * .5, y + 40]]); g.fill(); g.globalAlpha = 1; }
      if (vor < DING.length) bildVon(DING[vor++], m); for (const q of DING) {   // je Bild eins vormalen, damit beim Hinauffahren nichts stockt
       
        const y = lage(m, hoch, q.ort, q.tiefe) + Math.sin(t * .7 + q.i * 2) * 4; if (y < -190 || y > H + 190) continue; const fels = q.art != null, c = bildVon(q, m), x = fels ? W / 2 + (q.x - .5) * Math.max(bb, W * .86) : q.x * W + Math.sin(t * .12 + q.i) * 18;
        g.globalAlpha = fels ? .34 + .4 * q.tiefe : .42 * (1 - .5 * u); g.drawImage(c, x - c.b / 2, y - c.h / 2, c.b, c.h); } g.globalAlpha = 1;
    },
    /** die Frage oben. o: { u: Einblenden 0..1, glanz: 0..1 läuft ein Licht über die Tafel, zustand: "gut" | "falsch" | "" } */
    frage(g, m, t, text, o) {
      const b = Math.min(m.W - 40, 350), c = hol(`tafel/${b}`, () => tafelBild(b, 50, S.ton[0], 5)), f = { gut: "60,235,205", falsch: "255,85,115" }[o.zustand]; g.save(); g.globalAlpha = o.u; g.translate(m.W / 2, KOPF_Y + 29 - (1 - o.u) * 12 + Math.sin(t * 1.1) * 1.6); g.rotate(Math.sin(t * .8) * .005);
      g.save(); g.scale(1, .3); licht(g, 0, 0, b * .72, f || S.schein[0], f ? .95 : .5); g.restore(); g.drawImage(c, -c.mx, -c.my, c.b, c.h); if (f) { g.fillStyle = `rgba(${f},.42)`; weg(g, c.innen); g.fill(); } if (o.glanz > 0 && o.glanz < 1) { const x = lerp(-b * .75, b * .75, o.glanz); g.save(); weg(g, c.innen); g.clip(); g.transform(1, 0, -.5, 1, 0, 0); g.fillStyle = nach(g, x - 46, 0, x + 46, 0, [0, "rgba(255,250,215,0)"], [.5, "rgba(255,250,215,.8)"], [1, "rgba(255,250,215,0)"]); g.fillRect(x - 46, -40, 92, 80); g.restore(); } textFeld(g, text, 0, 3, b - 62, 38, 25, "rgba(3,3,28,.7)", 800); textFeld(g, text, 0, .5, b - 62, 38, 25, "#fff", 800); g.restore();
    },
    /** ganz vorn: Staub und Luftzug. Beim Springen ziehen nur Punkte vorbei; erst der Raketenflug zieht sie in die Länge */
    vorn(g, m, hoch, v, t) {
      const { W, H, spanne } = m, px = hoch * spanne, zug = eile(v) * spanne * .05, a = clamp(eile(v) / 1.4); g.fillStyle = `rgb(${S.saum})`; for (const [x, y, r, ph] of STAUB) { const Y = umlauf(y, px * 1.1 + t * 5, H + 80) - 40, l = zug * r * .7; g.globalAlpha = .3 + .25 * a; g.beginPath(); g.roundRect(x * W + Math.sin(t * .5 + ph) * 12 - r, Y - l / 2, 2 * r, l + 2 * r, r); g.fill(); }
      if (a > .05) for (let i = 0; i < 12; i++) { const x = W * ((i + zufall(i + saat)) / 12), y = umlauf(zufall(i * 3 + saat), px * 2.1, H + 300) - 150, l = 150 * a; g.globalAlpha = .2 * a; g.fillStyle = nach(g, 0, y - l, 0, y, [0, `rgba(${S.saum},0)`], [1, `rgba(${S.saum},1)`]); g.fillRect(x, y - l, 2.4, l); } g.globalAlpha = 1;
    } };
}
