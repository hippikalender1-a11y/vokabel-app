// 682 „Katzensprung“ (Idee des Nutzers): die Katze steht auf einer Felsscholle über einem leuchtenden Nebelmeer. Oben steht ein Wort, von den Seiten treiben Schollen mit
// Übersetzungen herein; antippen = sie springt. Die richtige trägt sie, die anderen versinken, und es geht ein Stück höher – bis zur Rakete. Eine Uhr gibt es nicht: die Scholle
// unter ihr bekommt Risse und bröckelt. Falsche Scholle: sie sinkt, die Katze rettet sich zurück (der erste Fehler ist frei). Zweimal falsch oder zu spät: sie fällt,
// ein Ballon trägt sie auf die richtige Scholle, und das Wort kommt später noch einmal.
import { FELLE, katzeMalen, kopfMalen } from "./weltraumkatze.js";
import { KOPF_Y, clamp, hsl, lerp, mische, rnd } from "./spielbau.js";
import { fahrt, machAufstieg, schollenBild } from "./aufstieg.js";
import { JUBEL, jubelHinten, jubelVorn, staerke } from "./sprungjubel.js";
import { machWertung, waehlePaare } from "./paarspiel.js";
import { UNTEN, kurzeZuerst, weich } from "./paarbuehne.js";
import { sprechblase } from "./knopf.js";
import { hinweisWort } from "./tipp.js";
import { kugel, licht, spielRahmen } from "./spielrahmen.js";
import { hellText, nach, weg, zufall } from "./strombild.js";

export const SP_WOERTER = 12;
/** Sekunden, bis die Scholle unter der Katze bricht: anfangs viel Zeit, zur Rakete hin weniger */
export const haelt = (schritt, n) => lerp(10.5, 6.5, clamp(schritt / Math.max(1, n - 1)));
/** Dauer eines Sprungs und der Kamerafahrt, die schon im Absprung sanft beginnt (684) */
const SPRUNG = .6, FAHRT = [.1, 1.3];
/** Plätze der Schollen: [Ort neben der Mitte in Anteilen der Breite, Höhe im Feld 0 = oben … 1 = unten] */
export const PLAETZE = { 3: [[[-.255, .41], [.255, .35], [.02, .1]], [[.255, .41], [-.255, .34], [-.02, .1]]], 4: [[[-.25, .42], [.25, .37], [-.245, .15], [.255, .1]], [[.25, .42], [-.25, .37], [.245, .15], [-.255, .1]]] };
/** Antworten einer Runde: die richtige und lauter andere, nie das Wort der Scholle, auf der die Katze steht */
export function auswahl(anzahl, p, unter, menge) { return mische([p, ...mische(Array.from({ length: anzahl }, (_, i) => i).filter(i => i !== p && i !== unter)).slice(0, menge - 1)]); }

// drei Stimmungen wechseln sich ab: Himmel unten und oben am Ziel, Nebelmeer (hinten, Mitte, vorn), Farbton der Schollen
const STIMMUNG = [
  { himmel: ["#0a0b34", "#251762", "#6a2f8e"], oben: ["#04041c", "#0d1148", "#33206e"], schein: ["150,90,255", "255,120,190"], see: ["#5a3bb8", "#a0489f", "#f07fa6"], saum: "255,190,215", ton: [262, 228, 300, 244] },
  { himmel: ["#051029", "#0c2c5c", "#176f86"], oben: ["#030818", "#0d1a4a", "#2b2f7c"], schein: ["60,150,255", "90,255,220"], see: ["#1b5a9c", "#1f8f9e", "#6fe3c4"], saum: "190,255,235", ton: [208, 188, 232, 252] },
  { himmel: ["#120a30", "#4a1c5c", "#a8475a"], oben: ["#07051f", "#1d1250", "#5a2468"], schein: ["255,110,130", "255,190,110"], see: ["#7c2f6e", "#cf5a62", "#ffb36b"], saum: "255,228,180", ton: [322, 282, 346, 262] },
];
let stimmungen = [];

