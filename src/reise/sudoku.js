// Spielstation Buchstaben-Sudoku: statt Zahlen die Buchstaben eines Worts (alle verschieden), 4×4 oder 6×6. In jeder Reihe, Spalte und
// jedem Block kommt jeder Buchstabe genau einmal vor; die golden markierte Reihe ergibt das Wort. Feld antippen, dann den Buchstaben.
// In der goldenen Reihe wird nichts eingegeben: sie füllt sich selbst – sobald ein Buchstabe in allen anderen Reihen richtig liegt, erscheint er
// dort. Lösbar ist es Schritt für Schritt ohne Raten und ohne Einträge in der goldenen Reihe; wer das Wort kennt, hat eine Hilfe mehr. Doppelte werden rot.
// Mit jedem Feld richtet sich das Radioteleskop auf, am Ende geht das Wort als Funkspruch hinaus. Stets nur ein Wort, bevorzugt eines mit
// negativem Stand. ★ = ohne Tipp gelöst. Zählt im Lernstand wie eine leichte Frage.
import { FELLE, kopfMalen } from "./weltraumkatze.js";
import { KOPF_H, KOPF_Y, SCHRIFT, clamp, frageSchild, hoereZeiger, lerp, machSterne, schild, starteLeinwand, sterneMalen } from "./spielbau.js";
import { leiste, tippGetroffen, tippOrt } from "./paarbuehne.js";
import { rede, tippStufen } from "./tipp.js";
import { schlussBild } from "./schlussbild.js";

