// Spielstation „Flagge hissen“ (Wörter legen): neun Buchstaben, daraus ein beliebiges Wort der Sprache legen. Je länger das Wort, desto
// höher zieht die Weltraumkatze die Flagge. Verbrauchte Buchstaben werden so ersetzt, dass wieder ein Wort aus den eigenen Vokabeln möglich ist.
// Buchstaben ohne Akzent (é = e); beim Hissen erscheint das Wort richtig geschrieben und mit Bedeutung. Unbekanntes ist kein Fehler.
// Drei Wörter, jedes wird ein Streifen der Flagge in eigener Farbe (je Spiel andere); die Buchstaben wehen mit dem Stoff mit. Zählt nicht im Lernstand.
import { FELLE, katzeMalen } from "./katze.js";
import { KOPF_H, KOPF_Y, SCHRIFT, clamp, endeBild, hoereZeiger, lerp, machSterne, mische, punkte, rnd, schild, starteLeinwand, sterneMalen, textFeld } from "./spielbau.js";

export const VORRAT = 9, RUNDEN = 3, HOCH = 16;   // Buchstaben auf der Hand, Wörter je Spiel, „Höhe“ bis zur Spitze (je Wort Länge − 1)
/** Grundbuchstaben: klein, ohne Akzente; ß = ss, œ = oe */
export const grund = w => String(w).toLowerCase().replace(/ß/g, "ss").replace(/œ/g, "oe").replace(/æ/g, "ae").normalize("NFD").replace(/\p{M}/gu, "");
export const hoehe = w => Math.max(1, [...grund(w)].length - 1);
const fehltVon = (wort, hand) => { const h = [...hand], f = []; for (const c of wort) { const i = h.indexOf(c); if (i < 0) f.push(c); else h.splice(i, 1); } return f; };
export const legbar = (wort, hand) => !fehltVon(grund(wort), hand).length;
const VOKALE = "aeiouy";
/**
 * Hand auffüllen: rest (Grundbuchstaben) auf n ergänzen, sodass ein Wort aus vokabeln [{ wort, bedarf }] legbar ist – lieber ein langes, lieber eines
 * mit Bedarf, keines aus gelegt (Set). Passt keins mit mindestens 4 Buchstaben, werden einzelne Reste getauscht. Ergebnis { hand, ziel }
 */
export function fuelleHand(rest, vokabeln, gelegt = new Set(), n = VORRAT, zuf = Math.random) {
  const hand = [...rest], liste = vokabeln.map(v => ({ v, g: grund(v.wort) })).filter(x => x.g.length >= 3 && x.g.length <= n && !gelegt.has(x.g)); let ziel = null;
  for (;;) {
    let best = -1; ziel = null; for (const x of liste) { if (fehltVon(x.g, hand).length > n - hand.length) continue; const p = Math.min(x.g.length, 7) + (x.v.not ? 2.5 : x.v.bedarf ? 1.5 : 0) + zuf() * 3; if (p > best) { best = p; ziel = x; } }
    if ((ziel && ziel.g.length >= 4) || !hand.length) break; hand.splice(Math.floor(zuf() * hand.length), 1);
  }
  if (ziel) hand.push(...fehltVon(ziel.g, hand));
  const quelle = liste.length ? liste : [{ g: "aeinrst" }];
  for (let k = 0; hand.length < n; k++) {   // Rest: Buchstaben so häufig wie in den Wörtern, gute Mischung aus Selbst- und Mitlauten, höchstens zweimal derselbe
    const w = quelle[Math.floor(zuf() * quelle.length)].g, c = w[Math.floor(zuf() * w.length)], vok = hand.filter(x => VOKALE.includes(x)).length / n; if (!/[a-z]/.test(c)) continue;
    if (k < 200 && (hand.filter(x => x === c).length >= 2 || (VOKALE.includes(c) ? vok >= .44 : vok < .3))) continue; hand.push(c);
  }
  return { hand, ziel: ziel?.v || null };
}
/** Nachschlagen: Grundform -> [{ wort, art, frage }]; eigene Vokabeln vor der mitgelieferten Liste */
export function baueWoerterbuch(vokabeln, erlaubt = []) { const m = new Map(); for (const v of [...vokabeln, ...erlaubt.map(e => typeof e === "string" ? { wort: e } : e)]) { const g = grund(v.wort); if (!/^[a-z]{2,}$/.test(g)) continue; if (!m.has(g)) m.set(g, []); m.get(g).push(v); } return m; }