export function starteSprung(cv, inhalt, cb = {}) {
  if (!stimmungen.length) stimmungen = mische([0, 1, 2]); const nr = stimmungen.pop(), ST = STIMMUNG[nr];
  return spielRahmen(cv, cb, R => {
    const g = R.g, paare = waehlePaare(kurzeZuerst(inhalt.paare), 24), n = Math.min(SP_WOERTER, paare.length), wertung = machWertung(paare.map(p => p.key)), stand = Array(n).fill("offen"), warte = Array.from({ length: n }, (_, i) => i), nochmal = new Set(), welt = machAufstieg(ST, nr);
    // Z = was gerade geschieht: wahl, sprung (zu ziel), zurueck, fall, rettung, roll (das Bild rückt nach), rakete
    let S = [], basis = null, p = -1, Z = { art: "start", t: 0 }, uhr = 0, frist = 10, patzer = 0, hilf = 0, wink = false, schritt = 0, blase = null, seit = 0, nummer = 0; const steine = [];
    // Kamera: hoch = Weg nach oben, kv = Tempo, folge = { s: Scholle, die sie an ihren Platz unten holt, t, y0 }
    let jubelArten = [], hoch = 0, kv = 0, folge = null; const folgeAuf = s => { if (folge?.s !== s) folge = { s, t: 0, y0: s.y }; };
    const M = () => { const { W, H } = R, bb = Math.min(W, 560), oben = KOPF_Y + 66, spanne = H - UNTEN - oben, k = clamp(spanne / 560, .72, 1.15); return { W, H, bb, oben, spanne, k, b: Math.min(bb * .435, 215), r: 19 * k, by: oben + spanne * .79, see: Math.min(H + 50, H * .875 + hoch * spanne * .6) }; };
    const neu = (q, x, y, von = 0, warteT = 0) => ({ q, x, y, von, ab: R.UHR + warteT, k: ++nummer, h: ST.ton[nummer % 4], ph: Math.random() * 6.3, zust: "da" });
    /** wo eine Scholle gerade ist: { x, y, w } – hereintreiben, wiegen, versinken */
    function ort(m, s) {
      const u = weich(clamp((R.UHR - s.ab) / .8)), sink = s.zust === "sinkt" ? Math.max(0, R.UHR - s.ts) : 0, bebt = s === basis && Z.art === "wahl" ? clamp((uhr / frist - .72) / .28) : 0;
      return { x: m.W / 2 + s.x * m.bb + (s.von ? (1 - u) * s.von * (m.W * .75) : 0) + Math.sin(R.UHR * 46) * 1.8 * bebt, y: m.oben + s.y * m.spanne + Math.sin(R.UHR * 1.3 + s.ph) * 3 + sink * 40 + sink * sink * 330 + (s.gedrueckt ? Math.sin(clamp((R.UHR - s.gedrueckt) / .35) * Math.PI) * 9 : 0), w: Math.sin(R.UHR * .8 + s.ph) * .012 + sink * .25 * (s.k % 2 ? 1 : -1), da: u };
    }
    const sage = (t, d = 2.2, ab = 0) => { blase = { t, ab: R.UHR + ab, bis: R.UHR + ab + d }; };
    function frage() {
      if (!warte.length) { Z = { art: "rakete", t: R.UHR }; R.froh = R.UHR + .5; sage("Spring zur Rakete!", 60, 1); return; }
      p = warte.shift(); const menge = Math.min(schritt < 4 ? 3 : 4, paare.length - 1), O = PLAETZE[Math.max(3, menge)][rnd(2)], A = auswahl(paare.length, p, basis.q, menge), L = mische(O.map((_, i) => i)); A.forEach((q, i) => { const [x, y] = O[L[i]]; S.push(neu(q, x, y, Math.abs(x) < .1 ? (i % 2 ? 1 : -1) : Math.sign(x), .08 * i)); });
      uhr = 0; frist = haelt(schritt, n) + (schritt ? 0 : 2.5); patzer = hilf = 0; wink = false; seit = R.UHR; Z = { art: "wahl", t: R.UHR };
    }
    const sinke = (s, t = 0) => { if (s.zust === "da") { s.zust = "sinkt"; s.ts = R.UHR + t; } };
    /** die Katze steht auf der richtigen Scholle: alles andere versinkt, das Bild rückt nach */
    function gelandet(s) { s.gedrueckt = R.UHR; if (!S.includes(basis)) S.push(basis); S.forEach((q, i) => { if (q !== s) sinke(q, .05 + (i % 4) * .07); }); folgeAuf(s); basis = s; schritt++; Z = { art: "roll", t: R.UHR }; }
    /** die Kamera zieht d nach oben: alles in der Welt rückt nach unten */
    function hinauf(d) { const m = M(); hoch += d; for (const s of S) s.y += d; if (!S.includes(basis)) basis.y += d; for (const s of steine) s.y += d * m.spanne; }
    /** weich nachfahren, schon während des Sprungs */
    function kamera(dt) { if (!folge) return; folge.t += dt; const d = lerp(folge.y0, .79, fahrt(folge.t / FAHRT[1])) - folge.s.y; kv = dt ? d / dt : 0; hinauf(d); }
    function falle() {   // zu spät oder zweimal falsch
      if (patzer < 2) wertung.falsch(paare[p].key); if (!nochmal.has(p)) { nochmal.add(p); warte.push(p); } else wertung.richtig(paare[p].key); stand[p] = false; R.uff = R.UHR; const m = M(), [x, y] = katzeOrt(m); if (basis.zust === "da") { broeckle(m, basis, 16); sinke(basis); } Z = { art: "fall", t: R.UHR, x, y }; sage(`${paare[p].frage} – ${paare[p].antwort}`, 3.2, .7);
    }
    function broeckle(m, s, zahl) { const o = ort(m, s); for (let i = 0; i < zahl && steine.length < 60; i++) steine.push({ x: o.x + (Math.random() - .5) * m.b * .8, y: o.y + (40 + Math.random() * 25) * m.k, vx: (Math.random() - .5) * 60, vy: Math.random() * 30, r: (2 + Math.random() * 5) * m.k, w: Math.random() * 6, dw: (Math.random() - .5) * 8, h: s.h, t: 0 }); }
    const richtige = () => S.find(s => s.q === p && s.zust === "da");
    /** Füße der Katze [x, y, Drehung, fliegt] */
    function katzeOrt(m) {
      const t = R.UHR - Z.t, auf = s => { const o = ort(m, s); return [o.x, o.y + 2 * m.k]; }, bogen = (a, b, u, h) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u) - Math.sin(u * Math.PI) * h, Math.sin(u * Math.PI) * Math.sign(b[0] - a[0]) * .22, u > .04 && u < .96];
      if (Z.art === "sprung") return bogen(auf(basis), auf(Z.ziel), (u => lerp(u, weich(u), .55))(clamp(t / SPRUNG)), 62 * m.k); if (Z.art === "zurueck") return t < .2 ? [...auf(Z.ziel), 0, false] : bogen(Z.ab ||= auf(Z.ziel), auf(basis), clamp((t - .2) / .5), 74 * m.k);
      if (Z.art === "fall") return [Z.x, Math.min(m.see + 60, Z.y + 60 * t + 560 * t * t), t * 1.6, true];
      if (Z.art === "rettung") { const u = weich(clamp(t / 1.5)), z = auf(Z.ziel), x0 = clamp(Z.x, 50, m.W - 50); return [lerp(x0, z[0], weich(clamp(u * 1.4 - .4))), lerp(m.see + 60, z[1], Math.min(1, u * 1.12)) - Math.sin(u * Math.PI) * 26, Math.sin(R.UHR * 3) * .08, true]; }
      return [...auf(basis), 0, false];
    }
    function lauf(dt) {
      const m = M(), t = R.UHR - Z.t; if (Z.art === "sprung" && t > FAHRT[0] && Z.ziel.q === p) folgeAuf(Z.ziel); kamera(dt); if (!basis) { basis = neu(-1, 0, .79); basis.ab = -9; }
      if (Z.art === "start") { if (R.UHR > .7) { sage("Spring auf die richtige Scholle!", 3.6, .5); frage(); } }
      else if (Z.art === "wahl") { if (R.UHR - seit > .7) uhr += dt; const v = uhr / frist; if (Math.random() < dt * (v > .25 ? 1 + v * 9 : 0)) broeckle(m, basis, 1); if (v >= 1) falle(); }
      else if (Z.art === "sprung") {
        if (t > SPRUNG) { const s = Z.ziel; if (s.q === p) { wertung.richtig(paare[p].key); if (!nochmal.has(p)) stand[p] = !patzer && !hilf && !wink; R.froh = R.UHR; if (!jubelArten.length) jubelArten = mische(JUBEL); s.jubel = { art: jubelArten.pop(), t: R.UHR }; const o = ort(m, s); R.funken.streue(o.x, o.y, 46, 30, 1.3); gelandet(s); } else { s.gedrueckt = R.UHR; wertung.falsch(paare[p].key); patzer++; R.uff = R.UHR; broeckle(m, s, 7); sinke(s, .12); if (patzer > 1) falle(); else { Z = { art: "zurueck", t: R.UHR, ziel: s }; sage(`${paare[s.q].antwort} heißt ${paare[s.q].frage}`, 2.4, .4); } } } }
      else if (Z.art === "zurueck") { if (t > .72) { basis.gedrueckt = R.UHR; uhr = Math.min(uhr, frist - 2.5); Z = { art: "wahl", t: R.UHR }; } }
      else if (Z.art === "fall") { if (t > 1.05) { const s = richtige(); Z = { art: "rettung", t: R.UHR, ziel: s, x: Z.x }; R.funken.streue(clamp(Z.x, 50, m.W - 50), m.see, 330, 14, 1); } }
      else if (Z.art === "rettung") { if (t > 1.55) { const o = ort(m, Z.ziel); R.funken.streue(o.x, o.y - m.r * 5.4, 340, 16, .9); gelandet(Z.ziel); } }
      else if (Z.art === "roll") { if (folge.t >= FAHRT[1]) { folge = null; kv = 0; S = [basis]; frage(); } }
      else if (Z.art === "rakete" && Z.los && R.UHR - Z.los > AB) { kv = Math.min(3.4, (R.UHR - Z.los - AB) * 2.4); hinauf(kv * dt); Z.ab = (Z.ab || 0) + kv * dt; }   // die Kamera steigt mit der Rakete
      S = S.filter(s => s === basis || s.zust === "da" || R.UHR - s.ts < 2); for (let i = steine.length - 1; i >= 0; i--) { const s = steine[i]; s.t += dt; s.vy += 520 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.w += s.dw * dt; if (s.y > m.see + 30) steine.splice(i, 1); }
    }

    // ── Bild ──
    /** Nebelmeer: drei Wogen; die vorderste verdeckt, was versinkt */
    function meer(m, vorn) {
      const { W, H } = m, t = R.UHR; for (const i of vorn ? [2] : [0, 1]) { const y0 = m.see + [-20, -5, 13][i], hub = [9, 8, 7][i] * m.k, f = x => y0 + Math.sin(x / W * (5 + i * 1.7) + t * (.35 + i * .16) * (i % 2 ? -1 : 1) + i * 2) * hub + Math.sin(x / W * 13 + t * .6 + i) * hub * .35, v = nach(g, 0, y0 - 14, 0, H, [0, ST.see[i]], [1, ST.himmel[0]]);
        g.globalAlpha = [.6, .72, .86][i]; g.fillStyle = v; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W + 12; x += 12) g.lineTo(x, f(x)); g.lineTo(W + 12, H); g.fill(); g.globalAlpha = 1; for (let j = 0; j < 3; j++) { const x = W * ((j * .37 + i * .21 + t * .012 * (i % 2 ? -1 : 1) + 2) % 1); g.save(); g.translate(x, f(x) + 9); g.scale(1, .24); licht(g, 0, 0, W * .28, ST.saum, .34); g.restore(); } }
    }
    function scholle(m, s, wort = true) {
      const o = ort(m, s), loesung = s.q === p && (Z.art === "fall" || Z.art === "rettung"), hin = hilf && s.q === p && Z.art === "wahl" ? .55 + .45 * Math.sin((R.UHR - hilf) * 6) : 0, matt = s.zust === "sinkt" ? clamp(1 - (R.UHR - s.ts - .5) / .8) : 1; if (matt <= 0 || o.y > m.H + 40) return;
      const key = `${Math.round(m.b)}/${m.k}`; if (s.key !== key) { s.key = key; s.bild = schollenBild(m.b, m.k, s.h, s.k); s.gr = 0; } g.save(); g.globalAlpha = matt; g.translate(o.x, o.y); g.rotate(o.w);
      g.save(); g.translate(0, 30 * m.k); g.scale(1, .5); licht(g, 0, 0, m.b * .78, loesung || hin || (s === basis && s.q >= 0) ? "255,214,120" : ST.schein[0], loesung ? .9 : hin || (s === basis && s.q >= 0 ? .4 : .28)); g.restore(); const jt = s.jubel ? R.UHR - s.jubel.t : -1, hell = staerke(jt); if (hell) jubelHinten(g, m.b, m.k, s.jubel.art, jt); g.drawImage(s.bild, -s.bild.mx, -s.bild.my, s.bild.b, s.bild.h); if (hell) jubelVorn(g, m.b, m.k, s.jubel.art, jt, s.bild, s.h);
      if (s === basis) risse(m, s, Z.art === "wahl" || Z.art === "sprung" || Z.art === "zurueck" ? clamp(uhr / frist) : 0);
      if (wort && s.q >= 0) { g.translate(0, 26 * m.k); g.fillStyle = s.zust === "sinkt" && s.q !== p ? "rgba(120,20,60,.5)" : "rgba(12,7,46,.42)"; g.beginPath(); g.roundRect(-m.b / 2 + 11, -16 * m.k, m.b - 22, 32 * m.k, 13 * m.k); g.fill(); if (hell) { g.fillStyle = `rgba(255,196,80,${.6 * hell})`; g.fill(); } hellText(g, s, paare[s.q].antwort, m.b - 38, 22 * Math.min(1, m.k + .08)); } g.restore();
    }
    /** Risse, die mit der Zeit wachsen und glühen */
    function risse(m, s, v) {
      if (v < .12) return; g.lineCap = "round"; g.lineJoin = "round"; for (let i = 0; i < 7; i++) { const u = clamp((v - .1 - i * .1) / .28); if (u <= 0) continue; const x0 = (zufall(s.k * 5 + i) - .5) * m.b * .86, L = [[x0, -4 * m.k]]; for (let j = 1; j <= 5; j++) L.push([x0 + (zufall(s.k * 7 + i * 11 + j) - .5) * 26 * m.k, -4 * m.k + j * 13 * m.k]); const E = L.slice(0, 1 + Math.ceil(u * 5)); for (const [b, c] of [[5, `rgba(255,150,70,${.3 * u})`], [1.8, `rgba(255,228,170,${.5 + .5 * v})`]]) { g.lineWidth = b * m.k; g.strokeStyle = c; g.beginPath(); E.forEach((q, j) => j ? g.lineTo(...q) : g.moveTo(...q)); g.stroke(); } }
    }
    function katze(m) {
      const [x, y, w = 0, fliegt] = katzeOrt(m), r = m.r, froh = R.UHR >= R.froh && R.UHR - R.froh < 1.1, uff = R.UHR - R.uff < 1.4, eng = Z.art === "wahl" ? clamp((uhr / frist - .6) / .4) : 0; if (Z.art === "fall" && y >= m.see + 58) return;
      if (Z.art === "rettung") { const bx = x, by = y - r * 6.2; g.strokeStyle = "rgba(240,235,255,.8)"; g.lineWidth = 1.6; g.beginPath(); g.moveTo(bx, by + r * 1.9); g.quadraticCurveTo(bx + 5, y - r * 3.8, x, y - r * 2.6); g.stroke(); licht(g, bx, by, r * 3.4, "255,140,180", .5); kugel(g, bx, by, r * 1.95, 338, 78, 62); g.fillStyle = "#b8406e"; g.beginPath(); g.moveTo(bx - 4, by + r * 2.1); g.lineTo(bx + 4, by + r * 2.1); g.lineTo(bx, by + r * 1.85); g.fill(); }
      const steht = Z.art !== "fall" && Z.art !== "rettung", huepf = froh && !fliegt ? Math.abs(Math.sin(R.UHR * 7)) * 5 : 0; g.save(); g.translate(x, y - huepf - r * 1.4); g.rotate(w); g.translate(0, -r * 1.5); katzeMalen(g, r, FELLE[0], { t: R.UHR, freut: froh || (fliegt && steht), frei: !!fliegt, winkt: froh, sorge: uff ? .9 : eng * .8, blinzelt: R.UHR % 3.7 < .12, blick: [0, -.8], schweif: 1 }); g.restore();
      if (steht) spricht(m, x, y, r);
    }
    /** Sprechblase neben der Katze (Füße x/y) */
    function spricht(m, x, y, r) {
      if (blase && R.UHR > blase.ab && R.UHR < blase.bis) { const u = weich(clamp((R.UHR - blase.ab) / .2)), re = x < m.W / 2 + 4, b = Math.min(210, (re ? m.W - x : x) - r * 1.6 - 12), bx = re ? x + r * 1.6 + b / 2 : x - r * 1.6 - b / 2, h = 46, by = y - r * 2.6; sprechblase(g, blase.t, bx - b / 2, by - h / 2, b, h, u, x, by + 5, 16); }
    }
    const AB = 1.75, DRIN = 1.2, zielOrt = m => [m.W / 2 + (basis.x > 0 ? -.2 : .2) * m.bb, m.oben + m.spanne * .5 + Math.sin(R.UHR * 1.2) * 2];
    /** Ziel: die Rakete kommt auf ihrer Scholle ins Bild und wartet (684). Antippen: die Katze springt auf die Scholle, dann hinein, und sie hebt ab */
    function rakete(m) {
      const wart = R.UHR - Z.t, t = Z.los ? R.UHR - Z.los : 0, an = weich(clamp(wart / 1.1)), [zx, zy] = zielOrt(m), x0 = zx > m.W / 2 ? m.W + m.b : -m.b, s = 1.12 * m.k, ruf = Z.los ? 0 : clamp((wart - 1.1) / .4) * (.5 + .5 * Math.sin((wart - 1.1) * 4)), ab = Math.max(0, t - AB), y = zy - 46 * s - ab * ab * 150, px = lerp(x0, zx, an), py = zy + (Z.ab || 0) * m.spanne, feuer = clamp((t - AB + .35) / .3); R.platte ||= schollenBild(m.b, m.k, ST.ton[1], 77);
      if (py < m.H + 120) { g.save(); g.translate(px, py); g.save(); g.scale(1, .4); licht(g, 0, 20, m.b * .8, "255,214,120", .45); g.restore(); g.drawImage(R.platte, -R.platte.mx, -R.platte.my, R.platte.b, R.platte.h); g.restore(); }
      g.save(); if (ruf > .02) licht(g, px, y - 6 * s, 150 * s, "255,226,140", .75 * ruf); g.translate(px + (feuer && !ab ? Math.sin(R.UHR * 50) * 1.2 : 0), y); g.scale(s, s); if (feuer) { licht(g, 0, 62, 60, "255,170,80", .9 * feuer); const l = (34 + 8 * Math.sin(R.UHR * 30) + 40 * clamp(ab)) * feuer; g.fillStyle = nach(g, 0, 44, 0, 48 + l, [0, "#fff6d0"], [.4, "#ffb84d"], [1, "rgba(255,90,60,0)"]); g.beginPath(); g.moveTo(-13, 44); g.quadraticCurveTo(-8, 50 + l * .6, 0, 50 + l); g.quadraticCurveTo(8, 50 + l * .6, 13, 44); g.fill(); }
      for (const d of [-1, 1]) { g.fillStyle = nach(g, 0, 4, 0, 48, [0, "#3fe6d6"], [1, "#0e8f98"]); g.beginPath(); g.moveTo(d * 21, 6); g.bezierCurveTo(d * 42, 18, d * 44, 34, d * 40, 50); g.quadraticCurveTo(d * 30, 38, d * 17, 38); g.fill(); }
      g.fillStyle = "#59628f"; g.beginPath(); g.roundRect(-13, 36, 26, 11, 4); g.fill(); g.fillStyle = nach(g, -26, 0, 26, 0, [0, "#ffffff"], [.45, "#eef0ff"], [1, "#a3abdc"]); g.beginPath(); g.moveTo(0, -74); g.bezierCurveTo(32, -44, 32, 6, 18, 40); g.lineTo(-18, 40); g.bezierCurveTo(-32, 6, -32, -44, 0, -74); g.fill(); g.save(); g.clip(); g.fillStyle = nach(g, -20, 0, 20, 0, [0, "#54f0df"], [1, "#0f9aa2"]); g.fillRect(-40, -80, 80, 36); g.fillRect(-40, 27, 80, 6); g.restore();
      g.fillStyle = "#c3cbf0"; g.beginPath(); g.arc(0, -16, 18.5, 0, 7); g.fill(); g.fillStyle = t > DRIN ? "#3b4ea8" : "#1a2160"; g.beginPath(); g.arc(0, -16, 15.5, 0, 7); g.fill(); if (t > DRIN) { g.save(); g.beginPath(); g.arc(0, -16, 15.5, 0, 7); g.clip(); g.translate(0, -13); kopfMalen(g, 13, FELLE[0], { freut: true, blinzelt: false, blick: [0, 0] }); g.restore(); } g.restore();
      if (t < DRIN) {   // erst auf den Rand der Scholle, dann ins Fenster
        const o = ort(m, basis), rand = zx + Math.sign(o.x - zx || 1) * m.b * .34, u = clamp(t / SPRUNG), v = clamp((t - SPRUNG - .15) / (DRIN - SPRUNG - .15)), r = m.r * lerp(1, .55, v), x = lerp(lerp(o.x, rand, u), zx, v), yy = lerp(lerp(o.y + 2 * m.k, zy + 2 * m.k, u), zy - 46 * s, v) - Math.sin(u * Math.PI) * 66 * m.k - Math.sin(v * Math.PI) * 40 * m.k;
        g.save(); g.translate(x, yy - 2.9 * r); katzeMalen(g, r, FELLE[0], { t: R.UHR, freut: true, frei: (u > 0 && u < 1) || v > 0, winkt: true, blinzelt: false, blick: [0, -.8], schweif: 1 }); g.restore(); if (!Z.los) spricht(m, x, yy, r); }
    }
    function zeichne(dt) {
      lauf(dt); const m = M(), ziel = Z.art === "rakete"; welt.hinten(g, m, hoch, kv, R.UHR); if (m.see < m.H + 45) meer(m, false); for (const s of S) if (s !== basis) scholle(m, s); if (basis) scholle(m, basis);
      for (const s of steine) { g.save(); g.translate(s.x, s.y); g.rotate(s.w); g.fillStyle = hsl(s.h, 42, 46); weg(g, [[-s.r, -s.r * .4], [s.r * .2, -s.r], [s.r, 0], [s.r * .3, s.r * .9], [-s.r * .8, s.r * .6]]); g.fill(); g.restore(); }
      const taucht = Z.art === "fall" || (Z.art === "rettung" && R.UHR - Z.t < .35); if (ziel) rakete(m); if (taucht) katze(m); if (m.see < m.H + 45) meer(m, true); if (!taucht && !ziel) katze(m); welt.vorn(g, m, hoch, kv, R.UHR);
      if (p >= 0 && !ziel) welt.frage(g, m, R.UHR, paare[p].frage, { glanz: basis?.jubel && Z.art === "roll" ? (R.UHR - basis.jubel.t) / .7 : 0, u: Z.art === "roll" && folge?.t > FAHRT[1] - .22 ? 1 - clamp((folge.t - FAHRT[1] + .22) / .2) : clamp((R.UHR - seit) / .25), zustand: Z.art === "roll" && stand[p] !== false ? "gut" : Z.art === "fall" || Z.art === "rettung" ? "falsch" : "" });
    }
    const treffer = (m, x, y) => S.filter(s => s !== basis && s.zust === "da").map(s => ({ s, o: ort(m, s) })).filter(({ o }) => o.da > .55 && Math.abs(x - o.x) < m.b / 2 + 8 && y > o.y - 24 * m.k && y < o.y + 74 * m.k).sort((a, b) => Math.hypot(a.o.x - x, a.o.y + 25 - y) - Math.hypot(b.o.x - x, b.o.y + 25 - y))[0]?.s;
    return { spielbar: n >= 4, katze: false, bild: { ausMitte: true }, sterne: () => stand.filter(x => x === true).length, n: () => n, ergebnis: () => wertung.ergebnis(), punkte: () => stand.map((x, i) => i === p && x === "offen" ? "jetzt" : x), zeichne,
      ab(x, y) {
        if (Z.art === "rakete") { const m = M(), [a, b] = zielOrt(m); if (!Z.los && R.UHR - Z.t > 1 && Math.abs(x - a) < m.b / 2 + 12 && y > b - 160 * m.k && y < b + 90 * m.k) { Z.los = R.UHR; R.froh = R.UHR; R.schluss("Mit einem Katzensprung am Ziel!", AB + 1.8); } return; }
        if (Z.art !== "wahl") return; const s = treffer(M(), x, y); if (s) { Z = { art: "sprung", t: R.UHR, ziel: s }; if (blase) blase.bis = R.UHR; } },
      rakete: true,   // 716: sie ist gerade abgehoben – im Schlussbild fliegt sie weiter
      sag: sage, tipp() { if (Z.art !== "wahl" || hilf) return null; wink = true; wertung.tipp(paare[p].key); uhr *= .6; return { worum: `${p}|${schritt}`, satz: hinweisWort(paare[p].antwort, S.filter(s => s.zust === "da" && s.q >= 0 && s !== basis).map(s => paare[s.q].antwort)), hilf: () => { hilf = R.UHR; if (blase) blase.bis = R.UHR; } }; },
      raeume() { welt.raeume(); for (const s of S) if (s.bild) s.bild.width = 0; },
      zustand() {
        const m = M(), punkt = s => { const o = ort(m, s); return [[o.x, o.y + 24 * m.k]]; }, bereit = Z.art === "wahl" && R.UHR - seit > .95, r = bereit && richtige(), f = bereit && S.find(s => s !== basis && s.zust === "da" && s.q !== p);
        return { spiel: "sprung", welt: `stimmung${nr}`, rest: warte.length + (Z.art === "rakete" || Z.art === "roll" ? 0 : 1), was: Z.art, hoch, tempo: kv, frage: paare[p]?.frage, uhr, frist, schollen: S.filter(s => s.zust === "da").map(s => ({ ...ort(m, s), text: paare[s.q]?.antwort, b: m.b })), taps: Z.art === "rakete" ? !Z.los && R.UHR - Z.t > 1.2 ? [zielOrt(m)] : null : r ? punkt(r) : null, falsche: f ? punkt(f) : null };
      } };
  });
}
