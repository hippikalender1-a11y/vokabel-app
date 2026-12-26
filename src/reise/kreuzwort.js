// Spielstation Kreuzworträtsel als Raumstation: Wörter des Tages kreuzen sich. Oben steht die Frage zur gewählten Zeile.
// Neue Wörter: fertige Wörter antippen oder auf ihre Zeile ziehen. Bekannte Wörter: Buchstabensteine antippen, sie fliegen ins nächste freie Feld;
// die volle Zeile wird geprüft – Falsches fliegt zurück, Richtiges bleibt. Gelöst = in diesem Teil der Station geht das Licht an.
// Am Ende ergeben die nummerierten Felder ein weiteres Wort; gefragt ist seine Bedeutung. ★ = Wort ohne Fehler.
// Erster Fehler je Wort ist frei, der zweite zählt als falsch (673); Tipp legt den nächsten Buchstaben bzw. zeigt das richtige Wort. Zählt im Lernstand wie eine leichte Frage.
import { KOPF_H, KOPF_Y, SCHRIFT, clamp, frageSchild, hoereZeiger, lerp, licht, machSterne, mische, rnd, starteLeinwand, sterneMalen, textFeld, verwechselbar } from "./spielbau.js";
import { UNTEN, katzenPlatz, leiste, tippGetroffen } from "./paarbuehne.js";
import { wertungOk } from "./paarspiel.js";
import { schlussBild } from "./schlussbild.js";

/**
 * inhalt (spielstation.js): { R, C, woerter: [{ frage, antwort, sprache, z: [Zeichen], r, c, s: 0 → | 1 ↓, einsetzen }], weitere: [{ frage, antwort, z }], fragen: [alle Fragen] }
 * cb: { fertig({ sterne, fehler }) }
 */
