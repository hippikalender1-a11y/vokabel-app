// 630 Startrampe: der gezeichnete Startbildschirm des Schulordners (Bedienung in RampeAnsicht.jsx).
// Rakete mit Startring (Fenster = Startknopf, Gold = geschafft) und gläsernem Tank (Buchstaben im Inneren), daneben das Zauberbuch mit
// dem Schlauch (631: darin laufen die Wörter von heute), die Weltraumkatze, am Himmel das Sternbild und der Planet des Ordners.
import { FELLE, katzeMalen, kopfMalen } from "./weltraumkatze.js";
import { baueRinge } from "./ringe.js";
import { SCHRIFT, clamp, hsl, lerp, starteLeinwand } from "./spielbau.js";
import { zufall } from "./sterne.js";

const TUERKIS = "#19e6d8", GOLD = "#ffcf5a", PI = Math.PI, ABC = [..."wortschablefunkmdig"];
const glatt = (a, b, v) => { const u = clamp((v - a) / (b - a)); return u * u * (3 - 2 * u); };
export const EINSTIEGE = ["laufen", "beamen", "buchstaben", "aufzug"];   // so steigt die Katze ein – zufällig, nie zweimal gleich hintereinander
let zuletzt = null;
const BUCH = m => m.h / 330 * .92;   // Größe des Buchs
const FENSTER = [0, -61.4, 12.2], SW = -.3, STUTZEN = [18 + 9.6 * Math.cos(SW), -48.5 + 9.6 * Math.sin(SW)];   // Ende des Stutzens; SW = seine Neigung, der Schlauch kommt genau in dieser Richtung an (684). Maße an der Rakete (Fuß 0/0, 100 hoch)

/** Anordnung in Einheiten (Breite 390): S = Bildpunkte je Einheit; feld = Höhe der Balken unten */
export function rampeMasse(b, h) {
  const S = Math.max(.6, Math.min(b / 390, h / 640)), W = b / S, H = h / S, feld = clamp(H * .285, 200, 250), fuss = H - feld - 54, rh = clamp((fuss - 172) * .9, 140, 312), rx = W / 2 + Math.min(20, W * .05);   // 696: Rakete etwas kleiner und weiter links, damit das Buch frei steht
  return { S, W, H, feld, fuss, h: rh, rx, boden: fuss - 46, kx: Math.max(58, rx - rh * .5 - 12), kr: rh * .112, bx: Math.min(W - 40, rx + rh * .62), by: fuss + 27, stern: [98, 104], planet: [W - 66, 116] };
}

