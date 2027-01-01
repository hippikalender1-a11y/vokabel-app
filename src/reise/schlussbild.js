// 673 Gemeinsames Schlussbild aller Minispiele: das fertige Spiel blendet in einen Sternenhimmel über (694), die Weltraumkatze fliegt herein und sagt einen passenden Satz,
// 696: über ihr fünf Sterne im Bogen (sterneVon), die einzeln ankommen, unter ihr die Sprechblase und „Weiter“. Keine Zeit, kein „Noch einmal“ (Wunsch des Nutzers).
// 677: jedes Mal eine andere Flugbahn (schlussflug.js) und ein anderer Hintergrund (schlusseffekte.js).
import { FELLE, katzeMalen } from "./weltraumkatze.js";
import { SK, lsGet, lsSet } from "../speicher.js";
import { TAKT, clamp, friere, lerp, licht, mische } from "./spielbau.js";
import { HOCH, knopf, sprechblase } from "./knopf.js";
import { BAHNEN, lage } from "./schlussflug.js";
import { EFFEKTE } from "./schlusseffekte.js";
import { AUFTRITTE } from "./schlussauftritt.js";
import { nach } from "./strombild.js";
import { SAMMELN, fliege, flugMasse, sammle, streifen } from "./raketenschluss.js";
export { gueteVon } from "./paarspiel.js";

const weich = u => u * u * (3 - 2 * u);
/** alle Möglichkeiten kommen gemischt dran, bevor sich eine wiederholt; nie zweimal hintereinander dieselbe (gemerkt auch über das Schließen der App hinweg) */
export function naechste(alle, war = {}) { let rest = (war.rest || []).filter(x => alle.includes(x)); if (!rest.length) { rest = mische(alle); if (rest.at(-1) === war.jetzt) rest.unshift(rest.pop()); } const jetzt = rest.pop(); return { jetzt, rest }; }
let lauf = null;   // das laufende Schlussbild: Bahn oder Auftritt, Hintergrund, Startplatz (bleibt stehen, auch wenn sich die Katze im Spiel noch bewegt)
const FLIEGER = ["rakete", "katze"], EILIG = 1.35, EIL_A = 1.4;   // 716: höchstens so viele Sekunden fliegt die Katze (die Bahnen in schlussflug.js sind länger beschrieben); Auftritte laufen 1,4-mal so schnell
function beginne(t, mitte, rakete, cv) {
  const war = lsGet(SK.schlussZuletzt, null) || {}, b = mitte ? war.bahn : naechste(Object.keys(BAHNEN), war.bahn), a = mitte ? naechste(Object.keys(AUFTRITTE), war.auftritt) : war.auftritt, e = naechste(Object.keys(EFFEKTE), war.effekt), st = naechste(Object.keys(STERNE), war.stern), fl = ruhig() ? { jetzt: "katze" } : rakete ? { jetzt: "rakete" } : naechste(FLIEGER, war.flieger); lsSet(SK.schlussZuletzt, { ...(b && { bahn: b }), ...(a && { auftritt: a }), effekt: e, stern: st, flieger: fl });
  lauf = { t, bahn: b?.jetzt, auftritt: a?.jetzt, effekt: e.jetzt, stern: st.jetzt, flieger: fl.jetzt, vor: 0, cv, ...window.__schluss }; const L = lauf; cv?.addEventListener?.("pointerdown", () => { L.schnell = true; }, { once: true });   /* 716: Antippen zeigt gleich alles fertig */ window.__schlussLauf = lauf;   // __schluss, __schlussLauf: für Tests
}
function stern(g, x, y, r, f) { g.fillStyle = f; g.beginPath(); for (let k = 0; k < 10; k++) { const w = -Math.PI / 2 + k * Math.PI / 5, q = k % 2 ? r * .5 : r; g.lineTo(x + Math.cos(w) * q, y + Math.sin(w) * q); } g.closePath(); g.lineJoin = "round"; g.lineWidth = r * .22; g.strokeStyle = f; g.stroke(); g.fill(); }

