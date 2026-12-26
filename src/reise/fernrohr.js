// Spielstation „Fernrohr“ (nach dem Dobble-Prinzip, Bildidee des Nutzers): schwarzer Bildschirm, zwei runde Blickfelder untereinander, oben und unten
// angeschnitten. Darin dunkelblauer Himmel und groß je ein Planet mit Wörtern, oben die Frage-, unten die Antwortsprache. Genau ein Wort steht auf beiden.
// Nach dem Fund zieht in einem Feld (abwechselnd) das Weltall weiter und der nächste Planet fährt herein. Unten die Katze mit ihrem Teleskop.
// Allein, ohne Zeitdruck; ein falsches Paar wackelt nur, erst der zweite Fehler beim selben Wort zählt (paarspiel.js). Nur eine Zeichenfläche.
import { FELLE, katzeMalen } from "./weltraumkatze.js";
import { SCHRIFT, clamp, hoereZeiger, hsl, lerp, starteLeinwand, textFeld } from "./spielbau.js";
import { katzenPlatz } from "./paarbuehne.js";
import { schlussBild } from "./schlussbild.js";
import { zufall } from "./sterne.js";
import { baueKarten, machWertung, waehlePaare } from "./paarspiel.js";

const D_RUNDEN = 6, D_WOERTER = 14, PI = Math.PI, OBEN = 60, UNTEN = 92, LINIE = 8, ZEIGT = 1.35, SCHWENK = 1.7, weich = u => u * u * u * (u * (u * 6 - 15) + 10);
const FARBEN = [[264, 330, 232, 292], [188, 28, 152, 206]];
const LAGE = { 3: [[0, -.5, 1.1], [-.02, .02, 1.5], [0, .54, 1.1]], 4: [[0, -.62, .95], [-.05, -.2, 1.5], [.05, .22, 1.5], [0, .64, .95]], 5: [[0, -.67, .9], [-.42, -.24, .92], [.45, -.12, .86], [-.3, .26, 1.05], [.16, .67, .92]], 6: [[.06, -.7, .84], [-.46, -.33, .84], [.45, -.24, .84], [-.45, .11, .82], [.45, .27, .82], [-.05, .69, .88]] };
const STERNE = [0, 1].map(o => { const z = zufall(o * 91 + 17); return Array.from({ length: 80 }, () => [z(), z(), .5 + z() * z() * 1.5, .35 + z() * .65]); });

