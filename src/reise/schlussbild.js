// 673 Gemeinsames Schlussbild aller Minispiele: das fertige Spiel blendet in einen Sternenhimmel über (694), die Weltraumkatze fliegt herein und sagt einen passenden Satz,
// darunter Titel, Sterne (gold = Wort ohne Fehler und ohne Tipp) und „Weiter“. Keine Zeit, kein „Noch einmal“ (Wunsch des Nutzers).
// 677: jedes Mal eine andere Flugbahn (schlussflug.js) und ein anderer Hintergrund (schlusseffekte.js).
import { FELLE, katzeMalen } from "./weltraumkatze.js";
import { SK, lsGet, lsSet } from "../speicher.js";
import { TAKT, clamp, friere, lerp, licht, mische, textFeld } from "./spielbau.js";
import { BAHNEN, lage } from "./schlussflug.js";
import { EFFEKTE } from "./schlusseffekte.js";
import { AUFTRITTE } from "./schlussauftritt.js";
import { nach, neonF, weg } from "./strombild.js";

const weich = u => u * u * (3 - 2 * u);
/** alle Möglichkeiten kommen gemischt dran, bevor sich eine wiederholt; nie zweimal hintereinander dieselbe (gemerkt auch über das Schließen der App hinweg) */
export function naechste(alle, war = {}) { let rest = (war.rest || []).filter(x => alle.includes(x)); if (!rest.length) { rest = mische(alle); if (rest.at(-1) === war.jetzt) rest.unshift(rest.pop()); } const jetzt = rest.pop(); return { jetzt, rest }; }
let lauf = null;   // das laufende Schlussbild: Bahn oder Auftritt, Hintergrund, Startplatz (bleibt stehen, auch wenn sich die Katze im Spiel noch bewegt)
function beginne(t, mitte) {
  const war = lsGet(SK.schlussZuletzt, null) || {}, b = mitte ? war.bahn : naechste(Object.keys(BAHNEN), war.bahn), a = mitte ? naechste(Object.keys(AUFTRITTE), war.auftritt) : war.auftritt, e = naechste(Object.keys(EFFEKTE), war.effekt); lsSet(SK.schlussZuletzt, { ...(b && { bahn: b }), ...(a && { auftritt: a }), effekt: e });
  lauf = { t, bahn: b?.jetzt, auftritt: a?.jetzt, effekt: e.jetzt, ...window.__schluss }; window.__schlussLauf = lauf;   // __schluss, __schlussLauf: für Tests
}
function stern(g, x, y, r, f) { g.fillStyle = f; g.beginPath(); for (let k = 0; k < 10; k++) { const w = -Math.PI / 2 + k * Math.PI / 5, q = k % 2 ? r * .5 : r; g.lineTo(x + Math.cos(w) * q, y + Math.sin(w) * q); } g.closePath(); g.lineJoin = "round"; g.lineWidth = r * .22; g.strokeStyle = f; g.stroke(); g.fill(); }

/**
 * t = Sekunden seit dem Schluss. o: { satz (sagt die Katze), titel, k Sterne von n (n = 0: keine Zeile), von: [x, y, r] = Platz der Katze im Spiel, von dem sie losfliegt
 * (dort dann nicht mehr malen; ohne Angabe kommt sie von unten links ins Bild), ausMitte: sie ist im Spiel gerade weggeflogen und kommt aus der Mitte nach vorn (679), fell; dunkel wird seit 694 nicht mehr gebraucht }.
 * Ergebnis: Höhe des Knopfs „Weiter“, solange er noch nicht da ist undefined
 */
