// Spielstation „Flagge hissen“ (Wörter legen): neun Buchstaben, daraus ein beliebiges Wort der Sprache legen. Je länger das Wort, desto
// höher zieht die Weltraumkatze die Flagge. Verbrauchte Buchstaben werden so ersetzt, dass wieder ein Wort aus den eigenen Vokabeln möglich ist.
// Zum Schluss wird die Bedeutung der gelegten Wörter abgefragt: jede gewusste zieht die Flagge weiter, ganz oben ist sie nur, wenn alle stimmen.
// Tipp: die Katze nennt den nächsten Buchstaben eines möglichen Worts, beim zweiten Drücken leuchtet er (die Bedeutung bleibt geheim) – das kostet Höhe.
// Antippen legt einen Buchstaben bzw. nimmt ihn zurück; ziehen ordnet den Vorrat und die gelegte Reihe von Hand.
// Buchstaben ohne Akzent (é = e); beim Hissen erscheint das Wort richtig geschrieben (ohne Bedeutung, die wird am Schluss abgefragt). Unbekanntes ist kein Fehler.
// Drei Wörter, jedes wird ein Streifen der Flagge in eigener Farbe (je Spiel andere); die Buchstaben wehen mit dem Stoff mit. Zählt im Lernstand wie eine leichte Frage.
import { FELLE, handOrt, katzeMalen } from "./weltraumkatze.js";
import { KOPF_H, KOPF_Y, SCHRIFT, clamp, frageSchild, hoereZeiger, lerp, machSterne, mische, rnd, schild, starteLeinwand, sterneMalen, textFeld } from "./spielbau.js";
import { leiste } from "./paarbuehne.js";
import { HOCH as KNOPF, knopf, sprechblase } from "./knopf.js";
import { rede, tippStufen } from "./tipp.js";
import { gueteVon, wertungOk } from "./paarspiel.js";
import { schlussBild } from "./schlussbild.js";

export const VORRAT = 9, RUNDEN = 3, HOCH = 18, OHNE_ABFRAGE = .86;   // so hoch geht es höchstens durchs Legen, der Rest durch die Abfrage. Buchstaben auf der Hand, Wörter je Spiel, „Höhe“ bis zur Spitze (je Wort Länge − 1)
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
/**
 * Welcher Buchstabe kommt als Nächstes? da = schon gelegt. Passt das Zielwort nicht dazu, wird eines gesucht, das so anfängt; gibt es keines, gehen
 * die unpassenden Buchstaben zurück. Ergebnis { z: Buchstabe, stelle: so viele bleiben liegen, ziel: neues Zielwort oder null }
 */