export function starteRampe(cv, start, cb = {}) {
  let Z = start, W = 390, H = 780, m = rampeMasse(390, 780), t = 0, flug = null, tempo = 1, halt = 0, steht = false, bits = null, art = "laufen", strom = null, schwall = 0, blitz = 0, lauf = 0, erster = 0, gestartet = false, tropfen = [];
  const g = cv.getContext("2d");
  const quer = (x0, x1, ...f) => { const v = g.createLinearGradient(x0, 0, x1, 0); f.forEach((c, i) => v.addColorStop(i / (f.length - 1), c)); return v; };
  const hoch = (y0, y1, ...f) => { const v = g.createLinearGradient(0, y0, 0, y1); f.forEach((c, i) => v.addColorStop(i / (f.length - 1), c)); return v; };
  const schein = (x, y, r, rgb, a) => { if (a <= 0 || r <= 0) return; const v = g.createRadialGradient(x, y, 0, x, y, r); v.addColorStop(0, `rgba(${rgb},${a})`); v.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = v; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  const kreis = (x, y, r, f) => { g.fillStyle = f; g.beginPath(); g.arc(x, y, Math.max(0, r), 0, 7); g.fill(); };
  const buchstabe = (x, y, gr, z, farbe, a = 1, dreh = 0) => { g.save(); g.globalAlpha *= a; g.translate(x, y); g.rotate(dreh); g.fillStyle = farbe; g.font = `800 ${gr}px ${SCHRIFT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(z, 0, 0); g.restore(); };
  const ringe = baueRinge(g, schein), STERNE = (() => { const z = zufall(77); return Array.from({ length: 220 }, () => [z(), z(), z(), z()]); })();

  // ── Himmel, Planet, Boden ──
  function himmel(kam) {
    const bis0 = H, bis = m.boden + 40 + kam * .6, f = ["#050820", "#12114e", "#33238a", "#6b3f9e"], v = g.createLinearGradient(0, 0, 0, bis); f.forEach((c, i) => v.addColorStop(i / 3, misch(c, "#080a2c", clamp(kam / 900) * (i / 4 + .25)))); g.fillStyle = v; g.fillRect(0, 0, W, H);
    for (const [x, y, r, p] of STERNE) { g.globalAlpha = (.25 + .6 * r) * (.65 + .35 * Math.sin(t * (.6 + r) + p * 20)); kreis(x * W, kam ? (y * bis0 + kam * (.1 + .35 * r)) % (H + 10) : y * bis0, .5 + r * r * 1.1, "#fff"); } g.globalAlpha = 1;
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
  // Sternbild: an[i] = Stern leuchtet kräftig weiß (697: nicht mehr golden), sonst noch klein und blass mit gestrichelten Linien; ruhig = fertiges Bild von früher
  function sternbild(y0) {
    const b = Z.stern; if (!b?.S?.length) return; const [x, y1] = m.stern, y = y1 + y0, r = 50, P = b.S.map(([u, v]) => [x + (u - 108) / 79 * r, y + (v - 105) / 86 * r]); schein(x, y, 92, "110,130,255", .2 + .05 * Math.sin(t * 1.6));
    for (const [i, j] of b.L || []) { if (!P[i] || !P[j]) continue; const an = b.an?.[i] && b.an?.[j]; g.strokeStyle = an ? "rgba(244,248,255,.95)" : b.ruhig ? "rgba(185,205,255,.7)" : "rgba(160,185,255,.42)"; g.lineWidth = an ? 1.8 : 1.2; g.setLineDash(an || b.ruhig ? [] : [2.5, 4]); g.beginPath(); g.moveTo(...P[i]); g.lineTo(...P[j]); g.stroke(); } g.setLineDash([]);
    P.forEach(([u, v], i) => { const an = b.an?.[i], f = .75 + .25 * Math.sin(t * 2.4 + i * 1.7); const still = b.ruhig && !an; schein(u, v, an ? 11 : still ? 7 : 5, an ? "205,224,255" : "170,195,255", (an ? .95 : still ? .6 : .4) * f); kreis(u, v, an ? 2.7 : still ? 1.8 : 1.4, an ? "#ffffff" : still ? "#dbe5ff" : "rgba(205,218,255,.75)"); });
    const u = t % 5 / 1.1; if (u < 1) { const [a, c] = P[Math.floor(t / 5) % P.length], q = Math.sin(u * PI); g.globalAlpha = q; g.fillStyle = "#fff"; g.beginPath(); for (let i = 0; i < 8; i++) { const w = i * PI / 4, d = (i % 2 ? .22 : 1) * 13 * q; g.lineTo(a + Math.cos(w) * d, c + Math.sin(w) * d); } g.fill(); g.globalAlpha = 1; }
  }

  // ── Rakete ──
  function fenster(o) {
    const [x, y, r] = FENSTER, R = r * 1.155, matt = o.matt; if (!o.innen && !matt) schein(x, y, r * 1.9, "25,230,216", .22 + .14 * Math.sin(t * 3));
    kreis(x, y + r * .06, r * 1.27, "rgba(30,38,96,.28)"); kreis(x, y, r * 1.25, quer(x - r, x + r, "#ffffff", "#c6d0f4", "#7f8dc9"));
    // Ring: Gold = geschafft, ein türkises Licht kreist
    g.lineCap = "round"; g.lineWidth = r * .105; g.strokeStyle = "#232c70"; g.beginPath(); g.arc(x, y, R, 0, 7); g.stroke(); if (!matt) for (let i = 0; i < 16; i++) { const w = t * 1.5 - i * .1; g.strokeStyle = `rgba(25,230,216,${(1 - i / 16) * .95})`; g.beginPath(); g.arc(x, y, R, w - .1, w); g.stroke(); } if (o.anteil > 0) { g.strokeStyle = GOLD; g.beginPath(); g.arc(x, y, R, -PI / 2, -PI / 2 + o.anteil * 2 * PI); g.stroke(); }
    const q = r * 1.04; g.save(); g.beginPath(); g.arc(x, y, q, 0, 7); g.clip();
    if (o.innen) { g.fillStyle = hoch(y - r, y + r, "#4a63c8", "#1b2468"); g.fillRect(x - q, y - q, 2 * q, 2 * q); const [art, v] = o.blende || [];
      g.save(); if (art === "beamen") { g.beginPath(); g.rect(x - q, y + q - 2 * q * v, 2 * q, 2 * q); g.clip(); } else if (art === "buchstaben") { g.beginPath(); g.arc(x, y, q * v, 0, 7); g.clip(); }
      g.translate(x, y + r * (.2 + (1 - o.katze) * 2)); kopfMalen(g, r * .8, FELLE[0], { t, freut: o.freut, blinzelt: o.blinzelt, blick: [.2, -.7] }); g.restore();
      if (art && v < 1) { if (art === "beamen") { schein(x, y + q - 2 * q * v, q * 1.1, "190,255,250", .95 * Math.sin(v * PI) ** .5); } else schein(x, y, q * 1.2, "255,240,190", .9 * glatt(.95, 1.4, flug) * (1 - v)); } }
    else {
      const v = g.createRadialGradient(x - q * .35, y - q * .5, q * .1, x, y, q * 1.15); v.addColorStop(0, "#31489f"); v.addColorStop(.55, "#17205f"); v.addColorStop(1, "#0a0f38"); g.fillStyle = v; g.fillRect(x - q, y - q, 2 * q, 2 * q);
      const z = zufall(23); for (let i = 0; i < 14; i++) { const w = z() * 6.28, d = Math.sqrt(z()) * q * .88; g.globalAlpha = .35 + .5 * Math.abs(Math.sin(t * (.5 + z()) + i)); kreis(x + Math.cos(w) * d, y + Math.sin(w) * d, q * (.018 + z() * .025), "#fff"); } g.globalAlpha = 1;
      const p = matt ? 0 : .5 + .5 * Math.sin(t * 3), s = q * .4 * (1 + p * .05); schein(x, y, q * .95, "25,230,216", matt ? .12 : .32 + .25 * p); g.lineJoin = "round"; g.fillStyle = g.strokeStyle = matt ? "rgba(214,224,255,.75)" : hoch(y - s, y + s, "#ffffff", "#7ffff3", TUERKIS); g.lineWidth = s * .52; g.beginPath(); g.moveTo(x - s * .5, y - s * .78); g.lineTo(x + s * .84, y); g.lineTo(x - s * .5, y + s * .78); g.closePath(); g.stroke(); g.fill();
    }
    g.fillStyle = "rgba(255,255,255,.13)"; g.beginPath(); g.ellipse(x - r * .3, y - r * .75, r * 1.05, r * .55, -.4, 0, 7); g.fill(); g.restore(); g.strokeStyle = "rgba(255,255,255,.8)"; g.lineWidth = r * .06; g.beginPath(); g.arc(x, y, r * .87, 3.55, 4.2); g.stroke();
  }
  // ── Tank: gläserner Rumpf, darin schwimmen die Buchstaben der Wörter von heute (türkis = noch an Bord, gold = geschafft) ──
  function fluessig(o, hb, o0, u0, n) {   // 697: die Zahl schwimmt mittendrin – kleine Buchstaben ziehen hinter ihr vorbei, die großen davor
    const peg = u0 - (u0 - o0) * clamp(o.pegel), gold = u0 - (u0 - peg) * o.anteil, wel = y => { g.moveTo(-hb - 2, u0 + 4); for (let q = -hb - 2; q <= hb + 2; q += 1) g.lineTo(q, y + Math.sin(q * .5 + t * 2.2) * .5); g.lineTo(hb + 2, u0 + 4); g.closePath(); };
    g.save(); g.beginPath(); wel(peg); g.fillStyle = hoch(peg, u0, "#4ff5ea", "#12c4bb", "#067c84"); g.fill(); g.clip(); schein(0, (peg + u0) / 2, hb * 1.3, "150,255,245", .3 + .08 * Math.sin(t * 1.7));
    if (o.anteil > 0) { g.beginPath(); wel(gold); g.fillStyle = hoch(gold, u0, "#ffe9a6", "#ffc13d", "#d88a17"); g.fill(); }
    const z = zufall(57), wo = Z.worte || "", mitZahl = o.zahl !== undefined; let zahlDa = !mitZahl; const zeigeZahl = () => { if (zahlDa) return; zahlDa = true; g.restore(); angabe(o.zahl, o.anteil > .45); g.save(); g.beginPath(); wel(peg); g.clip(); };
    for (let i = 0; wo && i < n; i++) { const tief = i / n; if (tief > .8) zeigeZahl(); const u = (z() + t * (.025 + .035 * tief)) % 1, x0 = (z() * 2 - 1) * hb * .86, ph = z() * 6, y = u0 + 4 - u * (u0 - peg + 8), x = x0 + Math.sin(t * .8 + ph) * 1.4, gr = lerp(3.2, 6.4, tief), au = y > gold, vorn = tief > .45, davor = !mitZahl || tief <= .8 ? 1 : Math.abs(x) < 16 && y > -25 && y < -15 ? .22 : .7; if (vorn) schein(x, y, gr * .9, au ? "255,240,190" : "190,255,250", .45 * davor); buchstabe(x, y, gr, wo[(i * 7 + Math.floor(z() * 9)) % wo.length], vorn ? "#ffffff" : tief > .2 ? (au ? "#8a5208" : "#054c56") : (au ? "#b97a1c" : "#0a868c"), lerp(.4, 1, tief) * davor, Math.sin(t * .7 + ph) * .5); }
    zeigeZahl(); g.restore(); if (peg > o0 + .5) { g.fillStyle = "rgba(200,255,250,.75)"; g.beginPath(); g.ellipse(0, peg, hb * 1.02, 1.5, 0, 0, 7); g.fill(); g.fillStyle = "rgba(25,190,185,.8)"; g.beginPath(); g.ellipse(0, peg + .35, hb * .96, 1, 0, 0, 7); g.fill(); }
  }
  /** Wörter pro Tag mitten im Tank (null = keine Menge eingestellt: ∞); jedes Zeichen schwimmt für sich in der Flüssigkeit und leuchtet leicht (697: kein dunkler Fleck, kein harter Schatten) */
  function angabe(zahl, gold = false) {
    const reihe = (text, gr, y, a, k) => { g.font = `900 100px ${SCHRIFT}`; const b = [...text].map(z => g.measureText(z).width * gr / 100 + k), sum = b.reduce((s, x) => s + x, 0); let x = -sum / 2;
      return [...text].map((z, i) => { const p = { z, gr, x: x + b[i] / 2 + Math.sin(t * .75 + i * 1.9 + a) * .055 * gr, y: y + Math.cos(t * .95 + i * 2.4 + a) * .085 * gr, w: Math.sin(t * .65 + i * 1.3 + a) * .11, s: 1 + Math.sin(t * .8 + i * 2.1 + a) * .03 }; x += b[i]; return p; }); };
    const L = [...(zahl == null ? [{ unendlich: true, gr: 15, x: Math.sin(t * .75) * .8, y: -31.5 + Math.cos(t * .95) * 1.2, w: Math.sin(t * .65) * .1, s: 1 + Math.sin(t * .8) * .03 }] : reihe(String(zahl), 17, -31.5, 0, .3)), ...reihe("pro Tag", 6.9, -20.4, 2, .15)];
    const rand = gold ? "rgba(122,66,4," : "rgba(2,72,88,", licht = gold ? "255,246,205" : "205,255,250";
    for (const p of L) { schein(p.x, p.y, p.gr * .95, licht, .2); g.save(); g.translate(p.x, p.y); g.rotate(p.w); g.scale(p.s, p.s); g.shadowColor = `${rand}${p.gr < 10 ? .95 : .6})`; g.shadowBlur = p.gr < 10 ? 5 : 7;
      if (p.unendlich) { g.strokeStyle = hoch(-6, 6, "#ffffff", gold ? "#fff3cf" : "#d5fffa"); g.lineWidth = 3; g.lineCap = g.lineJoin = "round"; g.beginPath(); for (let i = 0; i <= 48; i++) { const q = i / 48 * 2 * PI, n = 1 + Math.sin(q) ** 2; g.lineTo(12 * Math.cos(q) / n, 13.5 * Math.sin(q) * Math.cos(q) / n); } g.closePath(); g.stroke(); }
      else { if (p.gr < 10) { g.font = `900 ${p.gr}px ${SCHRIFT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#fff"; g.fillText(p.z, 0, 0); } g.scale(p.gr / 100, p.gr / 100); g.font = `900 100px ${SCHRIFT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = hoch(-40, 40, "#ffffff", gold ? "#fff0c4" : "#cdfff8"); g.fillText(p.z, 0, 0); } g.restore(); }
  }
  function tank(o) {
    const o0 = -44.6, u0 = -12.6; g.save(); g.beginPath(); g.rect(-30, o0, 60, u0 - o0); g.clip(); g.fillStyle = quer(-20, 20, "#0a1046", "#24327e", "#2c3c90", "#1a2466", "#070b34"); g.fillRect(-30, o0, 60, u0 - o0); if (!o.leer) fluessig(o, 20.5, o0 + 2.5, u0, 34); else if (o.zahl !== undefined) angabe(o.zahl);
    for (const [c, u] of tropfen) buchstabe(15 - u * 7, o0 + 1 + u * 15 * u, 4.4, c, "#fff6d6", clamp((1 - u) * 2.5), -u);   // aus dem Schlauch in den Tank
    g.fillStyle = quer(-20.6, 20.6, "rgba(6,10,50,.72)", "rgba(6,10,50,.12)", "rgba(6,10,50,0)", "rgba(6,10,50,0)", "rgba(6,10,50,.2)", "rgba(6,10,50,.8)"); g.fillRect(-30, o0, 60, u0 - o0); g.fillStyle = quer(-15, -8, "rgba(255,255,255,0)", "rgba(255,255,255,.5)", "rgba(255,255,255,0)"); g.fillRect(-15, o0, 7, u0 - o0); g.fillStyle = "rgba(255,255,255,.16)"; g.fillRect(13.5, o0, 1.6, u0 - o0); g.fillStyle = hoch(o0, o0 + 6, "rgba(5,8,42,.7)", "rgba(5,8,42,0)"); g.fillRect(-30, o0, 60, 6); g.restore();
    for (const y of [o0, u0]) { g.fillStyle = quer(-21, 21, "#8f9cd4", "#ffffff", "#c9d2f6", "#5f6cae"); g.beginPath(); g.moveTo(-24, y - 1.5); g.quadraticCurveTo(0, y + 1.6, 24, y - 1.5); g.lineTo(24, y + 1); g.quadraticCurveTo(0, y + 4.1, -24, y + 1); g.fill(); g.strokeStyle = "rgba(25,230,216,.9)"; g.lineWidth = .6; g.beginPath(); g.moveTo(-24, y + 1.1); g.quadraticCurveTo(0, y + 4.2, 24, y + 1.1); g.stroke(); }
  }

  // ── Schlauch vom Buch in einem S nah an den Flügel heran, dann außen herum zum Stutzen (696: hebt sich so von der Form des Flügels ab). Die Wörter von heute laufen ohne Lücke hindurch, alle Buchstaben gleich groß und
  // in gleichem Abstand, der erste voran – welche Wörter darin stecken, muss man selbst erkennen. ab = 0..1 abgezogen (Start) ──
  function schlauch(ab, k, dt) {
    const rohr = 3.4 * k, y0 = m.fuss, ziel = [m.rx + STUTZEN[0] * k, y0 - 3 + STUTZEN[1] * k], von = [m.bx + 2, m.by - 21 * BUCH(m)], knick = [m.rx + 33.5 * k, y0 - 29 * k], bauch = [Math.min(W - 6 - rohr, m.rx + 52 * k), y0 - 43.5 * k];
    const TEILE = [[von, [von[0] + 7 * k, von[1] - 9 * k], [knick[0], knick[1] + 11 * k], knick], [knick, [knick[0], knick[1] - 8.5 * k], [bauch[0], bauch[1] + 7.5 * k], bauch], [bauch, [bauch[0], bauch[1] - 9.5 * k], [ziel[0] + 13.5 * Math.cos(SW) * k, ziel[1] + 13.5 * Math.sin(SW) * k], ziel]];
    const L = []; let len = 0; for (const P of TEILE) for (let i = L.length ? 1 : 0; i <= 26; i++) { const u = i / 26, v = 1 - u, [x, y] = [0, 1].map(j => v ** 3 * P[0][j] + 3 * v * v * u * P[1][j] + 3 * v * u * u * P[2][j] + u ** 3 * P[3][j]), l = L.at(-1); if (l) len += Math.hypot(x - l[0], y - l[1]); L.push([x, y, len]); }
    const bis = len * (1 - ab), bei = s => { let i = 1; while (i < L.length - 1 && L[i][2] < s) i++; const a = L[i - 1], b = L[i], q = (s - a[2]) / (b[2] - a[2] || 1); return [lerp(a[0], b[0], q), lerp(a[1], b[1], q), Math.atan2(b[1] - a[1], b[0] - a[0])]; };
    const wo = Z.worte || "", takt = 4.5 * k, gr = 4.6 * k, tief = 14 * k; tropfen = []; if (wo) { lauf += dt * lerp(5.4, 74, schwall) * k; if (lauf < len * .9 && !gestartet) lauf = len * .9; gestartet = true; while (lauf - takt > len + tief) { lauf -= takt; erster++; } }
    if (bis < 4) return; const zug = () => { g.beginPath(); g.moveTo(L[0][0], L[0][1]); for (const p of L) if (p[2] <= bis) g.lineTo(p[0], p[1]); const e = bei(bis); g.lineTo(e[0], e[1]); };
    g.save(); g.lineCap = "butt"; g.lineJoin = "round"; for (const [f, b] of [["rgba(8,8,40,.35)", rohr * 2 + 5], ["#a9b6ea", rohr * 2 + 2.4], ["#131a5c", rohr * 2], [`rgba(25,230,216,${.24 + .3 * schwall})`, rohr * 1.7]]) { g.strokeStyle = f; g.lineWidth = b; zug(); g.stroke(); }
    for (let s = 6; s < bis; s += 11) { const [x, y, w] = bei(s), c = Math.cos(w + PI / 2) * rohr, d = Math.sin(w + PI / 2) * rohr; g.strokeStyle = "rgba(170,190,255,.2)"; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x - c, y - d); g.lineTo(x + c, y + d); g.stroke(); }
    for (let n = 0; wo && n < 60; n++) { const s = lauf - n * takt, c = wo[(erster + n) % wo.length]; if (s < 2) break; if (s >= len) { tropfen.push([c, (s - len) / tief]); continue; } if (s > bis - 2) continue; const [x, y, w] = bei(s), a = clamp(s / 14); schein(x, y, gr * .95, "255,226,150", (.3 + .3 * schwall) * a); buchstabe(x, y, gr, c, "#fff6d6", a, w + PI); }
    g.strokeStyle = "rgba(255,255,255,.5)"; g.lineWidth = 1.5; g.beginPath(); for (let s = 3; s < bis - 2; s += 3) { const [x, y, w] = bei(s); g.lineTo(x - Math.cos(w + PI / 2) * rohr * .72, y - Math.sin(w + PI / 2) * rohr * .72); } g.stroke();
    const e = bei(bis); g.translate(e[0], e[1]); g.rotate(e[2]); g.fillStyle = hoch(-rohr * 1.4, rohr * 1.4, "#8f9cd4", "#ffffff", "#6a77b8"); g.beginPath(); g.roundRect(-rohr * .9, -rohr * 1.35, rohr * 1.5, rohr * 2.7, 3); g.fill(); g.fillStyle = TUERKIS; g.fillRect(-rohr * .3, -rohr * 1.35, 2, rohr * 2.7); g.restore(); schein(e[0], e[1], 15 * k * blitz, "255,246,205", .95 * blitz);
  }
  /** Stutzen: wächst als Kegel aus dem Rumpf (der Rumpf wird darüber gemalt, so sitzt er bündig); auf sein Ende steckt der Schlauch */
  function stutzen() { g.save(); g.translate(18, -48.5); g.rotate(SW); g.fillStyle = hoch(-6.5, 6.5, "#a9b5e8", "#f4f6ff", "#6a77b8"); g.beginPath(); g.moveTo(-5, -6); g.lineTo(2.6, -6); g.quadraticCurveTo(3.6, -3.7, 6, -3.5); g.lineTo(10, -3.5); g.lineTo(10, 3.5); g.lineTo(6, 3.5); g.bezierCurveTo(3, 3.6, 1.2, 4.6, -.6, 7.6); g.lineTo(-5, 7.6); g.fill(); g.fillStyle = hoch(-4.6, 4.6, "#7a87c6", "#dfe6ff", "#4d5aa2"); g.beginPath(); g.roundRect(5.4, -4.3, 1.8, 8.6, .7); g.fill(); g.restore(); }
  function rakete(o) {
    const f = o.feuer;
    if (f > 0) { const l = 58 * f * (1 + .06 * Math.sin(t * 40)); schein(0, 4, 40 * f, "80,220,255", .7 * f); g.fillStyle = hoch(-6, l, `rgba(235,255,255,${f})`, `rgba(70,215,255,${.85 * f})`, "rgba(120,90,255,0)"); g.beginPath(); g.moveTo(-9, -6); g.quadraticCurveTo(-7, l * .5, 0, l); g.quadraticCurveTo(7, l * .5, 9, -6); g.fill(); for (let i = 0; i < 4; i++) { const u = (t * 2.2 + i / 4) % 1; g.strokeStyle = `rgba(150,240,255,${(1 - u) * f * .9})`; g.lineWidth = 1.6; g.beginPath(); g.ellipse(0, u * l * .8, 11 * (1 - u * .55), 3 * (1 - u * .55), 0, 0, 7); g.stroke(); } }
    for (const s of [-1, 1]) { g.fillStyle = s < 0 ? hoch(-46, 0, "#6f82d8", "#3c4a9a") : hoch(-46, 0, "#4a5ab0", "#28336f"); g.beginPath(); g.moveTo(s * 15, -46); g.bezierCurveTo(s * 24, -39, s * 35, -22, s * 34, 1); g.quadraticCurveTo(s * 32, 3.4, s * 29.5, .6); g.bezierCurveTo(s * 26, -9, s * 19, -12.5, s * 11, -13.5); g.closePath(); g.fill(); g.strokeStyle = TUERKIS; g.lineWidth = 1; g.lineCap = "round"; g.beginPath(); g.moveTo(s * 21.5, -37.5); g.bezierCurveTo(s * 28.5, -28, s * 32, -14, s * 32, -2); g.stroke(); }
    g.fillStyle = "#39447f"; g.beginPath(); g.moveTo(-11, -13); g.lineTo(-13, -4); g.quadraticCurveTo(0, -1, 13, -4); g.lineTo(11, -13); g.fill(); g.fillStyle = f > 0 ? "#dffcff" : "#6fe9ff"; g.beginPath(); g.ellipse(0, -4, 10.5, 2.2, 0, 0, 7); g.fill();
    stutzen();
    const rumpf = () => { g.beginPath(); g.moveTo(-14, -11); g.bezierCurveTo(-22, -32, -22, -62, -12, -83); g.bezierCurveTo(-8, -91, -4, -97, 0, -100); g.bezierCurveTo(4, -97, 8, -91, 12, -83); g.bezierCurveTo(22, -62, 22, -32, 14, -11); g.quadraticCurveTo(0, -7, -14, -11); g.closePath(); };
    g.fillStyle = quer(-20, 20, "#dbe3ff", "#ffffff", "#eef2ff", "#a8b5e4", "#6675b8"); rumpf(); g.fill(); g.save(); rumpf(); g.clip(); g.fillStyle = quer(-14, 14, "#5b6dd0", "#2f3c90", "#181f58"); g.beginPath(); g.moveTo(-30, -79); g.quadraticCurveTo(0, -86, 30, -79); g.lineTo(30, -110); g.lineTo(-30, -110); g.fill(); g.strokeStyle = TUERKIS; g.lineWidth = 1.1; g.beginPath(); g.moveTo(-30, -78.6); g.quadraticCurveTo(0, -85.6, 30, -78.6); g.stroke(); g.fillStyle = "rgba(255,255,255,.35)"; g.beginPath(); g.ellipse(-4, -91, 1.2, 4.2, .35, 0, 7); g.fill(); tank(o); g.restore();
    fenster(o);
  }
  function platte(x, y, b, an) {
    const d = 9, q = b * .2; g.fillStyle = "rgba(14,12,50,.5)"; g.beginPath(); g.ellipse(x, y + d + 3, b * 1.06, q * 1.06, 0, 0, 7); g.fill(); g.fillStyle = quer(x - b, x + b, "#5f6bab", "#8f9bd6", "#3f4a8a"); g.beginPath(); g.moveTo(x - b, y); g.lineTo(x - b, y + d); g.ellipse(x, y + d, b, q, 0, PI, 0, true); g.lineTo(x + b, y); g.ellipse(x, y, b, q, 0, 0, PI); g.fill();
    g.fillStyle = quer(x - b, x + b, "#c9d2f6", "#9aa6dc", "#6470b2"); g.beginPath(); g.ellipse(x, y, b, q, 0, 0, 7); g.fill(); g.fillStyle = "#1b2263"; g.beginPath(); g.ellipse(x, y, b * .86, q * .84, 0, 0, 7); g.fill(); for (let i = 0; i < 3; i++) { const u = (t * .35 + i / 3) % 1; g.strokeStyle = `rgba(25,230,216,${Math.sin(u * PI) * (an ? .9 : .3)})`; g.lineWidth = 2; g.beginPath(); g.ellipse(x, y, b * .84 * (1 - u * .75), q * .82 * (1 - u * .75), 0, 0, 7); g.stroke(); }
  }
  function buch(x, y, k) {
    // 696: eigener kleiner Lichtkreis am Boden, das Buch schwebt darüber – so ist es als Knopf zu erkennen
    g.save(); g.translate(x, y + 9 * k); g.scale(1, .3); g.fillStyle = "rgba(14,8,50,.45)"; g.beginPath(); g.arc(0, 4, 34 * k, 0, 7); g.fill(); for (const [r, a, b] of [[31, .28, 7], [31, .9, 2.4]]) { g.strokeStyle = `rgba(255,218,130,${a * (.75 + .25 * Math.sin(t * 2.3))})`; g.lineWidth = b * k; g.beginPath(); g.arc(0, 0, r * k, 0, 7); g.stroke(); } g.restore(); y += Math.sin(t * 1.5) * 1.6 * k - 3 * k;
    g.save(); g.translate(x, y); g.scale(k, k); schein(0, -20, 46, "255,220,140", .4 + .08 * Math.sin(t * 2.3)); g.lineJoin = "round"; g.fillStyle = "#6a4bd8"; g.beginPath(); g.moveTo(0, 2); g.lineTo(-34, -5); g.lineTo(-31, -25); g.lineTo(0, -15); g.lineTo(31, -25); g.lineTo(34, -5); g.closePath(); g.fill(); g.strokeStyle = "#6a4bd8"; g.lineWidth = 4; g.stroke();
    for (const s of [-1, 1]) { for (let i = 2; i >= 0; i--) { const d = i * 1.6; g.fillStyle = i ? "#dfe0f6" : s < 0 ? "#ffffff" : "#eef0ff"; g.beginPath(); g.moveTo(0, d - 3); g.bezierCurveTo(s * 9, d - 10, s * 21, d - 11, s * 31, d - 8); g.lineTo(s * 28, d - 29); g.bezierCurveTo(s * 19, d - 32, s * 8, d - 30, 0, d - 21); g.closePath(); g.fill(); } g.strokeStyle = "#a9afe0"; g.lineWidth = 1.5; g.lineCap = "round"; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(s * 7, i * 5 - 22.4); g.quadraticCurveTo(s * 15, i * 5 - 24.5, s * (i === 2 ? 18 : 25), i * 5 - 23.6); g.stroke(); } } g.restore();
  }

  // Einsteigen: so lange braucht die Katze, bis sie am Fenster ist; danach Zündung und Start
  const EIN = { laufen: 2.5, beamen: 1.9, buchstaben: 2.15, aufzug: 2.05 }, FLUG = 3.3, dauer = () => EIN[art] + FLUG;
  const extra = document.createElement("canvas"), eg = extra.getContext("2d", { willReadFrequently: true });
  /** Katze auf eine eigene kleine Leinwand (zum Auflösen); hell = 0..1 leuchtend überblendet */
  function katzeExtra(r0, o, hell, farbe) {
    const d = 2, b = Math.ceil(r0 * 5), h = Math.ceil(r0 * 5); if (extra.width !== b * d || extra.height !== h * d) { extra.width = b * d; extra.height = h * d; } eg.setTransform(d, 0, 0, d, 0, 0); eg.clearRect(0, 0, b, h); eg.save(); eg.translate(b / 2, h - 3.3 * r0); katzeMalen(eg, r0, FELLE[0], o); eg.restore();
    if (hell > 0) { eg.globalCompositeOperation = "source-atop"; eg.fillStyle = `rgba(${farbe},${hell})`; eg.fillRect(0, 0, b, h); eg.globalCompositeOperation = "source-over"; } return [b, h];
  }
  const schatten = (x, y, r, a = .5) => { g.save(); g.translate(x, y); g.scale(1, .2); schein(0, 0, r, "8,6,34", a); g.restore(); };

  function katzeVorn(u, fuss, k) {   // die Katze draußen: steht und winkt oder steigt gerade ein
    const r0 = m.kr * .853, fy = fuss + 22, schlaf = Z.laune === "schlaeft", froh = Z.laune === "froh", wi = !Z.laune && t % 5 < 2.4;
    const o = { t, winkt: wi, freut: wi || froh, blinzelt: schlaf || t % 3.7 < .13, blick: [.6, -.3 + Math.sin(t * .5) * .3] };
    if (u < 0) { schatten(m.kx, fy, m.kr * 1.5); g.save(); g.translate(m.kx, fy - 2.9 * r0); katzeMalen(g, r0, FELLE[0], o); g.restore(); return; }
    const sicher = { ...o, winkt: false, freut: true, blinzelt: false };

    if (art === "laufen") {   // dreht sich zur Rakete und tappt hinter sie
      const v = clamp((u - .22) / 1.75), e = v < .12 ? v * v / .24 : v - .06, w = e / .94; if (v >= 1) return;
      const x = lerp(m.kx, m.rx, w), y = lerp(fy, fuss - 4, glatt(.1, .62, w)), r = r0 * lerp(1, .88, glatt(.1, .7, w)), ph = w * PI * 7, an = glatt(0, .1, v);
      schatten(x, y, m.kr * 1.5 * r / r0); g.save(); g.translate(x, y - Math.abs(Math.sin(ph)) * 3.4 * an); g.rotate(Math.sin(ph) * .05 * an + .05 * an); g.translate(0, -2.9 * r); katzeMalen(g, r, FELLE[0], { ...sicher, geht: an > 0 ? ph : undefined, freut: v < .02, schweif: lerp(1, -1, glatt(.02, .32, u)), blick: [1, -.1] }); g.restore(); return;
    }
    if (art === "beamen") {   // Lichtsäule von oben, die Katze löst sich von den Füßen her in Funken auf
      const an = glatt(0, .3, u) * (1 - glatt(1.35, 1.7, u)), v = clamp((u - .42) / .8), b = m.kr * 1.55, H0 = 4.1 * r0, ly = fy + 6 - (H0 + 10) * v;
      g.save(); g.globalCompositeOperation = "lighter"; const s = g.createLinearGradient(m.kx - b, 0, m.kx + b, 0); s.addColorStop(0, "rgba(25,230,216,0)"); s.addColorStop(.25, `rgba(60,235,225,${.3 * an})`); s.addColorStop(.5, `rgba(170,255,250,${.42 * an})`); s.addColorStop(.75, `rgba(60,235,225,${.3 * an})`); s.addColorStop(1, "rgba(25,230,216,0)"); g.fillStyle = s; g.fillRect(m.kx - b, 0, 2 * b, fy);
      g.beginPath(); g.ellipse(m.kx, fy, b, b * .22, 0, 0, PI); g.fill(); for (let i = 0; i < 4; i++) { const q = (t * .9 + i / 4) % 1; g.strokeStyle = `rgba(190,255,250,${.75 * an * Math.sin(q * PI)})`; g.lineWidth = 2; g.beginPath(); g.ellipse(m.kx, fy - q * H0 * 1.15, b * .9, b * .2, 0, 0, 7); g.stroke(); } g.restore();
      if (v < 1) { schatten(m.kx, fy, m.kr * 1.5, .5 * (1 - v)); const [bb, hh] = katzeExtra(r0, sicher, .12 + .6 * v, "215,255,252"); g.save(); g.beginPath(); g.rect(0, 0, W, ly); g.clip(); g.drawImage(extra, m.kx - bb / 2, fy + .4 * r0 - hh, bb, hh); g.restore(); if (v > 0) { g.save(); g.translate(m.kx, ly); g.scale(1, .22); schein(0, 0, b * 1.05, "225,255,252", .95); g.restore(); } }
      const z = zufall(31); for (let i = 0; i < 46; i++) { const h0 = z(), x = m.kx + (z() - .5) * 2.1 * m.kr, a = u - .42 - h0 * .8, l = .45 + z() * .5, q = a / l, s0 = 1 + z() * 2; if (q > 0 && q < 1) { const y = fy - h0 * H0 - q * 95; schein(x, y, s0 * 4, "120,255,245", .6 * (1 - q)); kreis(x, y, s0 * (1 - q * .6), `rgba(240,255,254,${1 - q})`); } } return;
    }
    if (art === "buchstaben") {   // zerfällt in Buchstaben in ihren eigenen Farben, die ins Fenster strömen
      const [bb, hh] = katzeExtra(r0, sicher, 0, ""), x0 = m.kx - bb / 2, y0 = fy + .4 * r0 - hh;
      if (!bits) { const z = zufall(41), sch = 9 * r0 / 31, px = eg.getImageData(0, 0, extra.width, extra.height).data; bits = []; for (let y = sch / 2; y < hh; y += sch) for (let x = sch / 2; x < bb; x += sch) { const i = (Math.floor(y * 2) * extra.width + Math.floor(x * 2)) * 4; if (px[i + 3] > 200) bits.push({ x, y, f: `rgb(${[0, 1, 2].map(c => Math.round(lerp(px[i + c], 255, .22))).join()})`, z: ABC[Math.floor(z() * ABC.length)], d: .3 + y / hh * .55 + z() * .1, s: z(), q: z() }); } }
      const v = clamp((u - .3) / .62), ly = y0 + hh * v; if (v < 1) { schatten(m.kx, fy, m.kr * 1.5, .5 * (1 - v)); g.save(); g.beginPath(); g.rect(0, ly, W, H); g.clip(); g.drawImage(extra, x0, y0, bb, hh); g.restore(); }
      const zx = m.rx + FENSTER[0] * k, zy = fuss + FENSTER[1] * k; for (const p of bits) { const a = clamp((u - p.d) / (.72 + p.s * .25)); if (a <= 0 || a >= 1) continue; const e = a * a * (3 - 2 * a), i = 1 - e, ax = x0 + p.x, ay = y0 + p.y, bx = lerp(ax, zx, .35), by = Math.min(ay, zy) - 60 - p.s * 70; const x = i * i * ax + 2 * i * e * bx + e * e * zx + Math.sin(a * 9 + p.q * 6) * 7 * Math.sin(a * PI), y = i * i * ay + 2 * i * e * by + e * e * zy, gr = lerp(12, 7, e) * r0 / 31 * 1.1; if (p.q < .3) schein(x, y, gr * 1.1, "255,226,150", .5 * Math.sin(a * PI)); buchstabe(x, y, gr, p.z, p.f, a > .85 ? (1 - a) / .15 : 1, (p.s - .5) * 5 * a); } return;
    }
    // Aufzug: eine Luke im Boden geht auf, die Katze sinkt winkend hinein, die Luke schließt sich
    const auf = glatt(.05, .3, u) * (1 - glatt(1.3, 1.55, u)), v = glatt(.38, 1.25, u), b = m.kr * 1.75, q = b * .24; if (auf <= 0 && u > 1) return;
    g.fillStyle = quer(m.kx - b, m.kx + b, "#8f9bd6", "#dbe2ff", "#6470b2"); g.beginPath(); g.ellipse(m.kx, fy, b * 1.1 * auf, q * 1.16 * auf, 0, 0, 7); g.fill(); const w = g.createRadialGradient(m.kx, fy + q * .5, 2, m.kx, fy, b); w.addColorStop(0, "#1d8f9a"); w.addColorStop(1, "#0b0f3c"); g.fillStyle = w; g.beginPath(); g.ellipse(m.kx, fy, b * auf, q * auf, 0, 0, 7); g.fill();
    if (v < 1) { g.save(); g.beginPath(); g.rect(0, 0, W, fy); g.ellipse(m.kx, fy, b * Math.max(auf, u < .4 ? 1 : 0), q * Math.max(auf, u < .4 ? 1 : 0), 0, 0, 7); g.clip("nonzero"); g.translate(m.kx, fy - 2.9 * r0 + v * 4.6 * r0); katzeMalen(g, r0, FELLE[0], { ...sicher, winkt: true }); g.restore(); }
    if (auf > 0) { g.strokeStyle = `rgba(25,230,216,${.9 * auf})`; g.lineWidth = 2.2; g.beginPath(); g.ellipse(m.kx, fy, b * auf, q * auf, 0, 0, PI); g.stroke(); }
  }

  // Neue Wörter: die Buchstaben rauschen durch den Schlauch, der Stutzen blitzt, der Tank steigt von strom.von auf voll
  function rechneStrom(dt) {
    if (!strom) { schwall = blitz = 0; return 1; }
    const s = strom.t += dt, d = strom.dauer; schwall = glatt(0, .35, s) * (1 - glatt(d - .7, d, s)); blitz = (.45 + .55 * Math.abs(Math.sin(s * 9))) * glatt(.4, .8, s) * (1 - glatt(d - .6, d - .1, s));
    if (s > d - .5 && !strom.voll) { strom.voll = true; cb.stromVoll?.(); } if (s > d) { strom = null; schwall = blitz = 0; cb.stromEnde?.(); return 1; } return lerp(strom.von, 1, glatt(.6, d - .4, s));
  }
  function zeichne(dt) {
    t += dt; const pegel = rechneStrom(dt); if (flug != null && !steht) flug += dt * tempo; const u = flug ?? -1, fliegt = u >= 0, k = m.h / 100, { fuss } = m, ein = EIN[art], v = u - ein, ende = dauer(); g.save(); g.scale(m.S, m.S);
    // v = Zeit seit dem Einsteigen: Zündung, dann senkrecht nach oben. Nichts wird kleiner, der Planet bleibt zurück.
    const auf = v < .6 ? 0 : 60 * (v - .6) ** 2 + 250 * Math.max(0, v - .85) ** 2.4, kam = Math.max(0, auf - m.h * .22), raus = 1500 * Math.max(0, v - 2.3) ** 2.2, feuer = fliegt ? glatt(0, .5, v) : 0;
    himmel(kam);
    if (v > 1.1) { const z = zufall(5), s = glatt(1.1, 2.3, v); g.lineWidth = 1.4; g.lineCap = "round"; for (let i = 0; i < 38; i++) { const x = z() * W, y = (z() * H * 1.4 + t * (500 + z() * 700)) % (H * 1.4) - H * .2, l = 14 + 74 * s * z(); g.strokeStyle = `rgba(210,225,255,${(.25 + .4 * z()) * s})`; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + l); g.stroke(); } }
    g.save(); sternbild(kam * .3); planet(m.planet[0], m.planet[1] + kam * .42, 29, Z.planet); g.restore();
    const rauch = (vorn) => { if (feuer <= 0) return; const z = zufall(9); for (let i = 0; i < 26; i++) { const a = z() * 6.28, d = z(), w = clamp((v - .1) / 1.5), r = (14 + 34 * z()) * w * (m.h / 330), x = m.rx + Math.cos(a) * d * 160 * w, y = fuss + 6 + Math.sin(a) * 18 * w - z() * 18 * w; if ((Math.sin(a) > 0) === vorn) schein(x, y, r * 1.6 + 1, "190,225,255", .4 * (1 - glatt(1.3, 2.4, v))); } };
    if (kam < H) { g.save(); g.translate(0, kam); boden(m.boden); if (feuer > 0) schein(m.rx, fuss, m.h * .9, "120,225,255", .35 * feuer * (1 - glatt(60, 420, auf))); platte(m.rx, fuss + 2, m.h * .285, !fliegt); rauch(false); g.restore(); }
    if (v < 0 && (u < 0 || art !== "buchstaben")) katzeVorn(u, fuss, k);
    const wackel = art === "laufen" && fliegt ? Math.sin((u - 2) * 34) * .012 * glatt(1.97, 2.03, u) * (1 - glatt(2.12, 2.4, u)) : 0, x = m.rx + Math.sin(t * 71) * feuer * (auf < 200 ? 1.4 : .5), y = fuss - 3 - (auf - kam) - raus;
    const blende = art === "beamen" ? ["beamen", glatt(1.15, 1.75, u)] : art === "buchstaben" ? ["buchstaben", glatt(1.35, 2.05, u)] : null, kopfHoch = !fliegt ? 0 : blende ? 1 : glatt(ein - .42, ein - .05, u);
    g.save(); g.translate(x, y); g.rotate(wackel); g.scale(k * (fliegt && u < .12 ? .97 : 1), k); if (!fliegt && !Z.matt) schein(0, -50, 78, "90,220,255", .16 + .07 * Math.sin(t * 3));
    rakete({ zahl: Z.zahl, pegel, anteil: clamp(Z.ziel ? Z.n / Z.ziel : 0), leer: !Z.ziel, matt: Z.matt, feuer: feuer * lerp(.34, 1.1, glatt(4, 130, auf)), innen: fliegt, blende, katze: kopfHoch, freut: v > .3 && v < 1.6, blinzelt: v > -.1 && v < .02 }); g.restore();
    if (v < 0 && u >= 0 && art === "buchstaben") katzeVorn(u, fuss, k);   // die Buchstaben fliegen vor der Rakete ins Fenster
    if (kam < H) { g.save(); g.translate(0, kam); rauch(true); schlauch(fliegt ? glatt(0, .7, u) : 0, k, dt); buch(m.bx, m.by, BUCH(m)); g.restore(); }
    if (u > ende - .5) { g.fillStyle = `rgba(8,10,44,${clamp((u - ende + .5) / .45)})`; g.fillRect(0, 0, W, H); const s = clamp((u - ende + .5) / .45); for (const [a, b, r] of STERNE) { g.globalAlpha = s * (.3 + .6 * r); kreis(a * W, b * H, .5 + r * r * 1.1, "#fff"); } g.globalAlpha = 1; }
    g.restore();
    if (steht) return;
    if (u > ende && !halt) { halt = t; cb.ende?.(); }
    if (halt && t - halt > 4) { flug = null; halt = 0; cb.zurueck?.(); }   // es ging doch nicht los: Rampe wieder zeigen
  }
  const lw = starteLeinwand(cv, { groesse(b, h) { m = rampeMasse(b, h); W = m.W; H = m.H; cb.groesse?.(b, h); }, zeichne }); lw.los();
  return { stop: lw.stop, setze(z) { Z = z; }, starte(schnell, wie) { if (flug != null) return; flug = 0; tempo = schnell ? 1.5 : 1; bits = null; const frei = EINSTIEGE.filter(x => x !== zuletzt); art = zuletzt = wie || frei[Math.floor(Math.random() * frei.length)]; if (strom) this.stromAus(); }, springe() { if (flug != null && !halt) flug = Math.max(flug, dauer() - .3); },
    /** n neue Wörter strömen ein; von = Füllstand davor (0..1) */
    stroeme(n, von = 1) { if (flug == null) strom = { t: strom ? Math.min(strom.t, .35) : 0, dauer: 2.2 + Math.min(n, 40) * .04, von: clamp(Math.max(.12, von)) }; }, stromAus() { if (!strom) return; const s = strom; strom = null; if (!s.voll) cb.stromVoll?.(); cb.stromEnde?.(); }, strom: () => !!strom,
    einstieg: () => art, setzeZeit(v, wie) { flug = v; steht = true; if (wie && wie !== art) { art = wie; bits = null; } }, fliegt: () => flug != null };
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
  g.strokeStyle = "rgba(225,235,255,.75)"; g.lineWidth = 1.2; for (const [i, j] of bild.L || []) if (P[i] && P[j]) { g.beginPath(); g.moveTo(...P[i]); g.lineTo(...P[j]); g.stroke(); } P.forEach(([x, y], i) => { const hell = !bild.z || bild.z[i] === "h"; g.fillStyle = "rgba(195,215,255,.25)"; g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); g.fillStyle = hell ? "#ffffff" : "#9fb0e6"; g.beginPath(); g.arc(x, y, hell ? 2 : 1.4, 0, 7); g.fill(); });
}
