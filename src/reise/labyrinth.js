// 594 Spielstation Labyrinth (Asteroiden + Nebel): oben das Wort, drei Ausgänge mit Antworten; die Rakete fliegt per Wischen
// (überall auf dem Bildschirm) – ein Wisch = geradeaus bis zur nächsten Ecke, Abzweigung, Sackgasse oder zum Ausgang (603: nie von selbst um die Ecke).
// Richtiger Ausgang = türkis, nächste Runde (Labyrinth wächst). Falscher Ausgang = rot, Ausgang schließt, zurück zur letzten Abzweigung.
// Nebel: nur die Umgebung der Rakete ist klar, besuchte Felder bleiben schwach sichtbar. Bonussterne in Sackgassen.
// Erster falscher Ausgang ist frei, der zweite zählt als falsch (673); Tipp zeigt den Weg zum richtigen.
// Zählt im Lernstand wie eine leichte Frage. Läuft wie die Bühne unabhängig von React.

import { LEINWAENDE, TAKT, nachBild, vorBild, blatt, frageSchild, licht, textFeld } from "./spielbau.js";
import { UNTEN, katzenPlatz, leiste, tippGetroffen } from "./paarbuehne.js";
import { hinweisWort, tippStufen } from "./tipp.js";
import { gueteVon, wertungOk } from "./paarspiel.js";
import { schlussBild } from "./schlussbild.js";

const D = [[-1, 0, 1, 4], [0, 1, 2, 8], [1, 0, 4, 1], [0, -1, 8, 2]];   // dr, dc, eigenes Bit, Bit beim Nachbarn (N1 O2 S4 W8)
export const LAB_GROESSEN = [[7, 9], [8, 10], [9, 12], [10, 13], [11, 14]];
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const gleich = (a, b) => a[0] === b[0] && a[1] === b[1];

function bfsVoll(offen, C, R, s) {
  const dist = Array.from({ length: R }, () => Array(C).fill(-1)); dist[s[0]][s[1]] = 0; const q = [s];
  while (q.length) { const [r, c] = q.shift(); for (const [dr, dc, b] of D) if (offen[r][c] & b) { const r2 = r + dr, c2 = c + dc; if (dist[r2][c2] < 0) { dist[r2][c2] = dist[r][c] + 1; q.push([r2, c2]); } } }
  return dist;
}
function wegVon(offen, s, ziel) {
  const vor = new Map([[s.join(), null]]), q = [s];
  while (q.length) { const [r, c] = q.shift(); if (r === ziel[0] && c === ziel[1]) break;
    for (const [dr, dc, b] of D) if (offen[r][c] & b) { const n = [r + dr, c + dc]; if (!vor.has(n.join())) { vor.set(n.join(), [r, c]); q.push(n); } } }
  const w = []; let x = ziel; while (x) { w.unshift(x.join()); x = vor.get(x.join()); } return w;
}
/**
 * Labyrinth erzeugen: Wachsender Baum (meist neuestes, manchmal zufälliges Feld) = viele Abzweigungen und Sackgassen, dazu wenige Rundwege.
 * Gesucht: Wege zu den drei Ausgängen lang (≥ 1,6 × Höhe), ähnlich lang, gemeinsamer Stamm höchstens die Hälfte, keiner über einen anderen
 * Ausgang – unter diesen die mit den meisten Abzweigungen. zuf: Zufallsquelle (Tests).
 */
