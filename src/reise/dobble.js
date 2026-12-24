// Spielstation „Dobble“ (Doppelplaneten): zwei Planeten voller Wörter, oben die eine Sprache, unten die andere. Genau ein Wort steht auf beiden –
// einmal als Übersetzung. Beide antippen, dann rückt der untere Planet nach oben und ein neuer geht auf (so wechselt auch die Richtung).
// Allein und ohne Zeitdruck (Wunsch des Nutzers). Ein falsches Paar wackelt nur, erst der zweite Fehler zählt (paarspiel.js).
import { FELLE, kopfMalen } from "./weltraumkatze.js";
import { KOPF_H, KOPF_Y, clamp, endeBild, hoereZeiger, hsl, lerp, machSterne, punkte, schild, starteLeinwand, sterneMalen, textFeld } from "./spielbau.js";
import { zufall } from "./sterne.js";
import { baueKarten, machWertung, waehlePaare } from "./paarspiel.js";

export const D_RUNDEN = 6, D_WOERTER = 14;
const FARBEN = [262, 196, 322, 28, 150, 226, 285], PI = Math.PI, weich = u => u * u * (3 - 2 * u);
// Lage der Wörter auf dem Planeten in Radien (je nach Anzahl): Mitte, Breite; dazu eine kleine Drehung
const LAGE = { 3: [[0, -.5, 1.1], [-.02, .02, 1.5], [0, .54, 1.1]], 4: [[0, -.62, .95], [-.05, -.2, 1.5], [.05, .22, 1.5], [0, .64, .95]],
  5: [[0, -.67, .9], [-.42, -.24, .92], [.45, -.12, .86], [-.3, .26, 1.05], [.16, .67, .92]], 6: [[.05, -.71, .84], [-.47, -.33, .8], [.46, -.25, .82], [-.43, .13, .84], [.47, .26, .8], [-.06, .67, .9]] };