/** 696 fünf Sterne für jedes Spiel: alle fünf nur ganz ohne Fehler und Tipp, sonst nach Anteil (ab 75 % vier, ab 50 % drei, ab 25 % zwei), nie keiner */
export const sterneVon = (k, n, guete = n ? k / n : 1) => n <= 0 || k >= n ? 5 : clamp(1 + Math.floor(guete * 4 + 1e-9), 1, 4);
const ruhig = () => globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches, hin = u => 1 - (1 - u) ** 3, feder = u => u >= 1 ? 1 : 1 + 1.9 * (u - 1) ** 3 + .9 * (u - 1) ** 2;
/** So kommen die Sterne an ihren Platz: u = 0..1 → { x, y, k Größe, w Drehung, spur: heller Schweif }; (x, y) = Platz, m = Maße, i = -2..2 */
export const STERNE = {
  schnuppe: (u, x, y, m, i) => { const e = hin(u), s = i < 0 || (!i && m.W % 2) ? -1 : 1; return { x: lerp(x + s * m.e * .75, x, e), y: lerp(y - m.e * .42, y, e) + Math.sin(e * Math.PI) * m.r * .9, k: .45 + .55 * e, w: (1 - e) * 7 * -s, spur: 1 }; },
  spirale: (u, x, y, m) => { const e = hin(u), dx = x - m.cx, dy = y - m.cy, w = (1 - e) * 3.6, c = Math.cos(w), n = Math.sin(w), q = .12 + .88 * e; return { x: m.cx + (dx * c - dy * n) * q, y: m.cy + (dx * n + dy * c) * q, k: Math.min(1, u * 1.6), w: -w * 1.6, spur: .8 }; },
  regen: (u, x, y, m) => { const f = u < .55 ? (u / .55) ** 2 : 1 - Math.sin((u - .55) / .45 * Math.PI) * .13 * (1 - (u - .55) / .45); return { x, y: lerp(-m.r, y, f), k: 1, w: (1 - f) * 2.2, spur: u < .55 ? .7 : 0 }; },
  blitz: (u, x, y) => ({ x, y, k: Math.max(0, feder(u)), w: (1 - hin(u)) * 4.4, ring: 1 }),
};
const REIHE = [-2, 2, -1, 1, 0];   // von außen nach innen, der große in der Mitte zuletzt
const TAKT_KATZE = { abst: .16, d: .52, mitte: .14 };
function sternbogen(g, m, t, UHR, zahl, art, { abst: STERN_ABST, d: STERN_D, mitte } = TAKT_KATZE) {
  const { cx, cy, r } = m, R = r * 3.5, still = ruhig(), ort = i => { const w = -Math.PI / 2 + i * .47; return [cx + Math.cos(w) * R, cy + r * .35 + Math.sin(w) * R]; }, gr0 = i => (i ? .4 : .62) * r, voll = zahl === 5, alle = REIHE.length * STERN_ABST + STERN_D;
  for (const i of REIHE) { const [x, y] = ort(i); stern(g, x, y, gr0(i), `rgba(150,145,225,${.3 * clamp(t / .3 + 1)})`); }   // die Plätze
  REIHE.forEach((i, nr) => {
    if (nr >= zahl) return; const [x, y] = ort(i), gr = gr0(i), t0 = nr * STERN_ABST + (i ? 0 : mitte), d = i ? STERN_D : STERN_D * 1.25, u = clamp((t - t0) / d); if (u <= 0) return;
    const nach0 = t - t0 - d, da = nach0 > 0, q = still ? { x, y, k: 1, w: 0 } : art(u, x, y, m, i), a = still ? u : 1, puls = da && !still ? Math.sin(UHR * 1.6 + i * 1.3) : 0, welle = voll && !still ? Math.max(0, 1 - Math.abs(((t - alle) * 5) % 16 - 2 - i)) * +(t > alle) : 0;
    const X = q.x, Y = q.y + puls * 1.6, k = gr * q.k * (da ? 1 + .16 * Math.exp(-nach0 * 6) * Math.cos(nach0 * 18) + .14 * welle : 1), hell = (i ? .45 : .75) + .35 * welle + (da ? .5 * Math.exp(-nach0 * 4) : 0); g.save(); g.globalAlpha *= a;
    if (q.spur && u < 1 && !still) for (let j = 9; j > 0; j--) { const v = art(Math.max(0, u - j * .028), x, y, m, i); g.globalAlpha = .3 * q.spur * (1 - j / 10) * (1 - u * .4); g.fillStyle = j < 4 ? "#fff3c4" : "#ffc860"; g.beginPath(); g.arc(v.x, v.y, gr * v.k * (.72 - j * .055), 0, 7); g.fill(); }
    g.globalAlpha = a; licht(g, X, Y, k * 2.6, "255,205,100", Math.min(1, hell));
    if (!i) for (let s = 0; s < 12; s++) { g.save(); g.translate(X, Y); g.rotate(s * Math.PI / 6 + (still ? 0 : UHR * .25)); g.fillStyle = `rgba(255,228,155,${.34 * (da ? 1 : u)})`; g.beginPath(); g.moveTo(-k * .09, -k * 1.05); g.lineTo(0, -k * (1.7 + (s % 2) * .32)); g.lineTo(k * .09, -k * 1.05); g.fill(); g.restore(); }
    g.save(); g.translate(X, Y); g.rotate(q.w + puls * .05); stern(g, 0, 0, k, i ? "#ffd76a" : "#fff0b8"); if (!i) stern(g, 0, 0, k * .62, "#ffc53d"); g.restore();
    if (da && nach0 < .7 && !still) { const v = nach0 / .7; g.globalAlpha = (1 - v) ** 1.5; g.strokeStyle = "#ffeeb8"; g.lineWidth = 2.4 * (1 - v) + .3; g.beginPath(); g.arc(x, y, gr * (1 + 2 * hin(v)), 0, 7); g.stroke(); g.fillStyle = "#fff3c4"; for (let s = 0; s < 9; s++) { const w = s / 9 * 6.283 + i, z = gr * (1 + 2.6 * hin(v) * (.8 + .4 * (s % 3) / 2)); g.beginPath(); g.arc(x + Math.cos(w) * z, y + Math.sin(w) * z + 14 * v * v, 2 * (1 - v) + .2, 0, 7); g.fill(); } }
    g.restore();
  });
}