export function erzeugeLabyrinth(C, R, zuf = Math.random, versuche = 260) {
  const rnd = n => Math.floor(zuf() * n);
  let bestes = null;
  for (let v = 0; v < versuche; v++) {
    const offen = Array.from({ length: R }, () => Array(C).fill(0)), seen = Array.from({ length: R }, () => Array(C).fill(false));
    const start = [R - 1, Math.floor(C / 2)], st = [start]; seen[start[0]][start[1]] = true;
    while (st.length) {
      const idx = zuf() < .7 ? st.length - 1 : rnd(st.length), [r, c] = st[idx];
      const opt = D.filter(([dr, dc]) => { const r2 = r + dr, c2 = c + dc; return r2 >= 0 && r2 < R && c2 >= 0 && c2 < C && !seen[r2][c2]; });
      if (!opt.length) { st.splice(idx, 1); continue; }
      const [dr, dc, b, b2] = opt[rnd(opt.length)]; offen[r][c] |= b; offen[r + dr][c + dc] |= b2; seen[r + dr][c + dc] = true; st.push([r + dr, c + dc]);
    }
    for (let k = Math.round(C * R * .025); k > 0; k--) { const r = 1 + rnd(R - 2), c = rnd(C - 1); if (!(offen[r][c] & 2)) { offen[r][c] |= 2; offen[r][c + 1] |= 8; } }
    const ausg = [0, C % 2 ? (C - 1) / 2 : C / 2 - (v % 2), C - 1], dist = bfsVoll(offen, C, R, start), d = ausg.map(c => dist[0][c]);
    const wege = ausg.map(c => wegVon(offen, start, [0, c]));
    let gemein = 0; while (gemein < wege[0].length && wege[0][gemein] === wege[1][gemein] && wege[0][gemein] === wege[2][gemein]) gemein++;
    const grad = k => { const [r, c] = k.split(",").map(Number); return D.filter(([, , b]) => offen[r][c] & b).length; };
    const abzw = Math.min(...wege.map(w => w.filter(k => grad(k) >= 3).length));
    const fremd = wege.some((w, i) => ausg.some((c, j) => j !== i && w.includes(`0,${c}`)));
    const mn = Math.min(...d), guete = Math.max(...d) / mn;
    const ok = !fremd && mn >= R * 1.6 && guete <= 1.3 && gemein <= mn * .5;
    const punkte = (ok ? 1000 : 0) + abzw * 3 + mn / R - gemein / mn * 5 - (fremd ? 50 : 0);
    if (!bestes || punkte > bestes.punkte) bestes = { C, R, offen, start, ausg, punkte, mn, guete, gemein, abzw, ok };
  }
  return bestes;
}

/**
 * fragen: [{ frage, w: [3 Antworten], ok: Index der richtigen }]
 * cb: { fertig({ sterne, fehler }) }
 */
