// Spielstation „Leitungen“: auf der Platine des Bordcomputers sitzen Buchsen mit Wörtern. Mit dem Finger zieht man ein Kabel von einem Wort zu seiner
// Übersetzung. Kabel kreuzen sich nicht: Wer über ein fertiges Kabel zieht, trennt es. Gelöst, wenn alle Paare verbunden sind (freie Felder sind erlaubt).
// Ein falsches Paar gibt einen Kurzschluss (Wertung: paarspiel.js). Das Rätsel wird samt einer Lösung gebaut, geht also immer auf.
import { FELLE, kopfMalen } from "./weltraumkatze.js";
import { clamp, hoereZeiger, hsl, mische, schild, starteLeinwand, textFeld } from "./spielbau.js";
import { leiste, tippGetroffen, tippOrt } from "./paarbuehne.js";
import { sprechblase } from "./knopf.js";
import { rede, tippStufen } from "./tipp.js";
import { schlussBild } from "./schlussbild.js";
import { machWertung, waehlePaare } from "./paarspiel.js";

export const L_SPALTEN = 7, L_PAARE = 5;
const FARBEN = [46, 176, 322, 268, 100, 20], NACHBAR = [[0, 1], [1, 0], [0, -1], [-1, 0]];
const nr = (r, c) => r * 100 + c;
/** kürzester freier Weg zwischen zwei Buchsen (je zwei Felder breit); zu = Set belegter Felder. Ergebnis: Felder ohne die Buchsen, oder null */
export function findeWeg(a, b, zu, R, C, zuf = Math.random) {
  const ziel = new Set([nr(b.r, b.c), nr(b.r, b.c + 1)]), von = new Map(), q = [[a.r, a.c], [a.r, a.c + 1]]; q.forEach(([r, c]) => von.set(nr(r, c), null));
  for (let i = 0; i < q.length; i++) {
    const [r, c] = q[i], start = zuf() * 4 | 0;
    for (let k = 0; k < 4; k++) { const [dr, dc] = NACHBAR[(k + start) % 4], y = r + dr, x = c + dc, n = nr(y, x); if (y < 0 || x < 0 || y >= R || x >= C || von.has(n)) continue;
      if (ziel.has(n)) { const weg = []; let p = [r, c]; while (p && von.get(nr(...p)) !== null) { weg.unshift(p); p = von.get(nr(...p)); } return weg; }
      if (zu.has(n)) continue; von.set(n, [r, c]); q.push([y, x]); }
  }
  return null;
}
/** Platine: buchsen[i] = { p: Paar, s: 0 Frage | 1 Antwort, r, c } (belegt c und c+1), loesung[p] = Weg. Von mehreren Versuchen der mit den meisten Umwegen. */
export function bauePlatine(n, R, C = L_SPALTEN, zuf = Math.random) {
  let bestes = null;
  for (let v = 0; v < 1500 && (v < 90 || !bestes); v++) {
    const zu = new Set(), buchsen = [], frei = (r, c) => { for (let y = r - 1; y <= r + 1; y++) for (let x = c - 1; x <= c + 2; x++) if (zu.has(nr(y, x)) && (y === r || x === c || x === c + 1)) return false; return true; };
    for (let i = 0; i < 2 * n; i++) { let da = false; for (let k = 0; k < 60 && !da; k++) { const r = zuf() * R | 0, c = zuf() * (C - 1) | 0; if (frei(r, c)) { da = true; zu.add(nr(r, c)); zu.add(nr(r, c + 1)); buchsen.push({ p: i >> 1, s: i % 2, r, c }); } } if (!da) break; }
    if (buchsen.length < 2 * n) continue;
    for (let o = 0; o < 5; o++) {
      const belegt = new Set(zu), loesung = []; let umweg = 0, geht = true;
      for (const p of mische(Array.from({ length: n }, (_, i) => i))) { const a = buchsen[2 * p], b = buchsen[2 * p + 1], w = findeWeg(a, b, belegt, R, C, zuf), kurz = findeWeg(a, b, zu, R, C, zuf); if (!w || w.length < 1) { geht = false; break; } umweg += Math.min(4, w.length - kurz.length) + Math.min(6, w.length) * .15; w.forEach(([r, c]) => belegt.add(nr(r, c))); loesung[p] = w; }
      if (geht && (!bestes || umweg > bestes.umweg)) bestes = { umweg, buchsen, loesung };
    }
  }
  return bestes;
}