export function starteFernrohr(cv, inhalt, cb = {}) {
  const g = cv.getContext("2d"), paare = waehlePaare(inhalt.paare, D_WOERTER), je = clamp(Math.floor((paare.length + 1) / 2), 0, 6), RUNDEN = Math.min(D_RUNDEN, Math.max(3, paare.length)), spiel = je >= 3 ? baueKarten(paare.length, je, RUNDEN) : null;
  let W = 390, H = 800, UHR = 0, runde = 0, wahl = null, treffer = null, falsch = null, tipp = null, schwenk = null, ende = null, beendet = false, sauber = true; const stand = [], wertung = machWertung(spiel ? [...new Set(spiel.ziele)].map(i => paare[i].key) : []);
  const sterne = () => stand.filter(Boolean).length, beenden = () => { if (beendet) return; beendet = true; cb.fertig?.({ sterne: sterne(), fehler: 0, ergebnis: wertung.ergebnis() }); };
  // Karte nr gehört zum Blickfeld nr % 2; wo = Platz im Weltall dieses Blickfelds (in Blickfeld-Radien)
  const karten = (spiel?.karten || []).map((k, i) => { const z = zufall(i * 77 + 13), z2 = zufall(i * 31 + 7); return { nr: i, o: i % 2, h: FARBEN[i % 2][(i >> 1) % 4], sx: z() < .5 ? -1 : 1, wo: [0, 0], flecken: Array.from({ length: i % 2 ? 7 : 12 }, () => [z2(), z2(), z2(), z2()]),
    w: k.map((p, j) => { const auf = z() < .5, t = .8 + z() * .06, q = .88 + z() * .06, li = z() < .5; return { p, j, dreh: (z() - .5) * .2, gr: .9 + z() * .24, form: [auf ? t : 1, auf ? 1 : t, li ? 1 : q, li ? q : 1] }; }) }; });
  for (const o of [0, 1]) { let x = 0, y = 0; const z = zufall(o * 7 + 3); karten.filter(k => k.o === o).forEach((k, i) => { if (i) { x += ((i + o) % 2 ? 1 : -1) * 3.4; y += (z() - .5) * 1.5; } k.wo = [x, y]; }); }
  const text = (k, w) => (k.o ? paare[w.p].antwort : paare[w.p].frage), ZIEL = () => spiel.ziele[runde], imBild = o => karten[runde + ((runde + o) % 2)];
  // Maße: zwei gleich hohe Felder; der Kreis ist breiter als das Feld hoch, also oben und unten angeschnitten
  function M() { const h = Math.min((H - OBEN - UNTEN - LINIE) / 2, 520), r = Math.max(h * .54, Math.min(W / 2 - 3, h * .7)), y0 = OBEN + Math.max(0, (H - OBEN - UNTEN - LINIE - 2 * h) / 2); return { h, r, pr: Math.min(h / 2 - 9, r * .87), f: [y0, y0 + h + LINIE], c: [[W / 2, y0 + h / 2], [W / 2, y0 + h + LINIE + h / 2]], tipp: [W - 50, H - 26] }; }
  const ort = (k, w, m, x = 0, y = 0) => { const [a, b, c] = LAGE[je][w.j], [cx, cy] = m.c[k.o]; return { x: cx + x + a * k.sx * m.pr, y: cy + y + b * m.pr, b: c * m.pr * .98, h: clamp(m.pr * .25, 30, 52) }; };
  function tippeAn(k, w) {
    if (treffer || schwenk) return; const a = { k: k.nr, p: w.p }; if (!wahl || wahl.k === a.k) { wahl = wahl && wahl.p === a.p ? null : a; return; }
    if (wahl.p === a.p) { wertung.richtig(paare[a.p].key); stand[runde] = sauber; treffer = { p: a.p, t: UHR }; tipp = null; } else { sauber = false; wertung.falsch(paare[wahl.p].key); wertung.falsch(paare[a.p].key); falsch = { a: wahl, b: a, t: UHR }; } wahl = null;
  }
  const ab = hoereZeiger(cv, { ab(x, y) {
    if (ende) { if (ende.knopf && Math.abs(y - ende.knopf) < 32) beenden(); return; } if (!spiel || treffer || schwenk) return; const m = M(); if (Math.abs(x - m.tipp[0]) < 50 && Math.abs(y - m.tipp[1]) < 26) { tipp = { t: UHR }; sauber = false; wertung.tipp(paare[ZIEL()].key); return; }
    let nah = null; for (const o of [0, 1]) { const k = imBild(o); for (const w of k.w) { const q = ort(k, w, m), d = Math.hypot(Math.max(0, Math.abs(x - q.x) - q.b / 2), Math.max(0, Math.abs(y - q.y) - q.h / 2)); if (d < 12 && (!nah || d < nah.d)) nah = { d, k, w }; } } if (nah) tippeAn(nah.k, nah.w); else wahl = null;
  } });

  // ── Zeichnen ──
  function planet(k, x, y, r) {
    g.save(); g.beginPath(); g.arc(x, y, r, 0, 7); g.clip(); const v = g.createRadialGradient(x - r * .42, y - r * .52, r * .08, x, y, r * 1.12); v.addColorStop(0, hsl(k.h + 12, 66, 61)); v.addColorStop(.5, hsl(k.h, 57, 42)); v.addColorStop(1, hsl(k.h - 14, 62, 19)); g.fillStyle = v; g.fillRect(x - r, y - r, 2 * r, 2 * r);
    k.flecken.forEach(([a, b, c, d], i) => { if (k.o) { g.strokeStyle = hsl(k.h + (a - .5) * 36, 60, b < .5 ? 66 : 30, .2); g.lineWidth = r * (.05 + c * .1); g.beginPath(); g.ellipse(x, y - r * 1.2 + (i + .4 + d * .4) * r * 2 / 7, r * 1.3, r * .3, -.1, 0, PI); g.stroke(); } else { const w = a * 6.28, e = Math.sqrt(b) * r * .94, q = r * (.05 + c * .12); g.fillStyle = hsl(k.h - 12, 60, 20, .3); g.beginPath(); g.ellipse(x + Math.cos(w) * e, y + Math.sin(w) * e, q, q * .84, w, 0, 7); g.fill(); } }); g.restore();
  }
  function flaeche(b, h, [ob, un, li, re], dy = 0) { const B = b / 2 * 1.05, Q = h / 2 * 1.08, P = [[-B * ob, -Q * li], [B * ob, -Q * re], [B * un, Q * re], [-B * un, Q * li]]; g.beginPath(); g.moveTo(0, (P[0][1] + P[1][1]) / 2 + dy); for (const i of [1, 2, 3, 0]) { const p = P[i], q = P[(i + 1) % 4]; g.arcTo(p[0], p[1] + dy, q[0], q[1] + dy, 11); } g.closePath(); }
  function wort(k, w, m, x, y, da) {
    const q = ort(k, w, m, x, y), v = treffer ? UHR - treffer.t : 0, aus = treffer?.aus ?? 1, ist = treffer?.p === w.p, gut = ist ? weich(clamp(v / .25)) * aus : 0, an = wahl && wahl.k === k.nr && wahl.p === w.p, f = falsch && UHR - falsch.t < .6 && [falsch.a, falsch.b].some(a => a.k === k.nr && a.p === w.p), hin = tipp && w.p === ZIEL() && k.nr === runde ? .5 + .5 * Math.sin((UHR - tipp.t) * 6) : 0, al = da * (treffer && !ist ? 1 - .76 * clamp(v / .35) * aus : 1); if (al <= .01) return;
    if (w.fuer !== m.pr) { w.fuer = m.pr; let s = clamp(m.pr * .142, 14, 28) * w.gr; for (; s > 9; s -= .5) { g.font = `800 ${s}px ${SCHRIFT}`; if (g.measureText(text(k, w)).width <= q.b - 26) break; } w.fs = s; }   // Schriftgröße nur einmal bestimmen
    g.save(); g.globalAlpha = al; g.translate(q.x + (f ? Math.sin((UHR - falsch.t) * 42) * 6 * (1 - (UHR - falsch.t) / .6) : 0), q.y); g.rotate(w.dreh); const s = 1 + (ist ? (.13 * gut + .05 * Math.exp(-v * 5) * Math.sin(v * 16) * aus) : 0) + (an ? .06 : 0); g.scale(s, s);
    const li = Math.max(gut, an ? .8 : 0, hin); if (li > .02) { const R = q.b * .85, gl = g.createRadialGradient(0, 0, q.h * .3, 0, 0, R), c = gut ? "255,255,255" : an ? "90,255,240" : "255,222,140"; gl.addColorStop(0, `rgba(${c},${.75 * li})`); gl.addColorStop(1, `rgba(${c},0)`); g.save(); g.scale(1, .62); g.fillStyle = gl; g.beginPath(); g.arc(0, 0, R, 0, 7); g.fill(); g.restore(); }
    g.fillStyle = "rgba(8,5,38,.38)"; flaeche(q.b, q.h, w.form, 4); g.fill(); const Q = q.h / 2, F = f ? ["#ff9aa8", "#ec4766"] : gut > .3 ? ["#ffffff", hsl(k.h, 95, 90)] : an ? ["#c9fffa", "#19e6d8"] : [hsl(k.h, 82, 95), hsl(k.h - 7, 66, 79)], vv = g.createLinearGradient(-q.b * .2, -Q, q.b * .2, Q); vv.addColorStop(0, F[0]); vv.addColorStop(1, F[1]); g.fillStyle = vv; flaeche(q.b, q.h, w.form); g.fill();
    g.font = `800 ${w.fs}px ${SCHRIFT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = f ? "#fff" : an ? "#04343a" : hsl(k.h - 6, 62, 20); g.fillText(text(k, w), 0, 1); g.textBaseline = "alphabetic"; g.restore();
  }
  function feld(o, m) {
    const [cx, cy] = m.c[o], r = m.r, k = imBild(o), s = schwenk?.o === o ? clamp((UHR - schwenk.t) / SCHWENK) : -1, neu = s >= 0 ? karten[k.nr + 2] : null, e = neu ? weich(s) : 0, cam = neu ? [lerp(k.wo[0], neu.wo[0], e), lerp(k.wo[1], neu.wo[1], e)] : k.wo, tempo = neu ? 30 * s * s * (1 - s) ** 2 : 0, vx = neu ? (neu.wo[0] - k.wo[0]) * tempo : 0, vy = neu ? (neu.wo[1] - k.wo[1]) * tempo : 0, wx = neu ? 0 : Math.sin(UHR * .5 + o) * 1.5, wy = neu ? 0 : Math.cos(UHR * .4 + o) * 1.5;
    g.save(); g.beginPath(); g.rect(0, m.f[o], W, m.h); g.clip(); g.beginPath(); g.arc(cx, cy, r, 0, 7); g.clip(); const b = g.createLinearGradient(0, cy - r, 0, cy + r); b.addColorStop(0, "#0a1440"); b.addColorStop(1, "#101c58"); g.fillStyle = b; g.fillRect(cx - r, cy - r, 2 * r, 2 * r);
    const L = r * 2.3; g.lineCap = "round"; for (const [a, c, d, al] of STERNE[o]) { const t = .55 + d * .22, X = ((a * L - (cam[0] * r - wx) * t) % L + L) % L - L / 2, Y = ((c * L - (cam[1] * r - wy) * t) % L + L) % L - L / 2, lx = vx * r * .012 * t, ly = vy * r * .012 * t; g.globalAlpha = al; if (Math.abs(lx) > 1.5) { g.strokeStyle = "#dfe8ff"; g.lineWidth = d * 1.3; g.beginPath(); g.moveTo(cx + X, cy + Y); g.lineTo(cx + X + lx, cy + Y + ly); g.stroke(); } else { g.fillStyle = "#fff"; g.beginPath(); g.arc(cx + X, cy + Y, d * .75, 0, 7); g.fill(); } } g.globalAlpha = 1;
    const auf = runde ? 1 : clamp((UHR - .2) / .5); for (const q of neu ? [k, neu] : [k]) { const x = (q.wo[0] - cam[0]) * r + wx, y = (q.wo[1] - cam[1]) * r + wy; if (Math.abs(x) > r + m.pr) continue; planet(q, cx + x, cy + y, m.pr); for (const w of q.w) wort(q, w, m, x, y, auf); }
    const v = g.createRadialGradient(cx, cy, r * .84, cx, cy, r); v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(.7, "rgba(0,0,0,.4)"); v.addColorStop(1, "#000"); g.fillStyle = v; g.fillRect(cx - r, cy - r, 2 * r, 2 * r); g.restore();   // weicher Rand wie beim Blick durchs Fernrohr
  }
  // ── unten: ein Stück Mondboden, darauf klein die Katze mit ihrem Teleskop; sie stellt die Frage und meldet den Fund ──
  function unten(m) {
    const y0 = H - UNTEN, kr = 14, kx = 30, froh = treffer && !schwenk, uff = falsch && UHR - falsch.t < 1.1, bo = x => H - 24 - 9 * Math.sin((x / W + .12) * PI) - 2.5 * Math.sin(x / W * 13); const v = g.createLinearGradient(0, H - 40, 0, H); v.addColorStop(0, "#39337c"); v.addColorStop(1, "#15133f"); g.fillStyle = v; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W + 6; x += 6) g.lineTo(x, bo(x)); g.lineTo(W, H); g.fill(); g.fillStyle = "rgba(10,8,46,.4)"; for (const [x, r] of [[.42, 9], [.63, 6], [.3, 4]]) { g.beginPath(); g.ellipse(W * x, bo(W * x) + 11, r * 1.7, r * .42, 0, 0, 7); g.fill(); }
    // Teleskop: schaut zu dem Blickfeld, das gerade schwenkt, sonst nach oben
    const tx = kx + 36, fy = bo(tx) + 4, ty = fy - 25, wi = -PI * .36 + (schwenk ? Math.sin(clamp((UHR - schwenk.t) / SCHWENK) * PI * 2) * .3 : 0) + Math.sin(UHR * .7) * .012; g.lineCap = "round"; g.strokeStyle = "#6d75c4"; g.lineWidth = 2.6; for (const d of [-9, 0, 9]) { g.beginPath(); g.moveTo(tx, ty); g.lineTo(tx + d, fy - Math.abs(d) * .15); g.stroke(); }
    g.save(); g.translate(tx, ty); g.rotate(wi); const t = g.createLinearGradient(0, -6, 0, 6); t.addColorStop(0, "#e6e9ff"); t.addColorStop(.5, "#a2aae8"); t.addColorStop(1, "#525aa6"); g.fillStyle = t; g.beginPath(); g.moveTo(-15, -3); g.lineTo(18, -6); g.lineTo(18, 6); g.lineTo(-15, 3); g.fill(); g.fillStyle = "#5d65b4"; g.beginPath(); g.roundRect(17, -7.2, 5, 14.4, 2); g.roundRect(-19, -3.6, 5, 7.2, 1.5); g.fill(); g.restore();
    if (ende) return;
    g.save(); g.translate(kx, bo(kx) + 4 - kr * 2.9 + (froh ? -Math.abs(Math.sin(UHR * 6)) * 4 : 0)); katzeMalen(g, kr, FELLE[0], { t: UHR, freut: froh, winkt: froh, sorge: uff ? .45 : 0, blinzelt: UHR % 3.7 < .12, blick: [.8, -.7], schweif: -1 }); g.restore();
    // Sprechblase: erst die Frage, bei einem Fund das Paar
    const aus = treffer?.aus ?? 0, frage = !treffer && !schwenk && !ende && (runde === 0 || falsch && UHR - falsch.t < 2.4), bx = tx + 26, bb = Math.min(W - bx - 12, 300), by = y0 + 8, txt = treffer && aus > 0 ? `${paare[treffer.p].frage} – ${paare[treffer.p].antwort}` : frage ? "Was haben sie gemeinsam?" : "", u = treffer ? weich(clamp((UHR - treffer.t - .08) / .22)) * aus : frage ? clamp((UHR - (runde ? falsch.t : .5)) / .3) : 0;
    if (txt && u > 0) { g.save(); g.globalAlpha = u; g.fillStyle = "#eef1ff"; g.beginPath(); g.roundRect(bx, by, bb, 34, 17); g.fill(); g.beginPath(); g.moveTo(bx + 6, by + 16); g.quadraticCurveTo(bx + 4, by + 30, bx - 9, by + 37); g.quadraticCurveTo(bx + 12, by + 38, bx + 26, by + 30); g.fill(); textFeld(g, txt, bx + bb / 2, by + 18, bb - 26, 30, treffer ? 19 : 16.5, "#15123f", 800); g.restore(); }
    if (!treffer && !ende) { const [a, b] = m.tipp; g.fillStyle = "#232a66"; g.beginPath(); g.roundRect(a - 36, b - 16, 72, 32, 16); g.fill(); textFeld(g, "Tipp", a, b + 1, 62, 28, 15, "#ffe39a", 700); }
    for (let i = 0; i < RUNDEN; i++) { const X = W / 2 + 14 + (i - (RUNDEN - 1) / 2) * 15, da = i < runde || (i === runde && treffer); g.fillStyle = da ? (stand[i] ? "#ffd76a" : "#8fa0dc") : i === runde ? "#ffffff" : "rgba(160,170,240,.35)"; g.beginPath(); g.arc(X, H - 11, da ? 4 : 3, 0, 7); g.fill(); }
  }
  if (!spiel) setTimeout(beenden, 0);
  const lw = starteLeinwand(cv, { groesse(w, h) { W = w; H = h; }, zeichne(dt) {
    if (!spiel) return; UHR += dt; const m = M(); if (treffer) treffer.aus = schwenk ? 1 - clamp((UHR - schwenk.t) / .35) : 1; if (treffer && !schwenk && !ende && UHR - treffer.t > ZEIGT) { if (runde + 1 < RUNDEN) schwenk = { t: UHR, o: runde % 2 }; else ende = { t: UHR }; } if (schwenk && UHR - schwenk.t >= SCHWENK) { schwenk = null; treffer = null; runde++; sauber = true; tipp = null; }
    g.fillStyle = "#000"; g.fillRect(0, 0, W, H); feld(0, m); feld(1, m); unten(m); if (ende) ende.knopf = schlussBild(g, W, H, UHR, UHR - ende.t, { satz: "Was für eine Aussicht!", k: sterne(), n: RUNDEN, von: katzenPlatz(W, H) });
  } }); lw.los();
  return { stop() { lw.stop(); ab(); }, weiter: beenden, zustand: () => { const m = M(); return { spiel: "fernrohr", runde, runden: RUNDEN, ergebnis: wertung.ergebnis(), je, sterne: sterne(), frei: !!spiel && !treffer && !schwenk && !ende && UHR > .8, schwenk: schwenk ? (UHR - schwenk.t) / SCHWENK : 0, ende: !!ende, knopf: ende?.knopf, tipp: m.tipp, ziel: spiel?.ziele[runde], woerter: spiel && karten[runde + 1] ? [0, 1].flatMap(o => { const k = imBild(o); return k.w.map(w => { const q = ort(k, w, m); return { o, p: w.p, text: text(k, w), x: q.x, y: q.y, b: q.b, h: q.h }; }); }) : [] }; } };
}