export function starteKreuzwort(cv, inhalt, cb = {}) {
const g = cv.getContext("2d"), HSTERNE = machSterne(150);
let W = 390, H = 800, UHR = 0, K = null, beendet = false, satz = { t: "Welches Wort passt hier hinein?", ab: .5, bis: 5 }; const sag = (t, d = 2.4) => { satz = { t, ab: UHR, bis: UHR + d }; };
const sterneN = () => K.woerter.filter(w => w.geloest && !w.fehler && !w.tipp).length, beenden = () => { if (beendet) return; beendet = true; cb.fertig?.({ sterne: sterneN(), fehler: K.woerter.reduce((s, w) => s + w.fehler, 0), ergebnis: ergebnis() }); };
function ergebnis() { return K.woerter.map(w => ({ key: w.key, ok: wertungOk(w.fehler, w.tipp) })); }
const felderVon = q => q.z.map((_, i) => (q.r + (q.s ? i : 0)) + "," + (q.c + (q.s ? 0 : i)));

function aufbau() {
  const zellen = new Map(), { R, C } = inhalt;
  inhalt.woerter.forEach((q, i) => felderVon(q).forEach((k, j) => { const e = zellen.get(k) || { z: q.z[j], ww: [], licht: null, nr: null }; e.ww.push(i); zellen.set(k, e); }));
  K = { R, C, zellen, woerter: inhalt.woerter.map(q => ({ ...q, geloest: null, fehler: 0, tipp: false })), aktiv: 0, eingabe: [], steine: [], fluege: [], funken: [], ruck: null, pruef: null, bonus: null, ende: null, zieh: null, weiter: null };
  // Lösungswort: ein weiteres Wort, dessen Buchstaben alle im Gitter vorkommen
  const andere = mische(inhalt.weitere);
  for (const q of andere) {
    if (q.z.length < 3 || q.z.length > 6 || inhalt.fragen.length < 3) continue;
    const frei = mische([...zellen.keys()]), wahl = []; for (const b of q.z) { const i = frei.findIndex(k => zellen.get(k).z === b); if (i < 0) break; wahl.push(frei.splice(i, 1)[0]); }
    if (wahl.length === q.z.length) { wahl.forEach((k, i) => { zellen.get(k).nr = i + 1; }); K.bonus = { ...q, felder: wahl, t: null, wahl: mische([q.frage, ...mische(inhalt.fragen.filter(x => x !== q.frage)).slice(0, 2)]), falsch: new Set(), ok: null }; break; }
  }
  // Wörter zum Einsetzen, dazu zwei fremde – sonst bliebe am Ende nur eines übrig
  const ein = K.woerter.map((w, i) => ({ i, z: w.z })).filter(x => K.woerter[x.i].einsetzen);
  K.chips = mische([...ein, ...(ein.length ? andere.filter(q => q.frage !== K.bonus?.frage).slice(0, 2).map(q => ({ i: -1, z: q.z })) : [])]);
  waehle([...K.woerter.keys()].sort((a, b) => K.woerter[a].r + K.woerter[a].c - K.woerter[b].r - K.woerter[b].c)[0]);
}
const legen = () => !K.woerter[K.aktiv].einsetzen;
function waehle(i) {
  K.aktiv = i; K.pruef = null; const w = K.woerter[i], fs = felderVon(w);
  K.eingabe = fs.map(() => null);
  const fehlt = w.z.filter((_, j) => !K.zellen.get(fs[j]).licht), extra = [];
  for (let k = 0; k < 40 && extra.length < (fehlt.length > 4 ? 3 : 2); k++) { const b = fehlt[rnd(fehlt.length)], v = verwechselbar(b, w.sprache) || "aeirt", v1 = v[rnd(v.length)], z = b !== b.toLowerCase() ? v1.toUpperCase() : v1; if (!extra.includes(z) && !fehlt.includes(z)) extra.push(z); }
  K.steine = mische([...fehlt, ...extra]).map(z => ({ z, weg: false, t: UHR }));
}

// ---------- Maße ----------
function masse() {
  const unten = UNTEN + 2, ablageH = 112, ablageY = H - unten - ablageH, oben = KOPF_Y + KOPF_H + 16, hoch = ablageY - oben - 22;
  const cell = Math.min((W - 34) / K.C, hoch / K.R, W > 600 ? 62 : 47), x0 = (W - cell * K.C) / 2, y0 = oben + (hoch - cell * K.R) / 2 + 6;
  return { cell, x0, y0, ablageY, ablageH };
}
const mitte = (k, m = masse()) => { const [r, c] = k.split(",").map(Number); return [m.x0 + (c + .5) * m.cell, m.y0 + (r + .5) * m.cell]; };
function steinPlaetze(m = masse()) {
  const n = K.steine.length, g0 = 46, l = 8, je = Math.min(Math.floor((W - 20) / (g0 + l)), n > 6 ? Math.ceil(n / 2) : 6), zeilen = Math.ceil(n / je);
  return K.steine.map((_, i) => { const z = Math.floor(i / je), inZ = Math.min(je, n - z * je); return { x: W / 2 + (i % je - (inZ - 1) / 2) * (g0 + l), y: m.ablageY + m.ablageH / 2 + (z - (zeilen - 1) / 2) * (g0 + l), g: g0 }; });
}
function wortPlaetze(m = masse()) {
  const offen = K.chips.filter(x => x.i < 0 || !K.woerter[x.i].geloest), l = 8, h = 44; g.font = `800 18px ${SCHRIFT}`;
  const br = offen.map(x => g.measureText(x.z.join("")).width + 26), reihen = [[]]; let b = 0;
  offen.forEach((_, k) => { if (b + br[k] > W - 16 && reihen[reihen.length - 1].length) { reihen.push([]); b = 0; } reihen[reihen.length - 1].push(k); b += br[k] + l; });
  const hz = Math.min(h, (m.ablageH - 4) / reihen.length - 5), p = [];
  reihen.forEach((re, z) => { let x = W / 2 - (re.reduce((s, k) => s + br[k], 0) + l * (re.length - 1)) / 2; for (const k of re) { p.push({ chip: offen[k], x: x + br[k] / 2, y: m.ablageY + m.ablageH / 2 + (z - (reihen.length - 1) / 2) * (hz + 6), b: br[k], h: hz }); x += br[k] + l; } });
  return p;
}
function wahlPlaetze(m = masse()) { const b = Math.min((W - 32) / 3, 170); return K.bonus.wahl.map((t, i) => ({ t, x: W / 2 + (i - 1) * (b + 8), y: m.ablageY + 92, b, h: 42 })); }

// ---------- Spiel ----------
function lege(i) {   // Stein i ins nächste freie Feld der Zeile
  const st = K.steine[i]; if (!st || st.weg || K.pruef || K.weiter) return;
  const w = K.woerter[K.aktiv], fs = felderVon(w), j = fs.findIndex((k, n) => !K.zellen.get(k).licht && !K.eingabe[n]); if (j < 0) return;
  const p = steinPlaetze()[i], [x, y] = mitte(fs[j]); st.weg = true; K.eingabe[j] = { stein: i, da: UHR + .2 };
  K.fluege.push({ z: st.z, x0: p.x, y0: p.y, x1: x, y1: y, t: UHR, d: .2 });
  if (fs.every((k, n) => K.zellen.get(k).licht || K.eingabe[n])) K.pruef = { t: UHR + .32 };
}
function zurueck(j, langsam) {
  const e = K.eingabe[j]; if (!e) return; const p = steinPlaetze()[e.stein], [x, y] = mitte(felderVon(K.woerter[K.aktiv])[j]);
  K.eingabe[j] = null; K.fluege.push({ z: K.steine[e.stein].z, x0: x, y0: y, x1: p.x, y1: p.y, t: UHR, d: langsam ? .35 : .18, rueck: e.stein, rot: langsam });
}
function pruefe() {
  const w = K.woerter[K.aktiv], fs = felderVon(w); K.pruef = null;
  const falsch = K.eingabe.map((e, j) => e && K.steine[e.stein].z !== w.z[j] ? j : -1).filter(j => j >= 0);
  if (!falsch.length) return loese(K.aktiv);
  w.fehler++; K.ruck = { t: UHR, felder: falsch.map(j => fs[j]) }; for (const j of falsch) zurueck(j, true);
}
/** Tipp: Falsches fliegt zurück, der nächste richtige Buchstabe wird gelegt; beim Einsetzen und beim Lösungswort leuchtet das Richtige */
function tipp() {
  if (K.ende || K.weiter || K.pruef) return; if (K.bonus?.t) { K.bonus.hin = UHR; return; }
  const w = K.woerter[K.aktiv]; w.tipp = true; if (!legen()) { K.hin = { i: K.aktiv, t: UHR }; return; }
  K.eingabe.forEach((e, j) => { if (e && K.steine[e.stein].z !== w.z[j]) { K.steine[e.stein].weg = false; zurueck(j); } });
  const fs = felderVon(w), j = fs.findIndex((k, n) => !K.zellen.get(k).licht && !K.eingabe[n]), i = K.steine.findIndex(s => !s.weg && s.z === w.z[j]); if (j >= 0 && i >= 0) lege(i);
}
const leuchten = t => t == null ? 0 : clamp((3.5 - (UHR - t)) / .4) * (.6 + .35 * Math.sin((UHR - t) * 6));
function setzeWort(chip, ziel) {
  if (K.weiter || K.woerter[ziel].geloest || !K.woerter[ziel].einsetzen) return; if (ziel !== K.aktiv) waehle(ziel);
  if (chip.i === ziel) return loese(ziel);
  K.woerter[ziel].fehler++; K.ruck = { t: UHR, felder: felderVon(K.woerter[ziel]), chip };
}
function loese(i) {
  const w = K.woerter[i], fs = felderVon(w); w.geloest = UHR; K.eingabe = [];
  fs.forEach((k, j) => { const e = K.zellen.get(k); if (!e.licht) e.licht = UHR + j * .07; const [x, y] = mitte(k); for (let n = 0; n < 4; n++) { const a = Math.random() * 6.28, v = 20 + Math.random() * 60; K.funken.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: UHR + j * .07 }); } });
  K.woerter.forEach(q => { if (!q.geloest && felderVon(q).every(k => K.zellen.get(k).licht)) q.geloest = UHR; });
  K.weiter = { t: UHR + 1.7 }; sag(`${w.frage} – ${w.antwort}`, 1.9);
}
function naechstes() {
  K.weiter = null; const offen = K.woerter.map((_, i) => i).filter(i => !K.woerter[i].geloest);
  if (!offen.length) { if (K.bonus) { K.bonus.t = UHR; sag("Ein geheimes Wort! Was heißt es?", 5); } else K.ende = { t: UHR }; return; }
  const hell = i => felderVon(K.woerter[i]).filter(k => K.zellen.get(k).licht).length / K.woerter[i].z.length;   // weiter, wo schon am meisten Licht ist
  waehle(offen.sort((a, b) => hell(b) - hell(a))[0]);
}
function schritt() {
  if (K.pruef && UHR >= K.pruef.t) pruefe();
  if (K.weiter && UHR >= K.weiter.t) naechstes();
  for (const f of K.fluege) if (f.rueck != null && UHR - f.t >= f.d) { const s = K.steine[f.rueck]; if (s) s.weg = false; }
  K.fluege = K.fluege.filter(f => UHR - f.t < f.d); K.funken = K.funken.filter(f => UHR - f.t < .8);
  if (K.bonus?.ok && UHR - K.bonus.ok > 1.5 && !K.ende) K.ende = { t: UHR };
}