export function naechsterTipp(da, zielwort, hand, woerter) {
  let w = grund(zielwort), ziel = null, n = da.length;
  if (!w.startsWith(da) || w === da) { for (const v of woerter) { const g0 = grund(v.wort); if (g0.length > da.length && g0.length <= hand.length && g0.startsWith(da) && (!ziel || g0.length > grund(ziel.wort).length) && legbar(g0, hand)) ziel = v; } if (ziel) w = grund(ziel.wort); else { n = 0; while (n < da.length && w[n] === da[n]) n++; } }
  return { z: w[n], stelle: n, ziel };
}
/** So viel steigt die Flagge: Länge − 1, abzüglich der vorgegebenen Buchstaben, aber immer ein bisschen */
export const gewinn = (laenge, tipps) => Math.max(.5, laenge - 1 - tipps) / HOCH;
/** Von Hand ordnen: Buchstabe von Platz a nach Platz b, die dazwischen rücken auf. plaetze[i] = Platz von Buchstabe i; Ergebnis: neue Plätze */
export const verschiebe = (plaetze, a, b) => plaetze.map(p => p === a ? b : a < b && p > a && p <= b ? p - 1 : a > b && p >= b && p < a ? p + 1 : p);
/** Abfrage der gelegten Wörter: { wort, w: [3 Bedeutungen], ok }; falsche möglichst von derselben Art (mit bzw. ohne Artikel) */
export function bedeutungsFragen(gelegt, vokabeln, zuf = Math.random) {
  const mit = t => /^(der|die|das|the|to|le|la|les)\s/i.test(t), alle = [...new Set(vokabeln.map(v => v.frage).filter(Boolean))], zieh = l => l.splice(Math.floor(zuf() * l.length), 1)[0];
  return gelegt.filter(v => v.frage).map(v => { const andere = alle.filter(f => f !== v.frage), gleich = andere.filter(f => mit(f) === mit(v.frage)), quelle = gleich.length >= 2 ? gleich : andere; if (quelle.length < 2) return null; const w = [zieh(quelle), zieh(quelle)], ok = Math.floor(zuf() * 3); w.splice(ok, 0, v.frage); return { v, w, ok }; }).filter(Boolean);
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
  const g = cv.getContext("2d"), HSTERNE = machSterne(150), buch = baueWoerterbuch(vokabeln, erlaubt), fell = FELLE[0], gelegt = [], schon = new Set(), farben = mische(FARBEN).slice(0, RUNDEN);
  let W = 390, H = 800, UHR = 0, hand = [], ziel = null, reihe = [], hoch = 0, zielHoch = 0, meldung = null, ruck = -9, hisst = null, ende = null, beendet = false, tipp = 0, tippStein = null, fertigT = -9, fragen = null, zug = null, kopfText = "", fragNr = 0, gewusst = 0, luecke = 0, funken = [], wink = false; const sprich = rede(() => UHR), druecke = tippStufen(), tippMitte = () => { const b = knopfB(); return [W / 2 + b + 10, H - 48]; }, knopfB = () => Math.min((W - 24 - KNOPF - 20) / 2, 190);
  const beenden = () => { if (beendet) return; beendet = true; cb.fertig?.({ sterne: sterne(), fehler: 0, hoehe: zielHoch, woerter: gelegt.map(w => w.wort), ergebnis: (fragen || []).filter(f => f.wahl != null).map(f => ({ key: f.v.key, ok: wertungOk(f.fehler || 0, f.tipp) })) }); }, sterne = () => gelegt.filter(w => w.rein).length;
  const voll = w => (w.art ? (/['’]$/.test(w.art) ? w.art : w.art + "\u00a0") : "") + w.wort;
  function auffuellen(rest) { const f = fuelleHand(rest.map(s => s.z), vokabeln, schon), neu = [...f.hand]; const behalten = rest.filter(s => { const i = neu.indexOf(s.z); if (i < 0) return false; neu.splice(i, 1); return true; });
    ziel = f.ziel; tipp = 0; wink = false; tippStein = null; const frei = Array.from({ length: VORRAT }, (_, i) => i).filter(i => !behalten.some(s => s.platz === i));   // die eigene Ordnung bleibt, Neues füllt die Lücken
    hand = [...behalten, ...mische(neu).map((z, i) => ({ z, neu: UHR + i * .06, platz: frei[i] }))]; zug = null; }
  auffuellen([]);

  // ---------- Maße ----------
  function masse() {
    const breit = W > 600, k = Math.min(breit ? 72 : 58, (W - 40) / 5 - 7), knopfY = H - 48, hy = knopfY - 32 - 2 * (k + 8), q = Math.min(breit ? 58 : 44, (W - 24) / VORRAT - 4), ry = hy - q / 2 - 18;
    return { k, hy, knopfY, q, ry, oben: KOPF_Y + KOPF_H + 12, boden: ry - q / 2 - 40 };
  }
  const handPlatz = (i, m) => { const oben = i < 5, n = oben ? 5 : VORRAT - 5, j = oben ? i : i - 5; return [W / 2 + (j - (n - 1) / 2) * (m.k + 8), m.hy + (oben ? 0 : m.k + 8) + m.k / 2]; };
  const reihePlatz = (i, n, m) => [W / 2 + (i - (n - 1) / 2) * (m.q + 4), m.ry];
  const knoepfe = m => { const [tx, ty] = tippMitte(), l = 10, b = knopfB(), x0 = W / 2 - b - l - KNOPF / 2; return [...[["misch", "Mischen"], ["hiss", "Hissen"]].map(([n, t], i) => ({ n, t, x: x0 + b / 2 + i * (b + l), y: m.knopfY, b, h: KNOPF })), { n: "tipp", x: tx, y: ty, b: KNOPF, h: KNOPF }]; };

  // ---------- Spiel ----------
  function legeAb(s) { if (reihe.includes(s)) reihe.splice(reihe.indexOf(s), 1); else reihe.push(s); }
  function hissen() {
    const g0 = reihe.map(s => s.z).join(""); if (g0.length < 2 || hisst) return; const treffer = buch.get(g0);
    if (!treffer || schon.has(g0)) { ruck = UHR; meldung = { t: UHR, text: schon.has(g0) ? "Schon gelegt" : "Das kenne ich nicht" }; return; }
    const w = treffer.find(x => x.frage) || treffer[0]; schon.add(g0); gelegt.push({ ...w, l: g0.length, t: UHR + .7, rein: !tipp && !wink, fehler: tipp ? 1 + tipp * .3 : wink ? 1 : 0 }); zielHoch = clamp(zielHoch + gewinn(g0.length, tipp), 0, OHNE_ABFRAGE); hisst = { t: UHR, w, steine: reihe.map((s, i) => ({ z: s.z, i, n: reihe.length })) }; meldung = null;
    const weg = new Set(reihe); hand = hand.filter(s => !weg.has(s)); reihe = [];
  }
  /** Tipp: der nächste Buchstabe leuchtet – erst der erste, liegt er, der zweite …; das Wort und seine Bedeutung bleiben geheim. Jeder kostet Höhe */
  function hilfe() {
    if (fragen) { const f = fragen[fragNr], weg = f && f.wahl == null ? [0, 1, 2].filter(i => i !== f.ok && !f.raus?.includes(i)) : []; if (weg.length < 2) return; f.tipp = true; f.v.rein = false; f.fort ??= weg[rnd(2)]; druecke(`f${fragNr}`, `„${f.w[f.fort]}“ ist es nicht.`, sprich.sag, () => { sprich.still(); f.raus = [f.fort]; }); return; }   // Abfrage: eine falsche Bedeutung fällt weg
    if (!ziel || hisst || (tippStein && !reihe.includes(tippStein))) return; const da = reihe.map(s => s.z).join(""), alle = hand.map(s => s.z);
    if (buch.has(da) && !schon.has(da)) { fertigT = UHR; sprich.sag("Das ist ein Wort. Hiss es!", 3); return; }   // liegt schon ein gültiges Wort: nur „Hissen“ blinkt
    const n = naechsterTipp(da, ziel.wort, alle, [...vokabeln, ...erlaubt].filter(v => !schon.has(grund(v.wort)))); ziel = n.ziel || ziel; wink = true;
    druecke(`${gelegt.length}|${n.stelle}|${n.z}`, n.stelle ? `Als Nächstes passt ein „${n.z}“.` : `Dein Wort könnte mit „${n.z}“ beginnen.`, sprich.sag, () => { sprich.still(); reihe = reihe.slice(0, n.stelle); tippStein = hand.find(s => s.z === n.z && !reihe.includes(s)) || null; if (tippStein) tipp++; });
  }
  function starteFragen() { hand = []; reihe = []; fragen = bedeutungsFragen(gelegt, vokabeln); luecke = 1 - zielHoch; if (fragen.length) fragen[0].ab = UHR; else zielHoch = clamp(zielHoch / OHNE_ABFRAGE); }   // kein Wort mit bekannter Bedeutung: ohne Abfrage bis oben möglich
  /** 673: die erste falsche Bedeutung ist frei (sie fällt weg, der Stern auch), die zweite zählt */
  function antworte(i) {
    const f = fragen?.[fragNr]; if (!f || f.wahl != null || f.raus?.includes(i)) return;
    if (i === f.ok) { f.wahl = i; f.t = UHR; gewusst++; zielHoch = gewusst === fragen.length ? 1 : clamp(zielHoch + luecke / fragen.length); return; }
    f.v.rein = false; f.fehler = (f.fehler || 0) + 1; f.daneben = UHR; f.raus = [...(f.raus || []), i]; if (f.raus.length > 1) { f.wahl = f.ok; f.t = UHR; f.verraten = true; }   // nur noch die richtige übrig: sie wird gezeigt
  }
  const antworten = m => { const l = 9, y0 = m.ry - m.q / 2 - 4, unt = H - 82, h = Math.min(58, (unt - y0 - 2 * l) / 3), b = Math.min(W - 40, 440); return [0, 1, 2].map(i => ({ i, x: W / 2, y: y0 + h / 2 + i * (h + l) + Math.max(0, (unt - y0 - 3 * h - 2 * l) / 2), b, h })); };
  /** Buchstabe am Finger: über der Reihe einsortieren, sonst auf den nächsten Platz des Vorrats */
  function ziehe(x, y) {
    const m = masse(), s = zug.s; s.x = x - zug.dx; s.y = y - zug.dy; meldung = null;
    if (s.y < m.hy - 6) { const i = reihe.indexOf(s), n = reihe.length + (i < 0 ? 1 : 0), j = clamp(Math.round((s.x - W / 2) / (m.q + 4) + (n - 1) / 2), 0, n - 1); if (i !== j) { if (i >= 0) reihe.splice(i, 1); reihe.splice(j, 0, s); } return; }
    if (reihe.includes(s)) reihe.splice(reihe.indexOf(s), 1); let best = s.platz, bd = 1e9; for (let i = 0; i < VORRAT; i++) { const [px, py] = handPlatz(i, m), d = Math.hypot(px - s.x, py - s.y); if (d < bd) { bd = d; best = i; } }
    if (best !== s.platz) { const p = verschiebe(hand.map(q => q.platz), s.platz, best); hand.forEach((q, i) => { q.platz = p[i]; }); }
  }
  const HISS = 2.7;
  function schritt(dt) {
    const m = masse(); for (const s of hand) { const i = reihe.indexOf(s), [x, y] = i >= 0 ? reihePlatz(i, reihe.length, m) : handPlatz(s.platz, m), gr = i >= 0 ? m.q : m.k; if (s.x == null) { s.x = x; s.y = y + 60; s.g = gr; } const v = clamp(dt * 16); s.g += (gr - s.g) * v; if (zug?.zieht && zug.s === s) continue; s.x += (x - s.x) * v; s.y += (y - s.y) * v; }
    if (!hisst || UHR - hisst.t > .8) hoch += clamp(zielHoch - hoch, -dt * .22, dt * .22);
    if (hisst && UHR - hisst.t > HISS) { hisst = null; if (gelegt.length >= RUNDEN) starteFragen(); else auffuellen(hand); }
    if (fragen && !ende) { const f = fragen[fragNr]; if (f?.wahl != null && UHR - f.t > (f.verraten ? 2.4 : 1.5)) { fragNr++; if (fragen[fragNr]) fragen[fragNr].ab = UHR; } if (fragNr >= fragen.length && Math.abs(hoch - zielHoch) < .004) ende = { t: UHR }; }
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
    const zieht = (fragen || (hisst && UHR - hisst.t > .8)) && hoch < zielHoch - .002, takt = UHR * 7;
    // Seil, Mast, Knauf
    const v = g.createLinearGradient(px - 4, 0, px + 4, 0); v.addColorStop(0, "#8f9ac8"); v.addColorStop(.4, "#fff"); v.addColorStop(1, "#7a85b5"); g.fillStyle = "#4d4690"; g.beginPath(); g.ellipse(px, unten, 17, 6, 0, 0, 7); g.fill(); g.fillStyle = v; g.fillRect(px - 3.5, oben, 7, unten - oben); const gl = g.createRadialGradient(px - 2, oben - 6, 1, px, oben - 4, 9); gl.addColorStop(0, "#fff3c4"); gl.addColorStop(1, "#e0a63e"); g.fillStyle = gl; if (hoch > .995) { g.shadowColor = "#ffe08a"; g.shadowBlur = 20; } g.beginPath(); g.arc(px, oben - 4, 8, 0, 7); g.fill(); g.shadowBlur = 0;
    const kx = px + r * 2.15, hand = handOrt(true), ky = bodenBei(kx, m) - r * 2.8 + (zieht ? Math.sin(takt) * r * .13 : 0), hx = kx + hand[0] * r, hy = ky + hand[1] * r; g.strokeStyle = "rgba(255,226,160,.8)"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(px + 6, oben + 2); g.lineTo(hx, hy); g.lineTo(px + 6, unten - r * .5); g.stroke();
    // so hoch käme die Flagge mit dem Wort, das gerade liegt
    if (reihe.length >= 2 && !hisst) { const y = yF(clamp(zielHoch + gewinn(reihe.length, tipp), 0, OHNE_ABFRAGE)); g.strokeStyle = "rgba(255,215,106,.85)"; g.lineWidth = 2; g.setLineDash([5, 5]); g.beginPath(); g.moveTo(px - fb - 8, y); g.lineTo(px + 14, y); g.stroke(); g.setLineDash([]); }
    // Flagge: je Wort ein Streifen, weht nach links
    const y0 = yF(hoch), da = gelegt.filter(w => UHR >= w.t), n = RUNDEN, welle = (u, y) => Math.sin(u * 5.2 - UHR * 4.2 + y * .35) * 7 * u, neigung = (u, y) => { const w = u * 5.2 - UHR * 4.2 + y * .35; return -Math.atan((Math.cos(w) * 5.2 * 7 * u + Math.sin(w) * 7) / fb); };
    const form = (a, b) => { g.beginPath(); for (let i = 0; i <= 14; i++) { const u = i / 14; g.lineTo(px - 4 - u * fb, y0 + a * fh + welle(u, a)); } for (let i = 14; i >= 0; i--) { const u = i / 14; g.lineTo(px - 4 - u * fb, y0 + b * fh + welle(u, b)); } g.closePath(); };
    form(0, 1); g.fillStyle = "rgba(30,34,92,.92)"; g.fill();
    const dran = fragen && !ende ? fragen[fragNr]?.v : null; da.forEach((w, i) => { const e = clamp((UHR - w.t) / .4) * (dran && dran !== w ? .38 : 1), [c1, c2] = farben[i]; g.save(); g.globalAlpha = e; form(i / n, (i + 1) / n); const f = g.createLinearGradient(px, 0, px - fb, 0); f.addColorStop(0, c1); f.addColorStop(1, c2); g.fillStyle = f; g.fill(); let fs = fh / n * .74; g.font = `800 ${fs}px ${SCHRIFT}`; const zs = [...w.wort], breite = () => zs.reduce((s, z) => s + g.measureText(z).width, 0) + (zs.length - 1) * fs * .06; if (breite() > fb * .86) { fs *= fb * .86 / breite(); g.font = `800 ${fs}px ${SCHRIFT}`; }
      g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "rgba(20,16,58,.9)"; const mi = (i + .5) / n; let x = px - 4 - fb / 2 - breite() / 2;   // jeder Buchstabe sitzt auf der Welle und neigt sich mit ihr
      for (const z of zs) { const b = g.measureText(z).width, u = (px - 4 - x - b / 2) / fb; g.save(); g.translate(x + b / 2, y0 + mi * fh + welle(u, mi)); g.rotate(neigung(u, mi)); g.fillText(z, 0, fs * .04); g.restore(); x += b + fs * .06; } g.textBaseline = "alphabetic"; g.restore(); });
    form(0, 1); g.strokeStyle = "rgba(255,255,255,.55)"; g.lineWidth = 1.4; g.stroke();
    g.fillStyle = "rgba(12,8,40,.35)"; g.beginPath(); g.ellipse(kx, bodenBei(kx, m) + 1, r * 1.1, r * .26, 0, 0, 7); g.fill();
    g.save(); g.translate(kx, ky); const jubel = hoch > .995 || !!ende; if (jubel) g.translate(0, -Math.abs(Math.sin(UHR * 5)) * r * .35); if (!ende || UHR - ende.t <= 1.8) katzeMalen(g, r, fell, { t: UHR, sorge: 0, freut: zieht || jubel, blinzelt: UHR % 3.9 < .12, blick: [-.6, reihe.length ? .8 : -.7], haelt: "oben", winkt: jubel }); g.restore();
    return { px, y0, fb, fh, katze: [kx, ky, r] };
  }
  function steine(m, f) {
    const wk = UHR - ruck < .4 ? Math.sin((UHR - ruck) * 45) * 4 * (1 - (UHR - ruck) / .4) : 0;
    for (let i = 0; i < Math.max(2, Math.min(VORRAT, reihe.length + 1)) && !hisst && !fragen; i++) if (i >= reihe.length) { const n = reihe.length || 1; if (!reihe.length && i) break; const [x, y] = reihe.length ? [0, 0] : reihePlatz(0, n, m); if (reihe.length) break; g.strokeStyle = "rgba(182,172,255,.45)"; g.lineWidth = 1.5; g.setLineDash([5, 5]); g.beginPath(); g.roundRect(x - m.q * 2.2, y - m.q / 2, m.q * 4.4, m.q, 11); g.stroke(); g.setLineDash([]); }
    const erster = tippStein && !hisst && !reihe.includes(tippStein) ? tippStein : null;   // der vorgegebene Buchstabe leuchtet, bis er liegt
    const oben = zug?.zieht ? zug.s : null; for (const s of oben ? [...hand.filter(s => s !== oben), oben] : hand) { const q = s.g * (s === oben ? 1.12 : 1), i = reihe.indexOf(s), ein = s.neu != null ? clamp((UHR - s.neu) / .25) : 1; if (ein <= 0 || s.x == null) continue; g.save(); g.translate(s.x + (i >= 0 ? wk : 0), s.y); g.scale(ein, ein); g.globalAlpha = hisst ? .5 : 1; g.fillStyle = "rgba(0,0,0,.35)"; g.beginPath(); g.roundRect(-q / 2, -q / 2 + 3, q, q, 10); g.fill(); const v = g.createLinearGradient(0, -q / 2, 0, q / 2); v.addColorStop(0, i >= 0 ? "#ffe9a8" : "#7a6eea"); v.addColorStop(1, i >= 0 ? "#ffc65c" : "#4a3fb0"); if (s === erster) { const p = .5 + .5 * Math.sin(UHR * 5); g.shadowColor = "#ffd76a"; g.shadowBlur = 14 + 12 * p; } schild(g, -q / 2, -q / 2, q, q, 10, v, s === erster ? "#ffd76a" : i >= 0 ? "#fff6d6" : "#b6acff", s === erster ? 3.4 : 1.5); g.shadowBlur = 0; g.font = `800 ${q * .54}px ${SCHRIFT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = i >= 0 ? "#3a2404" : "#fff"; g.fillText(s.z, 0, 1); g.restore(); }
    if (hisst) hisst.steine.forEach(s => { const u = clamp((UHR - hisst.t - s.i * .03) / .6); if (u >= 1) return; const e = u * u * (3 - 2 * u), [x0, y0] = reihePlatz(s.i, s.n, m), x = lerp(x0, f.px - f.fb * .5 + (s.i - s.n / 2) * 7, e), y = lerp(y0, f.y0 + (gelegt.length - .5) / RUNDEN * f.fh, e), q = lerp(m.q, 9, e); g.fillStyle = "#ffc65c"; g.beginPath(); g.roundRect(x - q / 2, y - q / 2, q, q, q * .22); g.fill(); g.font = `800 ${q * .54}px ${SCHRIFT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#3a2404"; g.fillText(s.z, x, y + 1); });
    g.textBaseline = "alphabetic";
  }
  function abfrage(m) {
    const f = fragen[fragNr]; if (!f || ende) return; const e = clamp((UHR - f.ab) / .3);
    for (const p of antworten(m)) { const gut = f.wahl != null && p.i === f.ok, raus = f.raus?.includes(p.i), falsch = !gut && (f.wahl === p.i || (raus && f.daneben && UHR - f.daneben < .9 && p.i === f.raus.at(-1))); g.save(); g.globalAlpha = e * ((f.wahl != null || raus) && !gut && !falsch ? .3 : 1); g.translate(0, (1 - e) * 16); schild(g, p.x - p.b / 2, p.y - p.h / 2, p.b, p.h, 18, gut ? "rgba(0,201,186,.5)" : falsch ? "rgba(255,107,129,.38)" : "rgba(19,30,84,.95)", gut ? "#7dfbd0" : falsch ? "#ff6b81" : "#8f80ff", 2); textFeld(g, f.w[p.i], p.x, p.y + 1, p.b - 24, p.h - 8, 20); g.restore(); }
  }
  function unten(m) {
    if (fragen) return abfrage(m);
    for (const k of knoepfe(m)) if (k.t) { const an = !hisst && (k.n !== "hiss" || reihe.length >= 2), h = k.n === "hiss", bl = h && UHR - fertigT < 1.2 ? .5 + .5 * Math.sin((UHR - fertigT) * 16) : 0; knopf(g, k.t, k.x, k.y, k.b, k.h, { haupt: h, aus: !an, licht: bl }); }
  }
  function kopf() {
    const fr = !ende && fragen?.[fragNr], me = meldung && UHR - meldung.t < 1.6 ? meldung.text : null, t = hisst ? voll(hisst.w) : me || (fr ? voll(fr.v) : ende ? (zielHoch >= 1 ? "Ganz oben!" : "Die Flagge weht") : "Lege ein Wort");
    kopfText = t; frageSchild(g, W, t, { f: ["#7768cc", "#44378f"], zustand: hisst || (fr && fr.wahl === fr.ok && !fr.verraten) ? "gut" : fr?.wahl != null || (fr?.daneben && UHR - fr.daneben < .9) || me ? "falsch" : fr ? "wahl" : "" });
  }

  const ab = hoereZeiger(cv, { ab(x, y, e) {
    if (ende) { if (ende.knopf && Math.abs(y - ende.knopf) < 32) beenden(); return; } if (hisst) return; const m = masse(); if (fragen) { if (Math.hypot(x - tippMitte()[0], y - tippMitte()[1]) < 30) { hilfe(); return; } const p = antworten(m).find(p => Math.abs(x - p.x) < p.b / 2 && Math.abs(y - p.y) < p.h / 2 + 4); if (p) antworte(p.i); return; }
    const k = knoepfe(m).find(k => Math.abs(x - k.x) < k.b / 2 + 3 && Math.abs(y - k.y) < k.h / 2 + 4);
    if (k) { if (k.n === "hiss") hissen(); else if (k.n === "tipp") hilfe(); else { const p = mische(hand.map(s => s.platz)); hand.forEach((s, i) => { s.platz = p[i]; }); } return; }
    const s = hand.find(s => Math.abs(x - s.x) < s.g / 2 + 4 && Math.abs(y - s.y) < s.g / 2 + 4); if (s) { zug = { s, x0: x, y0: y, dx: x - s.x, dy: y - s.y, zieht: false }; try { cv.setPointerCapture(e.pointerId); } catch { /* egal */ } }
  },
  bew(x, y) { if (!zug || hisst) return; if (!zug.zieht && Math.hypot(x - zug.x0, y - zug.y0) > 9) zug.zieht = true; if (zug.zieht) ziehe(x, y); },
  los(ok) { const z = zug; zug = null; if (z && ok && !z.zieht && !hisst) { legeAb(z.s); meldung = null; } } });
  const lw = starteLeinwand(cv, { groesse(b, h) { W = b; H = h; }, zeichne(dt) {
    UHR += dt; schritt(dt); const m = masse(); planet(m); const f = mast(m); for (const q of funken) { const t = UHR - q.t; g.globalAlpha = 1 - t; g.fillStyle = q.f; g.beginPath(); g.arc(q.x + q.vx * t, q.y + q.vy * t + 30 * t * t, 2.4, 0, 7); g.fill(); } g.globalAlpha = 1;
    const aus = ende && UHR - ende.t > 1.8; if (!aus) { steine(m, f); unten(m); kopf(); }
    const dran = fragen && !ende ? gelegt.indexOf(fragen[fragNr]?.v) : fragen ? -1 : gelegt.length; if (sprich.text && !ende && !hisst) { const [kx, ky, kr] = f.katze, b = Math.min(176, W * .44), x = Math.min(kx - b * .45, W - 12 - b), h = 54; sprechblase(g, sprich.text, x, ky - kr * 1.55 - h - 12, b, h, clamp(sprich.seit / .2), kx, ky, 16); }
    leiste(g, W, H, UHR, { katze: false, tippOrt: tippMitte(), tipp: !ende && !hisst, punkte: Array.from({ length: RUNDEN }, (_, i) => i === dran ? "jetzt" : gelegt[i] ? !!gelegt[i].rein : "offen"), ende: !!aus });
    if (aus) ende.knopf = schlussBild(g, W, H, UHR, UHR - ende.t - 1.8, { satz: zielHoch >= 1 ? "Die Flagge weht ganz oben!" : "Unsere Flagge weht!", k: sterne(), n: RUNDEN, guete: gueteVon(gelegt.map(w => (w.fehler || 0) + (fragen?.find(q => q.v === w)?.fehler || 0) + (fragen?.find(q => q.v === w)?.tipp ? 1 : 0))), von: f.katze });
  } });
  lw.los();
  return {
    stop() { lw.stop(); ab(); }, weiter: beenden,
    // für Tests
    zustand: () => { const m = masse(); return { spiel: "wortlegen", hand: hand.map(s => ({ z: s.z, platz: s.platz, x: s.x, y: s.y, liegt: reihe.includes(s) })), reihe: reihe.map(s => s.z).join(""), buch: buch.size, ziel: ziel && { wort: ziel.wort, frage: ziel.frage }, kopf: kopfText, gelegt: gelegt.map(w => w.wort), hoch, zielHoch, hisst: !!hisst, meldung: meldung && UHR - meldung.t < 1.6 ? meldung.text : null, tipp, leuchtet: tippStein && !reihe.includes(tippStein) ? tippStein.z : null, gewusst, sterne: sterne(), abfrage: fragen && fragen[fragNr] && !ende ? { nr: fragNr, wort: fragen[fragNr].v.wort, w: fragen[fragNr].w, ok: fragen[fragNr].ok, wahl: fragen[fragNr].wahl ?? null, raus: fragen[fragNr].raus || [], knoepfe: antworten(m).map(p => [p.x, p.y]) } : null, ende: !!ende, knopf: ende?.knopf, knoepfe: Object.fromEntries(knoepfe(m).map(k => [k.n, [k.x, k.y]])) }; },
    kennt: w => buch.has(grund(w)),
  };
}
