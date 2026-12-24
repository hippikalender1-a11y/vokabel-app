// 650 Spielstation „Mahjong“ (Solitär, Idee des Nutzers): Mondgestein liegt in mehreren Lagen auf dem großen Fenster der Mondstation. Immer Wort und
// Übersetzung zusammen wegräumen; nehmen kann man nur freie Steine (nichts liegt darauf, links oder rechts ist Platz). Der Stapel wird rückwärts gelegt,
// geht also immer auf; hat man sich festgespielt, mischt die Katze neu. Darunter kommen nach und nach ihre Freunde zum Vorschein.
// Vier Stapelformen und drei Räume hinter dem Fenster wechseln sich ab. Falsches Paar: Wertung wie überall in paarspiel.js.
import { FELLE, katzeMalen } from "./weltraumkatze.js";
import { clamp, endeBild, hoereZeiger, hsl, lerp, mische, starteLeinwand } from "./spielbau.js";
import { machWertung, waehlePaare } from "./paarspiel.js";
import { zufall } from "./sterne.js";
import { UNTEN, kurzeZuerst, leiste, machFunken, steinText, tippGetroffen, weich } from "./paarbuehne.js";

export const M_PAARE = 12, M_MIN = 6;
// Lagen von unten nach oben; je Zeile: y und die x-Plätze, alles in halben Steinen (ein Stein ist 2 × 2)
const lage = (z, ...zeilen) => zeilen.flatMap(([y, ...x]) => x.map(q => ({ x: q, y, z })));
export const STAPEL = {
  pyramide: [...lage(0, [0, 0, 2, 4, 6], [2, 0, 2, 4, 6], [4, 0, 2, 4, 6], [6, 0, 2, 4, 6]), ...lage(1, [1, 2, 4], [3, 2, 4], [5, 2, 4]), ...lage(2, [2, 3], [4, 3])],
  krater: [...lage(0, [0, 0, 2, 4, 6], [2, 0, 6], [4, 0, 6], [6, 0, 6], [8, 0, 2, 4, 6]), ...lage(1, [0, 1, 3, 5], [3, 0, 6], [5, 0, 6], [8, 1, 3, 5])],
  treppe: [...lage(0, [0, 0, 2, 4], [2, 1, 3, 5], [4, 2, 4, 6], [6, 1, 3, 5], [8, 0, 2, 4]), ...lage(1, [1, 1, 3], [3, 2, 4], [5, 2, 4], [7, 1, 3]), ...lage(2, [4, 3])],
  raute: [...lage(0, [0, 3], [2, 2, 4], [4, 1, 3, 5], [6, 0, 2, 4, 6], [8, 1, 3, 5], [10, 2, 4], [12, 3]), ...lage(1, [4, 2, 4], [6, 1, 3, 5], [8, 2, 4]), ...lage(2, [6, 3])],
};
const ueber = (a, b) => Math.abs(a.x - b.x) < 2 && Math.abs(a.y - b.y) < 2;
/** frei = nichts darüber und mindestens eine Seite offen */
export function istFrei(s, alle) {
  let li = false, re = false;
  for (const q of alle) { if (q === s) continue; if (q.z > s.z && ueber(q, s)) return false; if (q.z === s.z && Math.abs(q.y - s.y) < 2) { if (q.x < s.x && s.x - q.x <= 2) li = true; if (q.x > s.x && q.x - s.x <= 2) re = true; } }
  return !(li && re);
}
/** Paare rückwärts legen: immer zwei freie Plätze zusammen. Ergebnis: [[Platz, Platz]] in einer Reihenfolge, die aufgeht, oder null */
export function legePaare(plaetze, zuf = Math.random, versuche = 200) {
  for (let v = 0; v < versuche; v++) { const da = [...plaetze], l = []; while (da.length) { const f = da.filter(s => istFrei(s, da)); if (f.length < 2) break; const a = f.splice(zuf() * f.length | 0, 1)[0], b = f[zuf() * f.length | 0]; l.push([a, b]); da.splice(da.indexOf(a), 1); da.splice(da.indexOf(b), 1); } if (!da.length) return l; }
  return null;
}
/** Form für n Paare: die obersten Steine entfallen, wenn es weniger Paare sind */
export const plaetzeFuer = (form, n) => STAPEL[form].slice(0, 2 * n).map(p => ({ ...p }));
const flach = n => Array.from({ length: n }, (_, i) => ({ x: i % 2 ? 4 : 2, y: 2 * (i >> 1), z: 0 }));   // Notlage beim Neumischen: Zweierreihen, alles frei

