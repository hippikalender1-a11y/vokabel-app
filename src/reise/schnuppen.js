// 660 „Sternschnuppen“ (Entwurf aus 653, neu nach den Rückmeldungen 654–659): oben steht ein Wort, Übersetzungen fliegen in einem endlosen Strom durchs Bild.
// Die richtige antippen, bevor sie hinausfliegt. Fliegt sie hinaus, zählt das Wort als gefehlt: der Strom hält an, das Wort fällt zu seiner Übersetzung herunter,
// und später kommt es zum Üben einmal wieder. Drei Welten wechseln sich ab; eine Welt liefert Bahn, Hintergrund, Bild eines Wortes und den Platz der Funde.
import { KOPF_Y, clamp, lerp, mische, rnd } from "./spielbau.js";
import { machWertung, waehlePaare } from "./paarspiel.js";
import { kurzeZuerst, weich } from "./paarbuehne.js";
import { UNTEN, licht, spielRahmen, tonRgb } from "./spielrahmen.js";
import { asteroiden } from "./stromasteroiden.js";
import { raketen } from "./stromraketen.js";
import { sternbilder } from "./stromsternbilder.js";

export const SN_RUNDEN = 10, SN_ABSTAND = 5;
const DAUER = 2.8, WELTEN = { sternbilder, asteroiden, raketen };
/** Sekunden für den Weg durchs Bild: mit jedem Fund ein wenig schneller, nach einem Fehler ein wenig langsamer */
export const flugdauer = (funde, fehler) => clamp(7.6 - .2 * funde + .25 * fehler, 5.6, 8.2);
/** Welches falsche Wort als Nächstes fliegt: möglichst eines, das nicht schon da ist oder eben da war; warte = Wörter, die noch gefragt werden (gegen Ende nicht verbrauchen) */
export function ablenker(anzahl, p, fliegen, letzte, warte) {
  const alle = mische(Array.from({ length: anzahl }, (_, i) => i).filter(i => i !== p)), neu = alle.filter(i => !fliegen.includes(i)), frei = neu.filter(i => !letzte.includes(i)), gut = warte.length < 4 ? frei.filter(i => !warte.includes(i)) : frei; return [gut, frei, neu, alle].find(l => l.length)[0];
}
let vorrat = [];   // die drei Welten wechseln sich zufällig ab; erst wenn alle dran waren, beginnt es von vorn

