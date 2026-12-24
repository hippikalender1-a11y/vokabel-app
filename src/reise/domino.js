// 653 Entwurf „Domino“ (Patience/Domino, Idee des Nutzers): zehn Module mit je zwei Wörtern werden zu einer Ringstation zusammengesetzt. Angelegt wird an beiden
// offenen Enden, immer Wort an Übersetzung; das letzte Modul schließt den Ring, und der Planet in der Mitte leuchtet auf.
// Modul antippen und dann das leuchtende Ende (oder hinziehen). Vier Module hat man vor sich, eines davon passt immer.
import { FELLE, katzeMalen } from "./weltraumkatze.js";
import { clamp, hsl, lerp, machSterne, mische, sterneMalen } from "./spielbau.js";
import { machWertung, waehlePaare } from "./paarspiel.js";
import { kurzeZuerst, steinText, weich } from "./paarbuehne.js";
import { FARBE, OBEN, UNTEN, kugel, licht, spielRahmen, tonRgb } from "./spielrahmen.js";

export const DO_MODULE = 10, DO_HAND = 4;
/** Hand auffüllen: rest = noch nicht gelegte Module (Nummern), passend = Nummern, die jetzt passen; eines davon ist danach sicher in der Hand */
export function fuelleHand(hand, rest, passend, zuf = Math.random) {
  const h = [...hand], frei = rest.filter(t => !h.includes(t));
  for (let i = 0; i < DO_HAND; i++) if (h[i] == null && frei.length) { const muss = h.some(t => t != null && passend.includes(t)) ? [] : frei.filter(t => passend.includes(t)), w = muss.length ? muss : frei, t = w[zuf() * w.length | 0]; frei.splice(frei.indexOf(t), 1); h[i] = t; }
  return h;
}
let letzterTon = 0;