/** inhalt: { paare: [{ key, frage, antwort }] }; cb.fertig({ sterne, fehler, ergebnis }) */
export function starteDobble(cv, inhalt, cb = {}) {
  const g = cv.getContext("2d"), paare = waehlePaare(inhalt.paare, D_WOERTER), je = clamp(Math.floor((paare.length + 1) / 2), 0, 6), RUNDEN = Math.min(D_RUNDEN, Math.max(3, paare.length)), spiel = je >= 3 ? baueKarten(paare.length, je, RUNDEN) : null, HSTERNE = machSterne(170);
  let W = 390, H = 800, UHR = 0, runde = 0, wahl = null, treffer = null, falsch = null, tipp = null, wechsel = null, ende = null, beendet = false; const wertung = machWertung(spiel ? [...new Set(spiel.ziele)].map(i => paare[i].key) : []); let sterne = 0, sauber = true;
  const beenden = () => { if (beendet) return; beendet = true; cb.fertig?.({ sterne, fehler: 0, ergebnis: wertung.ergebnis() }); };
  const karten = (spiel?.karten || []).map((k, i) => { const z = zufall(i * 77 + 13); return { nr: i, sx: z() < .5 ? -1 : 1, sy: z() < .5 ? -1 : 1, h: FARBEN[i % FARBEN.length], saat: i * 31 + 7, w: k.map((p, j) => ({ p, j, dreh: (z() - .5) * .34, gr: .86 + z() * .28 })) }; });
  const M = () => { const oben = KOPF_Y + KOPF_H + 20, unten = H - 62, r = Math.min(W / 2 - 10, (unten - oben - 10) / 4, 230); const my = (oben + unten) / 2; return { r, y: [my - r - 4, my + r + 4], tipp: [W / 2, H - 32] }; };
  const text = (k, w) => (k.nr % 2 ? paare[w.p].antwort : paare[w.p].frage), ZIEL = () => spiel.ziele[runde];
  function tippeAn(k, w) {
    if (treffer || wechsel) return; const a = { k: k.nr, p: w.p }; if (!wahl || wahl.k === a.k) { wahl = wahl && wahl.p === a.p ? null : a; return; }
    if (wahl.p === a.p) { const key = paare[a.p].key; wertung.richtig(key); if (sauber) sterne++; treffer = { p: a.p, t: UHR }; tipp = null; }
    else { sauber = false; wertung.falsch(paare[wahl.p].key); wertung.falsch(paare[ZIEL()].key === paare[wahl.p].key ? "" : paare[a.p].key); falsch = { a: wahl, b: a, t: UHR }; }
    wahl = null;
  }
  const ort = (k, w, m, y) => { const [x, yy, b] = LAGE[je][w.j]; return { x: W / 2 + x * k.sx * m.r, y: y + yy * k.sy * m.r, b: b * m.r * .98, h: clamp(m.r * .25, 34, 50) }; };
  const ab = hoereZeiger(cv, { ab(x, y) {
    if (ende) { if (ende.knopf && Math.abs(y - ende.knopf) < 32) beenden(); return; } if (!spiel || treffer || wechsel) return; const m = M();
    if (Math.abs(x - m.tipp[0]) < 50 && Math.abs(y - m.tipp[1]) < 21) { tipp = { t: UHR }; sauber = false; wertung.tipp(paare[ZIEL()].key); return; }
    let nah = null; for (const o of [0, 1]) { const k = karten[runde + o]; for (const w of k.w) { const q = ort(k, w, m, m.y[o]), dx = Math.max(0, Math.abs(x - q.x) - q.b / 2), dy = Math.max(0, Math.abs(y - q.y) - q.h / 2), d = Math.hypot(dx, dy); if (d < 12 && (!nah || d < nah.d)) nah = { d, k, w }; } } if (nah) tippeAn(nah.k, nah.w); else wahl = null;
  } });

  // ── Zeichnen ──
  function planet(k, x, y, r) {
    const z = zufall(k.saat), sch = g.createRadialGradient(x, y, r * .9, x, y, r * 1.18); sch.addColorStop(0, hsl(k.h, 90, 65, .4)); sch.addColorStop(1, hsl(k.h, 90, 60, 0)); g.fillStyle = sch; g.beginPath(); g.arc(x, y, r * 1.18, 0, 7); g.fill();
    g.save(); g.beginPath(); g.arc(x, y, r, 0, 7); g.clip(); const v = g.createRadialGradient(x - r * .4, y - r * .5, r * .1, x, y, r * 1.15); v.addColorStop(0, hsl(k.h + 12, 62, 58)); v.addColorStop(.5, hsl(k.h, 56, 40)); v.addColorStop(1, hsl(k.h - 14, 62, 19)); g.fillStyle = v; g.fillRect(x - r, y - r, 2 * r, 2 * r);
    if (k.nr % 2) for (let i = 0; i < 7; i++) { const yy = y - r + (i + .4 + z() * .4) * r * 2 / 7; g.strokeStyle = hsl(k.h + (z() - .5) * 36, 60, z() < .5 ? 66 : 30, .2); g.lineWidth = r * (.05 + z() * .1); g.beginPath(); g.ellipse(x, yy - r * .22, r * 1.3, r * .3, -.1, 0, PI); g.stroke(); }
    else for (let i = 0; i < 12; i++) { const w = z() * 6.28, d = Math.sqrt(z()) * r * .92, q = r * (.05 + z() * .12), cx = x + Math.cos(w) * d, cy = y + Math.sin(w) * d; g.fillStyle = hsl(k.h - 12, 60, 22, .3); g.beginPath(); g.ellipse(cx, cy, q, q * .84, w, 0, 7); g.fill(); g.strokeStyle = hsl(k.h + 8, 65, 76, .22); g.lineWidth = q * .15; g.beginPath(); g.ellipse(cx, cy, q, q * .84, w, .3, 2.6); g.stroke(); }
    g.restore(); g.strokeStyle = hsl(k.h, 90, 84, .5); g.lineWidth = 1.6; g.beginPath(); g.arc(x, y, r - 1, PI * 1.05, PI * 1.7); g.stroke();
  }
  function wort(k, w, m, y, deck) {
    const q = ort(k, w, m, y), fremd = k.nr % 2 === 1, an = wahl && wahl.k === k.nr && wahl.p === w.p, gut = treffer?.p === w.p ? clamp((UHR - treffer.t) / .25) : 0, f = falsch && UHR - falsch.t < .6 && [falsch.a, falsch.b].some(a => a.k === k.nr && a.p === w.p), hin = tipp && w.p === ZIEL() && k.nr === runde ? .5 + .5 * Math.sin((UHR - tipp.t) * 6) : 0;
    const aus = treffer && treffer.p !== w.p ? 1 - .72 * clamp((UHR - treffer.t) / .3) : 1; g.save(); g.globalAlpha *= deck * aus; g.translate(q.x + (f ? Math.sin((UHR - falsch.t) * 42) * 6 * (1 - (UHR - falsch.t) / .6) : 0), q.y); g.rotate(w.dreh * (1 - gut)); const s = 1 + gut * .1 + (an ? .06 : 0); g.scale(s, s); const b = q.b, h = q.h;
    if (gut || an || hin) { g.shadowColor = gut ? "#ffd76a" : an ? "#8ff" : "#ffe39a"; g.shadowBlur = gut ? 22 : an ? 16 : 20 * hin; } g.fillStyle = gut ? "#ffd76a" : an ? "#eaffff" : fremd ? "rgba(6,34,56,.72)" : "rgba(14,12,50,.66)"; g.beginPath(); g.roundRect(-b / 2, -h / 2, b, h, h / 2); g.fill(); g.shadowBlur = 0; g.strokeStyle = f ? "#ff5d73" : gut || an ? "#fff" : hin > .05 ? "#ffe39a" : fremd ? "rgba(130,240,240,.55)" : "rgba(220,214,255,.42)"; g.lineWidth = f || hin > .05 ? 2.8 : 1.3; g.stroke();
    textFeld(g, text(k, w), 0, 1, b - 18, h - 4, clamp(m.r * .135, 15, 27) * w.gr, gut || an ? "#1a1440" : fremd ? "#b9fffb" : "#fff", 800); g.restore();
  }
  function karte(k, m, y, deck = 1) { if (!k || deck <= 0) return; g.save(); g.globalAlpha = deck; planet(k, W / 2, y, m.r); g.restore(); for (const w of k.w) wort(k, w, m, y, deck); }
  function strahl(m) {   // Licht zwischen den beiden gefundenen Wörtern
    const u = clamp((UHR - treffer.t - .1) / .35), P = [0, 1].map(o => { const k = karten[runde + o], w = k.w.find(q => q.p === treffer.p); return ort(k, w, m, m.y[o]); }), [a, b] = P; g.save(); g.globalCompositeOperation = "lighter"; g.lineCap = "round"; for (const [f, d] of [["rgba(255,205,100,.25)", 22], ["rgba(255,225,150,.6)", 9], ["#fff", 3]]) { g.strokeStyle = f; g.lineWidth = d; g.beginPath(); g.moveTo(a.x, a.y + a.h / 2); g.lineTo(lerp(a.x, b.x, u), lerp(a.y + a.h / 2, b.y - b.h / 2, u)); g.stroke(); }
    const z = zufall(5); for (let i = 0; i < 18; i++) { const q = z(), v = (UHR - treffer.t) * (30 + 60 * z()), w = z() * 6.28; if (q > u) continue; g.fillStyle = `rgba(255,235,170,${clamp(1.2 - (UHR - treffer.t))})`; g.beginPath(); g.arc(lerp(a.x, b.x, q) + Math.cos(w) * v, lerp(a.y, b.y, q) + Math.sin(w) * v, 1 + 2 * z(), 0, 7); g.fill(); } g.restore();
  }
  function kopf() {
    const p = treffer && paare[treffer.p], froh = !!treffer || !!wechsel, uff = falsch && UHR - falsch.t < 1.1; if (p) { const b = Math.min(W - 40, 330); schild(g, W / 2 - b / 2, KOPF_Y, b, KOPF_H, 25, "rgba(14,22,62,.96)", "#00e5d4"); textFeld(g, `${p.frage} – ${p.antwort}`, W / 2, KOPF_Y + KOPF_H / 2 + 1, b - 30, KOPF_H - 8, 22, "#fff", 900); }
    else { g.save(); g.translate(W / 2, KOPF_Y + 27); kopfMalen(g, 27, FELLE[0], { t: UHR, freut: froh, sorge: uff ? .45 : 0, blinzelt: UHR % 3.7 < .12, blick: [Math.sin(UHR * .8) * .6, .9] }); g.restore(); }
    punkte(g, W, RUNDEN, i => i < runde || (i === runde && treffer) ? "#00e5d4" : i === runde ? "#c9bfff" : "rgba(201,191,255,.35)"); g.textAlign = "right"; g.fillStyle = "#ffd76a"; g.font = "700 15px system-ui,sans-serif"; if (!p) g.fillText("★ " + sterne, W - 14, KOPF_Y + KOPF_H / 2 + 6);
  }
  if (!spiel) setTimeout(beenden, 0);
  const lw = starteLeinwand(cv, { groesse(w, h) { W = w; H = h; }, zeichne(dt) {
    if (!spiel) return; UHR += dt; const m = M(), weit = m.y[1] - m.y[0];
    if (treffer && UHR - treffer.t > 1.7 && !wechsel && !ende) { if (runde + 1 < RUNDEN) wechsel = { t: UHR }; else ende = { t: UHR }; } if (wechsel && UHR - wechsel.t > .75) { wechsel = null; treffer = null; runde++; sauber = true; tipp = null; }
    const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, "#080b2a"); bg.addColorStop(.6, "#1c1a55"); bg.addColorStop(1, "#33246e"); g.fillStyle = bg; g.fillRect(0, 0, W, H); sterneMalen(g, W, H, HSTERNE, UHR);
    if (wechsel) { const u = weich(clamp((UHR - wechsel.t) / .75)), alt = treffer; karte(karten[runde], m, m.y[0] - u * (weit * 1.25), 1 - clamp(u * 1.6 - .3)); treffer = u > .4 ? null : alt; karte(karten[runde + 1], m, m.y[1] - u * weit); treffer = null; karte(karten[runde + 2], m, m.y[1] + (1 - u) * (weit * 1.2), clamp(u * 1.5)); treffer = alt; }
    else { const auf = runde ? 1 : weich(clamp(UHR / .7)); karte(karten[runde], m, m.y[0] - (1 - auf) * weit * 1.2, auf); karte(karten[runde + 1], m, m.y[1] + (1 - auf) * weit * 1.2, auf); if (treffer) strahl(m); }
    kopf(); if (!treffer && !ende) { const [x, y] = m.tipp; schild(g, x - 44, y - 17, 88, 34, 17, "rgba(30,36,96,.9)", "rgba(255,215,106,.7)", 1.5); textFeld(g, "Tipp", x, y + 1, 80, 30, 15, "#ffe39a", 700); }
    if (ende) ende.knopf = endeBild(g, W, H, clamp((UHR - ende.t) / .5), "★".repeat(sterne) + "☆".repeat(RUNDEN - sterne));
  } }); lw.los();
  return { stop() { lw.stop(); ab(); }, weiter: beenden,
    zustand: () => { const m = M(); return { spiel: "dobble", runde, runden: RUNDEN, je, sterne, frei: !!spiel && !treffer && !wechsel && !ende, ende: !!ende, knopf: ende?.knopf, tipp: m.tipp, ziel: spiel?.ziele[runde], ergebnis: wertung.ergebnis(), woerter: spiel ? [0, 1].flatMap(o => { const k = karten[runde + o]; return k ? k.w.map(w => { const q = ort(k, w, m, m.y[o]); return { o, p: w.p, text: text(k, w), x: q.x, y: q.y, b: q.b, h: q.h }; }) : []; }) : [] }; } };
}