export function schlussBild(g, W, H, UHR, t, { satz = "", titel = "Geschafft!", k = 0, n = 0, von = null, ausMitte = false, fell = FELLE[0] }) {
  if (!lauf || t < lauf.t) beginne(t, ausMitte); lauf.t = t; const fest = friere(g); if (lauf.W !== W || lauf.H !== H) { lauf.W = W; lauf.H = H; lauf.von = von ? [...von] : [-34, H * .93, 14]; }
  const cx = W / 2, e = Math.min(W, 620), ku = Math.min(1, H / 780), cy = H * .29, r = e * .1 * ku, m = { W, H, e, ku, r, cx, cy }, A = ausMitte ? AUFTRITTE[lauf.auftritt] : null, s = A ? A.ab : BAHNEN[lauf.bahn].s, ab = A ? s : s * .8, da = weich(clamp(t / .7)), karte = weich(clamp((t - ab) / .4)), blase = weich(clamp((t - ab - .25) / .3)), auf = weich(clamp((t - s * (A ? .75 : .62)) / .8)), E = EFFEKTE[lauf.effekt];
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
  else if (!lauf.langsam) { voll(lauf.himmel); E.hinten(g, m, auf, UHR); }
  else { if (!lauf.effektDa || lauf.nr % 3 === 0) { const z = stift(lauf.ebene, new DOMMatrix()); z.drawImage(lauf.himmel, 0, 0); z.setTransform(T); E.hinten(z, m, auf, UHR); lauf.effektDa = true; } voll(lauf.ebene); }
  if (lauf.langsam && (!lauf.figur || lauf.nr % 3 === 1)) { lauf.figur ||= blattNeu(Math.ceil(r * 5 * T.a), Math.ceil(r * 6.5 * T.a)); malKatze(stift(lauf.figur, new DOMMatrix([T.a, 0, 0, T.a, r * 2.5 * T.a, r * 2 * T.a])), r); }
  lauf.nr++; const kopie = lauf.langsam ? lauf.figur : null;
  const katze = (x, y, q, w) => { g.save(); g.translate(x, y + q); g.rotate(w + Math.sin(UHR * 1.3) * .04 * da); g.translate(0, -q); if (kopie) g.drawImage(kopie, -q * 2.5, -q * 2, q * 5, q * 6.5); else malKatze(g, q); g.restore(); };
  if (A) {
    const f = A.groesse(t), an = weich(clamp((t - ab) / .5)); A.hinten(g, m, t); if (f > .02) katze(cx + Math.sin(UHR * 1.1) * 4 * an, cy + Math.sin(UHR * 1.7) * 5 * an + r * .8 * (1 - f), r * f, (1 - Math.min(1, f)) * .5 - .1 * f); A.vorn(g, m, t);
  } else {
    const V = lauf.von, ort = t => lage(lauf.bahn, t, V, m);
    // Lichtspur: aus der Ferne dünn, nah breit
    g.lineCap = "butt"; for (let i = 26; i > 0; i -= lauf.langsam ? 2 : 1) { const t1 = t - i * .017, t0 = t1 - (lauf.langsam ? .0345 : .0175); if (t0 < 0 || t0 > s) continue; const a = ort(t0), b = ort(t1), q = 1 - i / 27; for (const [d, c, al] of [[1.5, "120,130,255", .16], [.55, "190,215,255", .45]]) { g.strokeStyle = `rgba(${c},${al * q * q})`; g.lineWidth = Math.max(.6, b.r * d * q); g.beginPath(); g.moveTo(a.x, a.y + a.r * 1.1); g.lineTo(b.x, b.y + b.r * 1.1); g.stroke(); } }
    const L = ort(t), an = weich(clamp((L.u - .72) / .28)), kx = L.x + Math.sin(UHR * 1.1) * 4 * an, ky = L.y + Math.sin(UHR * 1.7) * 5 * an;
    katze(kx, ky, L.r, L.w); if (L.r < 9) licht(g, kx, ky + L.r, 16, "255,240,210", .9);
  }
  if (auf > 0) E.vorn?.(g, m, auf, UHR);
  if (karte <= 0) { g.restore(); return undefined; }
  // Sprechblase unter der Katze, der Zipfel zeigt zu ihr
  if (satz && blase > 0) { const h = 36, y = lerp(cy + r * 3.05, H * .565 - 27, .5) + 1, b = Math.min(W - 40, 330); g.save(); g.globalAlpha = blase; g.translate(cx, y + (1 - blase) * 8); g.fillStyle = "#eef1ff"; g.beginPath(); g.roundRect(-b / 2, -h / 2, b, h, h / 2); g.fill(); g.beginPath(); g.moveTo(-10, -h / 2 + 1); g.quadraticCurveTo(-1, -h / 2 - 5, 3, -h / 2 - 11); g.quadraticCurveTo(6, -h / 2 - 4, 12, -h / 2 + 1); g.fill(); textFeld(g, satz, 0, 1, b - 30, h - 4, 17, "#15123f", 800); g.restore(); }
  // Titel mit Lorbeer
  const y = H * .565 + (1 - karte) * 18, b = Math.min(W - 84, 330); g.globalAlpha = karte;
  for (const d of [-1, 1]) for (let i = 0; i < 6; i++) { const w = i / 5, X = cx + d * (b / 2 + 14 + Math.sin(w * 2.6) * 11), Y = y + 26 - w * 60; for (const q of [-1, 1]) { g.save(); g.translate(X, Y); g.rotate(d * (.5 - w * .75) + q * .75); g.fillStyle = q > 0 ? "#ffd98a" : "#f0ae4e"; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(-4.4, -7, 0, -14); g.quadraticCurveTo(4.4, -7, 0, 0); g.fill(); g.restore(); } }
  const P = [[cx - b / 2 + 16, y - 25], [cx + b / 2 - 16, y - 25], [cx + b / 2, y], [cx + b / 2 - 16, y + 25], [cx - b / 2 + 16, y + 25], [cx - b / 2, y]]; weg(g, P); g.fillStyle = nach(g, 0, y - 25, 0, y + 25, [0, "#33248a"], [1, "#191150"]); g.fill(); weg(g, P); neonF(g, al => nach(g, cx - b / 2, 0, cx + b / 2, 0, [0, `rgba(160,120,255,${al})`], [1, `rgba(100,235,255,${al})`]), .8); g.save(); g.translate(cx, y); g.transform(1, 0, -.12, 1, 0, 0); textFeld(g, titel, 0, 1, b - 40, 44, 29, "#fff", 900); g.restore();
  // Sterne: einer je Wort, die goldenen springen nacheinander auf
  let yk = y + 62;
  if (n > 0) { const y2 = y + 58, bb = Math.min(W - 44, 340), d = Math.min(34, (bb - 26) / n), rs = Math.min(12.5, d * .44); g.fillStyle = "rgba(34,26,104,.86)"; g.beginPath(); g.roundRect(cx - bb / 2, y2 - 22, bb, 44, 22); g.fill();
    for (let i = 0; i < n; i++) { const x = cx + (i - (n - 1) / 2) * d, u = clamp((t - ab - .4 - i * .07) / .3), an = i < k && u > 0; stern(g, x, y2 + 1, rs, "rgba(150,145,225,.34)"); if (an) { if (n < 9) licht(g, x, y2, rs * 2, "255,205,100", .4 * u); stern(g, x, y2 + 1, rs * (u < 1 ? u * (1 + .5 * Math.sin(u * Math.PI)) : 1), "#ffd76a"); } } yk = y2 + 60; }
  licht(g, cx, yk, 150, "60,200,255", .3 * karte); g.fillStyle = nach(g, 0, yk - 24, 0, yk + 24, [0, "#35c9ec"], [1, "#1573c4"]); g.beginPath(); g.roundRect(cx - 110, yk - 23, 220, 46, 23); g.fill(); g.fillStyle = nach(g, 0, yk - 22, 0, yk, [0, "rgba(255,255,255,.3)"], [1, "rgba(255,255,255,0)"]); g.beginPath(); g.roundRect(cx - 107, yk - 21, 214, 21, 18); g.fill(); textFeld(g, "Weiter", cx, yk + 1, 190, 40, 21, "#fff", 800);
  g.restore(); return karte > .9 ? yk : undefined;
}
