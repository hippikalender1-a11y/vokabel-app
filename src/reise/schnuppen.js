// 660 „Sternschnuppen“ (Entwurf aus 653, neu nach den Rückmeldungen 654–659): oben steht ein Wort, Übersetzungen fliegen in einem endlosen Strom durchs Bild.
// Die richtige antippen, bevor sie hinausfliegt. Fliegt sie hinaus, zählt das Wort als gefehlt: der Strom hält an, das Wort fällt zu seiner Übersetzung herunter,
// und später kommt es zum Üben einmal wieder. Drei Welten wechseln sich ab; eine Welt liefert Bahn, Hintergrund, Bild eines Wortes und den Platz der Funde.
import { KOPF_Y, clamp, lerp, mische, rnd } from "./spielbau.js";
import { machWertung, waehlePaare } from "./paarspiel.js";
import { kurzeZuerst, weich } from "./paarbuehne.js";
import { hinweisWort } from "./tipp.js";
import { UNTEN, licht, spielRahmen, tonRgb } from "./spielrahmen.js";
import { asteroiden } from "./stromasteroiden.js";
import { raketen } from "./stromraketen.js";
import { sternbilder } from "./stromsternbilder.js";

// 679: mehr Wörter in kürzerer Zeit – gefragt wird möglichst ein Wort, dessen Übersetzung schon unterwegs ist: höchstens SN_WARTE s bis zum Antippen, dann noch mindestens SN_ZEIT s Zeit
export const SN_RUNDEN = 15, SN_WARTE = 2.2, SN_ZEIT = 3;
const DAUER = 2.8, EILE = 2.4, WELTEN = { sternbilder, asteroiden, raketen };
/** Sekunden für den Weg durchs Bild: mit jedem Fund ein wenig schneller, nach einem Fehler ein wenig langsamer */
export const flugdauer = (funde, fehler) => clamp(6 - .1 * funde + .25 * fehler, 4.6, 6.8);
/** Welches falsche Wort als Nächstes fliegt: möglichst eines, das nicht schon da ist oder eben da war – und davon eines aus warte, damit die nächsten Antworten schon unterwegs sind */
export function ablenker(anzahl, p, fliegen, letzte, warte) {
  const alle = mische(Array.from({ length: anzahl }, (_, i) => i).filter(i => i !== p)), neu = alle.filter(i => !fliegen.includes(i)), frei = neu.filter(i => !letzte.includes(i)), gut = frei.filter(i => warte.includes(i)), bald = neu.filter(i => warte.includes(i)); return [gut, warte.length < 4 ? bald : [], frei, neu, alle].find(l => l.length)[0];
}
let vorrat = [];   // die drei Welten wechseln sich zufällig ab; erst wenn alle dran waren, beginnt es von vorn

