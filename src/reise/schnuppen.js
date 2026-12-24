// 653 Entwurf „Sternschnuppen“ (Idee vom 22.12.): oben steht ein Wort, vier Übersetzungen fallen als Sternschnuppen vom Himmel. Die richtige antippen, bevor sie
// verglüht: sie fliegt in die Laterne der Katze, und das Polarlicht wird heller. Verpasste Wörter kommen am Ende noch einmal. Mit der Zeit fallen sie schneller.
import { clamp, hsl, lerp, machSterne, mische, sterneMalen } from "./spielbau.js";
import { machWertung, waehlePaare } from "./paarspiel.js";
import { kurzeZuerst, steinText, weich } from "./paarbuehne.js";
import { UNTEN, frageSchild, licht, spielRahmen, tonRgb } from "./spielrahmen.js";

export const SN_RUNDEN = 10, SN_JE = 4, TOENE = [44, 330, 176, 262];
/** Sternschnuppen einer Runde: welche Wörter, in welcher Spalte (0/1), wie viel später (Anteil der Flugzeit); in einer Spalte nie dicht hintereinander */
export function planeSchauer(p, n, je = SN_JE) { const w = mische([p, ...mische(Array.from({ length: n }, (_, i) => i).filter(i => i !== p)).slice(0, je - 1)]), erst = Math.random() < .5 ? 0 : 1; return w.map((q, i) => ({ p: q, spalte: (i + erst) % 2, ab: i * .17 })); }