export function starteLabyrinth(cv, { fragen }, cb = {}) {
  const g = cv.getContext("2d");
  let W = 390, H = 780, UHR = 0, lauf = true, runde = 0, sterneGes = 0, fehlerGes = 0, M = null, ende = null;
  const RUNDEN = fragen.length, ergebnis = [], stand = fragen.map(() => "offen"), sterne = () => stand.filter(x => x === true).length;
  let satz = { t: "Wische zum richtigen Ausgang!", ab: .5, bis: 5 }, froh = -9; const sag = (t, d = 2.6) => { satz = { t, ab: UHR, bis: UHR + d }; };
  const HSTERNE = Array.from({ length: 140 }, () => ({ x: Math.random(), y: Math.random(), r: .4 + Math.random() ** 3 * 1.6, a: .25 + Math.random() * .55, ph: Math.random() * 6.3 }));
  const nebelCv = blatt();
  const mische = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  function neueRunde() {
    const [C, R] = LAB_GROESSEN[Math.min(runde + (RUNDEN === 1 ? 1 : 0), LAB_GROESSEN.length - 1)], f = fragen[runde];
    M = erzeugeLabyrinth(C, R);
    M.frage = f.frage; M.woerter = f.w; M.richtig = f.ok; M.zu = new Set();
    M.pos = [...M.start]; M.weg = [[...M.start]]; M.queue = []; M.wunsch = null; M.winkel = 0; M.blitz = null; M.fertig = false; M.besucht = new Set([M.start.join()]); M.stoss = null; M.tipp = null; M.geholfen = false;
    const sack = []; for (let r = 1; r < R; r++) for (let c = 0; c < C; c++) { const n = D.filter(([, , b]) => M.offen[r][c] & b).length; if (n === 1 && !gleich([r, c], M.start)) sack.push([r, c]); }
    M.sterne = mische(sack).slice(0, 3).map(([r, c]) => ({ r, c, weg: null }));
    M.teilchen = []; M.saat = Array.from({ length: 400 }, () => Math.random());
    layout(); M.fx = mitte(M.pos);
  }
  function layout() {
    if (!M) return;
    const oben = 62, frageH = 50, labelH = 46, unten = UNTEN + 4, frei = oben + frageH + 12;
    const verfuegbarH = H - frei - unten - labelH - 8, cell = Math.min((W - 24) / M.C, verfuegbarH / (M.R + 1.1));
    const mw = cell * M.C, mh = cell * M.R, block = labelH + cell * 1.1 + mh;
    const labelTop = frei + Math.max(0, (H - frei - unten - block) / 2), y0 = labelTop + labelH + cell * 1.1;
    M.L = { oben, frageH, labelTop, labelH, cell, x0: (W - mw) / 2, y0, mw, mh };
    if (M.fx) M.fx = mitte(M.pos);
  }
  const mitte = ([r, c]) => [M.L.x0 + (c + .5) * M.L.cell, M.L.y0 + (r + .5) * M.L.cell];
  function nachbarn([r, c]) {
    if (r === -1) return [[0, c]];
    const o = []; for (const [dr, dc, b] of D) if (M.offen[r][c] & b) o.push([r + dr, c + dc]);
    if (r === 0 && M.ausg.includes(c) && !M.zu.has(c)) o.push([-1, c]);
    return o;
  }
  function laufWeg(von, [dr, dc]) {
    const n = [von[0] + dr, von[1] + dc]; if (!nachbarn(von).some(q => gleich(q, n))) return null;
    const w = [n]; let vorher = von, p = n;
    while (p[0] !== -1 && w.length < 80) { const nb = nachbarn(p).filter(q => !gleich(q, vorher)); if (nb.length !== 1 || nb[0][0] !== p[0] + dr || nb[0][1] !== p[1] + dc) break; vorher = p; p = nb[0]; w.push(p); }
    return w;
  }
  function fliege(r) {
    if (!M || M.fertig || M.blitz?.sperre || ende) return;
    if (M.queue.length) {
      const z = M.queue[0], m = [z[0] - M.pos[0], z[1] - M.pos[1]];
      if (m[0] === -r[0] && m[1] === -r[1]) { M.queue = [[...M.pos]]; M.wunsch = null; return; }   // umkehren
      M.wunsch = r; return;   // gilt am Haltepunkt
    }
    const w = laufWeg(M.pos, r); if (w) M.queue = w; else M.stoss = { r, t: UHR };
  }
  function pfad(a, b) {   // nur für Tests: ganzer Weg
    const k = p => p.join(), vor = new Map([[k(a), null]]), q = [a];
    while (q.length) { const p = q.shift(); if (gleich(p, b)) { const w = []; let x = p; while (x) { w.unshift(x); x = vor.get(k(x)); } return w.slice(1); }
      for (const n of nachbarn(p)) if (!vor.has(k(n))) { vor.set(k(n), p); q.push(n); } }
    return null;
  }
  function funken([x, y], farbe, n) { for (let i = 0; i < n; i++) { const w = Math.random() * 6.283, v = 40 + Math.random() * 120; M.teilchen.push({ x, y, vx: Math.cos(w) * v, vy: Math.sin(w) * v, t: UHR, farbe }); } }
  function ankunft(p) {
    const k = p.join();
    if (!M.queue.length && M.wunsch) { const r = M.wunsch; M.wunsch = null; if (p[0] !== -1) { const w = laufWeg(p, r); if (w) M.queue = w; } }
    if (M.weg.length > 1 && M.weg[M.weg.length - 2].join() === k) M.weg.pop(); else if (M.weg[M.weg.length - 1].join() !== k) M.weg.push([...p]);
    M.besucht.add(k);
    for (const s of M.sterne) if (!s.weg && s.r === p[0] && s.c === p[1]) { s.weg = UHR; sterneGes++; funken(mitte(p), "#ffd76a", 16); }
    if (p[0] !== -1) return;
    const i = M.ausg.indexOf(p[1]); M.queue = []; M.wunsch = null;
    if (i === M.richtig) {
      ergebnis.push({ key: fragen[runde].key, ok: wertungOk(M.zu.size, M.geholfen) }); stand[runde] = !M.zu.size && !M.geholfen; fehlerJe.push(M.zu.size + (M.geholfen ? 1 : 0)); froh = UHR; sag(`${M.frage} – ${M.woerter[i]}`, 3);
      M.blitz = { ok: true, t: UHR, i, sperre: true }; M.fertig = true; funken(mitte(p), "#00e5d4", 26);
      setTimeout(() => { if (!lauf) return; runde++; if (runde >= RUNDEN) ende = { t: UHR }; else neueRunde(); }, 1300);
    } else {
      fehlerGes++; M.blitz = { ok: false, t: UHR, i, sperre: true }; M.zu.add(p[1]); sag(`„${M.woerter[i]}“ passt nicht.`);
      setTimeout(() => {
        if (!lauf) return; const zur = []; let n = M.weg.length - 2;
        while (n >= 0) { zur.push(M.weg[n]); if (n === 0 || nachbarn(M.weg[n]).length >= 3) break; n--; }
        M.queue = zur; M.blitz.sperre = false;
      }, 650);
    }
  }

  /** Tipp: der richtige Ausgang leuchtet, und der Weg dorthin ist kurz zu sehen */
  const druecke = tippStufen(), fehlerJe = [];
  function tipp() { if (!M || M.fertig || ende) return; M.geholfen = true; druecke(runde, hinweisWort(M.woerter[M.richtig], M.woerter.filter((_, i) => !M.zu.has(M.ausg[i]))), sag, () => { M.tipp = UHR; sag("Da entlang!", 3); }); }
  function weglicht() {
    const u = M.tipp == null ? 9 : UHR - M.tipp; if (u > 4) return; const w = pfad(M.pos, [-1, M.ausg[M.richtig]]) || [], a = clamp(u / .3) * clamp((4 - u) / .6);
    w.forEach((p, i) => { const [x, y] = mitte(p), n = clamp(u * 14 - i); if (n > 0) licht(g, x, y, M.L.cell * .42, "255,222,140", a * n * (.6 + .3 * Math.sin(UHR * 6 - i * .7))); });
    licht(g, W / 2 + (M.richtig - 1) * (lw() + 8), M.L.labelTop + M.L.labelH / 2, lw() * .8, "255,222,140", a * (.5 + .25 * Math.sin(UHR * 6)));
  }

  // Eingabe: ein Wisch = ein Abschnitt
  let wisch = null;
  const ab = e => {
    if (ende) { if (ende.knopf && Math.abs(e.clientY - cv.getBoundingClientRect().top - ende.knopf) < 32) beenden(); return; }
    { const r = cv.getBoundingClientRect(); if (tippGetroffen(W, H, e.clientX - r.left, e.clientY - r.top)) { tipp(); return; } }
    wisch = { x: e.clientX, y: e.clientY, fertig: false }; try { cv.setPointerCapture(e.pointerId); } catch { /* egal */ }
  };
  const bew = e => {
    if (!wisch || wisch.fertig) return; const dx = e.clientX - wisch.x, dy = e.clientY - wisch.y; if (Math.hypot(dx, dy) < 26) return;
    wisch.fertig = true; fliege(Math.abs(dx) > Math.abs(dy) ? [0, Math.sign(dx)] : [Math.sign(dy), 0]);
  };
  const los = () => { wisch = null; };
  cv.addEventListener("pointerdown", ab); cv.addEventListener("pointermove", bew); cv.addEventListener("pointerup", los); cv.addEventListener("pointercancel", los);
  let beendet = false;
  const beenden = () => { if (beendet) return; beendet = true; cb.fertig?.({ sterne: sterne(), fehler: fehlerGes, ergebnis }); };

  // ---------- Zeichnen ----------
  const rrect = (x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
  function hintergrund() {
    const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, "#0b0820"); bg.addColorStop(1, "#140c2a"); g.fillStyle = bg; g.fillRect(0, 0, W, H);
    const neb = g.createRadialGradient(W * .8, H * .25, 0, W * .8, H * .25, W * .9); neb.addColorStop(0, "rgba(124,107,255,.16)"); neb.addColorStop(1, "rgba(124,107,255,0)"); g.fillStyle = neb; g.fillRect(0, 0, W, H);
    for (const s of HSTERNE) { g.globalAlpha = s.a * (.7 + .3 * Math.sin(UHR * 1.7 + s.ph)); g.fillStyle = "#fff"; g.beginPath(); g.arc(s.x * W, s.y * H, s.r, 0, 7); g.fill(); }
    g.globalAlpha = 1;
  }
  const kopf = () => frageSchild(g, W, M.frage, { f: ["#5a4c9c", "#2e2560"], zustand: M.fertig ? "gut" : M.blitz && !M.blitz.ok && UHR - M.blitz.t < .7 ? "falsch" : "" });
  const lw = () => Math.min((W - 28) / 3, 140);
  function ausgaenge() {
    const { x0, y0, cell, labelTop, labelH } = M.L, b0 = lw();
    M.ausg.forEach((c, i) => {
      const ex = x0 + (c + .5) * cell, lx = W / 2 + (i - 1) * (b0 + 8);
      const zu = M.zu.has(c), b = M.blitz && M.blitz.i === i ? M.blitz : null, ok = b?.ok, puls = b ? clamp(1 - (UHR - b.t) / 1.2) : 0;
      const farbe = ok ? "0,229,212" : zu ? "255,107,129" : null;
      g.strokeStyle = farbe ? `rgba(${farbe},.7)` : "rgba(169,155,255,.45)"; g.lineWidth = 2; g.setLineDash([3, 4]);
      g.beginPath(); g.moveTo(lx, labelTop + labelH); g.lineTo(ex, y0 - cell * .55); g.stroke(); g.setLineDash([]);
      if (farbe && puls > 0) { const gr = g.createRadialGradient(lx, labelTop + labelH / 2, 0, lx, labelTop + labelH / 2, b0 * .9); gr.addColorStop(0, `rgba(${farbe},${.55 * puls})`); gr.addColorStop(1, `rgba(${farbe},0)`); g.fillStyle = gr; g.fillRect(lx - b0, labelTop - b0 / 2, b0 * 2, b0 * 1.6); }
      g.globalAlpha = zu && !b ? .55 : 1;
      g.fillStyle = farbe ? `rgba(${farbe},.3)` : "rgba(19,40,74,.97)"; g.strokeStyle = farbe ? `rgb(${farbe})` : "#7c6bff"; g.lineWidth = 2;
      rrect(lx - b0 / 2, labelTop, b0, labelH, 14); g.fill(); g.stroke();
      g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle"; const tw = textFeld(g, M.woerter[i], lx, labelTop + labelH / 2 + 1, b0 - 12, labelH - 6, 16);
      if (zu) { g.strokeStyle = "rgba(255,107,129,.9)"; g.lineWidth = 2; g.beginPath(); g.moveTo(lx - tw / 2, labelTop + labelH / 2 + 1); g.lineTo(lx + tw / 2, labelTop + labelH / 2 + 1); g.stroke(); }
      g.globalAlpha = 1; g.textBaseline = "alphabetic";
    });
  }
  function waende() {
    const { x0, y0, cell } = M.L, w = [];
    for (let r = 0; r < M.R; r++) for (let c = 0; c < M.C; c++) {
      const o = M.offen[r][c], x = x0 + c * cell, y = y0 + r * cell;
      if (!(o & 1) && !(r === 0 && M.ausg.includes(c))) w.push([x, y, x + cell, y]);
      if (!(o & 8)) w.push([x, y, x, y + cell]);
      if (r === M.R - 1) w.push([x, y + cell, x + cell, y + cell]);
      if (c === M.C - 1) w.push([x + cell, y, x + cell, y + cell]);
    }
    return w;
  }
  function spur() {
    if (M.weg.length < 2) return; g.strokeStyle = "rgba(255,215,106,.28)"; g.lineWidth = M.L.cell * .18; g.lineCap = g.lineJoin = "round";
    g.beginPath(); M.weg.forEach((p, i) => { const [x, y] = mitte(p); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.lineTo(M.fx[0], M.fx[1]); g.stroke();
  }
  function felsen() {
    const { x0, y0, cell, mw, mh } = M.L;
    g.fillStyle = "rgba(40,30,70,.35)"; g.fillRect(x0, y0, mw, mh);
    spur();
    const ws = waende(), dick = cell * .3; g.lineCap = "round";
    const strich = (dx, dy, farbe, breite) => { g.beginPath(); for (const [a, b, c2, d] of ws) { g.moveTo(a + dx, b + dy); g.lineTo(c2 + dx, d + dy); } g.strokeStyle = farbe; g.lineWidth = breite; g.stroke(); };
    strich(2, 3, "rgba(0,0,0,.45)", dick); strich(0, 0, "#4a3f6e", dick); strich(0, -dick * .18, "#5d5288", dick * .55); strich(0, -dick * .36, "rgba(190,180,255,.35)", Math.max(1, dick * .12));   // Schatten, Gestein, heller Rand oben
    let k = 0; for (const [a, b, c2, d] of ws) { const s = M.saat[k++ % 400], s2 = M.saat[(k * 7) % 400]; if (s > .55) continue;   // Krater
      g.fillStyle = "rgba(25,18,45,.7)"; g.beginPath(); g.arc(a + (c2 - a) * s2 + dick * .08, b + (d - b) * s2 + dick * .06, dick * (.1 + s * .12), 0, 7); g.fill(); }
    for (const c of M.zu) { const x = x0 + c * cell; g.strokeStyle = "#ff6b81"; g.lineWidth = dick * .6; g.shadowColor = "#ff6b81"; g.shadowBlur = 8; g.beginPath(); g.moveTo(x + cell * .12, y0); g.lineTo(x + cell * .88, y0); g.stroke(); g.shadowBlur = 0; }
  }
  function bonus() {
    const { cell } = M.L;
    for (const s of M.sterne) {
      const [x, y] = mitte([s.r, s.c]); let sk = 1, a = 1;
      if (s.weg != null) { const u = (UHR - s.weg) / .5; if (u > 1) continue; sk = 1 + u * 1.2; a = 1 - u; }
      const rr = cell * .2 * sk * (1 + .08 * Math.sin(UHR * 4 + s.c));
      g.globalAlpha = a; const gl = g.createRadialGradient(x, y, 0, x, y, rr * 2.4); gl.addColorStop(0, "rgba(255,215,106,.45)"); gl.addColorStop(1, "rgba(255,215,106,0)"); g.fillStyle = gl; g.beginPath(); g.arc(x, y, rr * 2.4, 0, 7); g.fill();
      g.fillStyle = "#ffd76a"; g.beginPath(); for (let k = 0; k < 10; k++) { const w = -Math.PI / 2 + k * Math.PI / 5, rk = k % 2 ? rr * .45 : rr; g.lineTo(x + Math.cos(w) * rk, y + Math.sin(w) * rk); } g.closePath(); g.fill(); g.globalAlpha = 1;
    }
  }
  function nebel() {
    const { x0, y0, cell, mw, mh } = M.L, dpr = Math.min(2, window.devicePixelRatio || 1), n = nebelCv;
    if (n.width !== Math.round(W * dpr) || n.height !== Math.round(H * dpr)) { n.width = Math.round(W * dpr); n.height = Math.round(H * dpr); }
    const k = n.getContext("2d"); k.setTransform(dpr, 0, 0, dpr, 0, 0); k.globalCompositeOperation = "source-over"; k.clearRect(0, 0, W, H);
    k.fillStyle = "#120c26"; k.fillRect(x0 - cell * .4, y0 - cell * .4, mw + cell * .8, mh + cell * .8);
    k.globalCompositeOperation = "destination-out";
    for (const key of M.besucht) { const [x, y] = mitte(key.split(",").map(Number)), gr = k.createRadialGradient(x, y, 0, x, y, cell * .95); gr.addColorStop(0, "rgba(0,0,0,.55)"); gr.addColorStop(1, "rgba(0,0,0,0)"); k.fillStyle = gr; k.fillRect(x - cell, y - cell, cell * 2, cell * 2); }
    const [fx, fy] = M.fx, rs = cell * 3.8, gr = k.createRadialGradient(fx, fy, cell * 1.6, fx, fy, rs); gr.addColorStop(0, "rgba(0,0,0,1)"); gr.addColorStop(1, "rgba(0,0,0,0)"); k.fillStyle = gr; k.fillRect(fx - rs, fy - rs, rs * 2, rs * 2);
    g.drawImage(n, 0, 0, W, H);
  }
  function rakete(x, y, s, ang, schub) {
    g.save(); g.translate(x, y); g.rotate(ang);
    if (schub) { const f = g.createLinearGradient(0, s * .3, 0, s * .95); f.addColorStop(0, "rgba(255,225,130,.95)"); f.addColorStop(1, "rgba(255,90,60,0)"); g.fillStyle = f;
      g.beginPath(); g.moveTo(-s * .13, s * .3); g.quadraticCurveTo(0, s * (.85 + .15 * Math.sin(UHR * 45)), s * .13, s * .3); g.fill(); }
    g.fillStyle = "#7c6bff"; for (const m of [-1, 1]) { g.beginPath(); g.moveTo(m * s * .14, -s * .02); g.lineTo(m * s * .34, s * .34); g.lineTo(m * s * .1, s * .28); g.closePath(); g.fill(); }
    const kb = g.createLinearGradient(-s * .2, 0, s * .2, 0); kb.addColorStop(0, "#c9d0f5"); kb.addColorStop(.45, "#ffffff"); kb.addColorStop(1, "#aab2e0"); g.fillStyle = kb;
    g.beginPath(); g.moveTo(0, -s * .52); g.bezierCurveTo(s * .25, -s * .3, s * .2, s * .2, s * .13, s * .32); g.lineTo(-s * .13, s * .32); g.bezierCurveTo(-s * .2, s * .2, -s * .25, -s * .3, 0, -s * .52); g.fill();
    g.fillStyle = "#0b1a44"; g.beginPath(); g.arc(0, -s * .08, s * .11, 0, 7); g.fill(); g.fillStyle = "#00e5d4"; g.beginPath(); g.arc(0, -s * .08, s * .075, 0, 7); g.fill();
    g.fillStyle = "rgba(255,255,255,.8)"; g.beginPath(); g.arc(-s * .025, -s * .11, s * .025, 0, 7); g.fill();
    g.restore();
  }
  function figur(dt) {
    const { cell } = M.L; let bewegt = false;
    if (M.queue.length) {
      const ziel = mitte(M.queue[0]), dx = ziel[0] - M.fx[0], dy = ziel[1] - M.fx[1], d = Math.hypot(dx, dy), v = cell * 11 * dt;
      if (d > .5) { const wz = Math.atan2(dx, -dy); let dw = wz - M.winkel; while (dw > Math.PI) dw -= 2 * Math.PI; while (dw < -Math.PI) dw += 2 * Math.PI; M.winkel += dw * clamp(dt * 18); bewegt = true; }
      if (d <= v) { M.fx = ziel; M.pos = M.queue.shift(); ankunft(M.pos); } else M.fx = [M.fx[0] + dx / d * v, M.fx[1] + dy / d * v];
    }
    const s = cell * .62;
    const hal = g.createRadialGradient(M.fx[0], M.fx[1], 0, M.fx[0], M.fx[1], s); hal.addColorStop(0, "rgba(0,229,212,.22)"); hal.addColorStop(1, "rgba(0,229,212,0)"); g.fillStyle = hal; g.beginPath(); g.arc(M.fx[0], M.fx[1], s, 0, 7); g.fill();
    let ox = 0, oy = 0; if (M.stoss) { const u = (UHR - M.stoss.t) / .25; if (u < 1) { const a = Math.sin(u * Math.PI) * cell * .14; ox = M.stoss.r[1] * a; oy = M.stoss.r[0] * a; } else M.stoss = null; }
    rakete(M.fx[0] + ox, M.fx[1] + oy, s, M.winkel, bewegt);
  }
  function teilchen() {
    M.teilchen = M.teilchen.filter(t => UHR - t.t < .8);
    for (const t of M.teilchen) { const u = UHR - t.t; g.globalAlpha = 1 - u / .8; g.fillStyle = t.farbe; g.beginPath(); g.arc(t.x + t.vx * u, t.y + t.vy * u + 60 * u * u, 2.4 * (1 - u / .8) + .6, 0, 7); g.fill(); }
    g.globalAlpha = 1;
  }
  function rahmenBlitz() {
    const b = M.blitz; if (!b) return; const u = UHR - b.t, a = (b.ok ? .45 : .6) * clamp(1 - u / (b.ok ? .7 : .8)); if (a <= 0) return;
    const farbe = b.ok ? "0,229,212" : "255,90,110", gr = g.createRadialGradient(W / 2, H / 2, H * .3, W / 2, H / 2, H * .65);
    gr.addColorStop(0, `rgba(${farbe},0)`); gr.addColorStop(1, `rgba(${farbe},${a})`); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  }
  function unten() {
    leiste(g, W, H, UHR, { text: UHR > satz.ab && UHR < satz.bis ? satz.t : "", seit: UHR - satz.ab, froh: UHR - froh < 1.4, uff: M.blitz && !M.blitz.ok && UHR - M.blitz.t < 1.3, tipp: !M.fertig, punkte: stand.map((x, i) => i === runde && x === "offen" ? "jetzt" : x), ende: !!ende });
    if (ende) ende.knopf = schlussBild(g, W, H, UHR, UHR - ende.t, { satz: sterneGes > 1 ? `Raus! Und ${sterneGes} Sterne eingesammelt!` : "Raus aus dem Labyrinth!", k: sterne(), n: RUNDEN, guete: gueteVon(fehlerJe), von: katzenPlatz(W, H) });
  }

  const groesse = () => { const r = cv.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1); W = r.width || 390; H = r.height || 780;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); g.setTransform(dpr, 0, 0, dpr, 0, 0); layout(); };
  groesse(); addEventListener("resize", groesse); cv.addEventListener("contextrestored", groesse);
  if (RUNDEN) neueRunde();
  let alt = performance.now(); LEINWAENDE.add(g);
  function bild(jetzt) {
    if (!lauf) return;
    const dt = Math.min(.05, (jetzt - alt) / 1000); alt = jetzt; UHR += dt;
    vorBild(g); hintergrund();
    if (M) { if (!ende) kopf(); ausgaenge(); felsen(); bonus(); nebel(); weglicht(); figur(dt); teilchen(); rahmenBlitz(); unten(); }
    nachBild(g); requestAnimationFrame(bild);
  }
  requestAnimationFrame(bild);
  if (!RUNDEN) setTimeout(beenden, 0);

  return {
    stop() { lauf = false; if (TAKT.friert?.g === g) TAKT.friert = null; removeEventListener("resize", groesse); cv.removeEventListener("contextrestored", groesse); cv.removeEventListener("pointerdown", ab); cv.removeEventListener("pointermove", bew); cv.removeEventListener("pointerup", los); cv.removeEventListener("pointercancel", los); },
    // für Tests
    zustand: () => ({ runde, runden: RUNDEN, pos: M?.pos, fahrt: M?.queue.length || 0, zu: M ? [...M.zu] : [], ende: !!ende, knopf: ende?.knopf, sterne: sterne(), gesammelt: sterneGes, ergebnis, fehler: fehlerGes, C: M?.C, R: M?.R, richtig: M?.richtig }),
    grad: p => nachbarn(p).length, offen: () => nachbarn(M.pos).map(q => [q[1] - M.pos[1], q[0] - M.pos[0]]),
    gehe(i) { if (!M) return; const w = pfad(M.queue.length ? M.queue[M.queue.length - 1] : M.pos, [-1, M.ausg[i]]); if (w) M.queue.push(...w); },
    weiter: beenden,
  };
}
