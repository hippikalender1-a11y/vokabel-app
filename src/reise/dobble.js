// Spielstation „Dobble“: zwei Gruppen von Wörtern, oben die eine Sprache, unten die andere. Genau ein Wort steht in beiden – einmal als
// Übersetzung. Beide antippen, dann rückt die untere Gruppe nach oben und eine neue geht auf (so wechselt auch die Richtung).
// Allein und ohne Zeitdruck (Wunsch des Nutzers). Ein falsches Paar wackelt nur, erst der zweite Fehler zählt (paarspiel.js).
// Aussehen (opt.look): "schraeg" zwei Planeten versetzt · "halb" zwei Riesenplaneten ragen herein · "schwarm" schwebende Brocken und Kristalle.
// Verbindung (opt.licht): "treffen" die Wörter fliegen zusammen · "komet" · "sternbild" · "leuchten". Bewusst nichts auf der Mittelachse.
import { FELLE, katzeMalen } from "./weltraumkatze.js";
import { SCHRIFT, clamp, endeBild, hoereZeiger, hsl, lerp, machSterne, starteLeinwand, sterneMalen, textFeld } from "./spielbau.js";
import { zufall } from "./sterne.js";
import { baueKarten, machWertung, waehlePaare } from "./paarspiel.js";

export const D_RUNDEN = 6, D_WOERTER = 14, D_LOOKS = ["schraeg", "halb", "schwarm"], D_LICHTER = ["treffen", "komet", "sternbild", "leuchten"];
const FARBEN = [262, 190, 326, 24, 150, 222, 292], PI = Math.PI, OBEN = 62, weich = u => u * u * (3 - 2 * u), GOLD = "#ffd76a";
// Lage der Wörter [x, y, Breite, Drehung]: schraeg/halb in Planetenradien, schwarm in Anteilen von Breite und Feldhöhe; die ersten 3, 4, 5 sind auch allein gut verteilt
const ORTE = {
  schraeg: [[-.3, -.6, .96, -.07], [.32, .1, .98, .05], [-.3, .43, .94, -.04], [.44, -.31, .8, .09], [-.52, -.1, .76, .03], [.26, .71, .86, .06]],
  halb: [[.2, -.15, .74, -.05], [.6, .1, .66, .08], [.18, .34, .52, -.03], [.66, .41, .43, .08], [.24, .63, .7, .06], [.08, .87, .5, .02]],
  schwarm: [[.25, .1, .36], [.47, .4, .36], [.22, .72, .36], [.73, .07, .36], [.8, .56, .34], [.62, .86, .36]],
};