/** 718: „Weiter“ ist getippt – Knopf und Sprechblase gehen weg, die Rakete gibt Gas und fliegt nach oben hinaus, während schon die Reise erscheint */
export const abflug = cv => { if (lauf && lauf.cv === cv) lauf.fort = performance.now(); };
/**
 * t = Sekunden seit dem Schluss. o: { satz (sagt die Katze), k von n Wörtern fehlerfrei, guete 0..1 (genauer, für Spiele mit wenigen Wörtern), von: [x, y, r] = Platz der Katze im Spiel, von dem sie losfliegt
 * (dort dann nicht mehr malen; ohne Angabe kommt sie von unten links ins Bild), ausMitte: sie ist im Spiel gerade weggeflogen und kommt aus der Mitte nach vorn (679), fell; dunkel wird seit 694 nicht mehr gebraucht }.
 * Ergebnis: Höhe des Knopfs „Weiter“, solange er noch nicht da ist undefined
 */
export function schlussBild(g, W, H, UHR, t, { satz = "", k = 0, n = 0, guete, von = null, ausMitte = false, rakete = false, fell = FELLE[0] }) {
  if (!lauf || t < lauf.t) beginne(t, ausMitte, rakete, g.canvas); lauf.t = t; if (lauf.schnell) { lauf.schnell = false; lauf.vor = Math.max(0, 2.6 - t); } t += lauf.vor; const fest = friere(g); if (lauf.W !== W || lauf.H !== H) { lauf.W = W; lauf.H = H; lauf.von = von ? [...von] : [-34, H * .93, 14]; }
  const cx = W / 2, e = Math.min(W, 620), ku = Math.min(1, H / 780), cy = H * .29, r = e * .1 * ku, m = { W, H, e, ku, r, cx, cy }, F = lauf.flieger === "rakete" ? flugMasse(W, H) : null, A = ausMitte && !F ? AUFTRITTE[lauf.auftritt] : null, s = F ? 1 : A ? A.ab / EIL_A : Math.min(EILIG, BAHNEN[lauf.bahn].s), eil = F ? 1 : A ? EIL_A : BAHNEN[lauf.bahn].s / s, ab = F ? .55 : A ? s * .8 : s * .66, da = weich(clamp(t / .7)), karte = weich(clamp((t - ab) / .4)), blase = weich(clamp((t - ab - .25) / .3)), auf = weich(clamp((t - s * (A ? .75 : .62)) / .8)), E = EFFEKTE[lauf.effekt];
  // 694 (Wunsch des Nutzers): das Spiel blendet beim Hereinfliegen in einen ruhigen Sternenhimmel über – er ist einmal vorgemalt, das Spiel malt ab dann nicht mehr mit
  const fort = weich(clamp(t / .6)), T = g.getTransform(), { width: LB, height: LH } = g.canvas, voll = (bild, a = 1) => { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = a; g.drawImage(bild, 0, 0); g.restore(); };
  const blattNeu = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; }, stift = (c, T) => { const z = c.getContext("2d"); z.setTransform(1, 0, 0, 1, 0, 0); z.globalAlpha = 1; z.clearRect(0, 0, c.width, c.height); z.setTransform(T); z.textBaseline = "alphabetic"; return z; };
  const malKatze = (z, q) => katzeMalen(z, q, fell, { t: UHR, freut: true, frei: true, blinzelt: false, blick: [0, -.2], schweif: -1 });
  if (!lauf.himmel || lauf.himmel.width !== LB || lauf.himmel.height !== LH) {
    lauf.nr = 0; lauf.himmel = blattNeu(LB, LH); lauf.ebene = blattNeu(LB, LH); lauf.effektDa = false; lauf.figur = null; const z = stift(lauf.himmel, T);
    z.fillStyle = nach(z, 0, 0, 0, H, [0, "#0b0a34"], [.45, "#1d1558"], [1, "#0a0a2e"]); z.fillRect(0, 0, W, H); licht(z, cx, cy, e * .62, "110,90,255", .34); licht(z, W * .1, H * .8, e * .6, "60,120,220", .16); licht(z, W * .95, H * .62, e * .5, "190,90,220", .13);
    for (let i = 0; i < 90; i++) { const q = n => { const v = Math.sin(i * 127.1 + n * 311.7) * 43758.5; return v - Math.floor(v); }; z.fillStyle = `rgba(225,230,255,${.18 + .6 * q(3) ** 3})`; z.beginPath(); z.arc(q(1) * W, q(2) * H, .5 + .8 * q(4), 0, 7); z.fill(); }
  }
  g.save(); g.globalAlpha = 1; g.textBaseline = "alphabetic"; lauf.langsam ||= TAKT.mittel >= 21;
  // kommt das Gerät nicht mit, entstehen Lichteffekt und Katze nur bei jedem dritten Bild neu (abwechselnd); geflogen wird weiter mit jedem Bild
  if (fort < 1) { if (fest) voll(fest); voll(lauf.himmel, fort); }
  else if (auf <= 0) voll(lauf.himmel);
  else if (F) voll(lauf.himmel);
  else if (!lauf.langsam) { voll(lauf.himmel); E.hinten(g, m, auf, UHR); }
  else { if (!lauf.effektDa || lauf.nr % 3 === 0) { const z = stift(lauf.ebene, new DOMMatrix()); z.drawImage(lauf.himmel, 0, 0); z.setTransform(T); E.hinten(z, m, auf, UHR); lauf.effektDa = true; } voll(lauf.ebene); }
  if (lauf.langsam && !F && (!lauf.figur || lauf.nr % 3 === 1)) { lauf.figur ||= blattNeu(Math.ceil(r * 5 * T.a), Math.ceil(r * 6.5 * T.a)); malKatze(stift(lauf.figur, new DOMMatrix([T.a, 0, 0, T.a, r * 2.5 * T.a, r * 2 * T.a])), r); }
  lauf.nr++; const kopie = lauf.langsam ? lauf.figur : null;
  const katze = (x, y, q, w) => { g.save(); g.translate(x, y + q); g.rotate(w + Math.sin(UHR * 1.3) * .04 * da); g.translate(0, -q); if (kopie) g.drawImage(kopie, -q * 2.5, -q * 2, q * 5, q * 6.5); else malKatze(g, q); g.restore(); };
  if (F) { m.flug = F; const zahl = sterneVon(k, n, guete); streifen(g, m, UHR, fort); fliege(g, m, t, UHR, zahl, lauf.fort ? (performance.now() - lauf.fort) / 1000 : 0); }
  else if (A) {
    const f = A.groesse(t * eil), an = weich(clamp((t - ab) / .5)); A.hinten(g, m, t * eil); if (f > .02) katze(cx + Math.sin(UHR * 1.1) * 4 * an, cy + Math.sin(UHR * 1.7) * 5 * an + r * .8 * (1 - f), r * f, (1 - Math.min(1, f)) * .5 - .1 * f); A.vorn(g, m, t * eil);
  } else {
    const V = lauf.von, ort = t => lage(lauf.bahn, t * eil, V, m);
    // Lichtspur: aus der Ferne dünn, nah breit
    g.lineCap = "butt"; for (let i = 26; i > 0; i -= lauf.langsam ? 2 : 1) { const t1 = t - i * .017, t0 = t1 - (lauf.langsam ? .0345 : .0175); if (t0 < 0 || t0 > s) continue; const a = ort(t0), b = ort(t1), q = 1 - i / 27; for (const [d, c, al] of [[1.5, "120,130,255", .16], [.55, "190,215,255", .45]]) { g.strokeStyle = `rgba(${c},${al * q * q})`; g.lineWidth = Math.max(.6, b.r * d * q); g.beginPath(); g.moveTo(a.x, a.y + a.r * 1.1); g.lineTo(b.x, b.y + b.r * 1.1); g.stroke(); } }
    const L = ort(t), an = weich(clamp((L.u - .72) / .28)), kx = L.x + Math.sin(UHR * 1.1) * 4 * an, ky = L.y + Math.sin(UHR * 1.7) * 5 * an;
    katze(kx, ky, L.r, L.w); if (L.r < 9) licht(g, kx, ky + L.r, 16, "255,240,210", .9);
  }
  if (auf > 0 && !F) E.vorn?.(g, m, auf, UHR);
  if (lauf.fort) { g.restore(); return undefined; }
  if (F) {   // Sterne oben, darunter die Sprechblase der Katze an Bord, die Rakete und unten „Weiter“
    const b = Math.min(W - 40, 330), yb = F.vy - HOCH * .5 - 4, yk = Math.min(F.ry + 104 * F.S, H - 40) + (1 - karte) * 18; if (karte > 0 && satz) sprechblase(g, satz, cx - b / 2, yb - HOCH / 2 + (1 - blase) * 8, b, HOCH, blase, cx + 3, H);
    sternbogen(g, m, t - SAMMELN.ab, UHR, sterneVon(k, n, guete), sammle, SAMMELN); if (karte <= 0) { g.restore(); return undefined; }
    g.globalAlpha = karte; knopf(g, "Weiter", cx, yk, 190, HOCH, { haupt: true, rund: true, fs: 20 }); g.restore(); return karte > .9 ? yk : undefined;
  }
  if (karte <= 0) { g.restore(); return undefined; }
  sternbogen(g, m, t - ab + .1, UHR, sterneVon(k, n, guete), STERNE[lauf.stern] || STERNE.schnuppe);
  const y = lerp(cy + r * 3.05, H * .565 - 27, .5) - 4, b = Math.min(W - 40, 330), yk = Math.min(y + HOCH + 62, H - 40) + (1 - karte) * 18;
  if (satz) sprechblase(g, satz, cx - b / 2, y - HOCH / 2 + 4 + (1 - blase) * 8, b, HOCH, blase, cx + 3, 0);
  g.globalAlpha = karte; knopf(g, "Weiter", cx, yk, 190, HOCH, { haupt: true, rund: true, fs: 20 });
  g.restore(); return karte > .9 ? yk : undefined;
}