export function starteDomino(cv, inhalt, cb = {}) {
  return spielRahmen(cv, cb, R => {
    const g = R.g, paare = waehlePaare(kurzeZuerst(inhalt.paare), DO_MODULE), n = paare.length - paare.length % 2, wertung = machWertung(paare.slice(0, n).map(p => p.key)), stand = Array(n).fill("offen"), unsauber = new Set(), HST = machSterne(110), ton = letzterTon = mische([18, 190, 300, 95].filter(t => t !== letzterTon))[0], start = Math.random() * n | 0, freund = 1 + (Math.random() * 3 | 0);
    // Modul t: Eingang = Übersetzung von t, Ausgang = Frage t + 1; gelegt sind lo … hi (fortlaufend, dürfen über n hinausgehen)
    const mod = i => ((i % n) + n) % n, T = Array.from({ length: n }, (_, t) => ({ t, ein: { p: t, s: 1 }, aus: { p: mod(t + 1), s: 0 } })), text = q => q.s ? paare[q.p].antwort : paare[q.p].frage;
    let lo = start, hi = start, hand = [null, null, null, null], wahl = null, griff = null, falsch = null, tipp = null; const zahl = () => hi - lo + 1, passend = () => [mod(hi + 1), mod(lo - 1)], gelegt = t => mod(t - lo) < zahl(), rest = () => T.map(x => x.t).filter(t => !gelegt(t));
    if (n >= 4) hand = fuelleHand(hand, rest(), passend()); R.sag("Leg Wort und Übersetzung aneinander!", 4.2, .4);

    function M() {
      const { W, H } = R, bb = Math.min(W, 560), unten = H - UNTEN - 6, hh = Math.min(74, (H - 200) * .115), y1 = unten - 2 * hh - 14, reihen = n / 2, th = Math.min((y1 - OBEN - 8) / reihen, 98), tb = bb * .385, y0 = OBEN + 4 + (y1 - OBEN - 8 - th * reihen) / 2;
      return { bb, hh, y1, th, tb, y0, reihen, mitte: [W / 2, y0 + th * reihen / 2] };
    }
    /** Platz k im Ring: rechte Spalte abwärts, linke aufwärts; kopf = Eingang unten */
    function ort(m, i) { const k = mod(i), re = k < m.reihen, z = re ? k : n - 1 - k, q = m.reihen > 1 ? (z / (m.reihen - 1)) * 2 - 1 : 0, aus = m.bb / 2 - 5 - m.tb / 2, inn = m.tb / 2 + 4; return { x: R.W / 2 + (re ? 1 : -1) * lerp(inn, aus, Math.sqrt(Math.max(0, 1 - q * q * .97))), y: m.y0 + (z + .5) * m.th, kopf: !re }; }
    const handOrt = (m, i) => ({ x: R.W / 2 + (i % 2 ? 1 : -1) * (m.bb / 4 - 1), y: m.y1 + 8 + (.5 + (i >> 1)) * (m.hh + 4) });
    const enden = () => zahl() < n ? [{ k: hi + 1, p: mod(hi + 1), vor: true }, { k: lo - 1, p: mod(lo), vor: false }] : [];

    function lege(t, e) {
      const x = T[t], passt = e.vor ? x.ein.p === e.p : x.aus.p === e.p; wahl = null; griff = null;
      if (!passt) { for (const p of new Set([e.p, e.vor ? x.ein.p : x.aus.p])) { wertung.falsch(paare[p].key); unsauber.add(p); } falsch = { t, t0: R.UHR }; R.uff = R.UHR; return; }
      const fuege = p => { wertung.richtig(paare[p].key); stand[p] = !unsauber.has(p); }; if (e.vor) hi++; else lo--; fuege(e.p); if (zahl() === n) fuege(mod(e.vor ? hi + 1 : lo));
      x.da = R.UHR; R.froh = R.UHR; if (tipp?.t === t) tipp = null; R.sag(`${paare[e.p].frage} – ${paare[e.p].antwort}`, 1.9); hand[hand.indexOf(t)] = null;
      if (zahl() === n) R.schluss("Der Ring ist zu – Licht an!", 4); else hand = fuelleHand(hand, rest(), passend());
    }
    // ── Bild ──
    function himmel(m) {
      const { W, H, UHR } = R, b = g.createLinearGradient(W * .2, 0, W * .8, H); b.addColorStop(0, "#0c1244"); b.addColorStop(.5, "#1b1454"); b.addColorStop(1, "#0a0a2c"); g.fillStyle = b; g.fillRect(0, 0, W, H); licht(g, W * .12, H * .22, m.bb * .75, "70,120,255", .28); licht(g, W * .92, H * .6, m.bb * .7, "210,80,190", .22); sterneMalen(g, W, H, HST, UHR);
      const an = R.fertig ? weich(clamp((UHR - R.fertig - .3) / 1.2)) : 0, voll = zahl() / n, [x, y] = m.mitte, r = m.bb * .17; licht(g, x, y, r * (2.2 + an * 2.4), tonRgb(ton), .16 + .22 * voll + .5 * an); g.save(); g.globalAlpha = .35 + .4 * voll + .25 * an; kugel(g, x, y, r, ton, 66, 34 + 18 * voll + 6 * an); g.beginPath(); g.arc(x, y, r, 0, 7); g.clip(); for (let i = 0; i < 6; i++) { g.fillStyle = hsl(ton + (i % 2 ? 24 : -20), 70, i % 2 ? 72 : 26, .2); g.beginPath(); g.ellipse(x + Math.sin(UHR * .15 + i * 2) * r * .3, y - r * .85 + i * r * .34, r * 1.1, r * .09, -.16, 0, 7); g.fill(); } g.restore();
    }
    /** Modul: eine Fläche, zwei Hälften; o.kopf = Eingang unten */
    function modul(x, X, Y, b, h, o = {}) {
      const [ob, un] = o.kopf ? [x.aus, x.ein] : [x.ein, x.aus], r = Math.min(17, h * .22), f = falsch?.t === x.t ? (R.UHR - falsch.t0) / .6 : 9; g.save(); g.translate(X + (f < 1 ? Math.sin(f * 25) * 7 * (1 - f) : 0), Y); g.scale(o.gr || 1, o.gr || 1);
      if (o.li > .02) { g.save(); g.scale(1, .72); licht(g, 0, 0, b * .85, o.c || "90,255,240", o.li); g.restore(); } g.fillStyle = "rgba(4,4,30,.36)"; g.beginPath(); g.roundRect(-b / 2, -h / 2 + 5, b, h, r); g.fill(); g.save(); g.beginPath(); g.roundRect(-b / 2, -h / 2, b, h, r); g.clip();
      for (const [q, y0] of [[ob, -h / 2], [un, 0]]) { const F = f < 1 ? FARBE.falsch : q.s ? FARBE.antwort : FARBE.frage, v = g.createLinearGradient(0, y0, b * .2, y0 + h / 2); v.addColorStop(0, F[0]); v.addColorStop(1, F[1]); g.fillStyle = v; g.fillRect(-b / 2, y0, b, h / 2 + .5); } const s = g.createLinearGradient(0, -5, 0, 5); s.addColorStop(0, "rgba(10,10,60,0)"); s.addColorStop(.5, "rgba(10,10,60,.4)"); s.addColorStop(1, "rgba(10,10,60,0)"); g.fillStyle = s; g.fillRect(-b / 2, -5, b, 10); g.restore();
      for (const [q, y0] of [[ob, -h / 4], [un, h / 4]]) { g.save(); g.translate(0, y0); steinText(g, q, text(q), b - 14, h / 2 - 5, f < 1 || q.s ? "#fff" : "#1d1650", 20); g.restore(); } g.restore();
    }
    function zeichne(dt) {
      const m = M(), { UHR } = R, q = 1 - Math.exp(-dt * 11), an = R.fertig ? UHR - R.fertig : 0, hb = m.bb / 2 - 9; himmel(m); const aktiv = wahl ?? griff?.t;
      if (!R.fertig) for (const e of enden()) { const o = ort(m, e.k); g.save(); g.translate(o.x, o.y); g.scale(1, .62); licht(g, 0, 0, m.tb * .74, "255,214,120", (aktiv != null ? .62 : .3) + .16 * Math.sin(UHR * 4 + e.k)); g.restore(); }   // freie Plätze an den Enden
      for (let i = lo; i <= hi; i++) {   // gelegte Module, dazwischen Lichtfugen
        const x = T[mod(i)], o = ort(m, i), z = { x: o.x, y: o.y, b: m.tb, h: m.th - 7 }; x.o ||= { ...z }; for (const e in z) x.o[e] = lerp(x.o[e], z[e], q); const welle = an ? Math.max(0, Math.cos(an * 3.2 - i / n * Math.PI * 2)) ** 6 : 0; modul(x, x.o.x, x.o.y, x.o.b, x.o.h, { kopf: o.kopf, li: Math.max(x.da ? .8 * (1 - clamp(UHR - x.da)) : 0, welle * .8), c: "255,225,150" });
      }
      for (let i = lo; i < hi + (zahl() === n ? 1 : 0); i++) { const a = ort(m, i), b = ort(m, i + 1); licht(g, (a.x + b.x) / 2, (a.y + b.y) / 2, 24, "255,235,170", .85); }
      hand.forEach((t, i) => { if (t == null) return; const x = T[t], z = handOrt(m, i), zieht = griff?.t === t && griff.weit; x.h ||= { x: z.x, y: z.y + 90 }; x.h.x = lerp(x.h.x, zieht ? griff.x : z.x, zieht ? 1 : q); x.h.y = lerp(x.h.y, zieht ? griff.y - 34 : z.y - (wahl === t ? 5 : 0), zieht ? 1 : q); x.o = { x: x.h.x, y: x.h.y, b: hb, h: m.hh }; if (!zieht) modul(x, x.h.x, x.h.y, hb, m.hh, { li: wahl === t ? .85 : tipp?.t === t ? .5 + .5 * Math.sin((UHR - tipp.t0) * 6) : 0, c: wahl === t ? "90,255,240" : "255,222,140" }); });
      if (griff?.weit) { const x = T[griff.t]; modul(x, x.h.x, x.h.y, hb, m.hh, { li: .7, gr: 1.03 }); }
      if (an > .3) for (const [i, d] of [[freund, -1], [freund % 3 + 1, 1]]) { const kr = m.hh * .4, e = weich(clamp((an - .3 - (d > 0 ? .2 : 0)) / .5)); g.save(); g.translate(R.W / 2 + d * m.bb * .2, m.y1 + 24 + kr + (1 - e) * 200 - Math.abs(Math.sin(UHR * 5 + d)) * 9 * e); katzeMalen(g, kr, FELLE[i], { t: UHR + d, freut: true, winkt: true, blick: [-d * .4, -.7], schweif: d }); g.restore(); }   // Freunde freuen sich, wo eben noch die Module lagen
      if (an > .4 && an < 3.4 && Math.random() < dt * 14) { const o = ort(m, Math.random() * n | 0); R.funken.streue(o.x, o.y, ton + Math.random() * 60, 12, 1.1); }
    }
    const endeBei = (x, y, extra = 0) => { const m = M(); return enden().map(e => ({ e, o: ort(m, e.k) })).map(q => ({ ...q, d: Math.max(Math.abs(x - q.o.x) / (m.tb / 2 + 8 + extra), Math.abs(y - q.o.y) / (m.th / 2 + 6 + extra)) })).filter(q => q.d < 1).sort((a, b) => a.d - b.d)[0]?.e; };
    return { spielbar: n >= 4, sterne: () => stand.filter(x => x === true).length, n: () => n, ergebnis: () => wertung.ergebnis(), punkte: () => stand, zeichne,
      groesse() { T.forEach(x => { x.o = x.h = null; }); },
      ab(x, y) { const m = M(), i = hand.findIndex((t, j) => { const o = handOrt(m, j); return t != null && Math.abs(x - o.x) < m.bb / 4 && Math.abs(y - o.y) < m.hh / 2 + 3; }); if (i >= 0) { griff = { t: hand[i], x0: x, y0: y, x, y, weit: false }; return; } const e = wahl != null && endeBei(x, y); if (e) lege(wahl, e); else wahl = null; },
      bew(x, y) { if (!griff) return; griff.x = x; griff.y = y; if (Math.hypot(x - griff.x0, y - griff.y0) > 9) { griff.weit = true; wahl = null; } },
      los(gut, x, y) { if (!griff) return; const q = griff; griff = null; if (!q.weit) { wahl = wahl === q.t ? null : q.t; return; } const e = gut && (endeBei(x, y - 34, 12) || endeBei(x, y)); if (e) lege(q.t, e); },
      tipp() { const t = hand.find(h => h != null && passend().includes(h)); if (t == null) return; tipp = { t, t0: R.UHR }; const p = t === mod(hi + 1) ? t : mod(lo); unsauber.add(p); wertung.tipp(paare[p].key); wahl = null; },
      zustand() {
        const m = M(), i = hand.findIndex(t => t != null && passend().includes(t)), j = hand.findIndex(t => t != null && !passend().includes(t)), h = k => { const o = handOrt(m, k); return [o.x, o.y]; }, z = i >= 0 ? ort(m, hand[i] === mod(hi + 1) ? hi + 1 : lo - 1) : null, z1 = ort(m, hi + 1);
        return { spiel: "domino", rest: n - zahl(), hand: hand.map(t => t != null && [text(T[t].ein), text(T[t].aus)]), taps: R.fertig || !z ? null : [h(i), [z.x, z.y]], falsche: j >= 0 && !R.fertig ? [h(j), [z1.x, z1.y]] : null };
      } };
  });
}