export function starteSchnuppen(cv, inhalt, cb = {}) {
  if (!vorrat.length) vorrat = mische(Object.keys(WELTEN)); const name = vorrat.pop();
  return spielRahmen(cv, cb, R => {
    const g = R.g, paare = waehlePaare(kurzeZuerst(inhalt.paare), 22), n = Math.min(SN_RUNDEN, paare.length), wertung = machWertung(paare.map(p => p.key)), stand = Array(n).fill("offen"), warte = Array.from({ length: n }, (_, i) => i), nochmal = new Set(), falschBei = new Set(), funde = [], flug = [];
    let S = [], p = -1, seit = 0, phase = 0, naechste = .05, bis = 0, zaehler = rnd(2), patzer = 0, dauer = flugdauer(0, 0), tempo = EILE, tipp = 0, halt = null, letzte = [];
    const welt = WELTEN[name](R, g), REIHE = welt.reihe, zeit = welt.zeit; R.sag(welt.auftakt, 3.6, .3);
    const da = q => S.some(s => s.p === q && !s.weg), wuchs = i => funde[i] ? weich(clamp((R.UHR - funde[i] - .85) / .7)) : 0;
    function M() { const { W, H } = R, bb = Math.min(W, 620); return { W, H, bb, boden: H - UNTEN - 26, oben: 128, b: Math.min(bb * .39, 200), h: 46, n, wuchs, ...welt.mass?.(bb) }; }
    const ort = (m, s) => { const u = phase - s.u0; return { u, ...welt.ort(m, s, u) }; };
    const tippbar = (m, o) => !o.aus && o.y > GLAS + 6 && Math.abs(o.x - m.W / 2) < m.W / 2 - m.b * .15;
    const sichtbar = m => S.filter(s => !s.weg && tippbar(m, ort(m, s))).length; let ohne = null;
    /** Sekunden, bis das Wort antippbar ist, und wie lange dann noch */
    function frist(m, s) { const t = dauer * zeit, da = phase - s.u0; let ab = null; for (let u = 0; u < 1.2; u += .02) { const o = welt.ort(m, s, da + u); if (ab == null) { if (tippbar(m, o)) ab = u; else if (o.aus) break; } else if (o.aus) return { ab: ab * t, zeit: (u - ab) * t }; } return { ab: ab == null ? 99 : ab * t, zeit: ab == null ? 0 : 9 }; }
    /** nächste Frage: am liebsten ein Wort, dessen Übersetzung gleich zu sehen ist; sonst eines, das noch nicht fliegt – es startet als Nächstes */
    function frage() {
      if (!warte.length) { p = -1; R.froh = R.UHR; R.schluss(welt.schluss, 4); return; }
      const m = M(), n = sichtbar(m); if (n < 2 && (ohne ??= R.UHR) > R.UHR - 1.6) { p = -1; return; } ohne = null;   // erst fragen, wenn mehrere Wörter zur Wahl stehen
      const L = S.filter(s => !s.weg && warte.includes(s.p)).map(s => ({ q: s.p, ...frist(m, s) })).filter(x => x.ab <= SN_WARTE && x.zeit >= SN_ZEIT); const gleich = L.filter(x => x.ab > .3), Q = gleich.length && Math.random() < .7 ? gleich : L; let i = L.length ? warte.indexOf(Q[rnd(Q.length)].q) : warte.findIndex(q => !da(q)); if (i < 0) { p = -1; return; }   // alle übrigen fliegen gerade hinaus: kurz warten
      bis = L.length ? -1 : 0; p = warte.splice(i, 1)[0]; seit = R.UHR; tipp = 0;
    }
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
      wertung.falsch(paare[p].key); if (!nochmal.has(p)) { nochmal.add(p); warte.push(p); stand[p] = false; } else funde.push(R.UHR + .8);   // zweimal verpasst: sein Platz füllt sich trotzdem (696) · 673: einmal verpasst ist frei, zweimal zählt als falsch
      halt = { t: R.UHR, p, x: o.x, y: Math.max(o.y, 172), s: { ...s, d: o.d } }; s.weg = true; p = -1; patzer++; R.sag("", 0); R.froh = -9;
    }
    function lauf(dt) {
      if (R.fertig) { phase += dt / (dauer * zeit) * tempo; return; }
      const m = M(); dauer = lerp(dauer, flugdauer(funde.length, patzer), .02); tempo = lerp(tempo, halt ? 0 : [EILE, 1.35][sichtbar(m)] || 1, 1 - Math.exp(-dt * (halt ? 10 : 3.2)));   // 681: sanft schneller und langsamer, kein Rucken
      phase += dt / (dauer * zeit) * tempo;
      if (halt) { if (R.UHR - halt.t > DAUER) { halt = null; S = []; naechste = phase + .02; letzte = []; frage(); } return; }
      S = S.filter(s => !s.weg && !ort(m, s).raus); if (p < 0) frage(); if (R.fertig) return;
      while (phase >= naechste) {
        naechste += REIHE; if (p >= 0 && bis-- === 0) { neu(p); continue; }
        neu(ablenker(paare.length, p, S.filter(s => !s.weg).map(s => s.p), letzte, warte));
      }
      const s = S.filter(q => q.p === p).at(-1); if (s) { const o = ort(m, s); if (o.aus) verpasst(s, o); }
    }
    const T = () => R.UHR - halt.t, ende = () => clamp((DAUER - T()) / .4);
    function schild(m, t, x, y, a) { g.save(); g.globalAlpha *= a; g.translate(x, y - (1 - a) * 10); welt.schild(m, t); g.restore(); }
    function treffen(m) {
      // die Übersetzung bleibt, wo sie ist (rückt nur ganz ins Bild), das gesuchte Wort fällt zu ihr herunter und federt kurz nach
      const t = T(), { W } = m, w = paare[halt.p], f = clamp((t - .15) / .5), n = clamp((t - .65) / .3), zy = halt.y - 56, y = lerp(KOPF_Y + 27, zy, f * f) - Math.sin(n * Math.PI) * 7, x = lerp(halt.x, clamp(halt.x, m.b / 2 + 12, W - m.b / 2 - 12), weich(clamp(t / .4))), auf = clamp(1 - Math.abs(t - .68) / .35);
      g.save(); g.globalAlpha = ende(); g.save(); g.translate(x, halt.y - 14); g.scale(1, .6); licht(g, 0, 0, 230, "255,225,160", .3 + auf * .6); g.restore(); g.save(); g.translate(x, halt.y); welt.platte(m, w.antwort, m.b, halt.s); g.restore(); schild(m, w.frage, W / 2, y, 1); g.restore();
      if (!halt.an && t > .65) { halt.an = 1; for (const q of [-1, -.4, .4, 1]) R.funken.streue(x + q * m.b * .45, halt.y - 28, 44, 9, .9); }
    }
    // Milchglas über dem Kopfbereich: Wörter dahinter sind nur noch weiche Farbflecke. 681: ohne den Bildschirm zu kopieren – das kostete die halbe Rechenzeit und ruckelte auf dem Handy
    const GLAS = KOPF_Y + 27 + 27 + 13;
    function milchglas(m, matt) {
      const { W } = m, h = GLAS, f = (welt.glas || "34,32,96").split(",").map(Number), ton = (l, al = 1) => `rgba(${f.map(x => Math.min(255, Math.round(x * l + 6 * l))).join()},${al})`; g.save(); const s = g.createLinearGradient(0, h - 8, 0, h + 16); s.addColorStop(0, "rgba(3,3,24,.5)"); s.addColorStop(1, "rgba(3,3,24,0)"); g.fillStyle = s; g.fillRect(0, h - 26, W, 42);
      g.beginPath(); g.roundRect(-2, -40, W + 4, h + 40, 26); g.clip(); const t = g.createLinearGradient(0, 0, W * .5, h); t.addColorStop(0, ton(.86)); t.addColorStop(1, ton(1.12)); g.fillStyle = t; g.fillRect(0, 0, W, h);
      for (const q of S) { if (q.weg) continue; const o = ort(m, q); if (o.y > h + 40 || o.y < -60) continue; g.save(); g.translate(o.x, o.y); g.scale(1, .5); licht(g, 0, 0, m.b * .62, tonRgb(welt.ton(q)), .4 * matt); g.restore(); }
      const r = g.createLinearGradient(0, h - 16, 0, h); r.addColorStop(0, "rgba(200,215,255,0)"); r.addColorStop(1, "rgba(200,215,255,.26)"); g.fillStyle = r; g.fillRect(0, h - 16, W, 16); const q = g.createLinearGradient(W * .1, 0, W * .55, h); q.addColorStop(0, "rgba(255,255,255,0)"); q.addColorStop(.5, "rgba(255,255,255,.07)"); q.addColorStop(.52, "rgba(255,255,255,0)"); g.fillStyle = q; g.fillRect(0, 0, W, h); g.restore();
    }
    function zeichne(dt) {
      lauf(dt); const m = M(), { UHR, W } = R; welt.hinter(m, dt * tempo); const matt = halt ? lerp(1, .14, clamp(T() / .45)) * ende() : 1;
      for (const s of S) {
        if (s.weg) continue; const o = ort(m, s), a = matt; if (a <= .01) continue;
        g.save(); g.globalAlpha = a; g.translate(o.x, o.y); if (tipp && s.p === p) licht(g, 0, 0, m.b, "255,255,255", .5 + .5 * Math.sin((UHR - tipp) * 6));
        welt.male(m, s, o, paare[s.p].antwort); g.restore();
      }
      milchglas(m, matt); if (p >= 0) schild(m, paare[p].frage, W / 2, KOPF_Y + 27, clamp((UHR - seit) / .3)); if (halt) treffen(m);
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
      tipp() { if (p < 0 || tipp) return null; falschBei.add(p); wertung.tipp(paare[p].key); return { worum: p, satz: hinweisWort(paare[p].antwort, S.filter(s => !s.weg).map(s => paare[s.p].antwort)), hilf: () => { tipp = R.UHR; } }; },
      raeume() { welt.raeume?.(); },
      zustand() {
        const m = M(), f = s => { if (!s) return null; const o = ort(m, s); return !o.aus && o.y > GLAS + 12 && o.x > 20 && o.x < R.W - 20 ? [[o.x, o.y]] : null; }, sucht = !halt && p >= 0;
        return { spiel: "schnuppen", welt: name, rest: warte.length + (p >= 0 || halt ? 1 : 0), frage: paare[p]?.frage, dauer, funde: funde.length, halt: !!halt, fliegen: S.length, sichtbar: sichtbar(m), taps: sucht ? f(S.find(s => s.p === p)) : null, falsche: sucht ? S.filter(s => s.p !== p).map(f).find(Boolean) || null : null };
      } };
  });
}