export const BLOCK = { 4: [2, 2], 6: [2, 3] };   // Größe: [Zeilen, Spalten] je Block
/** Zeichen fürs Sudoku: { z: [Zeichen], art: 1, wenn der Artikel als erstes Zeichen zählt } oder null – alle müssen verschieden sein */
export function sudokuZeichen({ art, wort }) {
  const b = [...wort], ok = l => BLOCK[l.length] && new Set(l.map(c => c.toLowerCase())).size === l.length;
  return art && ok([art, ...b]) ? { z: [art, ...b], art: 1 } : ok(b) ? { z: b, art: 0 } : null;
}
/** Reihenfolge der Tasten: alphabetisch – nie wie im Wort, sonst stünde die Lösung schon da */
export function tastenFolge(z) { const l = z.map((_, i) => i).sort((a, b) => z[a].localeCompare(z[b], "fr")); return l.every((v, i) => v === i) ? l.reverse() : l; }
const merke = f => { const m = {}; return N => m[N] ||= f(N); };   // je Größe nur einmal rechnen
const nachbarn = merke(N => { const [br, bc] = BLOCK[N]; return Array.from({ length: N * N }, (_, i) => { const r = Math.floor(i / N), c = i % N, l = []; for (let j = 0; j < N * N; j++) { const y = Math.floor(j / N), x = j % N; if (j !== i && (y === r || x === c || (Math.floor(y / br) === Math.floor(r / br) && Math.floor(x / bc) === Math.floor(c / bc)))) l.push(j); } return l; }); });
const einheiten = merke(N => { const [br, bc] = BLOCK[N], l = []; for (let k = 0; k < N; k++) { l.push(Array.from({ length: N }, (_, i) => k * N + i), Array.from({ length: N }, (_, i) => i * N + k)); const r0 = Math.floor(k / (N / bc)) * br, c0 = k % (N / bc) * bc; l.push(Array.from({ length: N }, (_, i) => (r0 + Math.floor(i / bc)) * N + c0 + i % bc)); } return l; });
/** Wortreihe selbst füllen: Zeichen w steht dort, sobald es in allen anderen Reihen an seinem Platz liegt; Ergebnis: neues Feld */
export function fuelleWortreihe(feld, loesung, reihe, N) {
  const f = [...feld]; for (let w = 0; w < N; w++) { const p = reihe * N + w; f[p] = null; let ok = true; for (let i = 0; i < N * N && ok; i++) if (Math.floor(i / N) !== reihe && (feld[i] === w) !== (loesung[i] === w)) ok = false; if (ok) f[p] = w; } return f;
}
/** nächster sicherer Schritt { i, w } außerhalb der Wortreihe: nur ein Zeichen passt ins Feld, oder ein Zeichen passt in Reihe/Spalte/Block nur an eine Stelle */
export function naechsterSchritt(feld, N, reihe) {
  const nb = nachbarn(N), kand = feld.map((v, i) => { if (v != null) return []; const weg = new Set(nb[i].map(j => feld[j])); return Array.from({ length: N }, (_, w) => w).filter(w => !weg.has(w)); });
  const frei = i => Math.floor(i / N) !== reihe, eins = kand.findIndex((k, i) => k.length === 1 && frei(i)); if (eins >= 0) return { i: eins, w: kand[eins][0] };
  for (const e of einheiten(N)) for (let w = 0; w < N; w++) { const l = e.filter(i => kand[i].includes(w)); if (l.length === 1 && frei(l[0])) return { i: l[0], w }; }
  return null;
}
const loesbar = (feld, N, loesung, reihe) => { let f = fuelleWortreihe(feld, loesung, reihe, N); for (let s; (s = naechsterSchritt(f, N, reihe));) { f[s.i] = s.w; f = fuelleWortreihe(f, loesung, reihe, N); } return f.every(v => v != null); };
/** { loesung, vor: Vorgaben (null = leer), reihe: markierte Reihe } – Werte sind Nummern der Zeichen, die markierte Reihe ist 0, 1, 2 … */
export function baueSudoku(N, zuf = Math.random) {
  const nb = nachbarn(N), mische = l => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(zuf() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }, zahlen = Array.from({ length: N }, (_, i) => i);
  let bestes = null; const ziel = N === 4 ? 6 : 14;   // so viele Vorgaben etwa bleiben stehen
  for (let v = 0; v < 30; v++) {
    const reihe = Math.floor(zuf() * N), f = Array(N * N).fill(null); zahlen.forEach(i => { f[reihe * N + i] = i; });
    const fuelle = i => { if (i === N * N) return true; if (f[i] != null) return fuelle(i + 1); for (const w of mische(zahlen)) if (!nb[i].some(j => f[j] === w)) { f[i] = w; if (fuelle(i + 1)) return true; f[i] = null; } return false; };
    if (!fuelle(0)) continue;
    const vor = [...f]; zahlen.forEach(i => { vor[reihe * N + i] = null; }); if (!loesbar(vor, N, f, reihe)) continue;   // die Wortreihe ist immer ganz leer
    for (const i of mische(vor.map((_, i) => i))) { if (vor.filter(x => x != null).length <= ziel) break; if (vor[i] == null) continue; const w = vor[i]; vor[i] = null; if (!loesbar(vor, N, f, reihe)) vor[i] = w; }
    const n = vor.filter(x => x != null).length; if (!bestes || n < bestes.n) bestes = { loesung: f, vor, reihe, n }; if (n <= ziel) break;
  }
  return bestes;
}

/**
 * inhalt: { woerter: [{ frage, art, wort }] } – genommen wird das erste, das passt
 * cb: { fertig({ sterne, fehler }) }
 */
