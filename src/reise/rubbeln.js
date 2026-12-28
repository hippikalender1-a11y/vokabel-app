// Spielstation „Vereiste Fenster“ (Freirubbeln): oben die Frage, drei vereiste Scheiben mit ähnlich aussehenden Antworten. Nur ein paar
// Kratzer im Eis zeigen Teile der Buchstaben – daraus die richtige Antwort erkennen und die Scheibe freirubbeln. Gewertet wird erst, wenn
// etwa zwei Drittel des Worts frei sind und der Finger die Scheibe loslässt: richtig = Licht an, die Katze schaut heraus; falsch = durchgestrichen, weiter mit den anderen. Lässt man
// vorher los, friert die Scheibe gleich wieder zu – freirubbeln geht also nur in einem Zug. Drei Runden: leicht, mittel, schwer.
// Schwierigkeit über die Lage der Kratzer: die obere Hälfte der Buchstaben verrät mehr als die untere. leicht = oben, mittel = Mitte, schwer =
// unten und schmaler. Immer zeigt ein steiler Kratzer eine Stelle, an der sich die richtige Antwort von jeder falschen unterscheidet.
// ★ = gleich an der richtigen Scheibe gerubbelt. Eine falsche Scheibe ist frei, die zweite zählt als falsch (673); Tipp nimmt eine falsche weg. Zählt im Lernstand wie eine leichte Frage.
import { FELLE, kopfMalen } from "./weltraumkatze.js";
import { blatt, KOPF_H, KOPF_Y, SCHRIFT, clamp, frageSchild, hoereZeiger, lerp, mische, rnd, starteLeinwand } from "./spielbau.js";
import { UNTEN, katzenPlatz, leiste, tippGetroffen } from "./paarbuehne.js";
import { hinweisWort, tippStufen } from "./tipp.js";
import { gueteVon, wertungOk } from "./paarspiel.js";
import { schlussBild } from "./schlussbild.js";

export const STUFEN = { leicht: { n: 4, von: -.5, bis: -.36, b: .27 }, mittel: { n: 3, von: -.38, bis: -.18, b: .21 }, schwer: { n: 3, von: -.13, bis: .0, b: .17 } };   // leicht: obere Hälfte der kleinen Buchstaben (n, r, e …), nicht darüber   // n Kratzer; Höhe über der Grundlinie und Breite in Schriftgrößen
export const FOLGE = ["leicht", "mittel", "schwer"], FREI = .66, PROBE = .14;   // so viel vom Wort muss frei sein; ab PROBE gilt eine Scheibe als angefangen
/** Stellen (Buchstaben-Nummern) im Wort, die es von jedem der anderen unterscheiden – möglichst wenige; gleich lange Anfänge zählen von vorn, sonst auch von hinten */
export function unterschiede(wort, andere) {
  const a = [...wort], l = []; for (const w of andere) { const b = [...w], v = a.map((c, i) => c !== b[i] && c !== b[b.length - a.length + i] ? i : -1).filter(i => i >= 0), vorn = a.map((c, i) => c !== b[i] ? i : -1).filter(i => i >= 0), k = v.length ? v : vorn.length ? vorn : [a.length - 1]; if (!k.some(i => l.includes(i))) l.push(k[Math.floor(k.length / 2)]); } return l;
}
/** Kratzer als Linien in Schriftgrößen: [{ x0, y0, x1, y1, b }], x ab Wortanfang, y ab Grundlinie. x = Buchstabengrenzen [0, …, Breite] */
export function kratzerFuer(x, stellen, stufe, zuf = Math.random) {
  const s = STUFEN[stufe], n = x.length - 1, l = stellen.map(i => { const m = (x[i] + x[i + 1]) / 2, d = (zuf() - .5) * .16; return { x0: m + .1 + d, y0: -.8, x1: m - .1 + d, y1: .1, b: s.b * .9 }; }), breite = x[n];
  for (let k = 0; k < s.n; k++) { const von = breite * (k + zuf() * .5) / s.n, lang = Math.min(breite / s.n * 1.05, .8 + zuf() * .7), y = s.von + zuf() * (s.bis - s.von), d = (zuf() - .5) * .16; l.push({ x0: von, y0: y - d, x1: Math.min(breite + .1, von + lang), y1: y + d, b: s.b * (.8 + zuf() * .4) }); }
  return l;
}