/** inhalt: { paare: [{ key, frage, antwort }] }; cb.fertig({ sterne, fehler, ergebnis }) */
export function starteLeitungen(cv, inhalt, cb = {}) {
  const g = cv.getContext("2d"), alle = waehlePaare(inhalt.paare, L_PAARE); let W = 390, H = 800, UHR = 0, R = 10, B = null, n = 0, paare = [], wertung = null, zug = null, kurz = null, tipp = null, fertigT = 0, ende = null, beendet = false, stolz = -9;
  const beenden = () => { if (beendet) return; beendet = true; cb.fertig?.({ sterne: wertung?.sauber() || 0, fehler: 0, ergebnis: wertung?.ergebnis() || [] }); };
  const M = () => { const oben = 158, unten = H - 66, q = Math.min((W - 24) / L_SPALTEN, (unten - oben) / R, 74); return { q, oben, x0: (W - q * L_SPALTEN) / 2, y0: oben + Math.max(0, (unten - oben - q * R) / 2), tipp: tippOrt(W, H, true) }; }, sprich = rede(() => UHR), druecke = tippStufen();
  function baue() {
    R = clamp(Math.floor((H - 224) / Math.min((W - 24) / L_SPALTEN, 74)), 6, 11); n = alle.length; let b = null;
    while (n > 1 && !(b = bauePlatine(n, R))) n--;
    if (!b) { setTimeout(beenden, 0); return; } paare = alle.slice(0, n).map((p, i) => ({ ...p, h: FARBEN[i % FARBEN.length], weg: null, t: 0 })); B = b; wertung = machWertung(paare.map(p => p.key));
  }
  const buchseBei = (r, c) => B.buchsen.find(b => b.r === r && (b.c === c || b.c + 1 === c)) || null, text = b => b.s ? paare[b.p].antwort : paare[b.p].frage;
  const kabelBei = (r, c) => paare.findIndex(p => p.weg?.some(([y, x]) => y === r && x === c));
  const feld = (x, y) => { const m = M(), c = Math.floor((x - m.x0) / m.q), r = Math.floor((y - m.y0) / m.q); return r >= 0 && c >= 0 && r < R && c < L_SPALTEN ? [r, c] : null; };
  const nebeneinander = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) === 1, anBuchse = (p, b) => nebeneinander(p, [b.r, b.c]) || nebeneinander(p, [b.r, b.c + 1]);
  function verbinde(a, b, weg) {
    if (a.p === b.p) { paare[a.p].weg = a.s ? [...weg].reverse() : weg; paare[a.p].t = UHR; wertung.richtig(paare[a.p].key); stolz = UHR; if (tipp?.p === a.p) tipp = null; if (paare.every(p => p.weg)) fertigT = UHR; }
    else { wertung.falsch(paare[a.p].key); kurz = { a, b, weg, t: UHR }; }
    zug = null;
  }
  function geh(f) {   // Kabel um ein Feld verlängern, zurücknehmen oder einstecken
    const l = zug.weg.at(-1), b = buchseBei(...f);
    if (b === zug.von) { zug.weg = []; return true; }
    const schon = zug.weg.findIndex(p => p[0] === f[0] && p[1] === f[1]); if (schon >= 0) { zug.weg.length = schon + 1; return true; }
    if (l ? !nebeneinander(l, f) : !anBuchse(f, zug.von)) return false;
    if (b) { if (paare[b.p].weg) return false; verbinde(zug.von, b, zug.weg); return true; }
    const k = kabelBei(...f); if (k >= 0) { paare[k].weg = null; paare[k].ab = UHR; } zug.weg.push(f); return true;
  }
  function ziehe(f) {   // auch schnelle Bewegungen: Feld für Feld zum Finger
    for (let i = 0; i < 24 && zug; i++) { const l = zug.weg.at(-1) || (Math.abs(f[1] - zug.von.c) <= Math.abs(f[1] - zug.von.c - 1) ? [zug.von.r, zug.von.c] : [zug.von.r, zug.von.c + 1]); if (l[0] === f[0] && l[1] === f[1]) return;
      const dr = f[0] - l[0], dc = f[1] - l[1], v = [[l[0] + Math.sign(dr), l[1]], [l[0], l[1] + Math.sign(dc)]], w = Math.abs(dr) >= Math.abs(dc) ? v : v.reverse(); if (!w.some((p, i2) => (i2 ? (p[0] !== l[0] || p[1] !== l[1]) : true) && (p[0] !== l[0] || p[1] !== l[1]) && geh(p))) return; }
  }
  const ab = hoereZeiger(cv, {
    ab(x, y) {
      if (ende) { if (ende.knopf && Math.abs(y - ende.knopf) < 32) beenden(); return; } if (fertigT || !B) return;
      if (tippGetroffen(W, H, x, y, true)) { const p = paare.findIndex(q => !q.weg); if (p >= 0) { wertung.tipp(paare[p].key); druecke(p, `Such den Partner von „${paare[p].frage}“.`, sprich.sag, () => { sprich.still(); tipp = { p, t: UHR }; }); } return; }
      const f = feld(x, y); if (!f) return; const b = buchseBei(...f); if (b) { if (paare[b.p].weg) { paare[b.p].weg = null; paare[b.p].ab = UHR; } zug = { von: b, weg: [], x, y }; }
    },
    bew(x, y) { if (!zug) return; zug.x = x; zug.y = y; const f = feld(x, y); if (f) ziehe(f); },
    los() { zug = null; },
  });

  // ── Zeichnen ──
  const punkt = (m, [r, c]) => [m.x0 + (c + .5) * m.q, m.y0 + (r + .5) * m.q], mitte = (m, b) => [m.x0 + (b.c + 1) * m.q, m.y0 + (b.r + .5) * m.q];
  function kante(m, b, p) { const x = p[1] <= b.c ? b.c : b.c + 1, [ax, ay] = punkt(m, [b.r, x]), dr = p[0] - b.r, dc = p[1] - x; return [ax + dc * m.q * .42, ay + dr * m.q * .36]; }
  function linie(m, von, weg, bis, frei) {
    const P = weg.map(p => punkt(m, p)); if (weg.length) P.unshift(kante(m, von, weg[0])); else P.push(mitte(m, von)); if (bis) P.push(weg.length ? kante(m, bis, weg.at(-1)) : mitte(m, bis)); if (frei) P.push(frei);
    g.beginPath(); g.moveTo(...P[0]); for (let i = 1; i < P.length - 1; i++) g.arcTo(...P[i], ...P[i + 1], m.q * .3); g.lineTo(...P.at(-1));
  }
  function kabel(m, h, von, weg, bis, o = {}) {
    const d = m.q * .17; g.lineCap = g.lineJoin = "round"; linie(m, von, weg, bis, o.frei); g.strokeStyle = "rgba(2,4,24,.55)"; g.lineWidth = d + 6; g.stroke(); g.strokeStyle = o.kurz ? "#ff5d73" : hsl(h, 85, 40); g.lineWidth = d + 2; g.stroke(); g.strokeStyle = o.kurz ? "#ffc2c9" : hsl(h, 92, 66); g.lineWidth = d * .55; g.stroke();
    if (o.strom) { g.setLineDash([3, 20]); g.lineDashOffset = -UHR * 46; g.strokeStyle = "#fff"; g.lineWidth = d * .5; g.stroke(); g.setLineDash([]); }
  }
  function platine(m) {
    const b = g.createLinearGradient(0, 0, 0, H); b.addColorStop(0, "#0a0f33"); b.addColorStop(1, "#070a22"); g.fillStyle = b; g.fillRect(0, 0, W, H);
    const x = m.x0 - 8, y = m.y0 - 8, w = m.q * L_SPALTEN + 16, h = m.q * R + 16; schild(g, x, y, w, h, 18, "#0f2a45", "#2f6f8f", 2); g.save(); g.beginPath(); g.roundRect(x, y, w, h, 18); g.clip();
    g.strokeStyle = "rgba(90,200,210,.13)"; g.lineWidth = 2; for (let i = 0; i < 9; i++) { const yy = y + (i * 97 + 30) % h, xx = x + (i * 53) % w; g.beginPath(); g.moveTo(x, yy); g.lineTo(xx, yy); g.lineTo(xx + 26, yy + 26); g.lineTo(xx + 26, y + h); g.stroke(); }
    for (let r = 0; r < R; r++) for (let c = 0; c < L_SPALTEN; c++) { const [px, py] = punkt(m, [r, c]); g.fillStyle = "#081a33"; g.beginPath(); g.arc(px, py, 5, 0, 7); g.fill(); g.strokeStyle = "rgba(214,178,94,.5)"; g.lineWidth = 1.4; g.stroke(); } g.restore();
  }
  function buchse(m, b) {
    const p = paare[b.p], [x, y] = mitte(m, b), w = 2 * m.q - 8, h = m.q - 10, an = p.weg, gez = zug?.von === b, k = kurz && UHR - kurz.t < .6 && (kurz.a === b || kurz.b === b), dx = k ? Math.sin((UHR - kurz.t) * 42) * 5 * (1 - (UHR - kurz.t) / .6) : 0, hin = tipp?.p === b.p ? .5 + .5 * Math.sin((UHR - tipp.t) * 6) : 0;
    g.save(); g.translate(x + dx, y); g.fillStyle = "rgba(0,0,0,.4)"; g.beginPath(); g.roundRect(-w / 2, -h / 2 + 3, w, h, 13); g.fill(); if (an || gez || hin) { g.shadowColor = an ? hsl(p.h, 95, 62) : "#ffe39a"; g.shadowBlur = an ? 14 : 16 * Math.max(hin, gez ? 1 : 0); }
    const v = g.createLinearGradient(0, -h / 2, 0, h / 2); if (an) { v.addColorStop(0, hsl(p.h, 80, 78)); v.addColorStop(1, hsl(p.h, 78, 60)); } else if (b.s) { v.addColorStop(0, "#23717f"); v.addColorStop(1, "#174f61"); } else { v.addColorStop(0, "#eef2ff"); v.addColorStop(1, "#c3ccee"); }
    g.fillStyle = v; g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, 13); g.fill(); g.shadowBlur = 0; g.strokeStyle = k ? "#ff5d73" : hin > .05 ? "#ffe39a" : an ? "#fff" : b.s ? "#6fe3e6" : "#fff"; g.lineWidth = k || hin > .05 ? 3 : 1.6; g.stroke();
    textFeld(g, text(b), 0, 1, w - 16, h - 6, 18, an ? "#14102e" : b.s ? "#fff" : "#141a4a", 800); g.restore();
  }
  function monitor() {
    const b = Math.min(W - 28, 360), x = (W - b) / 2, y = 60, h = 82, froh = UHR - stolz < 1.6 || fertigT, uff = kurz && UHR - kurz.t < 1.2; schild(g, x, y, b, h, 20, "#0c1540", fertigT ? "#00e5d4" : "#51619f", 2.4);
    g.save(); g.beginPath(); g.roundRect(x + 10, y + 9, 84, h - 18, 12); g.clip(); g.fillStyle = "#1b2766"; g.fillRect(x, y, 110, h); g.translate(x + 52, y + 50 + Math.sin(UHR * 1.7) * 1.5); if (!ende) kopfMalen(g, 32, FELLE[0], { t: UHR, freut: froh, sorge: uff ? .5 : 0, blinzelt: UHR % 3.6 < .12, blick: zug ? [0, .9] : [.4, .3] }); g.restore(); g.fillStyle = "rgba(255,255,255,.05)"; for (let i = 0; i < 8; i++) g.fillRect(x + 10, y + 12 + i * 8, 84, 2);
    const l = b - 112; paare.forEach((p, i) => { const px = x + 104 + l * (i + .5) / n, py = y + h / 2; g.fillStyle = p.weg ? hsl(p.h, 95, 64) : "#232d66"; if (p.weg) { g.shadowColor = hsl(p.h, 95, 60); g.shadowBlur = 16; } g.beginPath(); g.arc(px, py, Math.min(13, l / n * .32), 0, 7); g.fill(); g.shadowBlur = 0; g.strokeStyle = "rgba(255,255,255,.35)"; g.lineWidth = 1.5; g.stroke(); });
  }
  const lw = starteLeinwand(cv, { groesse(w, h) { const neu = !B || (h !== H && !zug && !paare.some(p => p.weg)); W = w; H = h; if (neu) baue(); }, zeichne(dt) {
    UHR += dt; if (!B) return; if (fertigT && UHR - fertigT > 2.4 && !ende) ende = { t: UHR }; const m = M(); platine(m);
    for (const p of paare) { const i = paare.indexOf(p); if (p.weg) kabel(m, p.h, B.buchsen[2 * i], p.weg, B.buchsen[2 * i + 1], { strom: true }); }
    if (kurz && UHR - kurz.t < .6) { g.save(); g.globalAlpha = 1 - (UHR - kurz.t) / .6; kabel(m, 0, kurz.a, kurz.weg, kurz.b, { kurz: true }); g.restore(); }
    if (zug) kabel(m, 220, zug.von, zug.weg, null, { frei: zug.weg.length ? null : [clamp(zug.x, m.x0, m.x0 + m.q * L_SPALTEN), clamp(zug.y, m.y0, m.y0 + m.q * R)] });
    B.buchsen.forEach(b => buchse(m, b)); monitor(); if (sprich.text && !fertigT) { const b = Math.min(W - 28, 360), x = (W - b) / 2; sprechblase(g, sprich.text, x + 104, 72, b - 114, 58, clamp(sprich.seit / .2), x + 92, 110); }
    leiste(g, W, H, UHR, { katze: false, tipp: !fertigT, punkte: paare.map(p => p.weg ? wertung.rein(p.key) : "offen"), ende: !!ende });
    if (ende) ende.knopf = schlussBild(g, W, H, UHR, UHR - ende.t, { satz: "Der Strom fließt wieder!", k: wertung.sauber(), n, von: [(W - Math.min(W - 28, 360)) / 2 + 52, 110, 32] });
  } }); lw.los();
  return { stop() { lw.stop(); ab(); }, weiter: beenden,
    zustand: () => { const m = M(); return { spiel: "leitungen", n, R, C: L_SPALTEN, verbunden: paare.map(p => !!p.weg), ergebnis: wertung?.ergebnis() || [], sterne: wertung?.sauber() || 0, ende: !!ende, knopf: ende?.knopf, tipp: m.tipp, buchsen: B?.buchsen.map(b => ({ ...b, text: text(b), ort: mitte(m, b) })), wege: B?.loesung.map(w => w.map(p => punkt(m, p))) }; } };
}