let letzteForm = "", letzterRaum = -1;
const andere = (l, zuletzt) => { const k = l.filter(x => x !== zuletzt); return k[Math.random() * k.length | 0]; };

/** inhalt: { paare: [{ key, frage, antwort }], form?, raum? }; cb.fertig({ sterne, fehler, ergebnis }) */
export function starteMahjong(cv, inhalt, cb = {}) {
  const g = cv.getContext("2d"), paare = waehlePaare(kurzeZuerst(inhalt.paare), M_PAARE), n = paare.length, form = inhalt.form || (letzteForm = andere(Object.keys(STAPEL), letzteForm)), raum = inhalt.raum ?? (letzterRaum = andere([0, 1, 2], letzterRaum)), wertung = machWertung(paare.map(p => p.key)), funken = machFunken(), stand = paare.map(() => "offen");
  let W = 390, H = 800, UHR = 0, wahl = null, falsch = null, tipp = null, fertigT = 0, ende = null, beendet = false, froh = -9, satz = { t: "Räumen wir das Fenster frei!", ab: .4, bis: 4.4 }, S = []; const weg = [];
  const spiel = n >= 2, beenden = () => { if (beendet) return; beendet = true; cb.fertig?.({ sterne: wertung.sauber(), fehler: 0, ergebnis: wertung.ergebnis() }); }, sag = (t, d = 2.2) => { satz = { t, ab: UHR, bis: UHR + d }; };
  if (spiel) { const l = legePaare(plaetzeFuer(form, n)) || legePaare(flach(2 * n)); mische(l).forEach(([a, b], p) => { const um = Math.random() < .5; S.push({ ...a, p, s: um ? 1 : 0 }, { ...b, p, s: um ? 0 : 1 }); }); S.forEach((s, i) => { const z = zufall(i * 37 + 11); s.saat = Array.from({ length: 4 }, () => [z(), z(), z()]); s.hell = istFrei(s, S) ? 1 : 0; s.fall = .15 + s.z * .28 + Math.random() * .25; }); }
  const text = s => s.s ? paare[s.p].antwort : paare[s.p].frage, HOCH = Math.max(...STAPEL[form].map(p => p.y)) + 2;
  // Maße: vier Steine breit, zwischen Kopfzeile und Katzenstreifen
  function M() { const oben = 72, platz = H - UNTEN - 14 - oben, tw = Math.min((W - 18) / 4, 116), th = Math.min(platz / (HOCH / 2 + .3), tw * .84, 86); return { tw, th, x0: W / 2 - 2 * tw, y0: oben + 12 + Math.max(0, (platz - 12 - th * HOCH / 2) / 2), cy: oben + 12 + (platz - 12) / 2, r: Math.min(W * .47, platz * .46, 330) }; }
  const ort = (m, s) => [m.x0 + (s.x / 2 + .5) * m.tw - s.z * 2.5, m.y0 + (s.y / 2 + .5) * m.th - s.z * 7];
  const paarFrei = () => { const f = S.filter(s => istFrei(s, S)); for (const a of f) for (const b of f) if (a.p === b.p && a !== b) return [a, b]; return null; };
  function neuMischen() {
    const pl = S.map(({ x, y, z }) => ({ x, y, z })), l = legePaare(pl) || legePaare(plaetzeFuer(form, S.length / 2)) || legePaare(flach(S.length)), p = mische([...new Set(S.map(s => s.p))]);
    l.forEach(([a, b], i) => { const [u, v] = mische(S.filter(s => s.p === p[i])); Object.assign(u, a); Object.assign(v, b); }); wahl = null; sag("Festgefahren? Ich mische neu!", 2.6);
  }
  function tippeAn(s) {
    if (!istFrei(s, S)) { s.klemmt = UHR; return; }
    if (!wahl || wahl.s === s.s) { wahl = wahl === s ? null : s; return; }   // gleiche Sprache: nur umwählen
    const a = wahl, b = s; wahl = null;
    if (a.p !== b.p) { wertung.falsch(paare[a.p].key); wertung.falsch(paare[b.p].key); falsch = { a, b, t: UHR }; return; }
    wertung.richtig(paare[a.p].key); stand[a.p] = !tipp?.war?.has(a.p) && !(fehl.has(a.p)); S = S.filter(q => q !== a && q !== b); weg.push({ a, b, t: UHR }); froh = UHR; sag(`${paare[a.p].frage} – ${paare[a.p].antwort}`, 1.8); if (tipp?.p === a.p) tipp.p = -1;
    if (!S.length) fertigT = UHR; else if (!paarFrei()) neuMischen();
  }
  const fehl = new Set(), merke = f => { if (f) { fehl.add(f.a.p); fehl.add(f.b.p); } };
  const ab = hoereZeiger(cv, { ab(x, y) {
    if (ende) { if (ende.knopf && Math.abs(y - ende.knopf) < 32) beenden(); return; } if (!spiel || fertigT || UHR < 1) return;
    if (tippGetroffen(W, H, x, y)) { const q = paarFrei(); if (q) { tipp = { p: q[0].p, t: UHR, war: (tipp?.war || new Set()).add(q[0].p) }; wertung.tipp(paare[q[0].p].key); wahl = null; } return; }
    const m = M(), da = [...S].sort((a, b) => b.z - a.z).find(s => { const [a, b] = ort(m, s); return Math.abs(x - a) <= m.tw / 2 && Math.abs(y - b) <= m.th / 2; }); if (da) { tippeAn(da); merke(falsch); } else wahl = null;
  } });

  // ── Zeichnen ──
  function boden() {   // Mondboden von oben, mit weichen Kratern
    const b = g.createLinearGradient(0, 0, W * .4, H); b.addColorStop(0, "#2b2a63"); b.addColorStop(.55, "#1b1b4a"); b.addColorStop(1, "#0f1036"); g.fillStyle = b; g.fillRect(0, 0, W, H);
    for (const [x, y, r] of [[.1, .16, .1], [.93, .27, .15], [.04, .62, .13], [.9, .78, .1], [.3, .9, .08], [.62, .1, .06]]) { const X = x * W, Y = y * H, R = r * W, v = g.createRadialGradient(X + R * .25, Y + R * .3, R * .1, X, Y, R); v.addColorStop(0, "rgba(120,118,210,.28)"); v.addColorStop(.72, "rgba(8,8,40,.38)"); v.addColorStop(.86, "rgba(150,150,240,.16)"); v.addColorStop(1, "rgba(150,150,240,0)"); g.fillStyle = v; g.beginPath(); g.arc(X, Y, R, 0, 7); g.fill(); }
  }
  function fenster(m, licht) {   // rundes Fenster der Station; licht 0..1 = wie weit freigeräumt
    const x = W / 2, y = m.cy, r = m.r, an = fertigT ? clamp((UHR - fertigT - .5) / .9) : 0, h = [40, 150, 268][raum], dreh = raum ? 14 : -11;
    if (an) { const s = g.createRadialGradient(x, y, r * .7, x, y, r * 1.7); s.addColorStop(0, hsl(h, 100, 75, .5 * an)); s.addColorStop(1, hsl(h, 100, 70, 0)); g.fillStyle = s; g.fillRect(0, 0, W, H); }
    const ra = g.createLinearGradient(x - r, y - r, x + r, y + r); ra.addColorStop(0, "#c9cdf6"); ra.addColorStop(.5, "#6f74bd"); ra.addColorStop(1, "#383b80"); g.fillStyle = "rgba(4,4,28,.45)"; g.beginPath(); g.arc(x + 4, y + 9, r + 3, 0, 7); g.fill(); g.fillStyle = ra; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    g.save(); g.beginPath(); g.arc(x, y, r * .93, 0, 7); g.clip(); const hell = .35 + .3 * licht + .35 * an, v = g.createRadialGradient(x, y - r * .5, r * .05, x, y, r * 1.1); v.addColorStop(0, hsl(h, 80, 30 + 46 * hell)); v.addColorStop(.6, hsl(h + dreh, 62, 14 + 30 * hell)); v.addColorStop(1, hsl(h + 2 * dreh, 60, 8 + 16 * hell)); g.fillStyle = v; g.fillRect(x - r, y - r, 2 * r, 2 * r);
    const u = r / 100; g.translate(x, y); g.scale(u, u); zimmer(h, hell); const q = fertigT > 0, F = [[2, 1], [3, 1], [2, 3]][raum];
    for (const [i, kx] of [[0, -31], [1, 31]]) { g.save(); g.translate(kx, 0 + (q ? -Math.abs(Math.sin(UHR * 5 + i * 1.4)) * 6 : 0)); katzeMalen(g, 21, FELLE[F[i]], { t: UHR + i * 2, freut: q || UHR - froh < 1, winkt: q || (i ? UHR % 7 < 1.4 : UHR % 9 > 7.8), blinzelt: (UHR + i) % 3.9 < .13, blick: [i ? -.3 : .3, -.4], schweif: i ? 1 : -1 }); g.restore(); }
    g.restore(); g.save(); g.beginPath(); g.arc(x, y, r * .93, 0, 7); g.clip(); if (!an || an < 1) { g.fillStyle = `rgba(10,8,46,${.42 * (1 - licht * .7) * (1 - an)})`; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
    const gl = g.createLinearGradient(x - r, y - r, x + r * .2, y + r * .4); gl.addColorStop(0, "rgba(255,255,255,.24)"); gl.addColorStop(.42, "rgba(255,255,255,.03)"); gl.addColorStop(.43, "rgba(255,255,255,0)"); g.fillStyle = gl; g.fillRect(x - r, y - r, 2 * r, 2 * r); g.restore();
  }
  function zimmer(h, hell) {   // Raum in Hundertsteln des Fensters: 0 Stube mit Lampen, 1 Gewächshaus, 2 Sternwarte
    const f = (l, s = 45, d = 0, a = 1) => hsl(h + d, s, l * (.45 + .55 * hell), a);
    if (raum === 0) { for (const [x, l] of [[-56, 34], [0, 22], [56, 34]]) { g.fillStyle = f(30); g.fillRect(x - .8, -100, 1.6, l); const v = g.createRadialGradient(x, -98 + l + 8, 1, x, -98 + l + 8, 30); v.addColorStop(0, "rgba(255,240,190,.95)"); v.addColorStop(.25, `rgba(255,215,120,${.55 * hell})`); v.addColorStop(1, "rgba(255,205,110,0)"); g.fillStyle = v; g.beginPath(); g.arc(x, -98 + l + 8, 30, 0, 7); g.fill(); } g.fillStyle = f(24, 50, -14); g.fillRect(-84, -26, 40, 4); g.fillRect(44, -26, 40, 4); [[-78, 9, 200], [-70, 13, 330], [-61, 10, 160], [50, 12, 280], [59, 9, 190], [68, 14, 10]].forEach(([x, b, q]) => { g.fillStyle = hsl(q, 55, 30 + 26 * hell); g.beginPath(); g.roundRect(x, -26 - b * 1.4, 7, b * 1.4, 1.5); g.fill(); }); }
    else if (raum === 1) { for (const [x, gr, k] of [[-76, 1.2, 0], [78, 1.1, 1], [-4, .9, 2], [-48, .8, 1], [46, .75, 0]]) { g.save(); g.translate(x, 60); g.scale(gr, gr); for (let i = -3; i <= 3; i++) { g.save(); g.rotate(i * .32 + Math.sin(UHR * .9 + i + x) * .03); g.fillStyle = hsl(138 + i * 9, 55, (22 + (3 - Math.abs(i)) * 6) * (.6 + .5 * hell)); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(-11, -46, 0, -88 + Math.abs(i) * 9); g.quadraticCurveTo(11, -46, 0, 0); g.fill(); g.restore(); } if (k) for (const [a, b] of [[-14, -70], [12, -78], [1, -92]]) { g.fillStyle = hsl(k === 1 ? 336 : 44, 90, 48 + 24 * hell); for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(a + Math.cos(i * 1.257) * 4.4, b + Math.sin(i * 1.257) * 4.4, 3.6, 0, 7); g.fill(); } g.fillStyle = "#fff3bf"; g.beginPath(); g.arc(a, b, 2.6, 0, 7); g.fill(); } g.restore(); } }
    else { const z = zufall(9); for (let i = 0; i < 46; i++) { const a = z() * 190 - 95, b = z() * 110 - 95; g.fillStyle = `rgba(255,255,255,${(.35 + z() * .6) * (.6 + .4 * Math.sin(UHR * 2 + i))})`; g.beginPath(); g.arc(a, b, .5 + z() * 1.1, 0, 7); g.fill(); } g.save(); g.translate(54, -52); g.rotate(-.35); const v = g.createLinearGradient(-16, -16, 16, 16); v.addColorStop(0, "#ffd9a0"); v.addColorStop(1, "#c2557f"); g.fillStyle = v; g.beginPath(); g.arc(0, 0, 15, 0, 7); g.fill(); g.strokeStyle = "rgba(255,226,190,.75)"; g.lineWidth = 3; g.beginPath(); g.ellipse(0, 0, 27, 6, 0, -.35, 3.5); g.stroke(); g.restore(); }
    g.fillStyle = f(24, 46, raum ? 12 : -18); g.beginPath(); g.ellipse(0, 92, 112, 34, 0, 0, 7); g.fill();
  }
  function stein(m, s, x, y, o = {}) {
    const b = m.tw - 5, h = m.th - 5, r = 13, hell = s.hell ?? 1, an = wahl === s, f = falsch && (falsch.a === s || falsch.b === s) ? (UHR - falsch.t) / .6 : 9, k = s.klemmt != null ? (UHR - s.klemmt) / .3 : 9, hin = tipp?.p === s.p && !o.weg ? .5 + .5 * Math.sin((UHR - tipp.t) * 6) : 0, gut = o.weg || 0, hebt = an ? 1 : 0; s.hoch = lerp(s.hoch || 0, hebt, .25);
    g.save(); g.translate(x + (f < 1 ? Math.sin(f * 25) * 6 * (1 - f) : k < 1 ? Math.sin(k * 14) * 2.5 * (1 - k) : 0), y - s.hoch * 8); if (o.gr) g.scale(o.gr, o.gr); if (o.al != null) g.globalAlpha = o.al;
    const li = Math.max(an ? .9 : 0, hin, gut); if (li > .02) { const c = gut ? "255,255,255" : an ? "90,255,240" : "255,222,140", R = b * .86, v = g.createRadialGradient(0, 0, h * .3, 0, 0, R); v.addColorStop(0, `rgba(${c},${.8 * li})`); v.addColorStop(1, `rgba(${c},0)`); g.save(); g.scale(1, .78); g.fillStyle = v; g.beginPath(); g.arc(0, 0, R, 0, 7); g.fill(); g.restore(); }
    const H1 = s.s ? 186 : 248, S1 = s.s ? 46 : 20 + 18 * hell, L = (s.s ? 40 : 82) * (.5 + .5 * hell), ton = (l, a = 1) => hsl(H1, S1, l, a);
    if (!gut) { g.fillStyle = "rgba(5,5,30,.34)"; g.beginPath(); g.roundRect(-b / 2 + 2, -h / 2 + 8 + s.hoch * 7, b + 3, h + 3, r); g.fill(); }
    g.fillStyle = ton(L * .55); g.beginPath(); g.roundRect(-b / 2, -h / 2 + 7, b, h - 1, r); g.fill();   // Dicke des Steins
    const v = g.createLinearGradient(-b * .3, -h / 2, b * .3, h / 2); if (f < 1) { v.addColorStop(0, "#ffa3b0"); v.addColorStop(1, "#e84a68"); } else if (an) { v.addColorStop(0, "#c9fffa"); v.addColorStop(1, "#2fe3d6"); } else if (gut) { v.addColorStop(0, "#fff"); v.addColorStop(1, hsl(H1, 100, 90)); } else { v.addColorStop(0, ton(Math.min(96, L + 10))); v.addColorStop(1, ton(L - 7)); }
    g.fillStyle = v; g.beginPath(); g.roundRect(-b / 2, -h / 2, b, h, r); g.fill();
    if (!an && !gut && f >= 1) for (const [a, c, d] of s.saat) { g.fillStyle = ton(L * .72, .22); g.beginPath(); g.ellipse((a - .5) * (b - 18), (c < .5 ? -1 : 1) * h * (.3 + d * .1), 3 + d * 6, 1.6 + d * 2.6, 0, 0, 7); g.fill(); }   // Mulden am Rand, nie hinter dem Wort
    steinText(g, s, text(s), b - 12, h - 8, f < 1 ? "#fff" : an || gut ? "#04343a" : s.s ? `rgba(255,255,255,${.62 + .38 * hell})` : hell < .5 ? "rgba(255,255,255,.7)" : "#1a1448", m.tw > 100 ? 21 : 18); g.restore();
  }
  if (!spiel) setTimeout(beenden, 0);
  const lw = starteLeinwand(cv, { groesse(w, h) { W = w; H = h; S.forEach(s => { s.X = null; }); }, zeichne(dt) {
    if (!spiel) return; UHR += dt; if (fertigT && UHR - fertigT > 3.4 && !ende) ende = { t: UHR }; const m = M(), q = 1 - Math.exp(-dt * 9); boden(); fenster(m, 1 - S.length / (2 * n));
    for (const s of [...S].sort((a, b) => a.z - b.z || a.y - b.y || a.x - b.x)) {
      const [x, y] = ort(m, s); if (s.X == null) { s.X = x; s.Y = y; } s.X = lerp(s.X, x, q); s.Y = lerp(s.Y, y, q); s.hell = lerp(s.hell, istFrei(s, S) ? 1 : 0, 1 - Math.exp(-dt * 6)); const e = clamp((UHR - s.fall) / .4); if (!e) continue; stein(m, s, s.X, s.Y - (1 - weich(e)) * 60, { al: e });
    }
    for (let i = weg.length - 1; i >= 0; i--) {   // gefundenes Paar: beide steigen auf, treffen sich und lösen sich in Licht auf
      const w = weg[i], u = (UHR - w.t) / .75; if (u >= 1) { weg.splice(i, 1); continue; } const zx = (w.a.X + w.b.X) / 2, zy = (w.a.Y + w.b.Y) / 2, e = weich(clamp((u - .25) / .5)); if (u > .62 && !w.f) { w.f = true; funken.streue(zx, zy, w.a.p * 40 % 360, 26, 1.4); }
      const nah = Math.min(m.tw * .5, Math.abs(w.a.X - w.b.X) / 2 + 8) * (w.a.X < w.b.X ? 1 : -1); for (const [s, d] of [[w.a, -1], [w.b, 1]]) stein(m, s, lerp(s.X, zx + d * nah, e), lerp(s.Y, zy, e) - Math.sin(clamp(u / .7) * Math.PI * .5) * 16, { weg: clamp(u * 5), gr: 1 + .08 * clamp(u * 4) - .5 * clamp((u - .7) / .3), al: 1 - clamp((u - .68) / .32) });
    }
    if (fertigT && !ende && Math.random() < dt * 9) funken.streue(W / 2 + (Math.random() - .5) * m.r * 1.8, m.cy - m.r * (.2 + Math.random() * .7), Math.random() * 360, 14, 1.2); funken.male(g, dt);
    const sp = fertigT ? { t: "Da sind ja alle!", ab: fertigT + .8, bis: 1e9 } : satz; leiste(g, W, H, UHR, { text: UHR > sp.ab && UHR < sp.bis ? sp.t : "", seit: UHR - sp.ab, froh: UHR - froh < 1.1 || fertigT > 0, uff: falsch && UHR - falsch.t < 1.1, tipp: !fertigT, punkte: stand });
    if (ende) ende.knopf = endeBild(g, W, H, clamp((UHR - ende.t) / .5), "★".repeat(wertung.sauber()) + "☆".repeat(n - wertung.sauber()));
  } }); lw.los();
  return { stop() { lw.stop(); ab(); }, weiter: beenden, neuMischen,
    zustand: () => { const m = M(); return { spiel: "mahjong", form, raum, n, rest: S.length, bereit: UHR >= 1, sterne: wertung.sauber(), ergebnis: wertung.ergebnis(), ende: !!ende, knopf: ende?.knopf, wahl: wahl?.p ?? null, paar: paarFrei()?.map(s => S.indexOf(s)), steine: S.map(s => ({ p: s.p, s: s.s, z: s.z, frei: istFrei(s, S), text: text(s), ort: ort(m, s) })) }; } };
}