// ---------- Eingabe ----------
const trifft = (p, x, y) => Math.abs(x - p.x) < (p.b || p.g) / 2 + 4 && Math.abs(y - p.y) < (p.h || p.g) / 2 + 4;
function zelleBei(x, y) { const m = masse(), k = Math.floor((y - m.y0) / m.cell) + "," + Math.floor((x - m.x0) / m.cell); return K.zellen.has(k) ? k : null; }
function zeileUnter(z) { const k = zelleBei(z.x, z.y - 26) || zelleBei(z.x, z.y); if (!k) return null; const o = K.zellen.get(k).ww.filter(i => !K.woerter[i].geloest && K.woerter[i].einsetzen); return o.length ? (o.includes(K.aktiv) ? K.aktiv : o[0]) : null; }
const ab = hoereZeiger(cv, {
  ab(x, y, e) {
    if (K.ende) { if (K.ende.knopf && Math.abs(y - K.ende.knopf) < 32) beenden(); return; }
    if (tippGetroffen(W, H, x, y)) { tipp(); return; }
    if (K.bonus?.t) { if (K.bonus.ok || UHR - K.bonus.t < bonusDauer()) return; const p = wahlPlaetze().find(p => trifft(p, x, y)); if (p) { if (p.t === K.bonus.frage) K.bonus.ok = UHR; else K.bonus.falsch.add(p.t); } return; }
    if (K.weiter) return;
    if (legen()) { const i = steinPlaetze().findIndex(p => trifft(p, x, y)); if (i >= 0) return lege(i); }
    else { const p = wortPlaetze().find(p => trifft(p, x, y)); if (p) { K.zieh = { chip: p.chip, x0: x, y0: y, x, y, zieht: false }; try { cv.setPointerCapture(e.pointerId); } catch { /* egal */ } return; } }
    const k = zelleBei(x, y); if (!k) return;
    const j = felderVon(K.woerter[K.aktiv]).indexOf(k); if (j >= 0 && K.eingabe[j] && !K.pruef) return zurueck(j);
    const offen = K.zellen.get(k).ww.filter(i => !K.woerter[i].geloest); if (!offen.length) return;
    const n = offen.includes(K.aktiv) && offen.length > 1 ? offen.find(i => i !== K.aktiv) : offen[0]; if (n !== K.aktiv) waehle(n);
  },
  bew(x, y) { const z = K.zieh; if (!z) return; z.x = x; z.y = y; if (Math.hypot(x - z.x0, y - z.y0) > 10) z.zieht = true;
    const i = z.zieht ? zeileUnter(z) : null; if (i != null && i !== K.aktiv) waehle(i); },   // Kopf zeigt die Bedeutung der Zeile unter dem Wort
  los(ok) { const z = K.zieh; K.zieh = null; if (!z || !ok) return; if (!z.zieht) return setzeWort(z.chip, K.aktiv); const i = zeileUnter(z); if (i != null) setzeWort(z.chip, i); },
});

