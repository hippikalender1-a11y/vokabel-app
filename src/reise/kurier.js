// 650 Spielstation „Sternenkurier“ (Um die Ecke verbinden): Wort und Übersetzung antippen, eine kleine Rakete fliegt vom einen zum anderen. Sie kommt nur
// durch freie Felder (auch außen herum) und biegt höchstens zweimal ab. Ist der Weg versperrt, zählt das nicht als Fehler; geht gar nichts mehr, wird
// neu gemischt. Drei Felder wechseln sich ab: ruhig, mit Lücke in der Mitte, nachrutschend. Falsches Paar: Wertung wie überall in paarspiel.js.
import { clamp, endeBild, hoereZeiger, hsl, lerp, machSterne, mische, starteLeinwand, sterneMalen } from "./spielbau.js";
import { machWertung, waehlePaare } from "./paarspiel.js";
import { UNTEN, kurzeZuerst, leiste, machFunken, steinText, tippGetroffen, weich } from "./paarbuehne.js";

export const K_PAARE = 12, K_SPALTEN = 4, FELDER = ["ruhig", "luecke", "rutscht"];
const DIR = [[0, 1], [1, 0], [0, -1], [-1, 0]];
/**
 * Weg von a nach b ({ r, c }) mit höchstens zwei Knicken, nur über freie Felder; ein Rand rundherum (−1 und R bzw. C) ist immer frei.
 * belegt(r, c) -> bool. Ergebnis: Eckpunkte [[r, c], …] einschließlich a und b (wenig Knicke, dann kurz) oder null
 */
export function wegMitKnicken(a, b, belegt, R, C, max = 2) {
  let q = DIR.map((_, d) => ({ r: a.r, c: a.c, d, p: [[a.r, a.c]], l: 0 })); let bester = null; const war = new Map();
  for (let k = 0; k <= max && !bester; k++) {
    const nach = [];
    for (const s of q) { let { r, c } = s, l = s.l; const [dr, dc] = DIR[s.d];
      for (;;) { r += dr; c += dc; l++; if (r < -1 || c < -1 || r > R || c > C) break; if (r === b.r && c === b.c) { if (!bester || l < bester.l) bester = { l, p: [...s.p, [r, c]] }; break; } if (belegt(r, c)) break;
        for (const d of [(s.d + 1) % 4, (s.d + 3) % 4]) { const n = (r + 1) * 1000 + (c + 1) * 10 + d; if (war.has(n) && war.get(n) <= l + k * 100) continue; war.set(n, l + k * 100); nach.push({ r, c, d, p: [...s.p, [r, c]], l }); } } }
    q = nach;
  }
  return bester?.p || null;
}
/** Plätze für n Paare je Feldart; Lücke: in der Mitte bleibt ein Loch von zwei mal zwei Feldern */
export function kurierPlaetze(art, n) {
  const l = []; let R = 0; const halb = Math.floor((2 * n / K_SPALTEN + 1) / 2) - 1;
  while (l.length < 2 * n) { for (let c = 0; c < K_SPALTEN; c++) if (!(art === "luecke" && (R === halb || R === halb + 1) && c > 0 && c < K_SPALTEN - 1)) l.push({ r: R, c }); R++; }
  const zuviel = l.length - 2 * n; if (zuviel) l.splice(l.length - zuviel, zuviel); return { R, plaetze: l };
}
const belegung = steine => { const s = new Set(steine.map(q => q.r * 10 + q.c)); return (r, c) => r >= 0 && c >= 0 && c < K_SPALTEN && s.has(r * 10 + c); };
/** ein Paar, das jetzt verbunden werden kann, oder null */
export function findeKurier(steine, R) { const zu = belegung(steine); for (const a of steine) if (!a.s) { const b = steine.find(q => q.p === a.p && q.s), p = b && wegMitKnicken(a, b, zu, R, K_SPALTEN); if (p) return { a, b, p }; } return null; }
/** nachrutschen: in jeder Spalte fallen die Steine nach unten */
export function rutsche(steine, R) { for (let c = 0; c < K_SPALTEN; c++) steine.filter(s => s.c === c).sort((a, b) => b.r - a.r).forEach((s, i) => { s.r = R - 1 - i; }); }
/** Wörter so verteilen, dass es sich ohne Neumischen lösen lässt (Probe: ein zufälliger Spieler); klappt das nie, gewinnt der längste Verlauf */
export function verteileKurier(worte, plaetze, R, rutscht, versuche = 60) {
  let bestes = null;
  for (let v = 0; v < versuche; v++) { const w = mische(worte), steine = plaetze.map((q, i) => ({ ...q, ...w[i] })), probe = steine.map(s => ({ ...s })); let rest = probe, z = 0; for (let q; (q = findeKurier(mische(rest), R)); z++) { rest = rest.filter(s => s !== q.a && s !== q.b); if (rutscht) rutsche(rest, R); } if (!bestes || z > bestes.z) bestes = { z, steine }; if (!rest.length) break; }
  return bestes.steine;
}