/**
 * inhalt: { fragen: [{ frage, w: [3 Antworten], ok }] } – je Runde eine, die Stufe steigt (FOLGE)
 * cb: { fertig({ sterne, fehler }) }
 */
export function starteRubbeln(cv, { fragen }, cb = {}) {
  const g = cv.getContext("2d"), RUNDEN = Math.min(fragen.length, FOLGE.length), felle = mische(FELLE), ergebnis = [], stand = Array(RUNDEN).fill("offen"), sterne = () => stand.filter(x => x === true).length;
  let W = 390, H = 800, UHR = 0, nr = 0, fehler = 0, satz = { t: "Erkennst du das richtige Wort?", ab: .5, bis: 5 }, S = null, ende = null, beendet = false, finger = null, splitter = []; const sag = (t, d = 2.4) => { satz = { t, ab: UHR, bis: UHR + d }; };
  const beenden = () => { if (beendet) return; beendet = true; cb.fertig?.({ sterne: sterne(), fehler, ergebnis }); };
  const dpr = () => Math.min(2, window.devicePixelRatio || 1);

  function masse() { const oben = KOPF_Y + KOPF_H + 20, frei = H - oben - UNTEN - 14, l = 18, h = Math.min((frei - 2 * l) / 3, W > 600 ? 210 : 172), b = Math.min(W - 44, 520), y0 = oben + (frei - 3 * h - 2 * l) / 2; return { b, h, x0: (W - b) / 2, y: i => y0 + i * (h + l) }; }
  function neueRunde() {
    const f = { ...fragen[nr], stufe: FOLGE[Math.min(nr, FOLGE.length - 1)] }, m = masse(); S = { f, scheiben: f.w.map((wort, i) => ({ wort, i, ok: i === f.ok, wahl: null, frei: null, auf: 0 })), geloest: null, patzer: 0, tipp: false, beginn: UHR };
    S.scheiben.forEach(s => vereise(s, m));
  }
  /** Schriftgröße und Buchstabengrenzen eines Worts auf der Scheibe */
  function schrift(wort, m) { let fs = Math.min(m.h * .36, 54); g.font = `800 ${fs}px ${SCHRIFT}`; const br = g.measureText(wort).width; if (br > m.b * .82) fs *= m.b * .82 / br; g.font = `800 ${fs}px ${SCHRIFT}`; const zs = [...wort], x = [0]; zs.forEach((_, i) => x.push(g.measureText(zs.slice(0, i + 1).join("")).width / fs)); return { fs, x, breite: x.at(-1) * fs }; }
  function vereise(s, m) {
    const t = schrift(s.wort, m), d = dpr(), c = blatt(), k = c.getContext("2d"); c.width = Math.round(m.b * d); c.height = Math.round(m.h * d); k.setTransform(d, 0, 0, d, 0, 0); Object.assign(s, { eis: c, b: m.b, h: m.h, ...t });
    // Eis: deckend, Eisblumen aus den Ecken, Körnung
    const v = k.createLinearGradient(0, 0, m.b, m.h); v.addColorStop(0, "#eef7ff"); v.addColorStop(.5, "#bcd9f2"); v.addColorStop(1, "#dcecfb"); k.fillStyle = v; k.fillRect(0, 0, m.b, m.h);
    for (let i = 0; i < 16; i++) { const x = Math.random() * m.b, y = Math.random() * m.h, r = 30 + Math.random() * 60, w = k.createRadialGradient(x, y, 0, x, y, r); w.addColorStop(0, i % 2 ? "rgba(255,255,255,.5)" : "rgba(130,175,218,.3)"); w.addColorStop(1, "rgba(255,255,255,0)"); k.fillStyle = w; k.fillRect(0, 0, m.b, m.h); }
    k.lineCap = "round"; const farn = (x, y, w, l, tiefe) => { if (l < 5 || !tiefe) return; const x1 = x + Math.cos(w) * l, y1 = y + Math.sin(w) * l; k.strokeStyle = `rgba(255,255,255,${.28 + tiefe * .14})`; k.lineWidth = .6 + tiefe * .4; k.beginPath(); k.moveTo(x, y); k.lineTo(x1, y1); k.stroke(); for (let q = .25; q < 1; q += .2) for (const z of [-1, 1]) farn(lerp(x, x1, q), lerp(y, y1, q), w + z * .85, l * .36 * (1.15 - q * .5), tiefe - 1); };
    for (const [x, y, w] of [[0, 0, .5], [m.b, 0, 2.6], [0, m.h, -.5], [m.b, m.h, -2.6], [m.b * .35, 0, 1.5], [m.b * .7, m.h, -1.7]]) for (let i = 0; i < 3; i++) farn(x, y, w + (Math.random() - .5) * 1.1, 50 + Math.random() * m.h * .55, 3);
    for (let i = 0; i < 260; i++) { k.fillStyle = `rgba(255,255,255,${Math.random() * .6})`; k.fillRect(Math.random() * m.b, Math.random() * m.h, 1.3, 1.3); }
    // Kratzer: je zwei, drei feine Spuren nebeneinander
    const andere = S.f.w.filter((_, i) => i !== s.i), x0 = (m.b - s.breite) / 2, y0 = m.h / 2 + s.fs * .33; s.kratzer = kratzerFuer(s.x, unterschiede(s.wort, andere), S.f.stufe); k.globalCompositeOperation = "destination-out"; k.strokeStyle = "#000";
    for (const q of s.kratzer) { const a = [x0 + q.x0 * s.fs, y0 + q.y0 * s.fs], e = [x0 + q.x1 * s.fs, y0 + q.y1 * s.fs], L = Math.hypot(e[0] - a[0], e[1] - a[1]) || 1, nx = -(e[1] - a[1]) / L, ny = (e[0] - a[0]) / L, br = q.b * s.fs; for (const [o, w, p] of [[0, .62, 0], [.36, .34, .1], [-.38, .3, .16]]) { k.lineWidth = br * w; k.beginPath(); for (let i = 0; i <= 8; i++) { const u = lerp(p, 1 - p, i / 8), r = (Math.random() - .5) * br * .14; const px = lerp(a[0], e[0], u) + nx * (o * br + r), py = lerp(a[1], e[1], u) + ny * (o * br + r); i ? k.lineTo(px, py) : k.moveTo(px, py); } k.stroke(); } }
    // Raster über dem Wort: wie viel ist schon frei? (Kratzer zählen nicht)
    s.box = { x: x0 - 6, y: y0 - s.fs * .82, b: s.breite + 12, h: s.fs * 1.08 }; s.zelle = 8; s.sp = Math.ceil(s.box.b / 8); s.ze = Math.ceil(s.box.h / 8); s.raster = new Uint8Array(s.sp * s.ze); s.vorlage = blatt(); s.vorlage.width = c.width; s.vorlage.height = c.height; s.vorlage.getContext("2d").drawImage(c, 0, 0); s.friert = null;
  }
  const anteil = s => s.raster.reduce((a, b) => a + b, 0) / s.raster.length;
  function rubble(s, x, y, x1, y1) {   // Strich auf der Scheibe, Koordinaten der Scheibe
    const r = Math.max(15, s.h * .12), k = s.eis.getContext("2d"); k.globalCompositeOperation = "destination-out"; k.lineCap = "round"; k.strokeStyle = "#000"; k.lineWidth = r * 1.7; k.beginPath(); k.moveTo(x, y); k.lineTo(x1 + .01, y1); k.stroke(); k.lineWidth = r * .5; for (const o of [-1, 1]) { k.beginPath(); k.moveTo(x + (Math.random() - .5) * 6, y + o * r * .85); k.lineTo(x1 + (Math.random() - .5) * 6, y1 + o * r * .85); k.stroke(); }
    const n = Math.max(1, Math.ceil(Math.hypot(x1 - x, y1 - y) / 6)); for (let i = 0; i <= n; i++) { const px = lerp(x, x1, i / n) - s.box.x, py = lerp(y, y1, i / n) - s.box.y; for (let a = Math.floor((px - r) / 8); a <= (px + r) / 8; a++) for (let b = Math.floor((py - r) / 8); b <= (py + r) / 8; b++) if (a >= 0 && b >= 0 && a < s.sp && b < s.ze && Math.hypot((a + .5) * 8 - px, (b + .5) * 8 - py) < r) s.raster[b * s.sp + a] = 1; }
    const m = masse(); if (Math.random() < .8) splitter.push({ x: m.x0 + x1, y: m.y(s.i) + y1, vx: (Math.random() - .5) * 90, vy: -30 - Math.random() * 60, g: 2 + Math.random() * 4, d: Math.random() * 6, t: UHR });
    const a = anteil(s); if (!s.ok && a >= PROBE) S.patzer = 1;   // an einer falschen gerubbelt: kein ★
  }
  function waehle(s) { s.wahl = s.frei = UHR; finger = null; if (!s.ok) { fehler++; s.fehler = true; sag("Das war ein anderes Wort."); } }
  /** Tipp: eine falsche Scheibe taut auf und fällt weg (zählt nicht als Fehler) */
  function tipp() { const f = mische(S.scheiben.filter(s => !s.ok && !s.wahl)); if (S.geloest || !f.length) return; S.tipp = true;
    druecke(nr, hinweisWort(S.f.w[S.f.ok], S.scheiben.filter(s => !s.wahl).map(s => s.wort)), sag, () => { sag("Dieses Wort ist es nicht."); if (finger) finger = null; f[0].wahl = f[0].frei = UHR; }); }
  const druecke = tippStufen(), fehlerJe = [];
  /** zu früh losgelassen: das Eis kommt zurück */
  function zufrieren(s) { s.friert = UHR; s.raster.fill(0); }
  function fertigFrieren(s) { const k = s.eis.getContext("2d"); k.save(); k.setTransform(1, 0, 0, 1, 0, 0); k.globalCompositeOperation = "copy"; k.drawImage(s.vorlage, 0, 0); k.restore(); s.friert = null; }
  const FERTIG = 2.4;
  function schritt(dt) {
    if (ende || !S) return; const r = S.scheiben.find(s => s.ok); for (const s of S.scheiben) s.auf += clamp((s.frei ? 1 : 0) - s.auf, -dt * 2.4, dt * 2.4);
    for (const s of S.scheiben) if (s.friert && UHR - s.friert > .6) fertigFrieren(s);
    if (r.frei && !S.geloest) { S.geloest = UHR; stand[nr] = !S.patzer && !S.tipp; fehlerJe.push(Math.max(S.patzer, S.scheiben.filter(s => s.fehler).length) + (S.tipp ? 1 : 0)); ergebnis.push({ key: S.f.key, ok: wertungOk(S.scheiben.filter(s => s.fehler).length, S.tipp) }); sag(`${S.f.frage} – ${r.wort}`, 2.2); }
    if (S.geloest && UHR - S.geloest > FERTIG) { nr++; if (nr >= RUNDEN) { nr = RUNDEN - 1; ende = { t: UHR }; } else neueRunde(); }
    splitter = splitter.filter(p => UHR - p.t < .9);
  }

  // ---------- Zeichnen ----------
  function wand() {
    const v = g.createLinearGradient(0, 0, 0, H); v.addColorStop(0, "#333c73"); v.addColorStop(.5, "#2a3263"); v.addColorStop(1, "#1b2148"); g.fillStyle = v; g.fillRect(0, 0, W, H); g.strokeStyle = "rgba(10,14,44,.45)"; g.lineWidth = 2; const m = masse();
    for (const i of [0, 1, 2]) { const y = m.y(i) - 9; g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); g.strokeStyle = "rgba(190,205,255,.1)"; g.lineWidth = 1; g.beginPath(); g.moveTo(0, y + 1.5); g.lineTo(W, y + 1.5); g.stroke(); g.strokeStyle = "rgba(10,14,44,.45)"; g.lineWidth = 2; for (const x of [9, W - 9]) for (const q of [.2, .5, .8]) { g.fillStyle = "rgba(170,185,240,.35)"; g.beginPath(); g.arc(x, m.y(i) + m.h * q, 2.6, 0, 7); g.fill(); } }
  }
  function scheibe(s, m) {
    const x = m.x0, y = m.y(s.i), r = 24, falsch = s.wahl && !s.ok, licht = s.ok ? s.auf : 0, wk = s.fehler && UHR - s.wahl < .45 ? Math.sin((UHR - s.wahl) * 46) * 5 * (1 - (UHR - s.wahl) / .45) : 0, matt = S.geloest && !s.ok ? clamp((UHR - S.geloest) / .4) : 0;
    g.save(); g.translate(x + wk, y); const ra = g.createLinearGradient(0, -8, 0, m.h + 8); ra.addColorStop(0, "#b3bfe8"); ra.addColorStop(.5, "#6f7bb2"); ra.addColorStop(1, "#434e86"); g.fillStyle = "rgba(0,0,0,.35)"; g.beginPath(); g.roundRect(-8, -5, m.b + 16, m.h + 18, r + 7); g.fill(); g.fillStyle = ra; g.beginPath(); g.roundRect(-8, -8, m.b + 16, m.h + 16, r + 7); g.fill();
    g.beginPath(); g.roundRect(0, 0, m.b, m.h, r); g.save(); g.clip();
    // Innenraum: dunkel, bei der richtigen geht das Licht an und die Katze kommt hoch
    const du = g.createLinearGradient(0, 0, 0, m.h); du.addColorStop(0, "#121a4a"); du.addColorStop(1, "#0a0f33"); g.fillStyle = du; g.fillRect(0, 0, m.b, m.h);
    if (licht > 0) { g.globalAlpha = licht; const wa = g.createRadialGradient(m.b * .5, m.h * .3, 0, m.b * .5, m.h * .5, m.b * .7); wa.addColorStop(0, "#fff0c2"); wa.addColorStop(1, "#f2a94e"); g.fillStyle = wa; g.fillRect(0, 0, m.b, m.h); g.globalAlpha = 1; }
    if (s.ok && s.auf > .3) { const u = clamp((UHR - s.frei - .25) / .5), e = 1 - (1 - u) ** 3, kr = m.h * .27; g.save(); g.translate(m.b - kr * 1.12, m.h + kr - e * kr * 1.72 + Math.sin(UHR * 3) * 2); kopfMalen(g, kr, felle[nr % felle.length], { freut: u >= 1 && UHR % 2.4 > .9, blick: [-.8, .2] }); g.restore(); }
    if (falsch) { g.fillStyle = s.fehler ? "rgba(255,80,105,.2)" : "rgba(150,165,225,.12)"; g.fillRect(0, 0, m.b, m.h); }
    g.font = `800 ${s.fs}px ${SCHRIFT}`; g.textAlign = "left"; g.textBaseline = "alphabetic"; const x0 = (m.b - s.breite) / 2, y0 = m.h / 2 + s.fs * .33, schieb = s.ok ? Math.min(s.auf * m.h * .22, x0 - 12) : 0; g.fillStyle = licht > .5 ? "#3a2404" : falsch ? (s.fehler ? "#ff9fb0" : "#8f9bd0") : "#ffd76a"; g.fillText(s.wort, x0 - schieb, y0); if (falsch && s.auf > .5) { g.strokeStyle = s.fehler ? "rgba(255,107,129,.9)" : "rgba(160,172,225,.8)"; g.lineWidth = 3; g.beginPath(); g.moveTo(x0, y0 - s.fs * .27); g.lineTo(x0 + s.breite * clamp((s.auf - .5) * 2), y0 - s.fs * .27); g.stroke(); }
    // Eis
    const ein = clamp((UHR - S.beginn - s.i * .08) / .35); g.globalAlpha = (1 - s.auf); if (ein < 1) { g.fillStyle = "#d8eafa"; g.fillRect(0, 0, m.b, m.h); } if (s.auf < 1) g.drawImage(s.eis, 0, 0, m.b, m.h); if (s.friert) { g.globalAlpha = clamp((UHR - s.friert) / .6); g.drawImage(s.vorlage, 0, 0, m.b, m.h); } g.globalAlpha = 1;
    if (matt) { g.fillStyle = `rgba(10,14,44,${.5 * matt})`; g.fillRect(0, 0, m.b, m.h); }
    const gl = g.createLinearGradient(0, 0, m.b * .5, m.h); gl.addColorStop(0, "rgba(255,255,255,.22)"); gl.addColorStop(.3, "rgba(255,255,255,0)"); g.fillStyle = gl; g.fillRect(0, 0, m.b, m.h); g.restore();
    g.strokeStyle = s.ok && s.wahl ? "#7dfbd0" : s.fehler ? "#ff6b81" : "rgba(235,242,255,.6)"; g.lineWidth = s.ok && s.wahl || s.fehler ? 3.4 : 1.6; if (s.ok && s.wahl) { g.shadowColor = "#7dfbd0"; g.shadowBlur = 12; } g.beginPath(); g.roundRect(0, 0, m.b, m.h, r); g.stroke(); g.shadowBlur = 0; g.restore();
  }
  function kopf() { frageSchild(g, W, S.f.frage, { f: ["#eef7ff", "#b4d2ee"], text: "#1b2a5c", zustand: S.geloest ? "gut" : "" }); }

  const scheibeBei = (x, y, m = masse()) => S?.scheiben.find(s => x > m.x0 && x < m.x0 + m.b && y > m.y(s.i) && y < m.y(s.i) + m.h);
  const ab = hoereZeiger(cv, {
    ab(x, y, e) { if (ende) { if (ende.knopf && Math.abs(y - ende.knopf) < 32) beenden(); return; } if (tippGetroffen(W, H, x, y)) { tipp(); return; } if (S.geloest) return; const s = scheibeBei(x, y), m = masse(); if (!s || s.wahl) return; if (s.friert) fertigFrieren(s); finger = { s, x: x - m.x0, y: y - m.y(s.i) }; try { cv.setPointerCapture(e.pointerId); } catch { /* egal */ } rubble(s, finger.x, finger.y, finger.x, finger.y); },
    bew(x, y) { if (!finger || finger.s.wahl) return; const m = masse(), nx = x - m.x0, ny = y - m.y(finger.s.i), s = finger.s; rubble(s, finger.x, finger.y, nx, ny); if (finger) { finger.x = nx; finger.y = ny; } },
    los() { const s = finger?.s; finger = null; if (!s || s.wahl) return; if (anteil(s) >= FREI) waehle(s); else zufrieren(s); },   // erst nach dem Loslassen – unter dem Finger wirkt es sonst zu früh
  });
  const lw = starteLeinwand(cv, { groesse(b, h) { const neu = S && (b !== W || h !== H); W = b; H = h; if (neu) S.scheiben.forEach(s => { if (!s.wahl) vereise(s, masse()); }); }, zeichne(dt) {
    if (!S) return; UHR += dt; schritt(dt); const m = masse(); wand(); S.scheiben.forEach(s => scheibe(s, m));
    for (const p of splitter) { const t = UHR - p.t; g.save(); g.globalAlpha = 1 - t / .9; g.translate(p.x + p.vx * t, p.y + p.vy * t + 260 * t * t); g.rotate(p.d + t * 6); g.fillStyle = "#eef7ff"; g.fillRect(-p.g / 2, -p.g / 2, p.g, p.g * .7); g.restore(); } if (!ende) kopf();
    leiste(g, W, H, UHR, { text: UHR > satz.ab && UHR < satz.bis ? satz.t : "", seit: UHR - satz.ab, froh: !!S.geloest, uff: S.scheiben.some(s => s.fehler && UHR - s.wahl < 1.1), tipp: !S.geloest && S.scheiben.some(s => !s.ok && !s.wahl), punkte: stand.map((x, i) => i === nr && x === "offen" ? "jetzt" : x), ende: !!ende });
    if (ende) ende.knopf = schlussBild(g, W, H, UHR, UHR - ende.t, { satz: "Endlich klare Sicht!", k: sterne(), n: RUNDEN, guete: gueteVon(fehlerJe), von: katzenPlatz(W, H) });
  } });
  if (RUNDEN) neueRunde(); else setTimeout(beenden, 0); lw.los();
  return {
    stop() { lw.stop(); ab(); }, weiter: beenden,
    // für Tests
    zustand: () => { const m = masse(); return { spiel: "rubbeln", nr, runden: RUNDEN, stufe: S?.f.stufe, sterne: sterne(), ergebnis, fehler, frage: S?.f.frage, geloest: !!S?.geloest, ende: !!ende, knopf: ende?.knopf, scheiben: S?.scheiben.map(s => ({ wort: s.wort, ok: s.ok, wahl: !!s.wahl, frei: !!s.frei, anteil: anteil(s), x: m.x0 + s.box.x, y: m.y(s.i) + s.box.y, b: s.box.b, h: s.box.h })) }; },
  };
}