/**
 * Alle Wörter einer Sprache aus dem, was in der App steht – damit möglichst jede richtige Lösung gilt.
 * vokabeln: [{ wort, art, frage }] · formen: [{ text, frage }] (Spalte Formen: „went, gone“) · saetze: [Text] (Beispielsätze)
 * Formen behalten die Bedeutung ihrer Vokabel; aus Sätzen zählt ein Wort nur, wenn es auch kleingeschrieben vorkommt (sonst wäre jeder Name eines;
 * im Deutschen gilt das nicht). Ergebnis: [{ wort, frage? }], Vokabeln selbst nicht noch einmal
 */
export function sammleWoerter({ vokabeln = [], formen = [], saetze = [], sprache = "en" }) {
  const da = new Set(vokabeln.map(v => grund(v.wort))), l = [], nimm = (wort, frage) => { const g = grund(wort); if (!/^[a-z]{2,}$/.test(g) || g.length > VORRAT || da.has(g)) return; da.add(g); l.push(frage ? { wort, frage } : { wort }); };
  const zerlege = t => String(t || "").replace(/\*/g, "").replace(/’/g, "'").match(/[\p{L}']+/gu)?.flatMap(w => sprache === "fr" || sprache === "it" ? w.split("'") : /'/.test(w) ? [] : [w]).filter(Boolean) || [];
  for (const f of formen) for (const w of zerlege(String(f.text || "").replace(/\(.*?\)/g, " "))) nimm(w, f.frage);
  const klein = new Set(); if (sprache === "de") for (const s of saetze) zerlege(s).forEach(w => klein.add(w)); else for (const s of saetze) for (const w of zerlege(s)) if (w === w.toLowerCase()) klein.add(w);
  for (const w of klein) nimm(w); return l;
}

const FARBEN = [["#ff8fb8", "#e0578c"], ["#ffd76a", "#f0a63a"], ["#a99bff", "#6f5fe6"], ["#5fe6d6", "#17a99c"], ["#7cc0ff", "#3b7fd6"], ["#ffab7a", "#e8703c"], ["#f4f1ff", "#c3bdea"]];   // je Spiel drei verschiedene

/**
 * inhalt (flaggeWoerter.js): { vokabeln: [{ wort, art, frage, bedarf: vom Tag, not: heute falsch }], erlaubt: [Wort oder { wort, art, frage }] }
 * cb: { fertig({ sterne, fehler, hoehe: 0..1, woerter }) }
 */
export function starteWortlegen(cv, { vokabeln, erlaubt = [] }, cb = {}) {
  const g = cv.getContext("2d"), HSTERNE = machSterne(150), buch = baueWoerterbuch(vokabeln, erlaubt), fell = FELLE[rnd(FELLE.length)], gelegt = [], schon = new Set(), farben = mische(FARBEN).slice(0, RUNDEN);
  let W = 390, H = 800, UHR = 0, hand = [], ziel = null, reihe = [], hoch = 0, zielHoch = 0, meldung = null, ruck = -9, hisst = null, ende = null, beendet = false, tipp = 0, funken = [];
  const beenden = () => { if (beendet) return; beendet = true; cb.fertig?.({ sterne: 0, fehler: 0, hoehe: zielHoch, woerter: gelegt.map(w => w.wort) }); };
  const voll = w => (w.art ? (/['’]$/.test(w.art) ? w.art : w.art + "\u00a0") : "") + w.wort;
  function auffuellen(rest) { const f = fuelleHand(rest.map(s => s.z), vokabeln, schon), neu = [...f.hand]; const behalten = rest.filter(s => { const i = neu.indexOf(s.z); if (i < 0) return false; neu.splice(i, 1); return true; });
    ziel = f.ziel; tipp = 0; hand = [...behalten, ...mische(neu).map((z, i) => ({ z, neu: UHR + i * .06 }))]; hand.forEach((s, i) => { s.platz = i; }); }
  auffuellen([]);

  // ---------- Maße ----------
  function masse() {
    const breit = W > 600, k = Math.min(breit ? 72 : 58, (W - 40) / 5 - 7), knopfY = H - 38, hy = knopfY - 34 - 2 * (k + 8), q = Math.min(breit ? 58 : 44, (W - 24) / VORRAT - 4), ry = hy - q / 2 - 18;
    return { k, hy, knopfY, q, ry, oben: KOPF_Y + KOPF_H + 18, boden: ry - q / 2 - 40 };
  }
  const handPlatz = (i, m) => { const oben = i < 5, n = oben ? 5 : VORRAT - 5, j = oben ? i : i - 5; return [W / 2 + (j - (n - 1) / 2) * (m.k + 8), m.hy + (oben ? 0 : m.k + 8) + m.k / 2]; };
  const reihePlatz = (i, n, m) => [W / 2 + (i - (n - 1) / 2) * (m.q + 4), m.ry];
  const knoepfe = m => { const b = Math.min((W - 40) / 3, 130); return [["tipp", "Tipp"], ["misch", "Mischen"], ["hiss", "Hissen"]].map(([n, t], i) => ({ n, t, x: W / 2 + (i - 1) * (b + 8), y: m.knopfY, b, h: 40 })); };

  // ---------- Spiel ----------
  function legeAb(s) { if (reihe.includes(s)) reihe.splice(reihe.indexOf(s), 1); else reihe.push(s); }
  function hissen() {
    const g0 = reihe.map(s => s.z).join(""); if (g0.length < 2 || hisst) return; const treffer = buch.get(g0);
    if (!treffer || schon.has(g0)) { ruck = UHR; meldung = { t: UHR, text: schon.has(g0) ? "Schon gelegt" : "Das kenne ich nicht" }; return; }
    const w = treffer.find(x => x.frage) || treffer[0]; schon.add(g0); gelegt.push({ ...w, l: g0.length, t: UHR + .7 }); zielHoch = clamp(zielHoch + hoehe(w.wort) / HOCH); hisst = { t: UHR, w, steine: reihe.map((s, i) => ({ z: s.z, i, n: reihe.length })) }; meldung = null;
    const weg = new Set(reihe); hand = hand.filter(s => !weg.has(s)); reihe = [];
  }
  function hilfe() {   // 1. der erste Buchstabe eines möglichen Worts leuchtet, 2. Bedeutung und Länge, 3. und weiter: seine Buchstaben werden gelegt
    if (!ziel || hisst) return; tipp++; if (tipp <= 2) return; const g0 = grund(ziel.wort), n = Math.min(tipp - 1, g0.length); reihe = []; for (const c of [...g0].slice(0, n)) { const s = hand.find(s => s.z === c && !reihe.includes(s)); if (s) reihe.push(s); }
  }
  const HISS = 2.7;
  function schritt(dt) {
    const m = masse(); for (const s of hand) { const i = reihe.indexOf(s), [x, y] = i >= 0 ? reihePlatz(i, reihe.length, m) : handPlatz(s.platz, m), gr = i >= 0 ? m.q : m.k; if (s.x == null) { s.x = x; s.y = y + 60; s.g = gr; } const v = clamp(dt * 16); s.x += (x - s.x) * v; s.y += (y - s.y) * v; s.g += (gr - s.g) * v; }
    if (!hisst || UHR - hisst.t > .8) hoch += clamp(zielHoch - hoch, -dt * .22, dt * .22);
    if (hisst && UHR - hisst.t > HISS) { hisst = null; if (gelegt.length >= RUNDEN) ende = { t: UHR }; else auffuellen(hand); }
    if (zielHoch >= 1 && hoch > .995 && UHR % .35 < dt) { const x = W * (.2 + Math.random() * .7), y = m.oben + Math.random() * (m.boden - m.oben) * .5, f = ["#ffd76a", "#ff8fb8", "#7dfbd0", "#a99bff"][rnd(4)]; for (let k = 0; k < 18; k++) { const w = k / 18 * 6.28, v = 50 + Math.random() * 40; funken.push({ x, y, vx: Math.cos(w) * v, vy: Math.sin(w) * v, t: UHR, f }); } }
    funken = funken.filter(f => UHR - f.t < 1);
  }

  // ---------- Zeichnen ----------
  function planet(m) {
    const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, "#070a28"); bg.addColorStop(.55, "#1a1850"); bg.addColorStop(1, "#0d0f36"); g.fillStyle = bg; g.fillRect(0, 0, W, H); sterneMalen(g, W, H * .75, HSTERNE, UHR);
    const rx = W * .17, ry = m.oben + 46, r = Math.min(W, 500) * .065, pl = g.createRadialGradient(rx - r * .4, ry - r * .4, r * .1, rx, ry, r); pl.addColorStop(0, "#ffcfa0"); pl.addColorStop(1, "#a8527a"); g.strokeStyle = "rgba(255,215,170,.55)"; g.lineWidth = 3; g.beginPath(); g.ellipse(rx, ry, r * 1.8, r * .45, -.35, Math.PI, 2 * Math.PI); g.stroke(); g.fillStyle = pl; g.beginPath(); g.arc(rx, ry, r, 0, 7); g.fill(); g.beginPath(); g.ellipse(rx, ry, r * 1.8, r * .45, -.35, 0, Math.PI); g.stroke();
    const R = W * 1.25, cy = m.boden + R, v = g.createRadialGradient(W * .4, cy, R * .82, W * .5, cy, R); v.addColorStop(0, "#241f58"); v.addColorStop(.86, "#4a3f8f"); v.addColorStop(1, "#8577d0"); const l = g.createRadialGradient(W / 2, cy, R, W / 2, cy, R * 1.05); l.addColorStop(0, "rgba(150,140,255,.35)"); l.addColorStop(1, "rgba(150,140,255,0)"); g.fillStyle = l; g.beginPath(); g.arc(W / 2, cy, R * 1.05, 0, 7); g.fill(); g.fillStyle = v; g.beginPath(); g.arc(W / 2, cy, R, 0, 7); g.fill();
    for (const [x, y, b] of [[.14, 34, 25], [.36, 15, 13], [.86, 30, 20], [.5, 44, 17]]) { g.fillStyle = "rgba(24,18,66,.4)"; g.beginPath(); g.ellipse(W * x, bodenBei(W * x, m) + y, b, b * .36, 0, 0, 7); g.fill(); g.strokeStyle = "rgba(190,180,255,.28)"; g.lineWidth = 1.2; g.beginPath(); g.ellipse(W * x, bodenBei(W * x, m) + y, b, b * .36, 0, .2, Math.PI - .2); g.stroke(); }
  }
  const bodenBei = (x, m) => { const R = W * 1.25; return m.boden + R - Math.sqrt(R * R - (x - W / 2) ** 2); };
  function mast(m) {
    const px = W * .58, unten = bodenBei(px, m) + 3, r = Math.min(30, (m.boden - m.oben) / 8.4), oben = m.oben + 12, fb = Math.min(W * .37, 170), fh = fb * .62, weg = unten - oben - fh - r * 1.2, yF = h => unten - r * 1.2 - fh - h * weg;   // yF: Oberkante der Flagge
    const zieht = hisst && UHR - hisst.t > .8 && hoch < zielHoch - .002, takt = UHR * 7;
    // Seil, Mast, Knauf
    const v = g.createLinearGradient(px - 4, 0, px + 4, 0); v.addColorStop(0, "#8f9ac8"); v.addColorStop(.4, "#fff"); v.addColorStop(1, "#7a85b5"); g.fillStyle = "#4d4690"; g.beginPath(); g.ellipse(px, unten, 17, 6, 0, 0, 7); g.fill(); g.fillStyle = v; g.fillRect(px - 3.5, oben, 7, unten - oben); const gl = g.createRadialGradient(px - 2, oben - 6, 1, px, oben - 4, 9); gl.addColorStop(0, "#fff3c4"); gl.addColorStop(1, "#e0a63e"); g.fillStyle = gl; if (hoch > .995) { g.shadowColor = "#ffe08a"; g.shadowBlur = 20; } g.beginPath(); g.arc(px, oben - 4, 8, 0, 7); g.fill(); g.shadowBlur = 0;
    const kx = px + r * 1.62, ky = bodenBei(kx, m) - r * 2.8 + (zieht ? Math.sin(takt) * r * .13 : 0), hx = kx - r * 1.22, hy = ky - r * .5; g.strokeStyle = "rgba(255,226,160,.8)"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(px + 6, oben + 2); g.lineTo(hx, hy); g.lineTo(px + 6, unten - r * .5); g.stroke();
    // so hoch käme die Flagge mit dem Wort, das gerade liegt
    if (reihe.length >= 2 && !hisst) { const y = yF(clamp(zielHoch + hoehe("x".repeat(reihe.length)) / HOCH)); g.strokeStyle = "rgba(255,215,106,.85)"; g.lineWidth = 2; g.setLineDash([5, 5]); g.beginPath(); g.moveTo(px - fb - 8, y); g.lineTo(px + 14, y); g.stroke(); g.setLineDash([]); }
    // Flagge: je Wort ein Streifen, weht nach links
    const y0 = yF(hoch), da = gelegt.filter(w => UHR >= w.t), n = RUNDEN, welle = (u, y) => Math.sin(u * 5.2 - UHR * 4.2 + y * .35) * 7 * u, neigung = (u, y) => { const w = u * 5.2 - UHR * 4.2 + y * .35; return -Math.atan((Math.cos(w) * 5.2 * 7 * u + Math.sin(w) * 7) / fb); };
    const form = (a, b) => { g.beginPath(); for (let i = 0; i <= 14; i++) { const u = i / 14; g.lineTo(px - 4 - u * fb, y0 + a * fh + welle(u, a)); } for (let i = 14; i >= 0; i--) { const u = i / 14; g.lineTo(px - 4 - u * fb, y0 + b * fh + welle(u, b)); } g.closePath(); };
    form(0, 1); g.fillStyle = "rgba(30,34,92,.92)"; g.fill();
    da.forEach((w, i) => { const e = clamp((UHR - w.t) / .4), [c1, c2] = farben[i]; g.save(); g.globalAlpha = e; form(i / n, (i + 1) / n); const f = g.createLinearGradient(px, 0, px - fb, 0); f.addColorStop(0, c1); f.addColorStop(1, c2); g.fillStyle = f; g.fill(); let fs = fh / n * .74; g.font = `800 ${fs}px ${SCHRIFT}`; const zs = [...w.wort], breite = () => zs.reduce((s, z) => s + g.measureText(z).width, 0) + (zs.length - 1) * fs * .06; if (breite() > fb * .86) { fs *= fb * .86 / breite(); g.font = `800 ${fs}px ${SCHRIFT}`; }
      g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "rgba(20,16,58,.9)"; const mi = (i + .5) / n; let x = px - 4 - fb / 2 - breite() / 2;   // jeder Buchstabe sitzt auf der Welle und neigt sich mit ihr
      for (const z of zs) { const b = g.measureText(z).width, u = (px - 4 - x - b / 2) / fb; g.save(); g.translate(x + b / 2, y0 + mi * fh + welle(u, mi)); g.rotate(neigung(u, mi)); g.fillText(z, 0, fs * .04); g.restore(); x += b + fs * .06; } g.textBaseline = "alphabetic"; g.restore(); });
    form(0, 1); g.strokeStyle = "rgba(255,255,255,.55)"; g.lineWidth = 1.4; g.stroke();
    g.fillStyle = "rgba(12,8,40,.35)"; g.beginPath(); g.ellipse(kx, bodenBei(kx, m) + 1, r * 1.1, r * .26, 0, 0, 7); g.fill();
    g.save(); g.translate(kx, ky); const jubel = hoch > .995 || !!ende; if (jubel) g.translate(0, -Math.abs(Math.sin(UHR * 5)) * r * .35); katzeMalen(g, r, fell, { t: UHR, sorge: 0, freut: zieht || jubel, blinzelt: UHR % 3.9 < .12, blick: [-.6, reihe.length ? .8 : -.7], haelt: "oben", winkt: jubel }); g.restore();
    return { px, y0, fb, fh };
  }
  function steine(m, f) {
    const wk = UHR - ruck < .4 ? Math.sin((UHR - ruck) * 45) * 4 * (1 - (UHR - ruck) / .4) : 0;
    for (let i = 0; i < Math.max(2, Math.min(VORRAT, reihe.length + 1)) && !hisst; i++) if (i >= reihe.length) { const n = reihe.length || 1; if (!reihe.length && i) break; const [x, y] = reihe.length ? [0, 0] : reihePlatz(0, n, m); if (reihe.length) break; g.strokeStyle = "rgba(182,172,255,.45)"; g.lineWidth = 1.5; g.setLineDash([5, 5]); g.beginPath(); g.roundRect(x - m.q * 2.2, y - m.q / 2, m.q * 4.4, m.q, 11); g.stroke(); g.setLineDash([]); }
    const erster = tipp && ziel && !hisst ? (reihe.find(s => s.z === grund(ziel.wort)[0]) || hand.find(s => s.z === grund(ziel.wort)[0])) : null;   // Tipp 1
    for (const s of hand) { const q = s.g, i = reihe.indexOf(s), ein = s.neu != null ? clamp((UHR - s.neu) / .25) : 1; if (ein <= 0 || s.x == null) continue; g.save(); g.translate(s.x + (i >= 0 ? wk : 0), s.y); g.scale(ein, ein); g.globalAlpha = hisst ? .5 : 1; g.fillStyle = "rgba(0,0,0,.35)"; g.beginPath(); g.roundRect(-q / 2, -q / 2 + 3, q, q, 10); g.fill(); const v = g.createLinearGradient(0, -q / 2, 0, q / 2); v.addColorStop(0, i >= 0 ? "#ffe9a8" : "#7a6eea"); v.addColorStop(1, i >= 0 ? "#ffc65c" : "#4a3fb0"); if (s === erster) { const p = .5 + .5 * Math.sin(UHR * 5); g.shadowColor = "#ffd76a"; g.shadowBlur = 14 + 12 * p; } schild(g, -q / 2, -q / 2, q, q, 10, v, s === erster ? "#ffd76a" : i >= 0 ? "#fff6d6" : "#b6acff", s === erster ? 3.4 : 1.5); g.shadowBlur = 0; g.font = `800 ${q * .54}px ${SCHRIFT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = i >= 0 ? "#3a2404" : "#fff"; g.fillText(s.z, 0, 1); g.restore(); }
    if (hisst) hisst.steine.forEach(s => { const u = clamp((UHR - hisst.t - s.i * .03) / .6); if (u >= 1) return; const e = u * u * (3 - 2 * u), [x0, y0] = reihePlatz(s.i, s.n, m), x = lerp(x0, f.px - f.fb * .5 + (s.i - s.n / 2) * 7, e), y = lerp(y0, f.y0 + (gelegt.length - .5) / RUNDEN * f.fh, e), q = lerp(m.q, 9, e); g.fillStyle = "#ffc65c"; g.beginPath(); g.roundRect(x - q / 2, y - q / 2, q, q, q * .22); g.fill(); g.font = `800 ${q * .54}px ${SCHRIFT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#3a2404"; g.fillText(s.z, x, y + 1); });
    g.textBaseline = "alphabetic";
  }
  function leiste(m) {
    for (const k of knoepfe(m)) { const an = !hisst && (k.n !== "hiss" || reihe.length >= 2), h = k.n === "hiss"; g.globalAlpha = an ? 1 : .4; schild(g, k.x - k.b / 2, k.y - k.h / 2, k.b, k.h, 20, h ? "#00a99d" : "rgba(30,36,96,.92)", h ? "#9ff5ec" : k.n === "tipp" ? "rgba(255,215,106,.75)" : "#8f80ff", 1.6); textFeld(g, k.t, k.x, k.y + 1, k.b - 12, k.h - 6, 16, k.n === "tipp" ? "#ffe39a" : "#fff", 800); g.globalAlpha = 1; }
  }
  function kopf() {
    const b = Math.min(W - 40, 330), me = meldung && UHR - meldung.t < 1.6 ? meldung.text : null, t = hisst ? (hisst.w.frage ? `${voll(hisst.w)} – ${hisst.w.frage}` : voll(hisst.w)) : me || (tipp > 1 && ziel ? `Tipp: ${ziel.frage} (${grund(ziel.wort).length})` : ende ? (zielHoch >= 1 ? "Ganz oben!" : "Die Flagge weht") : "Lege ein Wort");
    schild(g, W / 2 - b / 2, KOPF_Y, b, KOPF_H, 25, "rgba(14,22,62,.96)", hisst ? "#00e5d4" : me ? "#ff9f7d" : tipp > 1 ? "#ffd76a" : "#a99bff"); textFeld(g, t, W / 2, KOPF_Y + KOPF_H / 2 + 1, b - 30, KOPF_H - 8, 22, tipp > 1 && !hisst && !me ? "#ffe39a" : "#fff", 900); punkte(g, W, RUNDEN, i => i < gelegt.length ? farben[i][0] : i === gelegt.length ? "#c9bfff" : "rgba(201,191,255,.35)");
  }

  const ab = hoereZeiger(cv, { ab(x, y) {
    if (ende) { if (ende.knopf && Math.abs(y - ende.knopf) < 32) beenden(); return; } if (hisst) return; const m = masse(), k = knoepfe(m).find(k => Math.abs(x - k.x) < k.b / 2 + 3 && Math.abs(y - k.y) < k.h / 2 + 4);
    if (k) { if (k.n === "hiss") hissen(); else if (k.n === "tipp") hilfe(); else { const p = mische(hand.map(s => s.platz)); hand.forEach((s, i) => { s.platz = p[i]; }); } return; }
    const s = hand.find(s => Math.abs(x - s.x) < s.g / 2 + 4 && Math.abs(y - s.y) < s.g / 2 + 4); if (s) { legeAb(s); meldung = null; }
  } });
  const lw = starteLeinwand(cv, { groesse(b, h) { W = b; H = h; }, zeichne(dt) {
    UHR += dt; schritt(dt); const m = masse(); planet(m); const f = mast(m); for (const q of funken) { const t = UHR - q.t; g.globalAlpha = 1 - t; g.fillStyle = q.f; g.beginPath(); g.arc(q.x + q.vx * t, q.y + q.vy * t + 30 * t * t, 2.4, 0, 7); g.fill(); } g.globalAlpha = 1;
    steine(m, f); leiste(m); kopf(); if (ende && UHR - ende.t > .9) { const lang = [...gelegt].sort((a, b) => b.l - a.l)[0]; ende.knopf = endeBild(g, W, H, clamp((UHR - ende.t - .9) / .5), `längstes Wort: ${lang.wort}`); }
  } });
  lw.los();
  return {
    stop() { lw.stop(); ab(); }, weiter: beenden,
    // für Tests
    zustand: () => { const m = masse(); return { spiel: "wortlegen", hand: hand.map(s => ({ z: s.z, x: s.x, y: s.y, liegt: reihe.includes(s) })), reihe: reihe.map(s => s.z).join(""), buch: buch.size, ziel: ziel && { wort: ziel.wort, frage: ziel.frage }, gelegt: gelegt.map(w => w.wort), hoch, zielHoch, hisst: !!hisst, meldung: meldung && UHR - meldung.t < 1.6 ? meldung.text : null, tipp, ende: !!ende, knopf: ende?.knopf, knoepfe: Object.fromEntries(knoepfe(m).map(k => [k.n, [k.x, k.y]])) }; },
    kennt: w => buch.has(grund(w)),
  };
}
