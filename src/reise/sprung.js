// 682 „Katzensprung“ (Idee des Nutzers): die Katze steht auf einer Felsscholle über einem leuchtenden Nebelmeer. Oben steht ein Wort, von den Seiten treiben Schollen mit
// Übersetzungen herein; antippen = sie springt. Die richtige trägt sie, die anderen versinken, und es geht ein Stück höher – bis zur Rakete. Eine Uhr gibt es nicht: die Scholle
// unter ihr bekommt Risse und bröckelt. Falsche Scholle: sie sinkt, die Katze rettet sich zurück (der erste Fehler ist frei). Zweimal falsch oder zu spät: sie fällt,
// ein Ballon trägt sie auf die richtige Scholle, und das Wort kommt später noch einmal.
import { FELLE, katzeMalen, kopfMalen } from "./weltraumkatze.js";
import { blatt, KOPF_Y, clamp, frageSchild, hsl, lerp, machSterne, mische, rnd, sterneMalen, textFeld } from "./spielbau.js";
import { machWertung, waehlePaare } from "./paarspiel.js";
import { UNTEN, kurzeZuerst, weich } from "./paarbuehne.js";
import { kugel, licht, spielRahmen } from "./spielrahmen.js";
import { hellText, himmel, nach, weg, zufall } from "./strombild.js";

export const SP_WOERTER = 12;
/** Sekunden, bis die Scholle unter der Katze bricht: anfangs viel Zeit, zur Rakete hin weniger */
export const haelt = (schritt, n) => lerp(10.5, 6.5, clamp(schritt / Math.max(1, n - 1)));
/** Plätze der Schollen: [Ort neben der Mitte in Anteilen der Breite, Höhe im Feld 0 = oben … 1 = unten] */
export const PLAETZE = { 3: [[[-.255, .41], [.255, .35], [.02, .1]], [[.255, .41], [-.255, .34], [-.02, .1]]], 4: [[[-.25, .42], [.25, .37], [-.245, .15], [.255, .1]], [[.25, .42], [-.25, .37], [.245, .15], [-.255, .1]]] };
/** Antworten einer Runde: die richtige und lauter andere, nie das Wort der Scholle, auf der die Katze steht */
export function auswahl(anzahl, p, unter, menge) { return mische([p, ...mische(Array.from({ length: anzahl }, (_, i) => i).filter(i => i !== p && i !== unter)).slice(0, menge - 1)]); }

// drei Stimmungen wechseln sich ab: Himmel, Nebelmeer (hinten, Mitte, vorn), Farbton der Schollen
const STIMMUNG = [
  { himmel: ["#0a0b34", "#251762", "#6a2f8e"], schein: ["150,90,255", "255,120,190"], see: ["#5a3bb8", "#a0489f", "#f07fa6"], saum: "255,190,215", ton: [262, 228, 300, 244] },
  { himmel: ["#051029", "#0c2c5c", "#176f86"], schein: ["60,150,255", "90,255,220"], see: ["#1b5a9c", "#1f8f9e", "#6fe3c4"], saum: "190,255,235", ton: [208, 188, 232, 252] },
  { himmel: ["#120a30", "#4a1c5c", "#a8475a"], schein: ["255,110,130", "255,190,110"], see: ["#7c2f6e", "#cf5a62", "#ffb36b"], saum: "255,228,180", ton: [322, 282, 346, 262] },
];
let stimmungen = [];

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

