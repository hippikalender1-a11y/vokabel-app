// 671 Spielstation „Mahjong“ (Solitär, Idee des Nutzers), neue Fassung: dicke Steine schweben perspektivisch vor einem Weltraumbild. Regeln wie bisher: immer Wort und Übersetzung zusammen, nehmen kann man
// nur freie Steine. Jedes Wort bleibt lesbar: es rückt auf den freien Streifen seines Steins; Antippen eines gesperrten Steins zeigt es zusätzlich groß.
import { FELLE, katzeMalen } from "./weltraumkatze.js";
import { SCHRIFT, clamp, hoereZeiger, hsl, lerp, mische, starteLeinwand, textFeld } from "./spielbau.js";
import { machWertung, waehlePaare } from "./paarspiel.js";
import { UNTEN, kurzeZuerst, leiste, machFunken, tippGetroffen, weich } from "./paarbuehne.js";
import { licht, tonRgb } from "./spielrahmen.js";
import { nach, neonF, pfotenAbdruck, weg } from "./strombild.js";
import { M_PAARE, STAPEL, flach, istFrei, legePaare, plaetzeFuer } from "./mahjongstapel.js";
import { HIMMEL } from "./mahjongwelten.js";
import { KATZEN } from "./mahjongkatzen.js";

export const MAHJONG_WELTEN = { ...HIMMEL, ...KATZEN };
const SCHAU = 1.7;   // so lange steht der freigeräumte Himmel allein, bevor die Katze hereinfliegt
const OBEN = 62, ECKE = 5, EPS = 1e-6;
/** Wort in b × h: größte Schrift bis max. Breiten einmal je Wort gemessen */
const messer = document.createElement("canvas").getContext("2d"), breiten = new Map();
const breite = w => { let b = breiten.get(w); if (b == null) { messer.font = `800 100px ${SCHRIFT}`; breiten.set(w, b = messer.measureText(w).width / 100); } return b; };
function satz(t, b, h, max) {
  const w = String(t).split(/[ \t\n]+/); let f = max, z = [];
  for (; f > 6; f -= .5) { z = []; for (const x of w) { const p = z.length ? z.at(-1) + " " + x : x; if (z.length && breite(p) * f <= b) z[z.length - 1] = p; else z.push(x); } if (z.every(x => breite(x) * f <= b) && z.length * f * 1.1 <= h + f * .12) break; }
  return { f, z };
}
/** konvexe Hülle */
function huelle(P) { const p = [...P].sort((a, b) => a[0] - b[0] || a[1] - b[1]), k = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), u = [], o = []; for (const q of p) { while (u.length > 1 && k(u.at(-2), u.at(-1), q) <= 0) u.pop(); u.push(q); } for (let i = p.length - 1; i >= 0; i--) { const q = p[i]; while (o.length > 1 && k(o.at(-2), o.at(-1), q) <= 0) o.pop(); o.push(q); } u.pop(); o.pop(); return u.concat(o); }