let letzte = "";
/** inhalt: { paare: [{ key, frage, antwort }], feld? }; cb.fertig({ sterne, fehler, ergebnis }) */
export function starteKurier(cv, inhalt, cb = {}) {
  const g = cv.getContext("2d"), paare = waehlePaare(kurzeZuerst(inhalt.paare), K_PAARE), n = paare.length, art = inhalt.feld || (letzte = mische(FELDER.filter(f => f !== letzte))[0]), rutscht = art === "rutscht", wertung = machWertung(paare.map(p => p.key)), funken = machFunken(), stand = paare.map(() => "offen"), unsauber = new Set(), HST = machSterne(110), { R, plaetze } = kurierPlaetze(art, n);
  let W = 390, H = 800, UHR = 0, S = [], wahl = null, falsch = null, zu = null, tipp = null, fertigT = 0, ende = null, beendet = false, froh = -9, satz = { t: "Ich darf nur zweimal abbiegen!", ab: .4, bis: 4.6 }; const fluege = [], spiel = n >= 2;
  const beenden = () => { if (beendet) return; beendet = true; cb.fertig?.({ sterne: wertung.sauber(), fehler: 0, ergebnis: wertung.ergebnis() }); }, sag = (t, d = 2.2) => { satz = { t, ab: UHR, bis: UHR + d }; };
  if (spiel) { S = verteileKurier(paare.flatMap((_, p) => [{ p, s: 0 }, { p, s: 1 }]), plaetze, R, rutscht); S.forEach(s => { s.da = .1 + (s.r + s.c) * .05; }); }
  const text = s => s.s ? paare[s.p].antwort : paare[s.p].frage;
  // Maße: außen herum eine schmale freie Bahn
  function M() { const bahn = 17, oben = 70, platz = H - UNTEN - 8 - oben - 2 * bahn, cw = Math.min((W - 6 - 2 * bahn) / K_SPALTEN, 122), ch = Math.min(platz / R, cw * .92, 92); return { bahn, cw, ch, x0: W / 2 - cw * K_SPALTEN / 2, y0: oben + bahn + (platz - ch * R) / 2 }; }
  const ort = (m, r, c) => [c < 0 ? m.x0 - m.bahn * .5 : c >= K_SPALTEN ? m.x0 + m.cw * K_SPALTEN + m.bahn * .5 : m.x0 + (c + .5) * m.cw, r < 0 ? m.y0 - m.bahn * .5 : r >= R ? m.y0 + m.ch * R + m.bahn * .5 : m.y0 + (r + .5) * m.ch];
  /** Eckpunkte zu einer Bahn mit runden Ecken: Punkte im Abstand von etwa 3 px */
  function bahnAus(ecken) {
    const P = [ecken[0]]; for (let i = 1; i < ecken.length - 1; i++) { const [a, b, c] = [ecken[i - 1], ecken[i], ecken[i + 1]], la = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, lc = Math.hypot(c[0] - b[0], c[1] - b[1]) || 1, q = Math.min(16, la / 2, lc / 2), A = [b[0] - (b[0] - a[0]) / la * q, b[1] - (b[1] - a[1]) / la * q], C = [b[0] + (c[0] - b[0]) / lc * q, b[1] + (c[1] - b[1]) / lc * q]; for (let k = 0; k <= 8; k++) { const u = k / 8, w = 1 - u; P.push([w * w * A[0] + 2 * w * u * b[0] + u * u * C[0], w * w * A[1] + 2 * w * u * b[1] + u * u * C[1]]); } } P.push(ecken.at(-1));
    const L = [P[0]]; for (let i = 1; i < P.length; i++) { const [a, b] = [P[i - 1], P[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.ceil(l / 3); for (let j = 1; j <= k; j++) L.push([lerp(a[0], b[0], j / k), lerp(a[1], b[1], j / k)]); } return L;
  }
  function neuMischen() { const w = S.map(({ p, s }) => ({ p, s })), neu = verteileKurier(w, S.map(({ r, c }) => ({ r, c })), R, rutscht); for (const q of neu) { const s = S.find(x => x.p === q.p && x.s === q.s); s.r = q.r; s.c = q.c; } wahl = null; sag("Kein Weg mehr frei – ich mische neu!", 2.6); }
  function tippeAn(s) {
    if (!wahl || wahl.s === s.s) { wahl = wahl === s ? null : s; return; }
    const a = wahl, b = s; wahl = null;
    if (a.p !== b.p) { for (const q of [a, b]) { wertung.falsch(paare[q.p].key); unsauber.add(q.p); } falsch = { a, b, t: UHR }; return; }
    const w = wegMitKnicken(a, b, belegung(S), R, K_SPALTEN); if (!w) { zu = { a, b, t: UHR }; sag("Richtig – aber da komme ich noch nicht hin!", 2.6); return; }
    const m = M(), L = bahnAus(w.map(([r, c]) => ort(m, r, c))); wertung.richtig(paare[a.p].key); stand[a.p] = !unsauber.has(a.p); if (tipp?.p === a.p) tipp = null; S = S.filter(q => q !== a && q !== b); fluege.push({ a, b, L, t: UHR, d: .35 + L.length * 3 / 620, weg: w }); sag(`${paare[a.p].frage} – ${paare[a.p].antwort}`, 2);
  }
  const ab = hoereZeiger(cv, { ab(x, y) {
    if (ende) { if (ende.knopf && Math.abs(y - ende.knopf) < 32) beenden(); return; } if (!spiel || fertigT || UHR < .8 || (rutscht && fluege.some(f => !f.an))) return;
    if (tippGetroffen(W, H, x, y)) { const q = findeKurier(S, R); if (q) { tipp = { p: q.a.p, t: UHR }; unsauber.add(q.a.p); wertung.tipp(paare[q.a.p].key); wahl = null; } return; }
    const m = M(), da = S.find(s => { const [a, b] = ort(m, s.r, s.c); return Math.abs(x - a) <= m.cw / 2 && Math.abs(y - b) <= m.ch / 2; }); if (da) tippeAn(da); else wahl = null;
  } });

  // ── Zeichnen ──
  function weltraum() {
    const b = g.createLinearGradient(0, 0, W * .3, H); b.addColorStop(0, "#0b0f38"); b.addColorStop(.55, "#1a1552"); b.addColorStop(1, "#0a0b2c"); g.fillStyle = b; g.fillRect(0, 0, W, H);
    for (const [x, y, r, f] of [[.12, .3, .62, "196,70,190"], [.95, .56, .7, "50,140,230"], [.3, .86, .5, "90,70,220"]]) { const X = (x + Math.sin(UHR * .06 + r * 9) * .04) * W, Y = y * H, Q = r * Math.min(W, 700), v = g.createRadialGradient(X, Y, 0, X, Y, Q); v.addColorStop(0, `rgba(${f},.24)`); v.addColorStop(1, `rgba(${f},0)`); g.fillStyle = v; g.fillRect(X - Q, Y - Q, 2 * Q, 2 * Q); }
    sterneMalen(g, W, H, HST, UHR); const X = W * .8, Y = H * .4, Q = Math.min(W * .3, 170), v = g.createRadialGradient(X - Q * .4, Y - Q * .5, Q * .1, X, Y, Q * 1.05); v.addColorStop(0, "#ffb98a"); v.addColorStop(.5, "#a8447f"); v.addColorStop(1, "#2a1452"); g.globalAlpha = .3 + .55 * (1 - S.length / (2 * n || 1)); g.fillStyle = v; g.beginPath(); g.arc(X, Y, Q, 0, 7); g.fill(); g.globalAlpha = 1;
  }
  function kapsel(m, s, x, y, o = {}) {
    const b = m.cw - 9, h = m.ch - 9, r = Math.min(20, h * .36), an = wahl === s, f = falsch && (falsch.a === s || falsch.b === s) ? (UHR - falsch.t) / .6 : 9, z = zu && (zu.a === s || zu.b === s) ? (UHR - zu.t) / 1 : 9, hin = tipp?.p === s.p && !o.gut ? .5 + .5 * Math.sin((UHR - tipp.t) * 6) : 0, gut = o.gut || 0;
    g.save(); g.translate(x + (f < 1 ? Math.sin(f * 25) * 6 * (1 - f) : 0), y + Math.sin(UHR * 1.1 + s.p * 2 + s.s) * 1.2); const q = (o.gr ?? 1) * (an ? 1.05 : 1); g.scale(q, q); g.globalAlpha = o.al ?? 1;
    const li = Math.max(an ? .95 : 0, hin, gut, z < 1 ? Math.sin(z * Math.PI) * .9 : 0); if (li > .02) { const c = gut ? "255,255,255" : an ? "90,255,240" : z < 1 ? "255,190,90" : "255,222,140", Q = b * .8, v = g.createRadialGradient(0, 0, h * .3, 0, 0, Q); v.addColorStop(0, `rgba(${c},${.85 * li})`); v.addColorStop(1, `rgba(${c},0)`); g.save(); g.scale(1, .82); g.fillStyle = v; g.beginPath(); g.arc(0, 0, Q, 0, 7); g.fill(); g.restore(); }
    const F = f < 1 ? ["#ffa3b0", "#e84a68"] : an ? ["#c9fffa", "#2fe3d6"] : gut ? ["#ffffff", "#dff8ff"] : s.s ? ["#2f8fae", "#1d5a86"] : ["#f7f4ff", "#c9c2f2"], v = g.createLinearGradient(-b * .25, -h / 2, b * .25, h / 2); v.addColorStop(0, F[0]); v.addColorStop(1, F[1]); g.fillStyle = "rgba(4,4,30,.38)"; g.beginPath(); g.roundRect(-b / 2, -h / 2 + 4, b, h, r); g.fill(); g.fillStyle = v; g.beginPath(); g.roundRect(-b / 2, -h / 2, b, h, r); g.fill();
    const gl = g.createLinearGradient(0, -h / 2, 0, 0); gl.addColorStop(0, `rgba(255,255,255,${s.s && !an && !gut ? .26 : .5})`); gl.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gl; g.beginPath(); g.roundRect(-b / 2 + 3, -h / 2 + 2, b - 6, h * .42, r - 3); g.fill();
    steinText(g, s, text(s), b - 10, h - 8, f < 1 ? "#fff" : an || gut ? "#04343a" : s.s ? "#fff" : "#1d1650", m.cw > 100 ? 21 : 18); g.restore();
  }
  function rakete(x, y, w, k = 1) {
    g.save(); g.translate(x, y); g.rotate(w); g.scale(k, k); const fl = 13 + Math.sin(UHR * 50) * 3, v0 = g.createLinearGradient(-9 - fl, 0, -8, 0); v0.addColorStop(0, "rgba(255,120,60,0)"); v0.addColorStop(1, "#ffe08a"); g.fillStyle = v0; g.beginPath(); g.moveTo(-8, -3.6); g.quadraticCurveTo(-9 - fl * .4, -3, -9 - fl, 0); g.quadraticCurveTo(-9 - fl * .4, 3, -8, 3.6); g.fill();
    g.fillStyle = "#7c6bff"; g.beginPath(); g.moveTo(-3, -4); g.quadraticCurveTo(-8, -10, -12, -9.5); g.lineTo(-9, -3); g.lineTo(-9, 3); g.lineTo(-12, 9.5); g.quadraticCurveTo(-8, 10, -3, 4); g.fill(); const v = g.createLinearGradient(0, -6, 0, 6); v.addColorStop(0, "#ffffff"); v.addColorStop(1, "#aab4e4"); g.fillStyle = v; g.beginPath(); g.moveTo(15, 0); g.quadraticCurveTo(6, -7.5, -9, -4.4); g.lineTo(-9, 4.4); g.quadraticCurveTo(6, 7.5, 15, 0); g.fill(); g.fillStyle = "#2b9fd0"; g.beginPath(); g.arc(3.4, 0, 2.6, 0, 7); g.fill(); g.restore();
  }
  function flug(m, f) {   // Lichtbahn mit Rakete; am Ziel lösen sich beide Kapseln in Licht auf
    const u = (UHR - f.t) / f.d, L = f.L, i = Math.min(L.length - 1, Math.floor(weich(clamp(u)) * (L.length - 1))), nach = Math.max(0, UHR - f.t - f.d);
    kapsel(m, f.a, f.a.X, f.a.Y, { gut: clamp(u * 6), al: 1 - clamp(nach / .35), gr: 1 - .4 * clamp(nach / .35) }); kapsel(m, f.b, f.b.X, f.b.Y, { gut: clamp((u - .7) / .3), al: 1 - clamp(nach / .35), gr: 1 + .1 * Math.sin(clamp(nach / .35) * Math.PI) - .4 * clamp(nach / .35) });
    const von = Math.max(0, i - 60), aus = 1 - clamp(nach / .4); g.lineCap = "butt"; g.globalAlpha = aus; for (const [b, a] of [[11, .1], [6, .25], [2.4, .9]]) for (let k = von; k < i; k += 6) { const q = (k - von) / Math.max(1, i - von); g.strokeStyle = `rgba(${150 + 105 * q | 0},${225 + 20 * q | 0},255,${a * q})`; g.lineWidth = b; g.beginPath(); g.moveTo(...L[k]); for (let j = k + 1; j <= Math.min(i, k + 6); j++) g.lineTo(...L[j]); g.stroke(); } g.globalAlpha = 1;
    if (u < 1) { const a = L[Math.max(0, i - 2)], b = L[Math.min(L.length - 1, i + 2)]; rakete(...L[i], Math.atan2(b[1] - a[1], b[0] - a[0]), clamp(u * 5) * 1.05); }
    else if (!f.an) { f.an = true; froh = UHR; funken.streue(f.a.X, f.a.Y, 200, 14); funken.streue(f.b.X, f.b.Y, 45, 22, 1.3); if (rutscht) rutsche(S, R); if (!S.length) fertigT = UHR; else if (!findeKurier(S, R)) neuMischen(); }
    return nach < .45;
  }
  function schluss(m) {   // alles zugestellt: die Rakete dreht eine Schleife über das leere Feld
    const t = UHR - fertigT - .3; if (t < 0) return; const P = u => [W / 2 + Math.sin(u * 2.4 - .9) * W * .36, H * .72 - u * H * .24 + Math.sin(u * 4.2) * H * .07]; g.lineCap = "round"; for (let i = 24; i > 0; i--) { const a = t - i * .02, b = a + .022; if (a < 0) continue; g.strokeStyle = `rgba(160,235,255,${(1 - i / 24) * .7})`; g.lineWidth = 5 * (1 - i / 26); g.beginPath(); g.moveTo(...P(a)); g.lineTo(...P(b)); g.stroke(); } const a = P(t), b = P(t + .02); rakete(...a, Math.atan2(b[1] - a[1], b[0] - a[0]), 2.1); if (Math.random() < .35) funken.streue(a[0], a[1], Math.random() * 360, 5);
  }
  if (!spiel) setTimeout(beenden, 0);
  const lw = starteLeinwand(cv, { groesse(w, h) { W = w; H = h; S.forEach(s => { s.X = null; }); }, zeichne(dt) {
    if (!spiel) return; UHR += dt; if (fertigT && UHR - fertigT > 2.9 && !ende) ende = { t: UHR }; const m = M(), q = 1 - Math.exp(-dt * 11); weltraum();
    for (const s of S) { const [x, y] = ort(m, s.r, s.c); if (s.X == null) { s.X = x; s.Y = y; } s.X = lerp(s.X, x, q); s.Y = lerp(s.Y, y, q); const e = weich(clamp((UHR - s.da) / .35)); if (e && s !== wahl) kapsel(m, s, s.X, s.Y, { al: e, gr: .6 + .4 * e }); } if (wahl) kapsel(m, wahl, wahl.X, wahl.Y);
    for (let i = fluege.length - 1; i >= 0; i--) if (!flug(m, fluege[i])) fluege.splice(i, 1); if (fertigT) schluss(m); funken.male(g, dt);
    const sp = fertigT ? { t: "Alles zugestellt!", ab: fertigT + .4, bis: 1e9 } : satz; leiste(g, W, H, UHR, { text: UHR > sp.ab && UHR < sp.bis ? sp.t : "", seit: UHR - sp.ab, froh: UHR - froh < 1 || fertigT > 0, uff: (falsch && UHR - falsch.t < 1.1) || (zu && UHR - zu.t < 1.1), tipp: !fertigT, punkte: stand });
    if (ende) ende.knopf = endeBild(g, W, H, clamp((UHR - ende.t) / .5), "★".repeat(wertung.sauber()) + "☆".repeat(n - wertung.sauber()));
  } }); lw.los();
  return { stop() { lw.stop(); ab(); }, weiter: beenden, neuMischen,
    zustand: () => { const m = M(), k = findeKurier(S, R), z = belegung(S); return { spiel: "kurier", feld: art, n, R, rest: S.length, bereit: UHR >= .8 && !fluege.some(f => !f.an), sterne: wertung.sauber(), ergebnis: wertung.ergebnis(), ende: !!ende, knopf: ende?.knopf, paar: k && [S.indexOf(k.a), S.indexOf(k.b)], versperrt: S.filter(a => !a.s).map(a => [a, S.find(b => b.p === a.p && b.s)]).filter(([a, b]) => !wegMitKnicken(a, b, z, R, K_SPALTEN)).map(l => l.map(s => S.indexOf(s)))[0] || null, steine: S.map(s => ({ p: s.p, s: s.s, r: s.r, c: s.c, text: text(s), ort: ort(m, s.r, s.c) })) }; } };
}