// ---------- Zeichnen ----------
const rrect = (x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
function text(t, x, y, fs, farbe, gew = 800, max = 1e9) { g.font = `${gew} ${fs}px ${SCHRIFT}`; const w = g.measureText(t).width; if (w > max) g.font = `${gew} ${fs * max / w}px ${SCHRIFT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = farbe; g.fillText(t, x, y); }
function hintergrund(m) {
  const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, "#070a26"); bg.addColorStop(.7, "#151447"); bg.addColorStop(1, "#1b1550"); g.fillStyle = bg; g.fillRect(0, 0, W, H);
  const n = g.createRadialGradient(W * .15, H * .3, 0, W * .15, H * .3, W * .8); n.addColorStop(0, "rgba(124,90,255,.17)"); n.addColorStop(1, "rgba(124,90,255,0)"); g.fillStyle = n; g.fillRect(0, 0, W, H);
  sterneMalen(g, W, H, HSTERNE, UHR);
  // Planet unter der Station: Bogen mit Lufthülle, oben etwas heller
  const R = W * 1.7, px = W * .42, py = m.ablageY - 14 + R, hu = g.createRadialGradient(px, py, R * .985, px, py, R * 1.05); hu.addColorStop(0, "rgba(110,160,255,.42)"); hu.addColorStop(1, "rgba(110,160,255,0)"); g.fillStyle = hu; g.beginPath(); g.arc(px, py, R * 1.05, 0, 7); g.fill();
  const pl = g.createRadialGradient(px, py, R * .72, px, py, R); pl.addColorStop(0, "#0c1036"); pl.addColorStop(.8, "#1c2a6b"); pl.addColorStop(1, "#33509c"); g.fillStyle = pl; g.beginPath(); g.arc(px, py, R, 0, 7); g.fill();
}
function aufbauten(m) {   // Sonnensegel und Antennen an den freien Enden der Wörter
  const benutzt = new Set(); let nr = 0;
  for (const w of K.woerter) for (const ende of [0, 1]) {
    const n = ende ? w.z.length : -1, r = w.r + (w.s ? n : 0), c = w.c + (w.s ? 0 : n), k = r + "," + c; if (benutzt.has(k) || K.zellen.has(k)) continue; benutzt.add(k);
    const x = m.x0 + (c + .5) * m.cell, y = m.y0 + (r + .5) * m.cell, s = m.cell; if (x - s * .5 < 2 || x + s * .5 > W - 2 || y - s * .5 < KOPF_Y + KOPF_H + 20 || y + s * .5 > m.ablageY - 4) continue;
    const an = !!w.geloest; g.save(); g.translate(x, y); g.rotate(w.s ? (ende ? Math.PI : 0) : (ende ? Math.PI / 2 : -Math.PI / 2));   // „oben“ zeigt von der Station weg
    g.strokeStyle = "#7c86ad"; g.lineWidth = 2.4; g.beginPath(); g.moveTo(0, s * .5); g.lineTo(0, -s * .05); g.stroke();
    const eng = w.s ? K.zellen.has(r + "," + (c - 1)) || K.zellen.has(r + "," + (c + 1)) : K.zellen.has((r - 1) + "," + c) || K.zellen.has((r + 1) + "," + c);   // kein Platz für Segel: Antenne
    if (nr++ % 3 !== 2 && !eng) { for (const q of [-1, 1]) { g.fillStyle = an ? "#3f7bd8" : "#23356f"; g.strokeStyle = an ? "#a9cbff" : "#5566a0"; g.lineWidth = 1.2; rrect(q > 0 ? s * .06 : -s * .44, -s * .24, s * .38, s * .4, 2); g.fill(); g.stroke();
      g.beginPath(); g.moveTo(q * s * .25, -s * .24); g.lineTo(q * s * .25, s * .16); g.moveTo(q * s * .06, -s * .04); g.lineTo(q * s * .44, -s * .04); g.stroke(); } }
    else { g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -s * .26); g.stroke(); const bl = an && Math.sin(UHR * 4 + nr) > 0; g.fillStyle = bl ? "#ff8fa0" : "#6d4a63"; g.beginPath(); g.arc(0, -s * .3, s * .07, 0, 7); g.fill(); g.strokeStyle = "#7c86ad"; g.lineWidth = 2; g.beginPath(); g.arc(0, -s * .1, s * .2, .3, Math.PI - .3); g.stroke(); }
    g.restore();
  }
}
function station(m) {
  const s = m.cell; aufbauten(m);
  for (const [d, f] of [[6, "#59648f"], [4.4, "#2f3866"]]) { g.fillStyle = f; for (const k of K.zellen.keys()) { const [x, y] = mitte(k, m); rrect(x - s / 2 - d + (d > 5 ? 0 : 0), y - s / 2 - d + (d > 5 ? -.8 : 0), s + 2 * d, s + 2 * d, 11); g.fill(); } }
  const akt = K.bonus?.t ? [] : felderVon(K.woerter[K.aktiv]), naechst = legen() && !K.weiter ? akt.find((k, j) => !K.zellen.get(k).licht && !K.eingabe[j]) : null;
  const rot = K.ruck && UHR - K.ruck.t < .45 ? K.ruck : null, fertig = !!K.bonus?.t || !!K.ende;
  for (const [k, e] of K.zellen) {
    const [x, y] = mitte(k, m), an = e.licht != null ? clamp((UHR - e.licht) / .3) : 0, istAkt = !K.weiter && akt.includes(k), i = s / 2 - 1.8, r = 7, wk = rot?.felder.includes(k) ? Math.sin((UHR - rot.t) * 48) * 3 * (1 - (UHR - rot.t) / .45) : 0;
    g.save(); g.translate(x + wk, y);
    const v = g.createLinearGradient(0, -i, 0, i); v.addColorStop(0, istAkt ? "#3a4190" : "#1a2152"); v.addColorStop(1, istAkt ? "#2a2f74" : "#0f1438"); g.fillStyle = v; rrect(-i, -i, 2 * i, 2 * i, r); g.fill();
    if (an > 0) { g.globalAlpha = an; const pu = fertig ? .5 + .5 * Math.sin(UHR * 3 - (x + y) * .02) : 0, w = g.createLinearGradient(0, -i, 0, i); w.addColorStop(0, "#fff3c9"); w.addColorStop(1, pu > .5 ? "#ffd67a" : "#ffcb63"); g.shadowColor = "rgba(255,205,100,.75)"; g.shadowBlur = 13 + pu * 9; g.fillStyle = w; rrect(-i, -i, 2 * i, 2 * i, r); g.fill(); g.shadowBlur = 0; g.globalAlpha = 1; }
    g.strokeStyle = rot?.felder.includes(k) ? "#ff6b81" : istAkt ? "#c3b8ff" : an ? "rgba(255,240,190,.9)" : "rgba(130,145,205,.5)"; g.lineWidth = istAkt || rot ? 2 : 1.2; rrect(-i, -i, 2 * i, 2 * i, r); g.stroke();
    if (k === naechst) { g.globalAlpha = .45 + .45 * Math.sin(UHR * 5); g.fillStyle = "#fff"; rrect(-i * .5, i * .58, i, 2.6, 1.3); g.fill(); g.globalAlpha = 1; }
    const j = akt.indexOf(k), ein = j >= 0 ? K.eingabe[j] : null;
    if (an > .4) text(e.z, 0, 1, s * .56, "#3a2404"); else if (e.licht != null) text(e.z, 0, 1, s * .56, "#fff"); else if (ein && UHR >= ein.da) text(K.steine[ein.stein].z, 0, 1, s * .56, "#fff");
    if (e.nr) text(String(e.nr), i - 6.5, -i + 8, 9.5, an ? "#8a5a00" : "#8fa0dd", 700);
    g.restore();
  }
}
const stein = (z, x, y, b, h, art) => { g.fillStyle = "rgba(0,0,0,.35)"; rrect(x - b / 2, y - h / 2 + 3, b, h, 11); g.fill(); const v = g.createLinearGradient(0, y - h / 2, 0, y + h / 2); v.addColorStop(0, art === "rot" ? "#d9576e" : "#6f63e0"); v.addColorStop(1, art === "rot" ? "#a83850" : "#4b40b0"); g.fillStyle = v; g.strokeStyle = art === "rot" ? "#ffb3bf" : "#b6acff"; g.lineWidth = 1.5; rrect(x - b / 2, y - h / 2, b, h, 11); g.fill(); g.stroke(); };
function ablage(m) {
  if (K.bonus?.t || K.ende) return;
  const blass = K.weiter ? .35 : 1;
  if (legen()) steinPlaetze(m).forEach((p, i) => { const s = K.steine[i]; g.globalAlpha = blass; if (s.weg) { g.strokeStyle = "rgba(182,172,255,.3)"; g.lineWidth = 1.2; rrect(p.x - p.g / 2, p.y - p.g / 2, p.g, p.g, 11); g.stroke(); } else { stein(s.z, p.x, p.y, p.g, p.g); text(s.z, p.x, p.y + 1, 24, "#fff"); } g.globalAlpha = 1; });
  else for (const p of wortPlaetze(m)) { if (K.zieh?.zieht && K.zieh.chip === p.chip) { g.strokeStyle = "rgba(182,172,255,.3)"; g.lineWidth = 1.2; rrect(p.x - p.b / 2, p.y - p.h / 2, p.b, p.h, 11); g.stroke(); continue; }
    const rot = K.ruck?.chip === p.chip && UHR - K.ruck.t < .45, dx = rot ? Math.sin((UHR - K.ruck.t) * 48) * 4 : 0; g.globalAlpha = blass; if (K.hin && K.hin.i === p.chip.i) licht(g, p.x, p.y, p.b * .9, "255,222,140", leuchten(K.hin.t)); stein("", p.x + dx, p.y, p.b, p.h, rot ? "rot" : ""); text(p.chip.z.join(""), p.x + dx, p.y + 1, 18, "#fff"); g.globalAlpha = 1; }
  if (K.zieh?.zieht) { const w = K.zieh.chip.z.join(""); g.font = `800 18px ${SCHRIFT}`; const b = g.measureText(w).width + 26, x = K.zieh.x, y = K.zieh.y - 26; stein("", x, y, b, 44); text(w, x, y + 1, 18, "#fff"); }
  for (const f of K.fluege) { const u = clamp((UHR - f.t) / f.d), e = u * (2 - u), x = lerp(f.x0, f.x1, e), y = lerp(f.y0, f.y1, e) - Math.sin(u * Math.PI) * 12, q = f.rueck != null ? lerp(m.cell - 4, 46, e) : lerp(46, m.cell - 4, e); stein(f.z, x, y, q, q, f.rot ? "rot" : ""); text(f.z, x, y + 1, q * .54, "#fff"); }
}
function kopf() {
  const w = K.woerter[K.aktiv], bo = K.bonus?.t, gel = !!K.weiter, pfeil = !bo && !gel;
  const t = bo ? (K.bonus.ok ? `${K.bonus.frage} – ${K.bonus.antwort}` : "Was heißt das?") : gel ? `${w.frage} – ${w.antwort}` : w.frage;
  const tw = frageSchild(g, W, t, { f: ["#4a63b4", "#293a80"], zustand: gel || K.bonus?.ok ? "gut" : "", dx: pfeil ? 9 : 0 });
  if (pfeil) text(w.s ? "↓" : "→", W / 2 - tw / 2 - 8, KOPF_Y + KOPF_H / 2, 18, "#cfd8ff", 700);
}
const bonusDauer = () => .6 + K.bonus.z.length * .22 + .4;
function bonusBild(m) {
  const b = K.bonus; if (!b?.t) return; const n = b.z.length, q = 42, l = 6, t = UHR - b.t;
  b.z.forEach((z, i) => { const u = clamp((t - .6 - i * .22) / .45), x1 = W / 2 + (i - (n - 1) / 2) * (q + l), y1 = m.ablageY + 30, [x0, y0] = mitte(b.felder[i], m), e = u * u * (3 - 2 * u);
    g.strokeStyle = "rgba(255,214,122,.4)"; g.lineWidth = 1.5; rrect(x1 - q / 2, y1 - q / 2, q, q, 9); g.stroke(); if (u <= 0) return;
    const x = lerp(x0, x1, e), y = lerp(y0, y1, e) - Math.sin(u * Math.PI) * 30, v = g.createLinearGradient(0, y - q / 2, 0, y + q / 2); v.addColorStop(0, "#fff3c9"); v.addColorStop(1, "#ffcb63"); g.shadowColor = "rgba(255,205,100,.7)"; g.shadowBlur = 12; g.fillStyle = v; rrect(x - q / 2, y - q / 2, q, q, 9); g.fill(); g.shadowBlur = 0; text(z, x, y + 1, 24, "#3a2404"); });
  const a = clamp((t - bonusDauer() + .2) / .3); if (a <= 0) return; g.globalAlpha = a;
  for (const p of wahlPlaetze(m)) { const ok = b.ok && p.t === b.frage, f = b.falsch.has(p.t); if (!ok && b.hin && p.t === b.frage) licht(g, p.x, p.y, p.b * .8, "255,222,140", leuchten(b.hin)); g.globalAlpha = a * (f ? .5 : 1); g.fillStyle = ok ? "rgba(0,229,212,.35)" : f ? "rgba(255,107,129,.3)" : "rgba(19,30,84,.97)"; g.strokeStyle = ok ? "#00e5d4" : f ? "#ff6b81" : "#8f80ff"; g.lineWidth = 2; rrect(p.x - p.b / 2, p.y - p.h / 2, p.b, p.h, 14); g.fill(); g.stroke(); textFeld(g, p.t, p.x, p.y + 1, p.b - 12, p.h - 6, 16); }
  g.globalAlpha = 1;
}
aufbau();
const lw = starteLeinwand(cv, { groesse(w, h) { W = w; H = h; }, zeichne(dt) {
  UHR += dt; schritt(); const m = masse();
  hintergrund(m); station(m);
  for (const f of K.funken) { const t = UHR - f.t; if (t < 0) continue; g.globalAlpha = 1 - t / .8; g.fillStyle = "#ffe6a0"; g.beginPath(); g.arc(f.x + f.vx * t, f.y + f.vy * t, 2.2 * (1 - t / .8) + .4, 0, 7); g.fill(); } g.globalAlpha = 1;
  ablage(m); if (!K.ende) { kopf(); bonusBild(m); }
  leiste(g, W, H, UHR, { text: UHR > satz.ab && UHR < satz.bis ? satz.t : "", seit: UHR - satz.ab, froh: !!K.weiter || !!K.bonus?.ok, uff: K.ruck && UHR - K.ruck.t < 1.1, tipp: !K.weiter && !K.bonus?.ok, punkte: K.woerter.map((w, i) => w.geloest ? !w.fehler && !w.tipp : i === K.aktiv ? "jetzt" : "offen"), ende: !!K.ende });
  if (K.ende) K.ende.knopf = schlussBild(g, W, H, UHR, UHR - K.ende.t, { satz: "In der Station brennt wieder Licht!", k: sterneN(), n: K.woerter.length, von: katzenPlatz(W, H) });
} });
lw.los();
return {
  stop() { lw.stop(); ab(); }, weiter: beenden,
  // für Tests
  zustand: () => ({ spiel: "kreuzwort", aktiv: K.aktiv, legen: legen(), felder: felderVon(K.woerter[K.aktiv]).map(k => ({ z: K.zellen.get(k).z, licht: !!K.zellen.get(k).licht, xy: mitte(k) })), eingabe: K.eingabe.map(e => e && K.steine[e.stein].z),
    steine: steinPlaetze().map((p, i) => ({ z: K.steine[i].z, weg: K.steine[i].weg, x: p.x, y: p.y })), woerter: K.woerter.map(w => ({ wort: w.z.join(""), geloest: !!w.geloest, fehler: w.fehler, einsetzen: w.einsetzen, felder: felderVon(w).map(k => mitte(k)) })),
    chips: wortPlaetze().map(p => ({ i: p.chip.i, wort: p.chip.z.join(""), x: p.x, y: p.y })), warten: !!K.weiter || !!K.pruef || !!K.fluege.length,
    bonus: K.bonus && { wort: K.bonus.z.join(""), frage: K.bonus.frage, t: !!K.bonus.t, bereit: !!K.bonus.t && UHR - K.bonus.t > bonusDauer(), ok: !!K.bonus.ok, wahl: wahlPlaetze() }, sterne: sterneN(), ergebnis: ergebnis(), ende: !!K.ende, knopf: K.ende?.knopf }),
};
}