// Himmel und Stapelform wechseln sich zufällig ab; erst wenn alle dran waren, beginnt es von vorn
const vorrat = { welt: [], form: [] }, naechste = (k, alle) => { if (!vorrat[k].length) vorrat[k] = mische(Object.keys(alle)); return vorrat[k].pop(); };
/** inhalt: { paare: [{ key, frage, antwort }], form?, welt? }; cb.fertig({ sterne, fehler, ergebnis }); cb.nochmal: Knopf „Noch einmal“ am Schluss (fehlt er, gibt es den Knopf nicht) */
export function starteMahjong(cv, inhalt, cb = {}) {
  const g = cv.getContext("2d"), paare = waehlePaare(kurzeZuerst(inhalt.paare), M_PAARE), n = paare.length, form = inhalt.form || naechste("form", STAPEL), name = inhalt.welt || naechste("welt", MAHJONG_WELTEN), wertung = machWertung(paare.map(p => p.key)), funken = machFunken(), stand = paare.map(() => "offen"), fehl = new Set();
  const R = { g, UHR: 0, fertig: 0 }, welt = MAHJONG_WELTEN[name](R, g), weg0 = [], blitze = [];
  let W = 390, H = 780, S = [], wahl = null, falsch = null, tipp = null, froh = -9, ende = null, beendet = false, zeig = null, m = null, sag0 = { t: "Räumen wir den Himmel frei!", ab: .4, bis: 4.2 }, stufe = 0;
  const spiel = n >= 2, beenden = () => { if (beendet) return; beendet = true; cb.fertig?.({ sterne: wertung.sauber(), fehler: 0, ergebnis: wertung.ergebnis() }); }, sag = (t, d = 2.2) => { sag0 = { t, ab: R.UHR, bis: R.UHR + d }; }, text = s => s.s ? paare[s.p].antwort : paare[s.p].frage;
  if (spiel) mische(legePaare(plaetzeFuer(form, n)) || legePaare(flach(n))).forEach(([a, b], p) => { const um = Math.random() < .5; S.push({ ...a, p, s: um ? 1 : 0 }, { ...b, p, s: um ? 0 : 1 }); });
  S.forEach((s, i) => { s.hell = istFrei(s, S) ? 1 : 0; s.fall = .15 + s.z * .2 + (s.y / 14) * .35 + Math.random() * .15; s.ph = i * 2.4; s.hoch = 0; });

  // ── Raum: Brett in halben Steinen → Bild. Unten ist näher, höhere Lagen kommen auf einen zu ──
  function masse() {
    const xs = S.map(s => s.x), ys = S.map(s => s.y), x0 = Math.min(...xs), x1 = Math.max(...xs) + 2, y0 = Math.min(...ys), y1 = Math.max(...ys) + 2, frei = H - UNTEN - 10 - OBEN - 8;
    const u = Math.min((W - 14) / (x1 - x0) / 1.075, 60), v = Math.min(frei / (y1 - y0) / 1.05, u * 1.12, 54);
    m = { W, H, u, v, mx: (x0 + x1) / 2, my: (y0 + y1) / 2, cx: W / 2, cy: OBEN + 8 + frei / 2 + 4, K: .1 / Math.max(200, (y1 - y0) * v / 2), D: Math.max(7, v * .2), r: Math.min(12, v * .3), gap: 2.4, oben: OBEN, unten: H - UNTEN, bb: Math.min(W, 620) };
    for (let i = 0; i < 6; i++) {   // nachmessen: alle Steine mit ihrer Dicke müssen ins Bild passen
      const P = S.flatMap(s => [0, 1].flatMap(z => rand({ X: s.x, Y: s.y }, s.z + z, 0))), X = P.map(p => p[0]), Y = P.map(p => p[1]), a = Math.min(...X), b = Math.max(...X), c = Math.min(...Y), d = Math.max(...Y); m.cx += W / 2 - (a + b) / 2; m.cy += OBEN + 6 + frei / 2 - (c + d) / 2;
      const fx = (W - 10) / (b - a), fy = frei / (d - c); if (fx >= 1 && fy >= 1) break; if (fx < 1) m.u *= fx; if (fy < 1) m.v *= fy;
    }
  }
  const bild = (x, y, z) => { const px = (x - m.mx) * m.u, py = (y - m.my) * m.v, q = 1 / (1 - py * m.K - z * .016); return [m.cx + px * q, m.cy + (py - z * m.D) * q, q]; };
  const RUND = Array.from({ length: 4 * ECKE }, (_, i) => { const e = i / ECKE | 0, w = (e + i % ECKE / (ECKE - 1)) * Math.PI / 2; return [e % 3 ? -1 : 1, e < 2 ? 1 : -1, Math.cos(w), Math.sin(w)]; });
  /** Umriss eines Steins auf der Höhe z, um d nach innen versetzt (Bildpunkte) */
  function rand(s, z, d) { const cx = s.X + 1, cy = s.Y + 1, bx = m.u - m.gap - d, by = m.v - m.gap - d, r = Math.max(2, m.r - d * .7); return RUND.map(([ex, ey, c, si]) => bild(cx + (ex * (bx - r) + c * r) / m.u, cy + (ey * (by - r) + si * r) / m.v, z)); }

  // ── Wo auf dem Stein ist Platz für das Wort? Größtes freies Rechteck, gemessen an der möglichen Schriftgröße ──
  function felder() {
    for (const s of S) {
      const mi = bild(s.x + 1, s.y + 1, s.z + 1), b = m.u - m.gap - 4, h = m.v - m.gap - 3, hin = [];
      for (const q of S) if (q.z > s.z) { const P = [...rand({ X: q.x, Y: q.y }, q.z, 0), ...rand({ X: q.x, Y: q.y }, q.z + 1, 0)], X = P.map(p => (p[0] - mi[0]) / mi[2]), Y = P.map(p => (p[1] - mi[1]) / mi[2]), a = [Math.min(...X) - 2, Math.min(...Y) - 1, Math.max(...X) + 2, Math.max(...Y) + 1]; if (a[0] < b && a[2] > -b && a[1] < h && a[3] > -h) hin.push(a); }
      const max = Math.min(21, m.u * .42), xs = [-b, b, ...hin.flatMap(a => [a[0], a[2]])].filter(x => x >= -b && x <= b).sort((a, c) => a - c), ys = [-h, h, ...hin.flatMap(a => [a[1], a[3]])].filter(y => y >= -h && y <= h).sort((a, c) => a - c); let best = null;
      for (const x0 of xs) for (const x1 of xs) if (x1 - x0 > 20) for (const y0 of ys) for (const y1 of ys) if (y1 - y0 > 9) { if (hin.some(a => a[0] < x1 - EPS && a[2] > x0 + EPS && a[1] < y1 - EPS && a[3] > y0 + EPS)) continue; const t = satz(text(s), x1 - x0 - 6, y1 - y0 - 2, max), wert = t.f + (x1 - x0) * (y1 - y0) * 1e-4; if (!best || wert > best.wert) best = { ...t, wert, x: (x0 + x1) / 2, y: (y0 + y1) / 2 }; }
      best ||= { ...satz(text(s), 2 * b - 6, 2 * h, max), x: 0, y: 0 }; if (s.feld && (s.feld.x !== best.x || s.feld.y !== best.y || s.feld.f !== best.f)) s.pic = null; s.feld = best; s.tx ??= best.x; s.ty ??= best.y; s.tf ??= best.f;
    }
  }
  const paarFrei = () => { const f = S.filter(s => istFrei(s, S)); for (const a of f) for (const b of f) if (a.p === b.p && a !== b) return [a, b]; return null; };
  function tippeAn(s) {
    if (!istFrei(s, S)) { s.klemmt = R.UHR; zeig = { s, t: R.UHR }; return; }
    zeig = null; if (!wahl || wahl.s === s.s) { wahl = wahl === s ? null : s; return; }
    const a = wahl, b = s; wahl = null; if (a.p !== b.p) { for (const q of [a, b]) { wertung.falsch(paare[q.p].key); fehl.add(q.p); } falsch = { a, b, t: R.UHR }; return; }
    wertung.richtig(paare[a.p].key); stand[a.p] = !tipp?.war?.has(a.p) && !fehl.has(a.p); S = S.filter(q => q !== a && q !== b); weg0.push({ a, b, t: R.UHR }); froh = R.UHR; sag(`${paare[a.p].frage} – ${paare[a.p].antwort}`, 1.8); if (tipp?.p === a.p) tipp.p = -1;
    if (S.length) felder(); else R.fertig = R.UHR;   // festspielen kann man sich nicht: jedes Wort hat genau einen Partner, und Wegräumen macht nur weitere Steine frei
  }
  const treffer = (x, y) => [...S].sort((a, b) => b.z - a.z || b.y - a.y).find(s => { const P = rand(s, s.z + 1, 0), X = P.map(p => p[0]), Y = P.map(p => p[1]); return x >= Math.min(...X) - 1 && x <= Math.max(...X) + 1 && y >= Math.min(...Y) - 1 && y <= Math.max(...Y) + m.D; });
  const ab = hoereZeiger(cv, { ab(x, y) {
    if (ende) { if (ende.knopf && Math.abs(x - W / 2) < 120) { if (Math.abs(y - ende.knopf) < 27) beenden(); else if (cb.nochmal && Math.abs(y - ende.knopf - 62) < 26) cb.nochmal(); } return; }
    if (!spiel || R.fertig || R.UHR < 1) return;
    if (tippGetroffen(W, H, x, y)) { const q = paarFrei(); if (q) { tipp = { p: q[0].p, t: R.UHR, war: (tipp?.war || new Set()).add(q[0].p) }; wertung.tipp(paare[q[0].p].key); wahl = null; } return; }
    const s = treffer(x, y); if (s) tippeAn(s); else { wahl = null; zeig = null; }
  } });

  // ── Stein ──
  /** gesperrt → frei: Kante, Fläche oben/unten, Seite oben/unten; gemischt in RGB und in 16 Stufen gemerkt */
  const rgb = (h, s, l) => { const f = n => { const k = (n + h / 30) % 12; return 255 * (l / 100 - s / 100 * Math.min(l / 100, 1 - l / 100) * Math.max(-1, Math.min(k - 3, 9 - k, 1))); }; return [f(0), f(8), f(4)]; };
  // gesperrt: beide Sprachen gleich, dunkel und grau. frei: beide hell in derselben Farbe, die Fremdsprache nur eine Stufe kräftiger getönt
  const ZU = [[23, 34], [25, 27], [28, 21], [27, 17], [30, 11]], AUF = [[[100, 99], [90, 97], [66, 90], [58, 70], [54, 48]], [[100, 95], [80, 89], [62, 79], [56, 58], [56, 38]]];
  const FARBEN = AUF.map(l => Array.from({ length: 17 }, (_, i) => ZU.map((c, j) => { const a = rgb(245, ...c), b = rgb(welt.toene[0], ...l[j]); return `rgb(${a.map((x, q) => Math.round(lerp(x, b[q], i / 16))).join()})`; })));
  const haupt = g, ruht = s => s.fest && wahl !== s && s.hoch < .004 && tipp?.p !== s.p && !(falsch && (falsch.a === s || falsch.b === s) && R.UHR - falsch.t < .7) && !(s.klemmt != null && R.UHR - s.klemmt < .4);
  /** liegt ein Stein ruhig, wird er einmal gemalt und danach nur noch als Bild gesetzt */
  function setzeStein(s, e) {
    if (e < 1 || !ruht(s)) { s.pic = null; stein(s, { al: e, hub: (1 - e) * 7 }); return; }
    if (!s.pic) { const d = Math.min(2, window.devicePixelRatio || 1), p = bild(s.X + 1, s.Y + 1, s.z + .5), b = Math.ceil(m.u * 2.8), h = Math.ceil(m.v * 2.9), c = document.createElement("canvas"); c.width = b * d; c.height = h * d; const q = c.getContext("2d"), x = Math.round((p[0] - b / 2) * d) / d, y = Math.round((p[1] - h / 2) * d) / d; q.scale(d, d); q.translate(-x, -y); stein(s, { still: true }, q); s.pic = { c, x, y, b, h }; }
    const { c, x, y, b, h } = s.pic; haupt.drawImage(c, x, y + Math.sin(R.UHR * 1.1 + s.ph) * 1.1, b, h);
  }
  function stein(s, o = {}, g = haupt) {
    const f = falsch && (falsch.a === s || falsch.b === s) ? (R.UHR - falsch.t) / .6 : 9, k = s.klemmt != null ? (R.UHR - s.klemmt) / .35 : 9, an = wahl === s, hin = tipp?.p === s.p && !o.weg ? .55 + .45 * Math.sin((R.UHR - tipp.t) * 6) : 0, gut = o.weg || 0;
    const al = o.al ?? 1; if (al <= .01) return; const hell = Math.max(s.hell, gut), F = FARBEN[s.s][Math.round(hell * 16)], q = i => F[i], z = s.z + s.hoch * .8 + (o.hub || 0), al0 = al;
    g.save(); g.globalAlpha = al0; const dx = f < 1 ? Math.sin(f * 25) * 6 * (1 - f) : k < 1 ? Math.sin(k * 15) * 3 * (1 - k) : 0; g.translate(dx, o.still ? 0 : Math.sin(R.UHR * 1.1 + s.ph) * 1.1);
    const O = rand(s, z + 1, 0), U = rand(s, z, 0), I = rand(s, z + 1, an ? 3.8 : 2.2), mi = bild(s.X + 1, s.Y + 1, z + 1), hul = huelle([...O, ...U]), y0 = O[RUND.length * .6 | 0][1], y1 = Math.max(...U.map(p => p[1]));
    const li = Math.max(an ? 1 : 0, hin, gut); if (li > .02) { g.save(); g.translate(mi[0], mi[1] + 4); g.scale(1, m.v / m.u * 1.12); licht(g, 0, 0, m.u * (an ? 2.1 : 1.75), gut ? "255,255,255" : an ? "255,176,84" : "120,245,255", .95 * li); g.restore(); }
    if (s.z > 0 && !gut) { g.save(); g.translate(2, 6 + s.hoch * 7); g.fillStyle = "rgba(4,3,28,.36)"; weg(g, hul); g.fill(); g.restore(); }
    weg(g, hul); g.fillStyle = f < 1 ? nach(g, 0, y1 - m.D * 1.6, 0, y1, [0, "#c9344f"], [1, "#7d1838"]) : nach(g, 0, y1 - m.D * 1.5, 0, y1, [0, q(3)], [.75, q(4)], [1, q(3)]); g.fill();
    weg(g, O); g.fillStyle = f < 1 ? "#ffc2cb" : an ? "#ffcf7d" : q(0); g.fill(); weg(g, I); g.fillStyle = f < 1 ? nach(g, 0, y0, 0, y1, [0, "#ff93a4"], [1, "#e84a68"]) : gut ? nach(g, 0, y0, 0, y1, [0, "#ffffff"], [1, hsl(welt.toene[0], 100, 90)]) : nach(g, mi[0] - m.u * .3, y0, mi[0] + m.u * .3, y1 - m.D, [0, q(1)], [1, q(2)]); g.fill();
    // Schrift und Pfote liegen in der Fläche des Steins
    const e = .02, px = bild(s.X + 1 + e, s.Y + 1, z + 1), py = bild(s.X + 1, s.Y + 1 + e, z + 1), a = (px[0] - mi[0]) / (e * m.u), b = (px[1] - mi[1]) / (e * m.u), c = (py[0] - mi[0]) / (e * m.v), d = (py[1] - mi[1]) / (e * m.v); g.transform(a, b, c, d, mi[0], mi[1]);
    const dunkel = f >= 1 && (gut || hell > .5); g.globalAlpha = al0 * (gut ? 0 : .12 * hell); pfotenAbdruck(g, m.u * .66, m.v * .6, Math.min(9, m.v * .2), .25, dunkel ? hsl(welt.toene[0], 60, 35) : "#ffffff"); g.globalAlpha = al0;
    g.beginPath(); g.moveTo(-m.u + 14, -m.v + 7); g.lineTo(m.u - 18, -m.v + 7); g.lineCap = "round"; g.lineWidth = 1.6; g.strokeStyle = `rgba(255,255,255,${.7 * hell})`; g.stroke();
    const t = s.feld; if (t) { const v = s.tf / t.f; g.translate(s.tx, s.ty); g.scale(v, v); g.font = `800 ${t.f}px ${SCHRIFT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = dunkel ? hsl(welt.toene[0], 62, 17) : hell < .5 ? "#a4a1c4" : "#fff"; t.z.forEach((x, i) => g.fillText(x, 0, .5 + (i - (t.z.length - 1) / 2) * t.f * 1.1)); }
    g.restore();
  }
  /** gesperrter Stein angetippt: sein Wort groß darüber */
  function lupe() {
    if (!zeig || !S.includes(zeig.s)) return; const u = R.UHR - zeig.t, a = weich(clamp(u / .16)) * (1 - weich(clamp((u - 1.9) / .3))); if (a <= 0) { if (u > 1) zeig = null; return; } const s = zeig.s, p = bild(s.X + 1, s.Y + 1, s.z + 1), t = satz(text(s), Math.min(W - 60, 250), 62, 25), b = Math.max(...t.z.map(x => breite(x) * t.f)) + 36, h = t.z.length * t.f * 1.14 + 20, x = clamp(p[0], b / 2 + 8, W - b / 2 - 8), y = Math.max(OBEN + h / 2 + 4, p[1] - m.v - h / 2 - 4);
    g.save(); g.globalAlpha = a; g.translate(x, y + (1 - a) * 8); licht(g, 0, 0, b * .8, "4,4,30", .75); g.fillStyle = "#f3f0ff"; g.beginPath(); g.roundRect(-b / 2, -h / 2, b, h, Math.min(20, h / 2)); g.fill(); const q = clamp(p[0] - x, -b / 2 + 22, b / 2 - 22); g.beginPath(); g.moveTo(q - 9, h / 2 - 1); g.lineTo(q, h / 2 + 9); g.lineTo(q + 9, h / 2 - 1); g.fill(); g.font = `800 ${t.f}px ${SCHRIFT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#1b1650"; t.z.forEach((x, i) => g.fillText(x, 0, 1 + (i - (t.z.length - 1) / 2) * t.f * 1.14)); g.restore();
  }

  // ── Schlussbild ──
  function schluss(t) {
    const cx = W / 2, e = m.bb, ku = Math.min(1, H / 780), cy = H * .29, r = e * .1 * ku, h0 = welt.toene[0], da = weich(clamp((t - .35) / 1.1)), karte = weich(clamp((t - 1.5) / .5));
    g.fillStyle = `rgba(6,5,34,${(welt.daemmer ?? .26) * da})`; g.fillRect(0, 0, W, H); licht(g, cx, cy, e * .62, welt.schein || tonRgb(welt.toene[1]), (welt.daemmer ?? .42) * da);
    // Pfote aus Licht: vier Zehenbögen, die sich nacheinander zeichnen
    const zug = clamp((t - .5) / 1.3), Z = [[-.3, .02, .115, 2.35, 5.35], [-.125, -.13, .125, 2.95, 5.75], [.125, -.13, .125, 3.67, 6.47], [.3, .02, .115, 4.08, 7.08]]; Z.forEach(([x, y, q, a, b], i) => { const u = clamp(zug * 4 - i); if (!u) return; g.beginPath(); g.arc(cx + x * e, cy + (y - .06) * e * ku, q * e * ku, a, lerp(a, b, u)); neonF(g, al => nach(g, cx - e * .4, 0, cx + e * .4, 0, [0, `rgba(255,150,230,${al})`], [.5, `rgba(255,226,190,${al})`], [1, `rgba(255,150,220,${al})`]), 1.35); });
    const f = weich(clamp((t - .3) / 1.25)), kx = cx + (1 - f) * -W * .75 + Math.sin(R.UHR * 1.1) * 4, ky = cy + (1 - f) * H * .24 + Math.sin(R.UHR * 1.7) * 5 - Math.sin(f * Math.PI) * 50, bahn = v => { g.save(); g.translate(kx, ky + r * 1.25); g.rotate(-.13); g.beginPath(); if (v) g.ellipse(0, 0, e * .36, e * .062, 0, -.1, Math.PI + .3); else g.ellipse(0, 0, e * .36, e * .062, 0, Math.PI + .3, 6.18); neonF(g, al => nach(g, -e * .36, 0, e * .36, 0, [0, `rgba(150,110,255,${al * .1})`], [.35, `rgba(255,190,110,${al})`], [.75, `rgba(255,226,170,${al})`], [1, `rgba(120,220,255,${al * .2})`]), 1.3); g.restore(); };
    if (f > 0) { bahn(0); g.save(); g.translate(kx, ky); g.rotate(lerp(.5, -.1, f) + Math.sin(R.UHR * 1.3) * .04); katzeMalen(g, r, FELLE[stufe], { t: R.UHR, freut: true, frei: true, blinzelt: false, blick: [0, -.2], schweif: -1 }); g.restore(); bahn(1); }
    if (karte <= 0) return; const y = H * .555 + (1 - karte) * 18, b = Math.min(W - 84, 330), sek = Math.round(R.fertig - 1), k = Math.min(n, wertung.sauber()); g.save(); g.globalAlpha = karte;
    for (const d of [-1, 1]) for (let i = 0; i < 6; i++) { const w = i / 5, X = cx + d * (b / 2 + 14 + Math.sin(w * 2.6) * 11), Y = y + 26 - w * 60; for (const q of [-1, 1]) { g.save(); g.translate(X, Y); g.rotate(d * (.5 - w * .75) + q * .75); g.fillStyle = q > 0 ? "#ffd98a" : "#f0ae4e"; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(-4.4, -7, 0, -14); g.quadraticCurveTo(4.4, -7, 0, 0); g.fill(); g.restore(); } }
    const P = [[cx - b / 2 + 16, y - 25], [cx + b / 2 - 16, y - 25], [cx + b / 2, y], [cx + b / 2 - 16, y + 25], [cx - b / 2 + 16, y + 25], [cx - b / 2, y]]; weg(g, P); g.fillStyle = nach(g, 0, y - 25, 0, y + 25, [0, "#33248a"], [1, "#191150"]); g.fill(); weg(g, P); neonF(g, al => nach(g, cx - b / 2, 0, cx + b / 2, 0, [0, `rgba(160,120,255,${al})`], [1, `rgba(100,235,255,${al})`]), .8); g.save(); g.translate(cx, y); g.transform(1, 0, -.12, 1, 0, 0); textFeld(g, "Geschafft!", 0, 1, b - 40, 44, 29, "#fff", 900); g.restore();
    const y2 = y + 68, bb = Math.min(W - 44, 340); g.fillStyle = "rgba(34,26,104,.86)"; g.beginPath(); g.roundRect(cx - bb / 2, y2 - 30, bb, 60, 18); g.fill(); [[String(n), "Paare"], [`${sek / 60 | 0}:${String(sek % 60).padStart(2, "0")}`, "Zeit"], [`${k} von ${n}`, "Sterne"]].forEach(([a, c], i) => { const x = cx + (i - 1) * bb / 3; if (i) { g.fillStyle = "rgba(170,160,255,.3)"; g.fillRect(x - bb / 6 - .5, y2 - 17, 1, 34); } textFeld(g, a, x, y2 - 7, bb / 3 - 14, 26, 20, i === 2 ? "#ffdc83" : "#fff", 800); textFeld(g, c, x, y2 + 14, bb / 3 - 14, 18, 12.5, "#c5c2f4", 600); });
    const y3 = y2 + 68; licht(g, cx, y3, 150, "60,200,255", .3); for (const [yy, bk, c0, c1, t0] of [[y3, 220, "#35c9ec", "#1573c4", "Weiter"], ...(cb.nochmal ? [[y3 + 62, 190, "#6a4fcf", "#46309c", "Noch einmal"]] : [])]) { g.fillStyle = nach(g, 0, yy - 24, 0, yy + 24, [0, c0], [1, c1]); g.beginPath(); g.roundRect(cx - bk / 2, yy - 23, bk, 46, 23); g.fill(); g.fillStyle = nach(g, 0, yy - 22, 0, yy, [0, "rgba(255,255,255,.3)"], [1, "rgba(255,255,255,0)"]); g.beginPath(); g.roundRect(cx - bk / 2 + 3, yy - 21, bk - 6, 21, 18); g.fill(); textFeld(g, t0, cx, yy + 1, bk - 30, 40, t0 === "Weiter" ? 21 : 17, "#fff", 800); } g.restore(); if (karte > .9) ende = { knopf: y3 };
  }

  if (!spiel) setTimeout(beenden, 0); stufe = [1, 2, 3][Math.random() * 3 | 0];
  let v = 0; const lw = starteLeinwand(cv, { groesse(w, h) { W = w; H = h; if (!S.length && m) { Object.assign(m, { W, H, bb: Math.min(W, 620), cx: W / 2, unten: H - UNTEN }); return; } if (!S.length) return; const alle = S; masse(); alle.forEach(s => { s.X ??= s.x; s.Y ??= s.y; s.tx = s.ty = s.tf = undefined; s.pic = null; }); felder(); }, zeichne(dt) {
    if (!spiel) return; R.UHR += dt; const UHR = R.UHR, q = 1 - Math.exp(-dt * 9), ziel = 1 - S.length / (2 * n); v = lerp(v, ziel, 1 - Math.exp(-dt * 2.4)); m.v1 = v; welt.hinter(m, v, R.fertig ? UHR - R.fertig : 0);
    for (const s of S) { s.X = lerp(s.X, s.x, q); s.Y = lerp(s.Y, s.y, q); s.tx = lerp(s.tx, s.feld.x, q); s.ty = lerp(s.ty, s.feld.y, q); s.tf = lerp(s.tf, s.feld.f, q); const hz = istFrei(s, S) ? 1 : 0; s.hell = lerp(s.hell, hz, 1 - Math.exp(-dt * 6)); if (Math.abs(s.hell - hz) < .02) s.hell = hz; s.fest = s.hell === hz && Math.abs(s.X - s.x) + Math.abs(s.Y - s.y) < .004 && Math.abs(s.tx - s.feld.x) + Math.abs(s.ty - s.feld.y) + Math.abs(s.tf - s.feld.f) < .15; if (s.fest) { s.X = s.x; s.Y = s.y; s.tx = s.feld.x; s.ty = s.feld.y; s.tf = s.feld.f; } s.hoch = lerp(s.hoch, wahl === s ? 1 : 0, 1 - Math.exp(-dt * 14)); }
    for (const s of [...S].sort((a, b) => (a.z + (wahl === a ? 9 : 0)) - (b.z + (wahl === b ? 9 : 0)) || a.y - b.y || Math.abs(b.x + 1 - m.mx) - Math.abs(a.x + 1 - m.mx))) { const e = weich(clamp((UHR - s.fall) / .5)); if (e) setzeStein(s, e); }
    for (let i = weg0.length - 1; i >= 0; i--) {   // gefundenes Paar: beide heben ab, treffen sich und werden zu Licht, das in den Himmel fliegt
      const w = weg0[i], u = (UHR - w.t) / .8; if (u >= 1) { weg0.splice(i, 1); continue; } const zx = (w.a.x + w.b.x) / 2, zy = (w.a.y + w.b.y) / 2, e = weich(clamp((u - .2) / .5)); w.a.x0 ??= w.a.X; w.a.y0 ??= w.a.Y; w.b.x0 ??= w.b.X; w.b.y0 ??= w.b.Y; const d = w.a.x0 <= w.b.x0 ? -1.03 : 1.03; [[w.a, d], [w.b, -d]].forEach(([s, r]) => { s.X = lerp(s.x0, zx + r, e); s.Y = lerp(s.y0, zy, e); s.tx = lerp(s.tx, 0, q); s.ty = lerp(s.ty, 0, q); }); if (!w.fit) { w.fit = 1; for (const s of [w.a, w.b]) { s.feld = { ...satz(text(s), 2 * m.u - 18, 2 * m.v - 14, Math.min(21, m.u * .42)), x: 0, y: 0 }; s.tf = s.feld.f; } }
      if (u > .66 && !w.f) { w.f = 1; const p = bild(zx + 1, zy + 1, 4); funken.streue(p[0], p[1], welt.toene[1], 22, 1.4); const zi = welt.ziel?.(m) || [W / 2, H * .3]; blitze.push({ x: p[0], y: p[1], zx: zi[0], zy: zi[1], t: UHR }); }
      for (const s of [w.a, w.b]) stein(s, { weg: clamp(u * 5), hub: 3 * weich(clamp(u * 2)), al: 1 - clamp((u - .7) / .3) });
    }
    for (let i = blitze.length - 1; i >= 0; i--) { const b = blitze[i], u = (UHR - b.t) / .7; if (u >= 1) { blitze.splice(i, 1); continue; } for (let k = 0; k < 9; k++) { const e = weich(clamp(u - k * .022)), X = lerp(b.x, b.zx, e), Y = lerp(b.y, b.zy, e) - Math.sin(e * Math.PI) * 40; licht(g, X, Y, 15 - k * 1.2, "255,232,180", (1 - k / 9) * .9 * (1 - u * u)); } }
    lupe(); if (R.fertig && UHR > R.fertig + SCHAU) schluss(UHR - R.fertig - SCHAU); funken.male(g, dt); if (R.fertig && !ende && Math.random() < dt * 7) funken.streue(W * (.15 + Math.random() * .7), H * (.1 + Math.random() * .35), Math.random() * 360, 12, 1.1);
    if (R.fertig) return; leiste(g, W, H, UHR, { text: UHR > sag0.ab && UHR < sag0.bis ? sag0.t : "", seit: UHR - sag0.ab, froh: UHR - froh < 1.1, uff: falsch && UHR - falsch.t < 1.1, tipp: true, punkte: stand });
  } }); lw.los();
  function stop() { lw.stop(); ab(); welt.raeume?.(); }
  return { stop, weiter: beenden, zustand: () => ({ spiel: "mahjong", form, welt: name, n, rest: S.length, bereit: R.UHR >= 1.2, sterne: wertung.sauber(), ergebnis: wertung.ergebnis(), ende: !!ende, knopf: ende?.knopf, zeig: zeig ? text(zeig.s) : null, wahl: wahl?.p ?? null, paar: paarFrei()?.map(s => S.indexOf(s)), steine: S.map(s => { const p = bild(s.X + 1, s.Y + 1, s.z + 1); return { p: s.p, s: s.s, z: s.z, frei: istFrei(s, S), text: text(s), schrift: s.feld.f * p[2], ort: [p[0] + s.feld.x * p[2], p[1] + s.feld.y * p[2]] }; }) }) };
}