export function starteSprung(cv, inhalt, cb = {}) {
  if (!stimmungen.length) stimmungen = mische([0, 1, 2]); const nr = stimmungen.pop(), ST = STIMMUNG[nr];
  return spielRahmen(cv, cb, R => {
    const g = R.g, paare = waehlePaare(kurzeZuerst(inhalt.paare), 24), n = Math.min(SP_WOERTER, paare.length), wertung = machWertung(paare.map(p => p.key)), stand = Array(n).fill("offen"), warte = Array.from({ length: n }, (_, i) => i), nochmal = new Set(), HST = machSterne(150), PLAN = Array.from({ length: 3 }, (_, i) => ({ x: [.86, .12, .62][i], y: [.2, .44, .3][i], r: [.1, .05, .03][i], h: ST.ton[i] + 20 }));
    // Z = was gerade geschieht: wahl, sprung (zu ziel), zurueck, fall, rettung, roll (das Bild rückt nach), rakete
    let S = [], basis = null, p = -1, Z = { art: "start", t: 0 }, uhr = 0, frist = 10, patzer = 0, hilf = 0, schritt = 0, blase = null, seit = 0, nummer = 0, hoehe = 0; const steine = [];
    const M = () => { const { W, H } = R, bb = Math.min(W, 560), oben = KOPF_Y + 66, spanne = H - UNTEN - oben, k = clamp(spanne / 560, .72, 1.15); return { W, H, bb, oben, spanne, k, b: Math.min(bb * .435, 215), r: 19 * k, by: oben + spanne * .79, see: lerp(H * .875, H * .95, hoehe) }; };
    const neu = (q, x, y, von = 0, warteT = 0) => ({ q, x, y, von, ab: R.UHR + warteT, k: ++nummer, h: ST.ton[nummer % 4], ph: Math.random() * 6.3, zust: "da" });
    /** wo eine Scholle gerade ist: { x, y, w } – hereintreiben, wiegen, versinken */
    function ort(m, s) {
      const u = weich(clamp((R.UHR - s.ab) / .8)), sink = s.zust === "sinkt" ? Math.max(0, R.UHR - s.ts) : 0, bebt = s === basis && Z.art === "wahl" ? clamp((uhr / frist - .72) / .28) : 0;
      return { x: m.W / 2 + s.x * m.bb + (s.von ? (1 - u) * s.von * (m.W * .75) : 0) + Math.sin(R.UHR * 46) * 1.8 * bebt, y: m.oben + s.y * m.spanne + Math.sin(R.UHR * 1.3 + s.ph) * 3 + sink * 40 + sink * sink * 330 + (s.gedrueckt ? Math.sin(clamp((R.UHR - s.gedrueckt) / .35) * Math.PI) * 9 : 0), w: Math.sin(R.UHR * .8 + s.ph) * .012 + sink * .25 * (s.k % 2 ? 1 : -1), da: u };
    }
    const sage = (t, d = 2.2, ab = 0) => { blase = { t, ab: R.UHR + ab, bis: R.UHR + ab + d }; };
    function frage() {
      if (!warte.length) { Z = { art: "rakete", t: R.UHR }; R.froh = R.UHR; R.schluss("Mit einem Katzensprung am Ziel!", 4.3); return; }
      p = warte.shift(); const menge = Math.min(schritt < 4 ? 3 : 4, paare.length - 1), O = PLAETZE[Math.max(3, menge)][rnd(2)], A = auswahl(paare.length, p, basis.q, menge), L = mische(O.map((_, i) => i)); A.forEach((q, i) => { const [x, y] = O[L[i]]; S.push(neu(q, x, y, Math.abs(x) < .1 ? (i % 2 ? 1 : -1) : Math.sign(x), .08 * i)); });
      uhr = 0; frist = haelt(schritt, n) + (schritt ? 0 : 2.5); patzer = hilf = 0; seit = R.UHR; Z = { art: "wahl", t: R.UHR };
    }
    const sinke = (s, t = 0) => { if (s.zust === "da") { s.zust = "sinkt"; s.ts = R.UHR + t; } };
    /** die Katze steht auf der richtigen Scholle: alles andere versinkt, das Bild rückt nach */
    function gelandet(s) { s.gedrueckt = R.UHR; S.forEach((q, i) => { if (q !== s) sinke(q, .05 + (i % 4) * .07); }); basis = s; schritt++; Z = { art: "roll", t: R.UHR, y0: s.y }; }
    function falle() {   // zu spät oder zweimal falsch
      if (patzer < 2) wertung.falsch(paare[p].key); if (!nochmal.has(p)) { nochmal.add(p); warte.push(p); } else wertung.richtig(paare[p].key); stand[p] = false; R.uff = R.UHR; const m = M(), [x, y] = katzeOrt(m); if (basis.zust === "da") { broeckle(m, basis, 16); sinke(basis); } Z = { art: "fall", t: R.UHR, x, y }; sage(`${paare[p].frage} – ${paare[p].antwort}`, 3.2, .7);
    }
    function broeckle(m, s, zahl) { const o = ort(m, s); for (let i = 0; i < zahl && steine.length < 60; i++) steine.push({ x: o.x + (Math.random() - .5) * m.b * .8, y: o.y + (40 + Math.random() * 25) * m.k, vx: (Math.random() - .5) * 60, vy: Math.random() * 30, r: (2 + Math.random() * 5) * m.k, w: Math.random() * 6, dw: (Math.random() - .5) * 8, h: s.h, t: 0 }); }
    const richtige = () => S.find(s => s.q === p && s.zust === "da");
    /** Füße der Katze [x, y, Drehung, fliegt] */
    function katzeOrt(m) {
      const t = R.UHR - Z.t, auf = s => { const o = ort(m, s); return [o.x, o.y + 2 * m.k]; }, bogen = (a, b, u, h) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u) - Math.sin(u * Math.PI) * h, Math.sin(u * Math.PI) * Math.sign(b[0] - a[0]) * .22, u > .04 && u < .96];
      if (Z.art === "sprung") return bogen(auf(basis), auf(Z.ziel), clamp(t / .5), 62 * m.k); if (Z.art === "zurueck") return t < .2 ? [...auf(Z.ziel), 0, false] : bogen(Z.ab ||= auf(Z.ziel), auf(basis), clamp((t - .2) / .5), 74 * m.k);
      if (Z.art === "fall") return [Z.x, Math.min(m.see + 60, Z.y + 60 * t + 560 * t * t), t * 1.6, true];
      if (Z.art === "rettung") { const u = weich(clamp(t / 1.5)), z = auf(Z.ziel), x0 = clamp(Z.x, 50, m.W - 50); return [lerp(x0, z[0], weich(clamp(u * 1.4 - .4))), lerp(m.see + 60, z[1], Math.min(1, u * 1.12)) - Math.sin(u * Math.PI) * 26, Math.sin(R.UHR * 3) * .08, true]; }
      return [...auf(basis), 0, false];
    }
    function lauf(dt) {
      const m = M(), t = R.UHR - Z.t; if (!basis) { basis = neu(-1, 0, .79); basis.ab = -9; }
      if (Z.art === "start") { if (R.UHR > .7) { sage("Spring auf die richtige Scholle!", 3.6, .5); frage(); } }
      else if (Z.art === "wahl") { if (R.UHR - seit > .7) uhr += dt; const v = uhr / frist; if (Math.random() < dt * (v > .25 ? 1 + v * 9 : 0)) broeckle(m, basis, 1); if (v >= 1) falle(); }
      else if (Z.art === "sprung") {
        if (t > .5) { const s = Z.ziel; if (s.q === p) { wertung.richtig(paare[p].key); if (!nochmal.has(p)) stand[p] = !patzer && !hilf; R.froh = R.UHR; const o = ort(m, s); R.funken.streue(o.x, o.y, 46, 22, 1); gelandet(s); } else { s.gedrueckt = R.UHR; wertung.falsch(paare[p].key); patzer++; R.uff = R.UHR; broeckle(m, s, 7); sinke(s, .12); if (patzer > 1) falle(); else { Z = { art: "zurueck", t: R.UHR, ziel: s }; sage(`${paare[s.q].antwort} heißt ${paare[s.q].frage}`, 2.4, .4); } } } }
      else if (Z.art === "zurueck") { if (t > .72) { basis.gedrueckt = R.UHR; uhr = Math.min(uhr, frist - 2.5); Z = { art: "wahl", t: R.UHR }; } }
      else if (Z.art === "fall") { if (t > 1.05) { const s = richtige(); Z = { art: "rettung", t: R.UHR, ziel: s, x: Z.x }; R.funken.streue(clamp(Z.x, 50, m.W - 50), m.see, 330, 14, 1); } }
      else if (Z.art === "rettung") { if (t > 1.55) { const o = ort(m, Z.ziel); R.funken.streue(o.x, o.y - m.r * 5.4, 340, 16, .9); gelandet(Z.ziel); } }
      else if (Z.art === "roll") { const u = weich(clamp((t - .12) / .75)), y = lerp(Z.y0, .79, u), d = y - basis.y; basis.y = y; for (const s of S) if (s !== basis) s.y += d; hoehe = lerp(hoehe, clamp(schritt / n), 1 - Math.exp(-dt * 3)); if (t > .92) { S = [basis]; frage(); } }
      S = S.filter(s => s === basis || s.zust === "da" || R.UHR - s.ts < 2); for (let i = steine.length - 1; i >= 0; i--) { const s = steine[i]; s.t += dt; s.vy += 520 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.w += s.dw * dt; if (s.y > m.see + 30) steine.splice(i, 1); }
    }

    // ── Bild ──
    function kulisse(m) {
      const { W, H } = m, t = R.UHR; himmel(g, m, [0, ST.himmel[0]], [.55, ST.himmel[1]], [1, ST.himmel[2]]); licht(g, W * .85, H * .22, m.bb * .8, ST.schein[0], .3); licht(g, W * .1, H * .55, m.bb * .8, ST.schein[1], .2); sterneMalen(g, W, H * .85, HST, t);
      for (const q of PLAN) { const y = H * (q.y + hoehe * .3 * (.4 + q.r * 5)), r = q.r * m.bb; g.globalAlpha = .55; kugel(g, W * q.x, y, r, q.h, 45, 46); g.globalAlpha = 1; }
    }
    /** Nebelmeer: drei Wogen; die vorderste verdeckt, was versinkt */
    function meer(m, vorn) {
      const { W, H } = m, t = R.UHR; for (const i of vorn ? [2] : [0, 1]) { const y0 = m.see + [-20, -5, 13][i], hub = [9, 8, 7][i] * m.k, f = x => y0 + Math.sin(x / W * (5 + i * 1.7) + t * (.35 + i * .16) * (i % 2 ? -1 : 1) + i * 2) * hub + Math.sin(x / W * 13 + t * .6 + i) * hub * .35, v = nach(g, 0, y0 - 14, 0, H, [0, ST.see[i]], [1, ST.himmel[0]]);
        g.globalAlpha = [.6, .72, .86][i]; g.fillStyle = v; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W + 12; x += 12) g.lineTo(x, f(x)); g.lineTo(W + 12, H); g.fill(); g.globalAlpha = 1; for (let j = 0; j < 3; j++) { const x = W * ((j * .37 + i * .21 + t * .012 * (i % 2 ? -1 : 1) + 2) % 1); g.save(); g.translate(x, f(x) + 9); g.scale(1, .24); licht(g, 0, 0, W * .28, ST.saum, .34); g.restore(); } }
    }
    function scholle(m, s, wort = true) {
      const o = ort(m, s), loesung = s.q === p && (Z.art === "fall" || Z.art === "rettung"), hin = hilf && s.q === p && Z.art === "wahl" ? .55 + .45 * Math.sin((R.UHR - hilf) * 6) : 0, matt = s.zust === "sinkt" ? clamp(1 - (R.UHR - s.ts - .5) / .8) : 1; if (matt <= 0 || o.y > m.H + 40) return;
      const key = `${Math.round(m.b)}/${m.k}`; if (s.key !== key) { s.key = key; s.bild = schollenBild(m.b, m.k, s.h, s.k); s.gr = 0; } g.save(); g.globalAlpha = matt; g.translate(o.x, o.y); g.rotate(o.w);
      g.save(); g.translate(0, 30 * m.k); g.scale(1, .5); licht(g, 0, 0, m.b * .78, loesung || hin || (s === basis && s.q >= 0) ? "255,214,120" : ST.schein[0], loesung ? .9 : hin || (s === basis && s.q >= 0 ? .4 : .28)); g.restore(); g.drawImage(s.bild, -s.bild.mx, -s.bild.my, s.bild.b, s.bild.h);
      if (s === basis) risse(m, s, Z.art === "wahl" || Z.art === "sprung" || Z.art === "zurueck" ? clamp(uhr / frist) : 0);
      if (wort && s.q >= 0) { g.translate(0, 26 * m.k); g.fillStyle = s.zust === "sinkt" && s.q !== p ? "rgba(120,20,60,.5)" : "rgba(12,7,46,.42)"; g.beginPath(); g.roundRect(-m.b / 2 + 11, -16 * m.k, m.b - 22, 32 * m.k, 13 * m.k); g.fill(); hellText(g, s, paare[s.q].antwort, m.b - 38, 22 * Math.min(1, m.k + .08)); } g.restore();
    }
    /** Risse, die mit der Zeit wachsen und glühen */
    function risse(m, s, v) {
      if (v < .12) return; g.lineCap = "round"; g.lineJoin = "round"; for (let i = 0; i < 7; i++) { const u = clamp((v - .1 - i * .1) / .28); if (u <= 0) continue; const x0 = (zufall(s.k * 5 + i) - .5) * m.b * .86, L = [[x0, -4 * m.k]]; for (let j = 1; j <= 5; j++) L.push([x0 + (zufall(s.k * 7 + i * 11 + j) - .5) * 26 * m.k, -4 * m.k + j * 13 * m.k]); const E = L.slice(0, 1 + Math.ceil(u * 5)); for (const [b, c] of [[5, `rgba(255,150,70,${.3 * u})`], [1.8, `rgba(255,228,170,${.5 + .5 * v})`]]) { g.lineWidth = b * m.k; g.strokeStyle = c; g.beginPath(); E.forEach((q, j) => j ? g.lineTo(...q) : g.moveTo(...q)); g.stroke(); } }
    }
    function katze(m) {
      const [x, y, w = 0, fliegt] = katzeOrt(m), r = m.r, froh = R.UHR >= R.froh && R.UHR - R.froh < 1.1, uff = R.UHR - R.uff < 1.4, eng = Z.art === "wahl" ? clamp((uhr / frist - .6) / .4) : 0; if (Z.art === "fall" && y >= m.see + 58) return;
      if (Z.art === "rettung") { const bx = x, by = y - r * 6.2; g.strokeStyle = "rgba(240,235,255,.8)"; g.lineWidth = 1.6; g.beginPath(); g.moveTo(bx, by + r * 1.9); g.quadraticCurveTo(bx + 5, y - r * 3.8, x, y - r * 2.6); g.stroke(); licht(g, bx, by, r * 3.4, "255,140,180", .5); kugel(g, bx, by, r * 1.95, 338, 78, 62); g.fillStyle = "#b8406e"; g.beginPath(); g.moveTo(bx - 4, by + r * 2.1); g.lineTo(bx + 4, by + r * 2.1); g.lineTo(bx, by + r * 1.85); g.fill(); }
      const steht = Z.art !== "fall" && Z.art !== "rettung", huepf = froh && !fliegt ? Math.abs(Math.sin(R.UHR * 7)) * 5 : 0; g.save(); g.translate(x, y - huepf - r * 1.4); g.rotate(w); g.translate(0, -r * 1.5); katzeMalen(g, r, FELLE[0], { t: R.UHR, freut: froh || (fliegt && steht), frei: !!fliegt, winkt: froh, sorge: uff ? .9 : eng * .8, blinzelt: R.UHR % 3.7 < .12, blick: [0, -.8], schweif: 1 }); g.restore();
      if (blase && R.UHR > blase.ab && R.UHR < blase.bis && steht) { const u = weich(clamp((R.UHR - blase.ab) / .2)), re = x < m.W / 2 + 4, b = Math.min(210, (re ? m.W - x : x) - r * 1.6 - 12), bx = re ? x + r * 1.6 + b / 2 : x - r * 1.6 - b / 2, h = 46, by = y - r * 2.6; g.save(); g.globalAlpha = u; g.fillStyle = "#eef1ff"; g.beginPath(); g.roundRect(bx - b / 2, by - h / 2, b, h, 18); g.fill(); const d = re ? -1 : 1; g.beginPath(); g.moveTo(bx + d * (b / 2 - 2), by - 6); g.lineTo(bx + d * (b / 2 + 9), by + 3); g.lineTo(bx + d * (b / 2 - 2), by + 10); g.fill(); textFeld(g, blase.t, bx, by + 1, b - 22, h - 8, 16, "#15123f", 800); g.restore(); }
    }
    /** Ziel: die Rakete kommt auf ihrer Scholle ins Bild, die Katze springt hinein, und sie hebt ab */
    function rakete(m) {
      const t = R.UHR - Z.t, an = weich(clamp(t / .9)), zx = m.W / 2 + (basis.x > 0 ? -.2 : .2) * m.bb, zy = m.oben + m.spanne * lerp(-.3, .5, an) + Math.sin(R.UHR * 1.2) * 2, s = 1.12 * m.k, ab = Math.max(0, t - 2.25), y = zy - 46 * s - ab * ab * 330, feuer = clamp((t - 1.95) / .3); R.platte ||= schollenBild(m.b, m.k, ST.ton[1], 77);
      g.save(); g.translate(zx, zy); g.save(); g.scale(1, .4); licht(g, 0, 20, m.b * .8, "255,214,120", .45); g.restore(); g.drawImage(R.platte, -R.platte.mx, -R.platte.my, R.platte.b, R.platte.h); g.restore();
      g.save(); g.translate(zx + (feuer && !ab ? Math.sin(R.UHR * 50) * 1.2 : 0), y); g.scale(s, s); if (feuer) { licht(g, 0, 62, 60, "255,170,80", .9 * feuer); const l = (34 + 8 * Math.sin(R.UHR * 30) + 40 * clamp(ab)) * feuer; g.fillStyle = nach(g, 0, 44, 0, 48 + l, [0, "#fff6d0"], [.4, "#ffb84d"], [1, "rgba(255,90,60,0)"]); g.beginPath(); g.moveTo(-13, 44); g.quadraticCurveTo(-8, 50 + l * .6, 0, 50 + l); g.quadraticCurveTo(8, 50 + l * .6, 13, 44); g.fill(); }
      for (const d of [-1, 1]) { g.fillStyle = nach(g, 0, 4, 0, 48, [0, "#3fe6d6"], [1, "#0e8f98"]); g.beginPath(); g.moveTo(d * 21, 6); g.bezierCurveTo(d * 42, 18, d * 44, 34, d * 40, 50); g.quadraticCurveTo(d * 30, 38, d * 17, 38); g.fill(); }
      g.fillStyle = "#59628f"; g.beginPath(); g.roundRect(-13, 36, 26, 11, 4); g.fill(); g.fillStyle = nach(g, -26, 0, 26, 0, [0, "#ffffff"], [.45, "#eef0ff"], [1, "#a3abdc"]); g.beginPath(); g.moveTo(0, -74); g.bezierCurveTo(32, -44, 32, 6, 18, 40); g.lineTo(-18, 40); g.bezierCurveTo(-32, 6, -32, -44, 0, -74); g.fill(); g.save(); g.clip(); g.fillStyle = nach(g, -20, 0, 20, 0, [0, "#54f0df"], [1, "#0f9aa2"]); g.fillRect(-40, -80, 80, 36); g.fillRect(-40, 27, 80, 6); g.restore();
      g.fillStyle = "#c3cbf0"; g.beginPath(); g.arc(0, -16, 18.5, 0, 7); g.fill(); g.fillStyle = t > 1.6 ? "#3b4ea8" : "#1a2160"; g.beginPath(); g.arc(0, -16, 15.5, 0, 7); g.fill(); if (t > 1.6) { g.save(); g.beginPath(); g.arc(0, -16, 15.5, 0, 7); g.clip(); g.translate(0, -13); kopfMalen(g, 13, FELLE[0], { freut: true, blinzelt: false, blick: [0, 0] }); g.restore(); } g.restore();
      if (t < 1.62) { const u = clamp((t - 1.02) / .6), o = ort(m, basis), r = m.r * lerp(1, .55, u), x = lerp(o.x, zx, u), yy = lerp(o.y + 2 * m.k, zy - 46 * s, u) - Math.sin(u * Math.PI) * 70 * m.k; g.save(); g.translate(x, yy - 2.9 * r); katzeMalen(g, r, FELLE[0], { t: R.UHR, freut: true, frei: u > 0, winkt: true, blinzelt: false, blick: [0, -.8], schweif: 1 }); g.restore(); }
    }
    function zeichne(dt) {
      lauf(dt); const m = M(), ziel = Z.art === "rakete"; kulisse(m); meer(m, false); for (const s of S) if (s !== basis) scholle(m, s); if (basis) scholle(m, basis);
      for (const s of steine) { g.save(); g.translate(s.x, s.y); g.rotate(s.w); g.fillStyle = hsl(s.h, 42, 46); weg(g, [[-s.r, -s.r * .4], [s.r * .2, -s.r], [s.r, 0], [s.r * .3, s.r * .9], [-s.r * .8, s.r * .6]]); g.fill(); g.restore(); }
      const taucht = Z.art === "fall" || (Z.art === "rettung" && R.UHR - Z.t < .35); if (ziel) rakete(m); if (taucht) katze(m); meer(m, true); if (!taucht && !ziel) katze(m);
      if (p >= 0 && !ziel) frageSchild(g, m.W, paare[p].frage, { u: Z.art === "roll" && R.UHR - Z.t > .7 ? 1 - clamp((R.UHR - Z.t - .7) / .2) : clamp((R.UHR - seit) / .25), zustand: Z.art === "roll" && stand[p] !== false ? "gut" : Z.art === "fall" || Z.art === "rettung" ? "falsch" : "" });
    }
    const treffer = (m, x, y) => S.filter(s => s !== basis && s.zust === "da").map(s => ({ s, o: ort(m, s) })).filter(({ o }) => o.da > .55 && Math.abs(x - o.x) < m.b / 2 + 8 && y > o.y - 24 * m.k && y < o.y + 74 * m.k).sort((a, b) => Math.hypot(a.o.x - x, a.o.y + 25 - y) - Math.hypot(b.o.x - x, b.o.y + 25 - y))[0]?.s;
    return { spielbar: n >= 4, katze: false, bild: { ausMitte: true }, sterne: () => stand.filter(x => x === true).length, n: () => n, ergebnis: () => wertung.ergebnis(), punkte: () => stand.map((x, i) => i === p && x === "offen" ? "jetzt" : x), zeichne,
      ab(x, y) { if (Z.art !== "wahl") return; const s = treffer(M(), x, y); if (s) { Z = { art: "sprung", t: R.UHR, ziel: s }; if (blase) blase.bis = R.UHR; } },
      tipp() { if (Z.art !== "wahl" || hilf) return; hilf = R.UHR; wertung.tipp(paare[p].key); },
      raeume() { for (const s of S) if (s.bild) s.bild.width = 0; },
      zustand() {
        const m = M(), punkt = s => { const o = ort(m, s); return [[o.x, o.y + 24 * m.k]]; }, bereit = Z.art === "wahl" && R.UHR - seit > .95, r = bereit && richtige(), f = bereit && S.find(s => s !== basis && s.zust === "da" && s.q !== p);
        return { spiel: "sprung", welt: `stimmung${nr}`, rest: warte.length + (Z.art === "rakete" || Z.art === "roll" ? 0 : 1), was: Z.art, frage: paare[p]?.frage, uhr, frist, schollen: S.filter(s => s.zust === "da").map(s => ({ ...ort(m, s), text: paare[s.q]?.antwort, b: m.b })), taps: r ? punkt(r) : null, falsche: f ? punkt(f) : null };
      } };
  });
}