export function starteSchnuppen(cv, inhalt, cb = {}) {
  if (!vorrat.length) vorrat = mische(Object.keys(WELTEN)); const name = vorrat.pop();
  return spielRahmen(cv, cb, R => {
    const g = R.g, paare = waehlePaare(kurzeZuerst(inhalt.paare), 16), n = Math.min(SN_RUNDEN, paare.length), wertung = machWertung(paare.map(p => p.key)), stand = Array(n).fill("offen"), warte = Array.from({ length: n }, (_, i) => i), nochmal = new Set(), falschBei = new Set(), funde = [], flug = [];
    let S = [], p = -1, seit = 0, phase = 0, naechste = .05, bis = 0, zaehler = rnd(2), patzer = 0, dauer = flugdauer(0, 0), tempo = 1, tipp = 0, halt = null, letzte = [];
    const welt = WELTEN[name](R, g), REIHE = welt.reihe, zeit = welt.zeit; R.sag(welt.auftakt, 3.6, .3);
    const da = q => S.some(s => s.p === q && !s.weg), wuchs = i => funde[i] ? weich(clamp((R.UHR - funde[i] - .85) / .7)) : 0;
    function M() { const { W, H } = R, bb = Math.min(W, 620); return { W, H, bb, boden: H - UNTEN - 26, oben: 128, b: Math.min(bb * .39, 200), h: 46, n, wuchs, ...welt.mass?.(bb) }; }
    const ort = (m, s) => { const u = phase - s.u0; return { u, ...welt.ort(m, s, u) }; };
    /** nächste Frage: ein Wort, dessen Übersetzung gerade nicht schon unterwegs ist; die richtige kommt als 1. bis 5. neues Wort */
    function frage() { if (!warte.length) { p = -1; R.froh = R.UHR; R.schluss(welt.schluss, 4); return; } let i = warte.findIndex(q => !da(q)); bis = rnd(SN_ABSTAND); if (i < 0) { i = Math.max(0, warte.indexOf(S.filter(s => !s.weg && warte.includes(s.p)).at(-1)?.p)); bis = -1; } p = warte.splice(i, 1)[0]; seit = R.UHR; tipp = 0; }   // bei sehr wenigen Wörtern fliegt schon alles: dann gilt das zuletzt gestartete
    function neu(q) { zaehler++; S.push({ p: q, i: zaehler, u0: phase, ph: Math.random() * 6.3, dx: (Math.random() - .5) * 8 }); letzte = [...letzte, q].slice(-5); }
    function fange(s, o) {
      if (s.p === p) {
        const h = welt.ton(s); wertung.richtig(paare[p].key); if (!nochmal.has(p)) stand[p] = !tipp && !falschBei.has(p);
        R.froh = R.UHR; flug.push({ x: o.x, y: o.y, i: funde.length, t: R.UHR, h }); funde.push(R.UHR); R.funken.streue(o.x, o.y, h, 30, 1.4); welt.treffer?.(o, M()); s.weg = true;
        R.sag(`${paare[p].frage} – ${paare[p].antwort}`, 1.8); frage();
      } else {
        s.weg = true; falschBei.add(p); wertung.falsch(paare[p].key); R.uff = R.UHR;
        R.sag(`${paare[s.p].antwort} heißt ${paare[s.p].frage}`, 2.2); R.funken.streue(o.x, o.y, 350, 16, .7); patzer++;
      }
    }
    function verpasst(s, o) {
      wertung.falsch(paare[p].key); if (!nochmal.has(p)) { nochmal.add(p); warte.push(p); stand[p] = false; }   // 673: einmal verpasst ist frei, zweimal zählt als falsch
      halt = { t: R.UHR, p, x: o.x, y: Math.max(o.y, 172), s: { ...s, d: o.d } }; s.weg = true; p = -1; patzer++; R.sag("", 0); R.froh = -9;
    }
    function lauf(dt) {
      if (R.fertig) { phase += dt / (dauer * zeit) * tempo; return; }
      const m = M(); dauer = lerp(dauer, flugdauer(funde.length, patzer), .02); tempo = lerp(tempo, halt ? 0 : 1, halt ? .16 : .12); phase += dt / (dauer * zeit) * tempo;
      if (halt) { if (R.UHR - halt.t > DAUER) { halt = null; S = []; naechste = phase + .02; letzte = []; frage(); } return; }
      if (p < 0) { frage(); return; }
      while (phase >= naechste) {
        naechste += REIHE; if (bis-- === 0) { neu(p); continue; }
        neu(ablenker(paare.length, p, S.filter(s => !s.weg).map(s => s.p), letzte, warte));
      }
      S = S.filter(s => !s.weg && !ort(m, s).raus); const s = S.filter(q => q.p === p).at(-1); if (s) { const o = ort(m, s); if (o.aus) verpasst(s, o); }
    }
    const T = () => R.UHR - halt.t, ende = () => clamp((DAUER - T()) / .4);
    function schild(m, t, x, y, a) { g.save(); g.globalAlpha *= a; g.translate(x, y - (1 - a) * 10); welt.schild(m, t); g.restore(); }
    function treffen(m) {
      // die Übersetzung bleibt, wo sie ist (rückt nur ganz ins Bild), das gesuchte Wort fällt zu ihr herunter und federt kurz nach
      const t = T(), { W } = m, w = paare[halt.p], f = clamp((t - .15) / .5), n = clamp((t - .65) / .3), zy = halt.y - 56, y = lerp(KOPF_Y + 27, zy, f * f) - Math.sin(n * Math.PI) * 7, x = lerp(halt.x, clamp(halt.x, m.b / 2 + 12, W - m.b / 2 - 12), weich(clamp(t / .4))), auf = clamp(1 - Math.abs(t - .68) / .35);
      g.save(); g.globalAlpha = ende(); g.save(); g.translate(x, halt.y - 14); g.scale(1, .6); licht(g, 0, 0, 230, "255,225,160", .3 + auf * .6); g.restore(); g.save(); g.translate(x, halt.y); welt.platte(m, w.antwort, m.b, halt.s); g.restore(); schild(m, w.frage, W / 2, y, 1); g.restore();
      if (!halt.an && t > .65) { halt.an = 1; for (const q of [-1, -.4, .4, 1]) R.funken.streue(x + q * m.b * .45, halt.y - 28, 44, 9, .9); }
    }
    // Milchglas über dem Kopfbereich: das Bild darunter wird stark verkleinert und wieder groß gezogen, danach getönt – Wörter dahinter sind nur noch Farbe
    const glasA = document.createElement("canvas"), glasB = document.createElement("canvas"), GLAS = KOPF_Y + 27 + 27 + 13;
    function milchglas(m) {
      const { W } = m, k = cv.width / W, h = GLAS, a = glasA.getContext("2d"), b = glasB.getContext("2d"), aw = Math.ceil(W / 7), ah = Math.ceil(h / 7), bw = Math.ceil(W / 34), bh = Math.ceil(h / 34); if (glasA.width !== aw) { glasA.width = aw; glasA.height = ah; glasB.width = bw; glasB.height = bh; }
      a.imageSmoothingQuality = b.imageSmoothingQuality = "high"; a.drawImage(cv, 0, 0, W * k, h * k, 0, 0, aw, ah); b.drawImage(glasA, 0, 0, bw, bh); a.drawImage(glasB, 0, 0, aw, ah);
      const form = () => { g.beginPath(); g.roundRect(-2, -40, W + 4, h + 40, 26); }; g.save(); const s = g.createLinearGradient(0, h - 8, 0, h + 16); s.addColorStop(0, "rgba(3,3,24,.5)"); s.addColorStop(1, "rgba(3,3,24,0)"); g.fillStyle = s; g.fillRect(0, h - 26, W, 42);
      form(); g.clip(); g.imageSmoothingQuality = "high"; g.drawImage(glasA, 0, 0, W, h); const t = g.createLinearGradient(0, 0, W * .5, h); t.addColorStop(0, `rgba(${welt.glas || "34,32,96"},.8)`); t.addColorStop(1, `rgba(${welt.glas || "34,32,96"},.58)`); g.fillStyle = t; g.fillRect(0, 0, W, h);
      const r = g.createLinearGradient(0, h - 16, 0, h); r.addColorStop(0, "rgba(200,215,255,0)"); r.addColorStop(1, "rgba(200,215,255,.26)"); g.fillStyle = r; g.fillRect(0, h - 16, W, 16); const q = g.createLinearGradient(W * .1, 0, W * .55, h); q.addColorStop(0, "rgba(255,255,255,0)"); q.addColorStop(.5, "rgba(255,255,255,.07)"); q.addColorStop(.52, "rgba(255,255,255,0)"); g.fillStyle = q; g.fillRect(0, 0, W, h); g.restore();
    }
    function zeichne(dt) {
      lauf(dt); const m = M(), { UHR, W } = R; welt.hinter(m, dt * tempo); const matt = halt ? lerp(1, .14, clamp(T() / .45)) * ende() : 1;
      for (const s of S) {
        if (s.weg) continue; const o = ort(m, s), a = matt; if (a <= .01) continue;
        g.save(); g.globalAlpha = a; g.translate(o.x, o.y); if (tipp && s.p === p) licht(g, 0, 0, m.b, "255,255,255", .5 + .5 * Math.sin((UHR - tipp) * 6));
        welt.male(m, s, o, paare[s.p].antwort); g.restore();
      }
      milchglas(m); if (p >= 0) schild(m, paare[p].frage, W / 2, KOPF_Y + 27, clamp((UHR - seit) / .3)); if (halt) treffen(m);
      for (let i = flug.length - 1; i >= 0; i--) {
        const f = flug[i], u = (UHR - f.t) / .85, [zx, zy] = welt.platz(m, f.i); if (u >= 1) { flug.splice(i, 1); R.funken.streue(zx, zy, f.h, 14, .6); continue; }
        const e = weich(clamp(u)), x = lerp(f.x, zx, e), y = lerp(f.y, zy, e) - Math.sin(e * Math.PI) * 50; licht(g, x, y, 34, tonRgb(f.h), .95); licht(g, x, y, 13, "255,255,255", 1); if (Math.random() < .8) R.funken.streue(x, y, f.h, 2, .3);
      }
    }
    return { spielbar: n >= 4, sterne: () => stand.filter(x => x === true).length, n: () => n, ergebnis: () => wertung.ergebnis(), punkte: () => stand, zeichne,
      ab(x, y) {
        if (halt) { if (T() > .9) halt.t = Math.min(halt.t, R.UHR - DAUER + .4); return; } if (p < 0) return; const m = M();
        const q = S.filter(s => !s.weg).map(s => ({ s, o: ort(m, s) })).filter(({ o }) => o.y > GLAS + 6 && Math.abs(x - o.x) < m.b / 2 + 8 && Math.abs(y - o.y) < m.h / 2 + 14).sort((a, b) => Math.hypot(a.o.x - x, a.o.y - y) - Math.hypot(b.o.x - x, b.o.y - y))[0]; if (q) fange(q.s, q.o);
      },
      tipp() { if (p < 0 || tipp) return; tipp = R.UHR; wertung.tipp(paare[p].key); },
      raeume() { glasA.width = glasB.width = 0; welt.raeume?.(); },
      zustand() {
        const m = M(), f = s => { if (!s) return null; const o = ort(m, s); return !o.aus && o.y > GLAS + 12 && o.x > 20 && o.x < R.W - 20 ? [[o.x, o.y]] : null; }, sucht = !halt && p >= 0;
        return { spiel: "schnuppen", welt: name, rest: warte.length + (p >= 0 || halt ? 1 : 0), frage: paare[p]?.frage, dauer, funde: funde.length, halt: !!halt, fliegen: S.length, taps: sucht ? f(S.find(s => s.p === p)) : null, falsche: sucht ? S.filter(s => s.p !== p).map(f).find(Boolean) || null : null };
      } };
  });
}