export function starteSudoku(cv, inhalt, cb = {}) {
  const g = cv.getContext("2d"), HSTERNE = machSterne(140), w = inhalt.woerter.find(sudokuZeichen), fell = FELLE[0];
  let W = 390, H = 800, UHR = 0, hoch = 0, geloest = null, ende = null, beendet = false, hilfe = false, hilfen = 0; const sprich = rede(() => UHR), druecke = tippStufen();
  const beenden = () => { if (beendet) return; beendet = true; cb.fertig?.({ sterne: geloest && !hilfe ? 1 : 0, fehler: 0, ergebnis: geloest ? [{ key: w.key, ok: hilfe ? null : true }] : [] }); };
  if (!w) { setTimeout(beenden, 0); return { stop() {}, weiter: beenden, zustand: () => ({ spiel: "sudoku", ende: true }) }; }
  const { z, art } = sudokuZeichen(w), N = z.length, [BR, BC] = BLOCK[N], S = baueSudoku(N), folge = tastenFolge(z), feld = fuelleWortreihe(S.vor, S.loesung, S.reihe, N), seit = feld.map(() => -9), nb = nachbarn(N), leer = S.vor.filter(v => v == null).length;
  let wahl = null, letztes = null;   // gewähltes Feld; zuletzt berührtes Zeichen (gleiche leuchten mit)
  const antwort = w.art ? (/['’]$/.test(w.art) ? w.art : w.art + "\u00a0") + w.wort : w.wort;
  const gesperrt = i => S.vor[i] != null || Math.floor(i / N) === S.reihe;   // Vorgaben und Wortreihe
  const doppelt = i => feld[i] != null && nb[i].some(j => feld[j] === feld[i]);
  function setze(v) {
    if (wahl == null || gesperrt(wahl) || geloest) return; feld[wahl] = feld[wahl] === v ? null : v; seit[wahl] = UHR; letztes = feld[wahl];
    fuelleWortreihe(feld, S.loesung, S.reihe, N).forEach((x, i) => { if (Math.floor(i / N) === S.reihe && feld[i] !== x) { feld[i] = x; seit[i] = UHR + .12; } });
    if (feld.every((x, i) => x != null && !doppelt(i))) { geloest = UHR + .6; wahl = null; letztes = null; }
  }
  function tipp() {   // füllt ein Feld: das gewählte, sonst das nächste sichere; Falsches wird zuerst berichtigt
    if (geloest) return; hilfe = true; const falsch = feld.findIndex((v, i) => v != null && v !== S.loesung[i]);
    const i = falsch >= 0 ? falsch : wahl != null && feld[wahl] == null && !gesperrt(wahl) ? wahl : naechsterSchritt(feld, N, S.reihe)?.i ?? feld.findIndex((v, i) => v == null && !gesperrt(i)); if (i < 0) return;
    druecke(`${i}|${falsch}`, falsch >= 0 ? `In Zeile ${Math.floor(i / N) + 1} stimmt ein Buchstabe nicht.` : `In Zeile ${Math.floor(i / N) + 1} weißt du, wo „${z[S.loesung[i]]}“ hinkommt.`, sprich.sag, () => { sprich.still(); hilfen++; wahl = i; if (feld[i] !== S.loesung[i]) { feld[i] = null; setze(S.loesung[i]); } });
  }
  const ZEIT = { leuchten: .9, flug: 1.3, funk: 1.7 };

  function masse() {
    const kg = Math.min((W - 30) / N, W > 600 ? 84 : N === 4 ? 74 : 62, H * .41 / N), b = kg * N, tg = Math.min(50, (W - 20) / (N + 1) - 6), ty = H - 66 - tg / 2 - 8, y0 = ty - tg / 2 - 20 - b;
    return { kg, b, x0: (W - b) / 2, y0, tg, ty, boden: y0 - 22, oben: KOPF_Y + KOPF_H + 14, tipp: tippOrt(W, H, true) };
  }
  const tafel = m => Array.from({ length: N + 1 }, (_, i) => ({ v: i < N ? folge[i] : null, x: W / 2 + (i - N / 2) * (m.tg + 6), y: m.ty }));
  const mitte = (i, m) => [m.x0 + (i % N + .5) * m.kg, m.y0 + (Math.floor(i / N) + .5) * m.kg];
  const zeichen = (t, fs, farbe) => { g.font = `800 ${fs}px ${SCHRIFT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = farbe; g.fillText(t, 0, 1); g.textBaseline = "alphabetic"; };
  const groesse = (t, q) => t.length > 1 ? Math.min(q * .4, 25) : Math.min(q * .52, 34);

  function hintergrund(m) {
    const bg = g.createLinearGradient(0, 0, 0, m.boden); bg.addColorStop(0, "#060a28"); bg.addColorStop(.7, "#142058"); bg.addColorStop(1, "#2c4a86"); g.fillStyle = bg; g.fillRect(0, 0, W, H); sterneMalen(g, W, m.boden, HSTERNE, UHR, y => clamp(1.2 - y));
    for (const k of [0, 1]) { const f = x => m.boden - [34, 13][k] - 15 * Math.sin(x / W * (4 + k * 2) + 1 + k * 2) - 6 * Math.sin(x / W * 11 + k), v = g.createLinearGradient(0, m.boden - 60, 0, m.boden + 20); v.addColorStop(0, ["#27407c", "#1c2f66"][k]); v.addColorStop(1, ["#1a2b60", "#142250"][k]); g.fillStyle = v; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W + 8; x += 8) g.lineTo(x, f(x)); g.lineTo(W, H); g.fill(); }
    const bo = g.createLinearGradient(0, m.boden, 0, H); bo.addColorStop(0, "#18255a"); bo.addColorStop(1, "#0a1033"); g.fillStyle = bo; g.fillRect(0, m.boden, W, H - m.boden); g.fillStyle = "rgba(180,205,255,.22)"; g.fillRect(0, m.boden, W, 1.5);
  }
  /** Lage der Schüssel: Drehpunkt, Neigung (0 = senkrecht nach oben), Radius, Brennpunkt */
  function schuessel(m) { const hoehe = Math.min(m.boden - m.oben, W > 600 ? 330 : 250), R = hoehe * .32, a = lerp(1.5, .82, hoch), x = W * .34, y = m.boden - hoehe * .5, d = R * .55; return { hoehe, R, a, x, y, fx: x + Math.sin(a) * (d + R * .72), fy: y - Math.cos(a) * (d + R * .72) }; }
  function teleskop(m) {
    const s = schuessel(m), { hoehe, R, x, y, a } = s, u = hoehe * .5;
    // Turm mit Kabine, darin die Katze
    const v = g.createLinearGradient(x - u * .5, 0, x + u * .5, 0); v.addColorStop(0, "#8793c4"); v.addColorStop(.4, "#dfe5fa"); v.addColorStop(1, "#6a76aa"); g.fillStyle = v; g.beginPath(); g.moveTo(x - u * .14, y); g.lineTo(x + u * .14, y); g.lineTo(x + u * .42, m.boden); g.lineTo(x - u * .42, m.boden); g.closePath(); g.fill();
    g.strokeStyle = "rgba(30,42,92,.3)"; g.lineWidth = 1.4; for (const q of [.3, .92]) { const b = u * lerp(.14, .42, q); g.beginPath(); g.moveTo(x - b, y + u * q); g.lineTo(x + b, y + u * q); g.stroke(); }
    const fr = u * .2, fy = y + u * .62; g.fillStyle = "#4f5c98"; g.beginPath(); g.arc(x, fy, fr * 1.2, 0, 7); g.fill(); const li = g.createRadialGradient(x, fy, 0, x, fy, fr); li.addColorStop(0, "#ffe7ad"); li.addColorStop(1, "#e9a24c"); g.fillStyle = li; g.beginPath(); g.arc(x, fy, fr, 0, 7); g.fill();
    g.save(); g.beginPath(); g.arc(x, fy, fr, 0, 7); g.clip(); g.translate(x, fy + fr * .26); s.kabine = [x, fy, fr * .84]; if (!ende) kopfMalen(g, fr * .84, fell, { freut: !!geloest, blinzelt: UHR % 3.8 < .12, blick: wahl != null ? [0, .9] : [.6, -.8] }); g.restore();
    // Schüssel
    g.save(); g.translate(x, y); g.fillStyle = "#59659e"; g.beginPath(); g.arc(0, 0, u * .15, 0, 7); g.fill(); g.rotate(a); g.translate(0, -R * .55);
    const sch = g.createLinearGradient(-R, 0, R, 0); sch.addColorStop(0, "#a3aedb"); sch.addColorStop(.45, "#f4f6ff"); sch.addColorStop(1, "#7985ba"); g.fillStyle = sch; g.beginPath(); g.moveTo(-R, 0); g.quadraticCurveTo(-R * .62, R * .56, 0, R * .6); g.quadraticCurveTo(R * .62, R * .56, R, 0); g.closePath(); g.fill();
    const inn = g.createRadialGradient(0, R * .05, 0, 0, 0, R); inn.addColorStop(0, geloest ? "#9ff5ec" : "#7f8dcb"); inn.addColorStop(1, "#46528f"); g.fillStyle = inn; g.beginPath(); g.ellipse(0, 0, R, R * .24, 0, 0, 7); g.fill(); g.strokeStyle = "rgba(240,244,255,.9)"; g.lineWidth = 2; g.stroke();
    g.strokeStyle = "rgba(225,232,255,.3)"; g.lineWidth = 1.2; g.beginPath(); g.ellipse(0, 0, R * .55, R * .13, 0, 0, 7); g.stroke();
    g.strokeStyle = "#c3ccee"; g.lineWidth = 2.4; for (const q of [-.78, 0, .78]) { g.beginPath(); g.moveTo(q * R, q ? 0 : R * .22); g.lineTo(0, -R * .7); g.stroke(); } g.fillStyle = geloest ? "#7dfbd0" : Math.sin(UHR * 3) > .2 ? "#ff8fa0" : "#7a4560"; g.beginPath(); g.arc(0, -R * .72, R * .085, 0, 7); g.fill(); g.restore();
    return s;
  }
  function funk(s) {   // Wellen vom Brennpunkt in Blickrichtung, oben antwortet ein Stern
    const t = geloest ? UHR - geloest - ZEIT.leuchten - ZEIT.flug * .75 : -1; if (t < 0) return; const l = Math.max(W, 500), dx = Math.sin(s.a), dy = -Math.cos(s.a); g.lineCap = "round";
    for (let i = 0; i < 7; i++) { const q = t * 230 - i * 34; if (q < 0 || q > l) continue; g.strokeStyle = `rgba(125,251,208,${.85 * (1 - q / l)})`; g.lineWidth = 3; g.beginPath(); g.arc(s.fx + dx * q * .3, s.fy + dy * q * .3, 10 + q * .7, s.a - Math.PI / 2 - .5, s.a - Math.PI / 2 + .5); g.stroke(); }
    const e = clamp((t - .9) / .5), sx = W - 38, sy = Math.max(KOPF_Y + KOPF_H + 26, s.fy + dy / dx * (sx - s.fx)); if (e > 0) { const p = e * (1 + .25 * Math.sin(UHR * 9)); g.fillStyle = "#fff6d0"; g.shadowColor = "#ffe08a"; g.shadowBlur = 20 * e; g.beginPath(); for (let k = 0; k < 8; k++) { const w = k * Math.PI / 4, r = (k % 2 ? 3.4 : 13) * p; g.lineTo(sx + Math.cos(w) * r, sy + Math.sin(w) * r); } g.closePath(); g.fill(); g.shadowBlur = 0; }
  }
  function brett(m) {
    const { kg, x0, y0, b } = m, t = geloest ? UHR - geloest : -1, ry = y0 + S.reihe * kg;
    const ra = g.createLinearGradient(0, y0 - 8, 0, y0 + b + 8); ra.addColorStop(0, "#7f8cc0"); ra.addColorStop(1, "#39457f"); g.fillStyle = ra; g.beginPath(); g.roundRect(x0 - 8, y0 - 8, b + 16, b + 16, 14); g.fill(); g.fillStyle = "#0b1136"; g.beginPath(); g.roundRect(x0 - 2, y0 - 2, b + 4, b + 4, 8); g.fill();
    for (let i = 0; i < N * N; i++) {
      const r = Math.floor(i / N), c = i % N, [mx, my] = mitte(i, m), v = feld[i], vor = S.vor[i] != null, block = (Math.floor(r / BR) + Math.floor(c / BC)) % 2, wort = r === S.reihe, nah = wahl != null && !geloest && (i === wahl || nb[wahl].includes(i)), q = kg - 3, d = v != null && doppelt(i), pr = UHR - seit[i] < .25 ? 1 + .25 * Math.sin((UHR - seit[i]) / .25 * Math.PI) : 1, gold = wort && t >= 0 ? clamp((t - c * .08) / .25) : 0;
      g.save(); g.translate(mx, my + (gold ? -6 * Math.sin(clamp((t - c * .08) / .4) * Math.PI) : 0)); g.fillStyle = vor ? (block ? "#3a478a" : "#445298") : block ? "#18204f" : "#212b63"; g.beginPath(); g.roundRect(-q / 2, -q / 2, q, q, 6); g.fill();
      if (nah) { g.fillStyle = i === wahl ? "rgba(195,184,255,.34)" : "rgba(150,165,255,.12)"; g.fill(); } if (wort) { g.fillStyle = "rgba(255,215,106,.13)"; g.fill(); }
      if (letztes != null && v === letztes && !geloest) { g.fillStyle = "rgba(0,229,212,.2)"; g.fill(); }
      if (gold) { g.globalAlpha = gold; const gv = g.createLinearGradient(0, -q / 2, 0, q / 2); gv.addColorStop(0, "#ffe9a8"); gv.addColorStop(1, "#ffc65c"); g.fillStyle = gv; g.shadowColor = "rgba(255,205,100,.7)"; g.shadowBlur = 12; g.fill(); g.shadowBlur = 0; g.globalAlpha = 1; }
      if (d) { g.strokeStyle = "#ff6b81"; g.lineWidth = 2; g.stroke(); } else if (i === wahl) { g.strokeStyle = "#d6ccff"; g.lineWidth = 2.4; g.stroke(); }
      const neu = wort && v != null && !geloest ? (UHR - seit[i]) / .7 : 1; if (neu >= 0 && neu < 1) { g.strokeStyle = `rgba(255,224,138,${1 - neu})`; g.lineWidth = 3; g.shadowColor = "#ffe08a"; g.shadowBlur = 14; const e = q * (1 + neu * .45); g.beginPath(); g.roundRect(-e / 2, -e / 2, e, e, 8); g.stroke(); g.shadowBlur = 0; }   // Buchstabe erscheint von selbst
      if (v != null && UHR >= seit[i]) { g.scale(pr, pr); zeichen(z[v], groesse(z[v], kg), gold > .4 ? "#3a2404" : d ? "#ffb3bf" : wort ? "#ffe08a" : vor ? "#ffffff" : "#c9c0ff"); } g.restore();
    }
    g.strokeStyle = "rgba(200,212,255,.75)"; g.lineWidth = 2; for (let k = 1; k < N / BR; k++) { g.beginPath(); g.moveTo(x0, y0 + k * BR * kg); g.lineTo(x0 + b, y0 + k * BR * kg); g.stroke(); } for (let k = 1; k < N / BC; k++) { g.beginPath(); g.moveTo(x0 + k * BC * kg, y0); g.lineTo(x0 + k * BC * kg, y0 + b); g.stroke(); }
    g.strokeStyle = "#ffd76a"; g.lineWidth = 3; g.shadowColor = "rgba(255,215,106,.6)"; g.shadowBlur = 8; g.beginPath(); g.roundRect(x0 - 3, ry - 1, b + 6, kg + 2, 9); g.stroke(); g.shadowBlur = 0;   // hier entsteht das Wort
  }
  function funkspruch(m, s) {   // Buchstaben der Wortreihe fliegen zum Brennpunkt
    const t = geloest ? UHR - geloest - ZEIT.leuchten : -1; if (t < 0) return;
    for (let c = 0; c < N; c++) { const u = clamp((t - c * .1) / (ZEIT.flug * .7)); if (u <= 0 || u >= 1) continue; const e = u * u * (3 - 2 * u), [x0, y0] = mitte(S.reihe * N + c, m); g.save(); g.translate(lerp(x0, s.fx, e) + Math.sin(u * Math.PI) * 30 * (c < N / 2 ? -1 : 1), lerp(y0, s.fy, e)); g.scale(1 - e * .75, 1 - e * .75); g.shadowColor = "#ffe08a"; g.shadowBlur = 12; zeichen(z[c], groesse(z[c], m.kg), "#fff1c0"); g.shadowBlur = 0; g.restore(); }
  }
  function tasten(m) {
    if (geloest) return; tafel(m).forEach(p => { const fertig = p.v != null && feld.filter(x => x === p.v).length >= N, an = wahl != null && !gesperrt(wahl), blau = art && p.v === 0; g.globalAlpha = fertig ? .32 : an ? 1 : .55;
      g.fillStyle = "rgba(0,0,0,.35)"; g.beginPath(); g.roundRect(p.x - m.tg / 2, p.y - m.tg / 2 + 3, m.tg, m.tg, 11); g.fill(); const v = g.createLinearGradient(0, p.y - m.tg / 2, 0, p.y + m.tg / 2); v.addColorStop(0, p.v == null ? "#56618f" : blau ? "#4a86d8" : "#6f63e0"); v.addColorStop(1, p.v == null ? "#353f6c" : blau ? "#2f5fae" : "#4b40b0");
      schild(g, p.x - m.tg / 2, p.y - m.tg / 2, m.tg, m.tg, 11, v, p.v === letztes && p.v != null ? "#7dfbd0" : p.v == null ? "#9aa6d6" : blau ? "#a9cbff" : "#b6acff", 1.5); g.save(); g.translate(p.x, p.y);
      if (p.v == null) { const q = m.tg * .2; g.strokeStyle = "#fff"; g.lineWidth = 2.2; g.lineCap = g.lineJoin = "round"; g.beginPath(); g.moveTo(-q * 1.5, 0); g.lineTo(-q * .6, -q); g.lineTo(q * 1.4, -q); g.lineTo(q * 1.4, q); g.lineTo(-q * .6, q); g.closePath(); g.moveTo(-q * .1, -q * .4); g.lineTo(q * .7, q * .4); g.moveTo(q * .7, -q * .4); g.lineTo(-q * .1, q * .4); g.stroke(); } else zeichen(z[p.v], groesse(z[p.v], m.tg), "#fff"); g.restore(); g.globalAlpha = 1; });
  }
  function kopf() { const gel = geloest && UHR > geloest; frageSchild(g, W, gel ? `${w.frage} – ${antwort}` : w.frage, { f: ["#4a72bc", "#294582"], zustand: gel ? "gut" : "" }); }

  const ab = hoereZeiger(cv, { ab(x, y) {
    if (ende) { if (ende.knopf && Math.abs(y - ende.knopf) < 32) beenden(); return; } if (geloest) return; const m = masse();
    if (tippGetroffen(W, H, x, y, true)) return tipp();
    const p = tafel(m).find(p => Math.abs(x - p.x) < m.tg / 2 + 3 && Math.abs(y - p.y) < m.tg / 2 + 5); if (p) { if (p.v == null) { if (wahl != null && feld[wahl] != null) setze(feld[wahl]); } else if (wahl != null && !gesperrt(wahl)) setze(p.v); else letztes = p.v; return; }
    const c = Math.floor((x - m.x0) / m.kg), r = Math.floor((y - m.y0) / m.kg); if (r < 0 || c < 0 || r >= N || c >= N) { wahl = letztes = null; return; } wahl = r * N + c; letztes = feld[wahl]; if (r === S.reihe) wahl = null;   // goldene Reihe: nur ansehen
  } });
  const lw = starteLeinwand(cv, { groesse(b, h) { W = b; H = h; }, zeichne(dt) {
    UHR += dt; const p = geloest ? 1 : feld.filter((v, i) => S.vor[i] == null && v != null && !doppelt(i)).length / leer; hoch += (p - hoch) * clamp(dt * 3);
    if (geloest && !ende && UHR - geloest > ZEIT.leuchten + ZEIT.flug + ZEIT.funk) ende = { t: UHR };
    const m = masse(); hintergrund(m); const s = teleskop(m); funk(s); brett(m); tasten(m); funkspruch(m, s); if (!ende) kopf();
    leiste(g, W, H, UHR, { katze: false, text: geloest ? "" : sprich.text, seit: sprich.seit, tipp: !geloest, punkte: [geloest ? !hilfe : "jetzt"], ende: !!ende }); if (ende) ende.knopf = schlussBild(g, W, H, UHR, UHR - ende.t, { satz: "Der Funkspruch ist angekommen!", k: hilfe ? 0 : 1, n: 1, guete: 1 - .1 * hilfen - (hilfe ? .05 : 0), von: s.kabine });
  } });
  lw.los();
  return {
    stop() { lw.stop(); ab(); }, weiter: beenden,
    // für Tests
    zustand: () => { const m = masse(); return { spiel: "sudoku", N, z, art, reihe: S.reihe, vor: S.vor, feld: [...feld], loesung: S.loesung, wahl, doppelt: feld.map((_, i) => doppelt(i)), geloest: !!geloest, ende: !!ende, knopf: ende?.knopf, sterne: geloest && !hilfe ? 1 : 0, frage: w.frage, antwort, mitte: feld.map((_, i) => mitte(i, m)), tafel: Object.fromEntries(tafel(m).map(p => [p.v ?? "weg", [p.x, p.y]])), tipp: m.tipp }; },
  };
}