export function starteSchnuppen(cv, inhalt, cb = {}) {
  return spielRahmen(cv, cb, R => {
    const g = R.g, paare = waehlePaare(kurzeZuerst(inhalt.paare), 16), n = Math.min(SN_RUNDEN, paare.length), wertung = machWertung(paare.map(p => p.key)), stand = Array(n).fill("offen"), HST = machSterne(170), warte = Array.from({ length: n }, (_, i) => i), nochmal = new Set(), falschBei = new Set();
    let S = [], p = -1, t0 = 1.2, dauer = 7.6, pause = 1.2, richtung = Math.random() < .5 ? -1 : 1, tipp = 0, hell = 0, zahl = 0; const flug = [];
    R.sag("Fang die richtige Sternschnuppe!", 3.6, .3);
    function neueRunde() { p = warte.shift(); if (p == null) { p = -1; R.froh = R.UHR; R.schluss("Meine Laterne ist voll Sternenlicht!", 4); return; } richtung = -richtung; t0 = R.UHR; tipp = 0; pause = 0; const TT = mische(TOENE); S = planeSchauer(p, paare.length).map((s, i) => ({ ...s, h: TT[i], dx: (Math.random() - .5) * 6 })); }
    function M() { const { W, H } = R, bb = Math.min(W, 620), boden = H - UNTEN - 26; return { bb, boden, oben: 128, b: Math.min(bb * .39, 200), h: 46, laterne: [W / 2 + bb * .31, H - UNTEN - 6] }; }
    /** Ort einer Sternschnuppe: u 0 … 1 vom Schild bis zum Horizont; alle einer Runde fliegen gleich schräg */
    function ort(m, s) { const u = (R.UHR - t0) / dauer - s.ab, schraeg = m.bb * .045; return { u, x: R.W / 2 + (s.spalte ? 1 : -1) * m.bb * .25 + s.dx + richtung * lerp(-schraeg, schraeg, u), y: lerp(m.oben + 12, m.boden, u) }; }
    function fange(s, o) {
      if (s.p === p) {
        wertung.richtig(paare[p].key); stand[p] = !tipp && !falschBei.has(p) && !nochmal.has(p); R.froh = R.UHR; flug.push({ x: o.x, y: o.y, h: s.h, t: R.UHR }); R.funken.streue(o.x, o.y, s.h, 30, 1.4); S.forEach(q => { q.aus = R.UHR; }); s.weg = true; zahl++; R.sag(`${paare[p].frage} – ${paare[p].antwort}`, 1.6); p = -1; pause = R.UHR + 1.3; dauer = Math.max(3.9, dauer - .42);
      } else { s.weg = true; falschBei.add(p); wertung.falsch(paare[p].key); R.uff = R.UHR; R.sag(`${paare[s.p].antwort} heißt ${paare[s.p].frage}`, 2.2); R.funken.streue(o.x, o.y, 350, 16, .7); dauer = Math.min(8.4, dauer + .5); }
    }
    function lauf() {
      if (R.fertig) return; if (p < 0) { if (R.UHR > pause) neueRunde(); return; } const m = M(), s = S.find(q => q.p === p); if (ort(m, s).u < 1) return;
      if (nochmal.has(p)) { stand[p] = false; wertung.tipp(paare[p].key); wertung.richtig(paare[p].key); } else { nochmal.add(p); warte.push(p); }   // verpasst: einmal kommt das Wort noch wieder
      R.uff = R.UHR; R.sag(`Verglüht! ${paare[p].frage} – ${paare[p].antwort}`, 2.4); S.forEach(q => { q.aus = R.UHR; }); p = -1; pause = R.UHR + 2.1; dauer = Math.min(8.4, dauer + .8);
    }

    // ── Bild ──
    function nacht(m) {
      const { W, H, UHR } = R, b = g.createLinearGradient(0, 0, 0, H); b.addColorStop(0, "#070b2e"); b.addColorStop(.55, "#17195a"); b.addColorStop(.86, "#4a2f86"); b.addColorStop(1, "#7d4a92"); g.fillStyle = b; g.fillRect(0, 0, W, H);
      g.save(); g.translate(W * .7, H * .3); g.rotate(-.7); g.scale(1, .24); licht(g, 0, 0, H * .62, "150,140,255", .3); g.restore(); sterneMalen(g, W, H * .8, HST, UHR);
      hell = lerp(hell, zahl / n, .03); if (hell > .02) for (const [k, h, y0, a] of [[0, 158, .4, .55], [1, 190, .5, .42], [2, 292, .34, .34]]) { const al = a * hell; for (let x = -20; x < W + 20; x += 7) { const y = H * y0 + Math.sin(x / W * 5 + UHR * .35 + k * 2) * 34 + Math.sin(x / W * 13 - UHR * .5 + k) * 9, hh = H * .2 * (.7 + .3 * Math.sin(x / W * 21 + UHR * .8 + k * 3)), v = g.createLinearGradient(0, y - hh, 0, y); v.addColorStop(0, hsl(h, 90, 65, 0)); v.addColorStop(.85, hsl(h, 90, 66, al * .5)); v.addColorStop(1, hsl(h, 90, 70, 0)); g.fillStyle = v; g.fillRect(x, y - hh, 7, hh); } }   // Polarlicht wächst mit jedem Fund
      const f = (x, k) => m.boden + [6, 26][k] - [30, 18][k] * Math.sin(x / W * (3.4 + k * 2.4) + k * 1.7) - 6 * Math.sin(x / W * 12 + k); for (const k of [0, 1]) { const v = g.createLinearGradient(0, m.boden - 40, 0, H); v.addColorStop(0, ["#352a72", "#241f5c"][k]); v.addColorStop(1, ["#1a1650", "#120f3c"][k]); g.fillStyle = v; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W + 8; x += 8) g.lineTo(x, f(x, k)); g.lineTo(W, H); g.fill(); }
    }
    function schnuppe(m, s) {
      const o = ort(m, s), { UHR } = R; if (o.u < -.02 || s.weg) return; const aus = s.aus ? clamp((UHR - s.aus) / .5) : 0, al = clamp((o.u + .02) / .07) * (1 - aus) * clamp((1.06 - o.u) / .1); if (al <= .01) return; const w0 = Math.atan2(1, richtung * .62), ex = -Math.cos(w0), ey = -Math.sin(w0), L = 190 * clamp(o.u * 5 + .3), hin = tipp && s.p === p ? .5 + .5 * Math.sin((UHR - tipp) * 6) : 0, heiss = clamp((o.u - .72) / .28), h = lerp(s.h, s.h > 200 ? 372 : 12, heiss);
      g.save(); g.globalAlpha = al; const v = g.createLinearGradient(o.x, o.y, o.x + ex * L, o.y + ey * L); v.addColorStop(0, hsl(h, 100, 78, .85)); v.addColorStop(.35, hsl(h, 100, 66, .35)); v.addColorStop(1, hsl(h, 100, 60, 0)); g.fillStyle = v; const nx = -ey, ny = ex; for (const [d, q, lang] of [[0, 17, 1], [-.27, 8, .62], [.25, 9, .74]]) { const X = o.x + d * m.b, zx = X + ex * L * lang, zy = o.y + ey * L * lang; g.beginPath(); g.moveTo(X + nx * q, o.y + ny * q); g.quadraticCurveTo((X + zx) / 2 + nx * q * .7, (o.y + zy) / 2 + ny * q * .7, zx, zy); g.quadraticCurveTo((X + zx) / 2 - nx * q * .7, (o.y + zy) / 2 - ny * q * .7, X - nx * q, o.y - ny * q); g.fill(); }   // drei Schweife, der mittlere am längsten
     
      if (Math.random() < .3 && !aus) R.funken.streue(o.x + ex * 30 + (Math.random() - .5) * m.b * .6, o.y + ey * 16, h, 1, .3);
      g.save(); g.translate(o.x, o.y); g.scale(1, .55); licht(g, 0, 0, m.b * .8, tonRgb(((h % 360) + 360) % 360), .75); if (hin) licht(g, 0, 0, m.b, "255,255,255", hin); g.restore(); const w = g.createLinearGradient(0, o.y - m.h / 2, 0, o.y + m.h / 2); w.addColorStop(0, "#fffdf4"); w.addColorStop(1, hsl(h, 95, 80)); g.fillStyle = w; g.beginPath(); g.roundRect(o.x - m.b / 2, o.y - m.h / 2, m.b, m.h, m.h / 2); g.fill(); g.translate(o.x, o.y); steinText(g, s, paare[s.p].antwort, m.b - 26, m.h - 8, "#2a1440", 23); g.restore();
    }
    function laterne(m) { const [x, y] = m.laterne; g.save(); g.translate(x, y); g.scale(1.75, 1.75); g.translate(-x, -y); const v = zahl / n, { UHR } = R; licht(g, x, y - 13, 26 + 60 * v, "255,220,120", .3 + .6 * v); const b = g.createLinearGradient(x - 11, 0, x + 11, 0); b.addColorStop(0, "rgba(200,225,255,.6)"); b.addColorStop(.5, "rgba(255,240,180,.35)"); b.addColorStop(1, "rgba(160,180,255,.55)"); g.fillStyle = b; g.beginPath(); g.roundRect(x - 11, y - 27, 22, 28, 7); g.fill(); for (let i = 0; i < zahl; i++) { g.fillStyle = hsl(44 + (i % 3) * 8, 100, 78); g.beginPath(); g.arc(x + Math.sin(i * 2.4 + UHR * .8) * 6.5, y - 5 - (i % 5) * 4.4 + Math.cos(UHR + i) * 1.2, 2.1, 0, 7); g.fill(); } g.fillStyle = "#8d86d8"; g.beginPath(); g.roundRect(x - 9, y - 32, 18, 6, 3); g.fill(); g.beginPath(); g.roundRect(x - 12, y - 1, 24, 5, 2.5); g.fill(); g.restore(); }
    function zeichne(dt) {
      lauf(); const m = M(), { UHR, W } = R; nacht(m); laterne(m); S.forEach(s => schnuppe(m, s)); if (p >= 0) frageSchild(g, W, paare[p].frage, clamp((UHR - t0) / .3));
      if (R.fertig) { if (Math.random() < dt * 5) { const x = Math.random() * W, h = TOENE[Math.random() * 4 | 0]; flug.push({ x, y: 40 + Math.random() * 120, h, t: UHR, zu: [x - 160, 300 + Math.random() * 160] }); } }
      for (let i = flug.length - 1; i >= 0; i--) { const f = flug[i], u = (UHR - f.t) / .85, [zx, zy] = f.zu || [m.laterne[0], m.laterne[1] - 24]; if (u >= 1) { flug.splice(i, 1); if (!f.zu) R.funken.streue(zx, zy, 45, 16, .7); continue; } const e = weich(clamp(u)), x = lerp(f.x, zx, e), y = lerp(f.y, zy, e) - (f.zu ? 0 : Math.sin(e * Math.PI) * 70); licht(g, x, y, 34, tonRgb(f.h), .95); licht(g, x, y, 13, "255,255,255", 1); if (Math.random() < .8) R.funken.streue(x, y, f.h, 2, .3); }
    }
    return { spielbar: n >= SN_JE, sterne: () => stand.filter(x => x === true).length, n: () => n, ergebnis: () => wertung.ergebnis(), punkte: () => stand, zeichne,
      ab(x, y) { if (p < 0) return; const m = M(), q = S.filter(s => !s.weg && !s.aus).map(s => ({ s, o: ort(m, s) })).filter(({ o }) => o.u > 0 && Math.abs(x - o.x) < m.b / 2 + 8 && Math.abs(y - o.y) < m.h / 2 + 16).sort((a, b) => Math.abs(a.o.y - y) - Math.abs(b.o.y - y))[0]; if (q) fange(q.s, q.o); },
      tipp() { if (p < 0 || tipp) return; tipp = R.UHR; wertung.tipp(paare[p].key); },
      zustand() { const m = M(), da = s => { if (!s || s.weg || s.aus) return null; const o = ort(m, s); return o.u > .06 && o.u < .92 ? [[o.x, o.y]] : null; }; return { spiel: "schnuppen", rest: warte.length + (p >= 0 ? 1 : 0), dauer, p, frage: paare[p]?.frage, taps: p >= 0 ? da(S.find(s => s.p === p)) : null, falsche: p >= 0 ? da(S.find(s => s.p !== p && !s.weg)) : null }; } };
  });
}