/** Wohin rückt Wort j beim Aufsteigen? Die untere Gruppe ist die obere, um den Punkt gespiegelt; jedes Wort nimmt den nächstgelegenen Platz, sonst drängen sich alle durch die Mitte */
function plaetze(look, je) {
  const O = ORTE[look].slice(0, je), spiegel = O.map(([x, y]) => look === "schwarm" ? [1 - x, 1 - y] : [-x, -y]), q = look === "schwarm" ? 2 : 1; let bestes = null;
  const los = (l, summe, frei) => { if (bestes && summe >= bestes.summe) return; if (l.length === je) { bestes = { l, summe }; return; } const [x, y] = O[l.length]; frei.forEach((k, i) => los([...l, k], summe + (x - spiegel[k][0]) ** 2 + (q * (y - spiegel[k][1])) ** 2, [...frei.slice(0, i), ...frei.slice(i + 1)])); };
  los([], 0, O.map((_, i) => i)); return bestes.l;
}
/** inhalt: { paare: [{ key, frage, antwort }] }; opt: { look, licht }; cb.fertig({ sterne, fehler, ergebnis }) */
export function starteDobble(cv, inhalt, cb = {}, opt = {}) {
  const look = opt.look || D_LOOKS[Math.floor(Math.random() * D_LOOKS.length)], licht = opt.licht || D_LICHTER[Math.floor(Math.random() * D_LICHTER.length)];
  const g = cv.getContext("2d"), paare = waehlePaare(inhalt.paare, D_WOERTER), je = clamp(Math.floor((paare.length + 1) / 2), 0, 6), RUNDEN = Math.min(D_RUNDEN, Math.max(3, paare.length)), spiel = je >= 3 ? baueKarten(paare.length, je, RUNDEN) : null, HSTERNE = machSterne(190);
  const unten = spiel ? plaetze(look, je) : []; let W = 390, H = 800, UHR = 0, runde = 0, wahl = null, treffer = null, falsch = null, tipp = null, wechsel = null, ende = null, beendet = false, sauber = true; const stand = [], wertung = machWertung(spiel ? [...new Set(spiel.ziele)].map(i => paare[i].key) : []);
  const sterne = () => stand.filter(x => x).length, beenden = () => { if (beendet) return; beendet = true; cb.fertig?.({ sterne: sterne(), fehler: 0, ergebnis: wertung.ergebnis() }); };
  const karten = (spiel?.karten || []).map((k, i) => { const z = zufall(i * 77 + 13); return { nr: i, h: FARBEN[i % FARBEN.length], saat: i * 31 + 7, w: k.map((p, j) => ({ p, j, gr: .8 + z() * .5, ph: z() * 6.3 })) }; });
  const text = (k, w) => (k.nr % 2 ? paare[w.p].antwort : paare[w.p].frage), ZIEL = () => spiel.ziele[runde];

  // ── Lage ── Platz s: 0 = oben, 1 = unten; dazwischen beim Wechsel, −1 = fort, 2 = kommt
  function M() {
    const mitte = (OBEN + H - 14) / 2; if (look === "schwarm") return { mitte, katze: [W * .1 + 6, OBEN + (mitte - OBEN) * .46, 15], tipp: [W * .9 - 4, mitte + (mitte - OBEN) * .5] };
    if (look === "halb") { const r = Math.min(W * .74, H * .345, 430), dx = Math.min(W * .68, r * 1.25), dy = Math.sqrt((2 * r + 14) ** 2 - dx * dx); return { mitte, r, c: [[W / 2 - dx / 2, mitte - dy / 2], [W / 2 + dx / 2, mitte + dy / 2]], katze: [Math.min(W - 34, W / 2 + dx / 2 + r * .12), mitte - r * .34, clamp(r * .068, 15, 32)], tipp: [Math.max(32, W / 2 - dx / 2 - r * .1), mitte + r * .33] }; }
    const r = Math.min(W * .435, (H - OBEN - 34) / 4.02, 250), dx = Math.max(0, Math.min(W * .19, r * .62)), dy = Math.sqrt((2 * r + 12) ** 2 - dx * dx); return { mitte, r, c: [[W / 2 - dx / 2, mitte - dy / 2], [W / 2 + dx / 2, mitte + dy / 2]], katze: [Math.min(W - 34, W / 2 + dx / 2 + r * .92), OBEN + r * .3, clamp(r * .115, 16, 28)], tipp: [Math.max(34, W / 2 - dx / 2 - r * .92), H - 14 - r * .22] };
  }
  function ortPlatz(m, w, s) {   // fester Platz 0 oder 1; der untere ist der obere, um den Punkt gespiegelt
    const [x, y, b, d = 0] = ORTE[look][s ? unten[w.j] : w.j], v = s ? -1 : 1;
    if (look === "schwarm") { const h = m.mitte - OBEN - 40, X = W * (s ? 1 - x : x), Y = s ? m.mitte + 28 + h * (1 - y) : OBEN + 34 + h * y; return { x: X, y: Y, b: Math.min(W * b, 230), h: clamp(h * .17, 44, 66), d: 0 }; }
    const [cx, cy] = m.c[s]; return { x: cx + v * x * m.r, y: cy + v * y * m.r, b: b * m.r * .96, h: clamp(m.r * .2, 32, 54), d };
  }
  function weg(m, s) { const q = clamp(s < 0 ? -s : s > 1 ? s - 1 : 0); return s < 0 ? [-W * .75 * q, -H * .42 * q] : [W * .75 * q, H * .42 * q]; }   // Hinaus- und Hereinfliegen: schräg, nicht senkrecht
  function ort(m, w, s) {
    const a = ortPlatz(m, w, 0), b = ortPlatz(m, w, 1), u = clamp(s), [ox, oy] = weg(m, s), sw = look === "schwarm" ? [Math.sin(UHR * .7 + w.ph) * 3.5, Math.cos(UHR * .55 + w.ph) * 3.5] : [0, 0], bogen = Math.sin(u * PI) * W * .1;
    return { x: lerp(a.x, b.x, u) + ox + sw[0] + bogen, y: lerp(a.y, b.y, u) + oy + sw[1], b: lerp(a.b, b.b, u), h: lerp(a.h, b.h, u), d: lerp(a.d, b.d, u) };
  }

  function tippeAn(k, w) {
    if (treffer || wechsel) return; const a = { k: k.nr, p: w.p, t: UHR }; if (!wahl || wahl.k === a.k) { wahl = wahl && wahl.p === a.p ? null : a; return; }
    if (wahl.p === a.p) { wertung.richtig(paare[a.p].key); stand[runde] = sauber; treffer = { p: a.p, t: UHR }; tipp = null; }
    else { sauber = false; wertung.falsch(paare[wahl.p].key); if (a.p !== wahl.p) wertung.falsch(paare[a.p].key); falsch = { a: wahl, b: a, t: UHR }; }
    wahl = null;
  }
  const ab = hoereZeiger(cv, { ab(x, y) {
    if (ende) { if (ende.knopf && Math.abs(y - ende.knopf) < 32) beenden(); return; } if (!spiel || treffer || wechsel) return; const m = M();
    if (Math.hypot(x - m.tipp[0], y - m.tipp[1]) < 28) { tipp = { t: UHR }; sauber = false; wertung.tipp(paare[ZIEL()].key); return; }
    let nah = null; for (const o of [0, 1]) { const k = karten[runde + o]; for (const w of k.w) { const q = ort(m, w, o), dx = Math.max(0, Math.abs(x - q.x) - q.b / 2), dy = Math.max(0, Math.abs(y - q.y) - q.h / 2), d = Math.hypot(dx, dy); if (d < 14 && (!nah || d < nah.d)) nah = { d, k, w }; } } if (nah) tippeAn(nah.k, nah.w); else wahl = null;
  } });

  // ── Planeten ── klare Kante mit schmalem Lichtsaum statt großer Scheine, die sich überlagern
  function planet(k, x, y, r) {
    const z = zufall(k.saat); g.save(); g.beginPath(); g.arc(x, y, r, 0, 7); g.clip(); const v = g.createRadialGradient(x - r * .45, y - r * .55, r * .08, x - r * .1, y - r * .1, r * 1.2); v.addColorStop(0, hsl(k.h + 14, 64, 60)); v.addColorStop(.45, hsl(k.h, 56, 41)); v.addColorStop(1, hsl(k.h - 16, 64, 15)); g.fillStyle = v; g.fillRect(x - r, y - r, 2 * r, 2 * r);
    if (k.nr % 2) for (let i = 0; i < 8; i++) { const yy = y - r + (i + .3 + z() * .5) * r / 4; g.strokeStyle = hsl(k.h + (z() - .5) * 40, 60, z() < .5 ? 64 : 28, .17); g.lineWidth = r * (.04 + z() * .11); g.beginPath(); g.ellipse(x, yy - r * .22, r * 1.35, r * .32, -.14, 0, PI); g.stroke(); }
    else for (let i = 0; i < 15; i++) { const w = z() * 6.28, d = Math.sqrt(z()) * r * .95, q = r * (.04 + z() * .11), cx = x + Math.cos(w) * d, cy = y + Math.sin(w) * d; g.fillStyle = hsl(k.h - 12, 60, 20, .28); g.beginPath(); g.ellipse(cx, cy, q, q * .84, w, 0, 7); g.fill(); g.strokeStyle = hsl(k.h + 8, 65, 78, .18); g.lineWidth = q * .14; g.beginPath(); g.ellipse(cx, cy, q, q * .84, w, .3, 2.6); g.stroke(); }
    const sa = g.createRadialGradient(x, y, r * .86, x, y, r); sa.addColorStop(0, hsl(k.h, 90, 75, 0)); sa.addColorStop(1, hsl(k.h, 95, 78, .34)); g.fillStyle = sa; g.fillRect(x - r, y - r, 2 * r, 2 * r); g.restore();
  }
  function brocken(k, w, q, an, gut) {   // Schwarm: Asteroid (Deutsch) oder Kristall (Fremdsprache)
    const z = zufall(k.saat * 13 + w.j * 7 + 3), n = k.nr % 2 ? 6 : 11, b = q.b / 2, h = q.h / 2, P = []; for (let i = 0; i < n; i++) { const a = i / n * 6.283 + (k.nr % 2 ? 0 : .2), e = k.nr % 2 ? 1 : .9 + z() * .16; P.push(k.nr % 2 ? [[b, 0], [b * .8, h], [-b * .8, h], [-b, 0], [-b * .8, -h], [b * .8, -h]][i] : [Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** .62 * b * e, Math.sin(a) * h * e * 1.06]); }
    const form = () => { g.beginPath(); P.forEach(([x, y], i) => { const [u, v] = P[(i + 1) % n], mx = (x + u) / 2, my = (y + v) / 2; if (k.nr % 2) i ? g.lineTo(x, y) : g.moveTo(x, y); else if (!i) g.moveTo(mx, my); else g.quadraticCurveTo(x, y, mx, my); }); if (!(k.nr % 2)) g.quadraticCurveTo(P[0][0], P[0][1], (P[0][0] + P[1][0]) / 2, (P[0][1] + P[1][1]) / 2); g.closePath(); };
    g.save(); g.translate(0, 5); g.fillStyle = "rgba(2,3,22,.45)"; form(); g.fill(); g.restore(); const v = g.createLinearGradient(0, -h, 0, h); if (gut) { v.addColorStop(0, "#ffe9a8"); v.addColorStop(1, "#ffc04f"); } else { v.addColorStop(0, hsl(k.h, k.nr % 2 ? 62 : 38, an ? 74 : k.nr % 2 ? 52 : 58)); v.addColorStop(1, hsl(k.h - 12, k.nr % 2 ? 66 : 36, an ? 56 : k.nr % 2 ? 28 : 34)); } g.fillStyle = v; form(); g.fill(); g.lineJoin = "round"; g.strokeStyle = gut ? "#fff" : hsl(k.h, 80, 84, an ? 1 : .5); g.lineWidth = an ? 2.6 : 1.3; g.stroke();
    if (!gut) { g.save(); form(); g.clip(); if (k.nr % 2) { g.fillStyle = "rgba(255,255,255,.16)"; g.beginPath(); g.moveTo(-b, 0); g.lineTo(-b * .8, -h); g.lineTo(b * .8, -h); g.lineTo(b * .62, -h * .45); g.lineTo(-b * .66, -h * .45); g.fill(); } else for (let i = 0; i < 4; i++) { const r = h * (.16 + z() * .22), x = (z() * 2 - 1) * b * .85, y = (z() * 2 - 1) * h * .8; g.fillStyle = hsl(k.h, 40, 22, .3); g.beginPath(); g.ellipse(x, y, r * 1.3, r, 0, 0, 7); g.fill(); } g.restore(); }
  }
  // ── Wörter ── auf den Planeten frei gesetzt (keine Schilder); gewählt = Lichthof und Unterstrich
  function wort(m, k, s, w, deck) {
    const q = ort(m, w, s), fremd = k.nr % 2 === 1, an = wahl && wahl.k === k.nr && wahl.p === w.p, ist = treffer?.p === w.p && (k.nr === runde || k.nr === runde + 1), tv = treffer ? UHR - treffer.t : 0, gut = ist ? clamp(tv / .25) : 0, f = falsch && UHR - falsch.t < .6 && [falsch.a, falsch.b].some(a => a.k === k.nr && a.p === w.p), hin = tipp && !treffer && w.p === ZIEL() && k.nr === runde ? .5 + .5 * Math.sin((UHR - tipp.t) * 6) : 0;
    let X = q.x, Y = q.y, D = q.d, gross = 1 + gut * .08 + (an ? .07 : 0), al = deck * (treffer && !ist ? 1 - .8 * clamp(tv / .35) : 1);
    if (ist && licht === "treffen" && !wechsel) { const u = weich(clamp((tv - .15) / .6)), [mx, my] = treffpunkt(m), v = k.nr === runde ? -1 : 1; X = lerp(q.x, mx, u) + Math.sin(u * PI) * 46 * v; Y = lerp(q.y, my, u); D = lerp(q.d, 0, u); al *= 1 - clamp((tv - .66) / .12); } if (ist && licht === "treffen" && wechsel) return; if (al <= 0) return;
    g.save(); g.globalAlpha *= al; g.translate(X + (f ? Math.sin((UHR - falsch.t) * 42) * 6 * (1 - (UHR - falsch.t) / .6) : 0), Y); g.rotate(D * (1 - gut)); g.scale(gross, gross);
    if (look === "schwarm") { if (gut || an || hin) { g.shadowColor = gut ? GOLD : an ? "#9ff" : "#ffe39a"; g.shadowBlur = gut ? 20 : an ? 14 : 20 * hin; } brocken(k, w, q, an, gut > .5); g.shadowBlur = 0; if (f) { g.strokeStyle = "#ff5d73"; g.lineWidth = 3; g.beginPath(); g.roundRect(-q.b / 2, -q.h / 2, q.b, q.h, q.h / 2); g.stroke(); } textFeld(g, text(k, w), 0, 1, q.b - 34, q.h - 8, 19, gut > .5 ? "#3a2404" : an ? "#10123a" : "#fff", 800); g.restore(); return; }
    const fs = clamp(m.r * .142, 16, 30) * w.gr, hof = Math.max(gut, an ? 1 : 0, hin * .8); if (hof > 0) { g.save(); g.scale(1, .42); const r = q.b * .62, v = g.createRadialGradient(0, 0, 0, 0, 0, r), rgb = gut ? "255,205,90" : an ? "140,250,255" : "255,225,140"; v.addColorStop(0, `rgba(${rgb},${.62 * hof})`); v.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = v; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.restore(); }
    g.shadowColor = "rgba(5,4,30,.85)"; g.shadowBlur = 7; g.shadowOffsetY = 1.5; const br = textFeld(g, text(k, w), 0, 1, q.b, q.h, fs, f ? "#ffb3bd" : gut ? "#fff3cf" : fremd ? "#d6fffb" : "#ffffff", 850); g.shadowBlur = 0; g.shadowOffsetY = 0;
    if (an || f) { const u = f ? 1 : clamp((UHR - wahl.t) / .18); g.strokeStyle = f ? "#ff5d73" : "#8ffbff"; g.lineWidth = 3; g.lineCap = "round"; g.beginPath(); g.moveTo(-br / 2 * u, q.h * .42); g.quadraticCurveTo(0, q.h * .42 + 4, br / 2 * u, q.h * .42); g.stroke(); } g.restore();
  }
  function karte(m, k, s, deck = 1) { if (!k || deck <= 0) return; if (look !== "schwarm") { const u = clamp(s), [ox, oy] = weg(m, s), bogen = Math.sin(u * PI) * W * .1; g.save(); g.globalAlpha = deck; planet(k, lerp(m.c[0][0], m.c[1][0], u) + ox + bogen, lerp(m.c[0][1], m.c[1][1], u) + oy, m.r); g.restore(); } g.save(); for (const w of k.w) wort(m, k, s, w, deck); g.restore(); }

  // ── Verbindung ──
  const paarOrte = m => [0, 1].map(o => { const k = karten[runde + o]; return ort(m, k.w.find(q => q.p === treffer.p), o); });
  const treffpunkt = m => { const [a, b] = paarOrte(m), x = (a.x + b.x) / 2; return [clamp(x, 130, W - 130), (a.y + b.y) / 2]; };
  const glanz = (x, y, r, a = 1, farbe = "#fff") => { if (r <= 0 || a <= 0) return; g.save(); g.globalAlpha *= clamp(a); g.fillStyle = farbe; g.beginPath(); for (let i = 0; i < 8; i++) { const w = i * PI / 4, d = (i % 2 ? .2 : 1) * r; g.lineTo(x + Math.cos(w) * d, y + Math.sin(w) * d); } g.fill(); g.restore(); };
  const hof = (x, y, r, a, rgb = "255,214,120") => { if (a <= 0 || r <= 0) return; const v = g.createRadialGradient(x, y, 0, x, y, r); v.addColorStop(0, `rgba(${rgb},${a})`); v.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = v; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  function ringe(x, y, v, gr = 1, bx = 30) { for (let i = 0; i < 3; i++) { const u = (v - i * .16) / .8; if (u <= 0 || u >= 1) continue; g.strokeStyle = `rgba(255,222,140,${.75 * (1 - u)})`; g.lineWidth = 2.4 * (1 - u) + .4; g.beginPath(); g.ellipse(x, y, (bx + 66 * u) * gr, (Math.min(bx * .55, 34) + 40 * u) * gr, 0, 0, 7); g.stroke(); } }
  function funken(x, y, v, saat, n = 26, weit = 85, ab0 = 0) { if (v <= 0) return; const z = zufall(saat); for (let i = 0; i < n; i++) { const w = z() * 6.283, d = ab0 + (1 - (1 - clamp(v / .9)) ** 2) * weit * (.35 + z() * .75), r = (1.2 + z() * 3.4) * (1 - clamp(v / 1.1)); if (i % 4) { if (r > 0) { g.fillStyle = `rgba(255,232,165,${1 - clamp(v / 1.1)})`; g.beginPath(); g.arc(x + Math.cos(w) * d, y + Math.sin(w) * d * .8, r, 0, 7); g.fill(); } } else glanz(x + Math.cos(w) * d, y + Math.sin(w) * d * .8, r * 2.6, 1 - clamp(v / 1.1), "#fff6d8"); } }
  function verbindung(m) {
    const v = UHR - treffer.t, [a, b] = paarOrte(m), dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1, seite = a.x + b.x < W ? 1 : -1, cx = clamp((a.x + b.x) / 2 + seite * Math.min(130, l * .42), 24, W - 24), cy = (a.y + b.y) / 2, P = u => { const q = 1 - u; return [q * q * a.x + 2 * q * u * cx + u * u * b.x, q * q * a.y + 2 * q * u * cy + u * u * b.y]; };
    if (licht === "treffen") {
      const [x, y] = treffpunkt(m), p = paare[treffer.p], u = clamp((v - .72) / .22), aus = 1 - clamp((v - 2) / .25); if (u <= 0) return; g.save(); g.globalAlpha = aus; hof(x, y, 170, .5 * u); ringe(x, y, v - .74, 1.1, 88); funken(x, y, v - .74, 5, 34, 80, 72); const s = u < 1 ? .6 + .52 * Math.sin(u * PI * .62) : 1 + .1 * Math.exp(-(v - .94) * 7) * Math.cos((v - .94) * 16); g.translate(x, y); g.scale(s, s); g.shadowColor = "rgba(5,4,30,.8)"; g.shadowBlur = 12;
      const o = karten[runde].nr % 2, t1 = o ? p.antwort : p.frage, t2 = o ? p.frage : p.antwort; textFeld(g, t1, 0, -17, 250, 36, 29, "#fff3cf", 900); textFeld(g, t2, 0, 18, 250, 36, 29, GOLD, 900); g.shadowBlur = 0; g.strokeStyle = "rgba(255,226,150,.8)"; g.lineWidth = 1.6; g.beginPath(); g.moveTo(-34 * u, 1); g.lineTo(34 * u, 1); g.stroke(); g.restore(); return;
    }
    if (licht === "leuchten") { for (const q of [a, b]) { const bx = look === "schwarm" ? q.b * .56 : Math.min(q.b * .5, 74); ringe(q.x, q.y, v - .08, 1, bx); funken(q.x, q.y, v - .1, Math.round(q.y), 22, 60, bx * .9); } return; }
    if (licht === "komet") {
      const u = weich(clamp((v - .12) / .7)), z = zufall(9); for (let i = 0; i < 70; i++) { const q = i / 70, st = z(), sx = (z() - .5) * 20, sy = (z() - .5) * 20, alt = (u - q) * .9 + Math.max(0, v - .82) * .8; if (q > u) continue; const [x, y] = P(q), al = clamp(1 - alt * (.55 + st * .5)); if (i % 6) { g.fillStyle = `rgba(255,${215 + st * 35 | 0},${150 + st * 80 | 0},${al})`; g.beginPath(); g.arc(x + sx * alt * 1.6, y + sy * alt * 1.6 + alt * 14, (.8 + st * 2) * al, 0, 7); g.fill(); } else glanz(x + sx * alt, y + sy * alt + alt * 10, 5 * al * (.6 + .4 * Math.sin(UHR * 9 + i)), al, "#fff3cf"); }
      if (u < 1) { const [x, y] = P(u); hof(x, y, 34, .9); hof(x, y, 13, 1, "255,255,255"); glanz(x, y, 15 + Math.sin(UHR * 30) * 2); } else { ringe(b.x, b.y, v - .82, 1, look === "schwarm" ? b.b * .56 : 66); funken(b.x, b.y, v - .82, 6, 26, 70, 50); } return;
    }
    // Sternbild: ein paar Sterne auf einem lockeren Bogen, feine Linien ziehen sich von einem zum anderen
    const n = clamp(Math.round(l / 62) + 2, 4, 8), z = zufall(treffer.p * 17 + 3), S = Array.from({ length: n }, (_, i) => { const [x, y] = P(.1 + .8 * i / (n - 1)); return [x + (i && i < n - 1 ? (z() - .5) * 30 : 0), y + (i && i < n - 1 ? (z() - .5) * 22 : 0)]; }), u = clamp((v - .1) / .85) * (n - 1); g.lineCap = "round";
    for (let i = 0; i < n - 1; i++) { const q = clamp(u - i); if (q <= 0) break; const [x, y] = S[i], [x2, y2] = S[i + 1]; for (const [f, d] of [["rgba(255,215,130,.22)", 6], ["rgba(255,236,190,.95)", 1.5]]) { g.strokeStyle = f; g.lineWidth = d; g.beginPath(); g.moveTo(x, y); g.lineTo(lerp(x, x2, q), lerp(y, y2, q)); g.stroke(); } }
    S.forEach(([x, y], i) => { const q = clamp((u - i + .25) / .3); if (q <= 0) return; const f = .8 + .2 * Math.sin(UHR * 5 + i * 2), r = (i % 2 ? 9 : 13) * q * f; hof(x, y, r * 2, .55); glanz(x, y, r); g.fillStyle = "#fff"; g.beginPath(); g.arc(x, y, 2.4 * q, 0, 7); g.fill(); });
  }

  // ── Beiwerk ── Katze schwebt am Rand, Fortschritt als Sterne links oben, Tipp als kleine Lampe in der freien Ecke
  function beiwerk(m) {
    const [x, y, r] = m.katze, t = UHR, froh = !!treffer || !!wechsel, uff = falsch && UHR - falsch.t < 1.1; g.save(); g.translate(x + Math.sin(t * .6) * 4, y + Math.cos(t * .8) * 5); g.rotate(Math.sin(t * .5) * .12 + .1); g.translate(0, -r * .9); katzeMalen(g, r, FELLE[0], { t, freut: froh, winkt: froh, frei: false, sorge: uff ? .45 : 0, blinzelt: t % 3.7 < .12, blick: [-.8, .4] }); g.restore();
    for (let i = 0; i < RUNDEN; i++) { const X = 24 + i * 19, Y = OBEN + 12, da = i < runde || (i === runde && treffer), s = da && i === runde ? 1 + .5 * Math.max(0, 1 - (UHR - treffer.t) / .4) : 1; g.save(); g.translate(X, Y); g.scale(s, s); g.beginPath(); for (let j = 0; j < 10; j++) { const w = -PI / 2 + j * PI / 5, d = j % 2 ? 3.4 : 7.4; g.lineTo(Math.cos(w) * d, Math.sin(w) * d); } g.closePath(); g.lineJoin = "round"; if (da) { g.fillStyle = stand[i] ? GOLD : "#8fa0dc"; g.fill(); } g.strokeStyle = da ? (stand[i] ? "#fff0bd" : "#c5cff5") : i === runde ? "rgba(255,255,255,.85)" : "rgba(200,210,255,.4)"; g.lineWidth = 1.3; g.stroke(); g.restore(); }
    if (treffer || ende) return; const [a, b] = m.tipp, an = tipp ? 1 : .55 + .1 * Math.sin(t * 2); hof(a, b, 34, .28 * an, "255,225,140"); g.save(); g.translate(a, b); g.strokeStyle = g.fillStyle = `rgba(255,226,150,${.55 + .45 * an})`; g.lineWidth = 2.1; g.lineCap = g.lineJoin = "round"; g.beginPath(); g.arc(0, -4, 9.5, PI * .78, PI * 2.22); g.lineTo(4.4, 8); g.lineTo(-4.4, 8); g.closePath(); if (tipp) g.fill(); g.stroke(); g.beginPath(); g.moveTo(-3.8, 11.6); g.lineTo(3.8, 11.6); g.moveTo(-2, 15); g.lineTo(2, 15); g.stroke(); g.restore();
  }
  if (!spiel) setTimeout(beenden, 0);
  const DAUER = { treffen: 2.15, komet: 1.75, sternbild: 1.95, leuchten: 1.35 }[licht], WECHSEL = .85;
  const lw = starteLeinwand(cv, { groesse(w, h) { W = w; H = h; }, zeichne(dt) {
    if (!spiel) return; UHR += dt; const m = M(); if (treffer && UHR - treffer.t > DAUER && !wechsel && !ende) { if (runde + 1 < RUNDEN) wechsel = { t: UHR }; else ende = { t: UHR }; } if (wechsel && UHR - wechsel.t > WECHSEL) { wechsel = null; treffer = null; runde++; sauber = true; tipp = null; }
    const bg = g.createLinearGradient(0, 0, W * .5, H); bg.addColorStop(0, "#070a26"); bg.addColorStop(.6, "#171748"); bg.addColorStop(1, "#2a2060"); g.fillStyle = bg; g.fillRect(0, 0, W, H); sterneMalen(g, W, H, HSTERNE, UHR);
    if (wechsel) { const u = weich(clamp((UHR - wechsel.t) / WECHSEL)); karte(m, karten[runde], -u, 1 - clamp(u * 1.5 - .4)); const alt = treffer; if (licht !== "treffen") treffer = null; karte(m, karten[runde + 1], 1 - u); treffer = null; karte(m, karten[runde + 2], 2 - u, clamp(u * 1.6)); treffer = alt; }
    else { const auf = runde ? 1 : weich(clamp(UHR / .8)); karte(m, karten[runde], -(1 - auf), auf); karte(m, karten[runde + 1], 2 - auf, auf); if (treffer) verbindung(m); }
    beiwerk(m); if (ende) ende.knopf = endeBild(g, W, H, clamp((UHR - ende.t) / .5), "★".repeat(sterne()) + "☆".repeat(RUNDEN - sterne()));
  } }); lw.los();
  return { stop() { lw.stop(); ab(); }, weiter: beenden,
    zustand: () => { const m = M(); return { spiel: "dobble", look, licht, runde, runden: RUNDEN, je, sterne: sterne(), frei: !!spiel && !treffer && !wechsel && !ende && UHR > .8, ende: !!ende, knopf: ende?.knopf, tipp: m.tipp, ziel: spiel?.ziele[runde], ergebnis: wertung.ergebnis(), schrift: SCHRIFT, woerter: spiel ? [0, 1].flatMap(o => { const k = karten[runde + o]; return k ? k.w.map(w => { const q = ort(m, w, o); return { o, p: w.p, text: text(k, w), x: q.x, y: q.y, b: q.b, h: q.h }; }) : []; }) : [] }; } };
}
