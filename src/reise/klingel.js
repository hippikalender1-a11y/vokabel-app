// 667 „Klingeln“ (Reihum-Klingeln, Idee des Nutzers; Entwurf 653, neu nach 666): auf vier Plätzen werden reihum Karten aufgedeckt. Liegen ein Wort und seine
// Übersetzung offen, schnell klingeln – bevor die Katze es tut – und die beiden Karten antippen (oder erst wählen, dann klingeln). Zu früh geklingelt oder falsch
// gewählt kostet eine Karte. Das Tempo der Katze passt sich an. Eine Welt liefert Hintergrund, Kartenform und Farben der Klingel.
import { FELLE, katzeMalen, kopfMalen } from "./weltraumkatze.js";
import { SCHRIFT, clamp, lerp, mische } from "./spielbau.js";
import { machWertung, waehlePaare } from "./paarspiel.js";
import { kurzeZuerst, steinText, weich } from "./paarbuehne.js";
import { anfang } from "./tipp.js";
import { UNTEN, licht, spielRahmen } from "./spielrahmen.js";
import { KLINGEL_WELTEN } from "./klingelwelten.js";
import { nach, neon, pfotenAbdruck } from "./strombild.js";

export const KL_RUNDEN = 10, KL_MIN = 6;
const REIHE = [0, 1, 3, 2];
/**
 * nächste Karte. offen: [{ p, s } | null] × 4; platz = wohin; paarJetzt = es soll jetzt ein Paar entstehen; fertig = Set schon geholter Paare.
 * Ergebnis { p, s, mit: Platz des Partners | −1 }
 */
export function naechsteKarte(offen, platz, paarJetzt, fertig, n, zuf = Math.random) {
  const kann = paarJetzt ? offen.map((k, i) => ({ k, i })).filter(q => q.k && q.i !== platz && !fertig.has(q.k.p)) : [];
  if (kann.length) { const { k, i } = kann[zuf() * kann.length | 0]; return { p: k.p, s: 1 - k.s, mit: i }; }
  const weg = new Set(offen.filter(Boolean).map(k => k.p)), l = Array.from({ length: n }, (_, p) => p).filter(p => !weg.has(p)), neu = l.filter(p => !fertig.has(p)), w = neu.length && (zuf() < .8 || !offen.some(k => k && !fertig.has(k.p))) ? neu : l; return { p: w[zuf() * w.length | 0], s: zuf() < .5 ? 0 : 1, mit: -1 };
}
let letzteKatze = 0, vorrat = [];   // die Welten wechseln sich zufällig ab; erst wenn alle dran waren, beginnt es von vorn

export function starteKlingel(cv, inhalt, cb = {}) {
  if (!vorrat.length) vorrat = mische(Object.keys(KLINGEL_WELTEN)); const name = vorrat.pop();
  return spielRahmen(cv, cb, R => {
    const g = R.g, paare = waehlePaare(kurzeZuerst(inhalt.paare), 14), n = paare.length, RUNDEN = Math.min(KL_RUNDEN, n), wertung = machWertung(paare.map(p => p.key)), stand = Array(RUNDEN).fill("offen"), katze = letzteKatze = mische([1, 2, 3].filter(k => k !== letzteKatze))[0], fertig = new Set(), welt = KLINGEL_WELTEN[name](R, g);
    const offen = [null, null, null, null], weg = []; let nr = 0, naechst = 1, seit = 0, geplant = 3, paar = null, pause = null, ich = 0, sie = 0, reaktion = 5.4, takt = 2.3, schlag = -9, fehl = -9, wer = 0, strafe = null, v = 0, zaehler = 0, suche = null, erst = null; const unsauber = new Set(), SUCHZEIT = 9;
    const text = k => k.s ? paare[k.p].antwort : paare[k.p].frage; R.sag("Passt ein Paar? Klingeln, dann beide antippen!", 5, .4);
    function decke() {
      const zu = paar ? [paar.a, paar.b] : []; let i = offen.findIndex(k => !k); if (i < 0) do { i = REIHE[nr++ % 4]; } while (zu.includes(i));
      const k = naechsteKarte(offen, i, !paar && seit >= geplant, fertig, n); if (offen[i]) weg.push({ k: offen[i], i, t: R.UHR, zu: "unter" }); offen[i] = { p: k.p, s: k.s, f: Math.random() < .5 ? 0 : 1, t: R.UHR, w: (Math.random() - .5) * .05, k: zaehler++ }; seit++;
      if (k.mit >= 0) paar = { a: k.mit, b: i, p: k.p, t: R.UHR, tipp: 0 }; naechst = R.UHR + (offen.some(x => !x) ? .75 : takt);
    }
    function geholt(w) {   // w: 0 ich, 1 die Katze
      const { a, b, p, tipp } = paar, key = paare[p].key; pause = { a, b, p, t: R.UHR, wer: w }; wer = w; suche = erst = null; offen.forEach(k => { if (k) k.wahl = false; }); if (w) { schlag = R.UHR; sie++; wertung.tipp(key); reaktion = Math.min(8, reaktion + .9); takt = Math.min(2.8, takt + .15); R.uff = R.UHR; } else { ich++; R.froh = R.UHR; reaktion = Math.max(2.3, reaktion - .35); takt = Math.max(1.6, takt - .07); const m = M(); for (const i of [a, b]) R.funken.streue(...m.platz[i], 180, 18, 1.3); }
      wertung.richtig(key); stand[fertig.size] = !w && !tipp && !unsauber.has(p); fertig.add(p); paar = null; R.sag(`${paare[p].frage} – ${paare[p].antwort}`, 2);
    }
    const gewaehlt = () => [0, 1, 2, 3].filter(i => offen[i]?.wahl);
    /** eine eigene Karte geht an die Katze */
    function zahle(satz) { fehl = R.UHR; R.uff = R.UHR; if (ich) { ich--; sie++; strafe = { t: R.UHR }; } R.sag(satz, 2.4); }
    function klingle() {
      if (pause || suche || R.UHR - fehl < .8) return; navigator.vibrate?.(25); schlag = R.UHR; wer = 0; erst = null;
      if (!paar) { naechst = Math.max(naechst, R.UHR + 1.3); offen.forEach(k => { if (k) k.wahl = false; }); zahle(ich ? "Zu früh! Eine Karte geht an die Katze." : "Noch passt nichts zusammen!"); return; }
      suche = { t: R.UHR }; if (gewaehlt().length === 2) pruefe(); else R.sag("Welche zwei gehören zusammen?", SUCHZEIT);   // die Katze wartet, bis du gewählt hast
    }
    function pruefe() {
      const l = gewaehlt(); if (l.length < 2 || !suche) return; if (l.includes(paar.a) && l.includes(paar.b)) { geholt(0); return; }
      for (const i of l) { const k = offen[i]; k.wahl = false; k.falsch = R.UHR; wertung.falsch(paare[k.p].key); unsauber.add(k.p); } suche = null; paar.t = R.UHR; naechst = Math.max(naechst, R.UHR + 1.2); zahle("Die zwei passen nicht zusammen!");
    }
    function waehle(i) { const k = offen[i]; if (!k || pause) return; if (!k.wahl && gewaehlt().length >= 2) gewaehlt().forEach(j => { offen[j].wahl = false; }); k.wahl = !k.wahl; navigator.vibrate?.(8); if (suche) pruefe(); else if (k.wahl) { erst = { t: R.UHR, i }; R.sag("Drück zuerst die Klingel!", 6); } else if (!gewaehlt().length) erst = null; }
    function M() {
      const { W, H } = R, bb = Math.min(W, 620), unten = H - UNTEN - 6, gl = clamp((unten - 62) * .19, 62, 118), kopf = clamp((H - 600) * .5, 10, welt.kopf || 96), y0 = 62 + kopf, hoch = unten - y0 - gl * 1.86, st = welt.gestapelt, kb = st ? Math.min(bb * .7, 420) : Math.min((bb - 26) / 2, 262), kh = st ? hoch / 4 + 7 : Math.min(hoch / 2 - 8, kb * .94), dy = st ? hoch / 4 : kh + 10, top = st ? 0 : (hoch - 2 * kh - 10) / 2;
      const platz = [0, 1, 2, 3].map(i => st ? [W / 2 + bb * [-.12, .115, -.09, .125][i], y0 + dy * (i + .5)] : [W / 2 + (i % 2 ? 1 : -1) * (kb / 2 + 5), y0 + top + kh / 2 + (i >> 1) * dy + (i % 2 ? 5 : -3) * (welt.versetzt ?? 1)]);
      return { W, H, bb, y0, kopf, unten, gl, kb, kh, platz, ku: y0 + hoch, klingel: [W / 2 + bb * .15, unten - gl * .74], katze: [W / 2 - bb * .325, unten - gl * 1.45] };
    }
    function runde() {
      const { UHR } = R; if (R.fertig) return;
      if (pause) {
        if (UHR - pause.t < 1.7) return; for (const i of [pause.a, pause.b]) { weg.push({ k: offen[i], i, t: UHR, zu: pause.wer ? "katze" : "ich" }); offen[i] = null; } pause = null; seit = 0; geplant = 1 + (Math.random() * 4 | 0); naechst = UHR + .5; if (fertig.size < RUNDEN) return;
        if (ich >= sie) R.froh = UHR + .3; R.schluss(ich === sie ? `Unentschieden, ${ich} zu ${sie}!` : ich > sie ? `Gewonnen, ${ich} zu ${sie}!` : `Die Katze war schneller: ${ich} zu ${sie}`, 3, ich === sie ? "Gleichstand!" : ich > sie ? "Geschafft!" : "Knapp vorbei!");
      } else if (suche) { if (UHR - suche.t > SUCHZEIT) geholt(1); } else if (paar && UHR - paar.t > reaktion) geholt(1); else if (UHR > naechst && UHR > 1) decke();
    }

    // ── Bild ──
    function karte(k, x, y, m, o = {}) {
      g.save(); g.translate(x, y); g.rotate((k.w || 0) * (welt.gestapelt ? .3 : 1) + (welt.neigung || 0)); const auf = o.auf ?? 1, w = welt.waechst, e = w ? weich(auf) * (1 + .12 * Math.sin(auf * Math.PI)) : Math.max(.03, Math.abs(auf * 2 - 1)), s = o.gr || 1, rueck = !w && auf < .5; g.scale(e * s, w ? e * s : s); g.globalAlpha = o.al ?? 1; const b = m.kb - 4, h = m.kh - 4, gut = o.gut || 0; if (o.falsch) licht(g, 0, 0, m.kb * .8, "255,60,100", o.falsch);
      welt.karte(b, h, { s: rueck ? 2 : k.f ?? k.s, gut, wer: o.wer, li: o.li || 0, k: k.k }); if (rueck) pfotenAbdruck(g, 0, 0, h * .2, -.15, "rgba(255,255,255,.55)");
      else { const [tb, th, ty, tx] = welt.feld || [.84, .8, 0, 0], F = welt.schrift?.(k.f ?? k.s, gut) || "#fff"; g.save(); g.translate((tx || 0) * b, (ty || 0) * h); g.save(); g.translate(0, 2.5); steinText(g, k, text(k), b * tb, h * th, "rgba(4,4,34,.6)", Math.min(32, h * (welt.gestapelt ? .4 : .26))); g.restore(); steinText(g, k, text(k), b * tb, h * th, F, Math.min(32, h * (welt.gestapelt ? .4 : .26))); g.restore(); }
      if (gut > .05 && !rueck) { const [ax, ay] = welt.haken || [.37, -.36], q = weich(clamp(gut)) * 17; g.save(); g.translate(ax * b, ay * h); g.scale(q / 17, q / 17); licht(g, 0, 0, 34, o.wer ? "190,170,255" : "90,255,240", .8); g.fillStyle = o.wer ? "#2c2470" : "#0b4a66"; g.beginPath(); g.arc(0, 0, 17, 0, 7); g.fill(); g.beginPath(); g.arc(0, 0, 16, 0, 7); neon(g, o.wer ? 262 : 180, 1, .8); if (o.wer) { g.translate(0, 2); kopfMalen(g, 12, FELLE[katze], { t: R.UHR, freut: true }); } else { g.lineWidth = 4; g.lineCap = g.lineJoin = "round"; g.strokeStyle = "#fff"; g.beginPath(); g.moveTo(-7, .5); g.lineTo(-2, 5.5); g.lineTo(7.5, -5.5); g.stroke(); } g.restore(); }
      g.restore();
    }
    /** Glaskuppel mit leuchtender Pfote auf einem Metallfuß; welt.kuppel: { glas: [oben, Mitte, unten] rgb, kern rgb, rand Farbton, metall: [hell, dunkel], band } */
    function klingel(m) {
      const [x, y] = m.klingel, r = m.gl * .76, u = R.UHR - schlag, d = u < .3 ? Math.sin(u / .3 * Math.PI) : 0, f = R.UHR - fehl < .8, K = welt.kuppel, kern = f ? "255,80,120" : K.kern, puls = .5 + .5 * Math.sin(R.UHR * 2.2);
      if (u < 1.1) for (const w of [0, .18, .36]) { const q = clamp((u - w) / .7); if (q > 0 && q < 1) { const R1 = r * (1 + q * 1.9), c = f ? "255,110,130" : wer ? "190,170,255" : K.kern, gr = g.createRadialGradient(x, y, R1 * .78, x, y, R1); gr.addColorStop(0, `rgba(${c},0)`); gr.addColorStop(.7, `rgba(${c},${.55 * (1 - q)})`); gr.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gr; g.beginPath(); g.arc(x, y, R1, 0, 7); g.fill(); } }
      g.save(); g.translate(x, y); g.save(); g.translate(0, r * .55); g.scale(1, .42); licht(g, 0, 0, r * 2.1, kern, .4 + .12 * puls + .4 * d); g.restore(); g.fillStyle = "rgba(4,3,28,.42)"; g.beginPath(); g.ellipse(3, r * .74, r * 1.32, r * .28, 0, 0, 7); g.fill();
      const fuss = (rx, ry, y0, y1, f0) => { g.fillStyle = f0; g.beginPath(); g.ellipse(0, y0, rx, ry, 0, Math.PI, 0); g.lineTo(rx * .94, y1); g.ellipse(0, y1, rx * .94, ry, 0, 0, Math.PI); g.closePath(); g.fill(); }; const M0 = nach(g, -r * 1.2, 0, r * 1.2, 0, [0, K.metall[1]], [.3, K.metall[0]], [.5, K.metall[2] || "#ffffff"], [.68, K.metall[0]], [1, K.metall[1]]); fuss(r * 1.24, r * .27, r * .42, r * .62, M0); g.fillStyle = "rgba(10,8,50,.35)"; g.beginPath(); g.ellipse(0, r * .42, r * 1.24, r * .27, 0, 0, 7); g.fill(); g.fillStyle = M0; g.beginPath(); g.ellipse(0, r * .395, r * 1.2, r * .25, 0, 0, 7); g.fill();
      g.beginPath(); for (let i = 0; i <= 14; i++) { const a = Math.PI * .5 + (i / 14 - .5) * 1.25, px = Math.cos(a) * r * 1.2, py = r * .53 + Math.sin(a) * r * .27; i ? g.lineTo(px, py) : g.moveTo(px, py); } g.lineCap = "round"; g.lineWidth = r * .085; g.strokeStyle = `rgba(${kern},${.75 + .25 * puls})`; g.stroke();
      if (K.ohren) for (const q of [-1, 1]) { g.save(); g.translate(q * r * .56, -r * .56 + d * r * .13); g.rotate(q * .32); g.fillStyle = M0; g.beginPath(); g.moveTo(-r * .3, r * .16); g.quadraticCurveTo(-r * .16, -r * .36, 0, -r * .4); g.quadraticCurveTo(r * .16, -r * .36, r * .3, r * .16); g.fill(); g.fillStyle = `rgba(${kern},.75)`; g.beginPath(); g.moveTo(-r * .15, r * .08); g.quadraticCurveTo(-r * .08, -r * .2, 0, -r * .24); g.quadraticCurveTo(r * .08, -r * .2, r * .15, r * .08); g.fill(); g.restore(); }
      g.save(); g.translate(0, r * .36); g.scale(1, .22); licht(g, 0, 0, r * 1.1, "255,255,255", .6); g.fillStyle = `rgba(${kern},.85)`; g.beginPath(); g.arc(0, 0, r * .9, 0, 7); g.fill(); licht(g, 0, 0, r * .8, "255,255,240", .9); g.restore();
      if (suche) { const q = 1 - clamp((R.UHR - suche.t) / SUCHZEIT); g.beginPath(); g.ellipse(0, r * .5, r * 1.42, r * .42, 0, -Math.PI / 2, -Math.PI / 2 + 6.283 * q); neon(g, q < .3 ? 345 : K.rand, 1, 1.3); }   // so lange wartet die Katze
      const hoch = r * (1.12 - .2 * d), dom = () => { g.beginPath(); g.moveTo(-r * .94, r * .36); g.bezierCurveTo(-r * .98, r * .36 - hoch * .86, -r * .55, r * .36 - hoch * 1.12, 0, r * .36 - hoch * 1.12); g.bezierCurveTo(r * .55, r * .36 - hoch * 1.12, r * .98, r * .36 - hoch * .86, r * .94, r * .36); g.ellipse(0, r * .36, r * .94, r * .2, 0, 0, Math.PI); }, G = f ? ["255,170,190", "255,80,120", "255,120,150"] : K.glas;
      dom(); g.fillStyle = nach(g, 0, r * .36 - hoch * 1.1, 0, r * .56, [0, `rgba(${G[0]},.5)`], [.55, `rgba(${G[1]},.52)`], [1, `rgba(${G[2]},.78)`]); g.fill(); g.save(); dom(); g.clip(); licht(g, 0, r * .1, r * .95, kern, .5 + .25 * puls); if (K.facetten) for (let i = 0; i < 7; i++) { const a = -r + i * r * .33; g.fillStyle = `rgba(255,255,255,${[.16, .04, .2, .06, .13, .03, .18][i]})`; g.beginPath(); g.moveTo(0, r * .3 - hoch * 1.1); g.lineTo(a, r * .5); g.lineTo(a + r * .33, r * .5); g.fill(); } g.restore();
      const hub = d * r * .1 - Math.sin(R.UHR * 1.7) * r * .02; licht(g, 0, -r * .16 + hub, r * .6, "255,255,250", .45 + .2 * puls + .3 * d); pfotenAbdruck(g, 0, -r * .13 + hub, r * (.36 + .05 * d), 0, K.pfote || "#fffdf2"); dom(); neon(g, f ? 345 : K.rand, .95, .8); g.fillStyle = "rgba(255,255,255,.7)"; g.beginPath(); g.moveTo(-r * .72, -r * .1 + d * r * .1); g.quadraticCurveTo(-r * .62, -r * .56 + d * r * .2, -r * .24, -r * .64 + d * r * .2); g.quadraticCurveTo(-r * .54, -r * .44 + d * r * .16, -r * .62, -r * .08 + d * r * .1); g.fill(); g.restore();
    }
    function zahl(x, y, z, h, farbe) { const a = 19; g.fillStyle = "rgba(4,3,28,.4)"; g.beginPath(); g.roundRect(x - a + 2, y - a + 5, 2 * a, 2 * a, 10); g.fill(); g.fillStyle = nach(g, 0, y - a, 0, y + a, [0, `hsl(${h},70%,38%)`], [1, `hsl(${h + 12},70%,18%)`]); g.beginPath(); g.roundRect(x - a, y - a, 2 * a, 2 * a, 10); g.fill(); g.beginPath(); g.roundRect(x - a, y - a, 2 * a, 2 * a, 10); neon(g, h, .9, .7); g.font = `900 23px ${SCHRIFT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = farbe; g.fillText(z, x, y + 1); g.textBaseline = "alphabetic"; }
    function zeichne(dt) {
      runde(); const m = M(), { UHR } = R; v = lerp(v, fertig.size / RUNDEN, 1 - Math.exp(-dt * 1.8)); welt.hinter(m, v, dt);
      const merkt = paar && !suche && UHR - paar.t > reaktion - 1.2 ? clamp((UHR - paar.t - reaktion + 1.2) / 1.2) : 0, siegt = pause?.wer === 1; g.fillStyle = "rgba(4,3,28,.35)"; g.beginPath(); g.ellipse(m.katze[0] + weich(merkt) * m.bb * .09, m.unten - m.gl * .4, m.gl * .42, m.gl * .09, 0, 0, 7); g.fill(); g.save(); g.translate(m.katze[0] + weich(merkt) * m.bb * .09 + (siegt ? m.bb * .09 : 0), m.katze[1] - (siegt ? Math.abs(Math.sin(UHR * 6)) * 6 : 0)); katzeMalen(g, m.gl * .365, FELLE[katze], { t: UHR, winkt: merkt > 0 || siegt || (R.fertig && sie > ich), freut: siegt || (R.fertig && sie > ich), sorge: pause?.wer === 0 ? .5 : 0, blinzelt: UHR % 4.1 < .12, blick: merkt ? [1, .6] : [.3 + Math.sin(UHR * .9) * .5, -.8], schweif: -1 }); g.restore();
      klingel(m); const zl = [m.klingel[0] - m.gl * 1.02, m.unten - 20], zr = [Math.min(m.klingel[0] + m.gl * 1.02, R.W - 26), m.unten - 20]; zahl(...zl, sie, welt.zahlen?.[0] ?? 262, "#fff"); zahl(...zr, ich, welt.zahlen?.[1] ?? 186, "#ffe9a6");
      for (let i = weg.length - 1; i >= 0; i--) { const w = weg[i], u = (UHR - w.t) / .55, [x, y] = m.platz[w.i]; if (u >= 1) { weg.splice(i, 1); continue; } if (w.zu === "unter") karte(w.k, x, y, m, { al: 1 - clamp((u - .35) * 2.2), gr: 1 - .06 * u }); else { const [a, b] = w.zu === "katze" ? zl : zr, e = weich(clamp(u)); karte(w.k, lerp(x, a, e), lerp(y, b, e), m, { gr: 1 - .84 * e, gut: 1 - e, wer: w.zu === "katze" }); } }
      offen.forEach((k, i) => { if (!k) return; const [x, y] = m.platz[i], e = weich(clamp((UHR - k.t) / .42)), gut = pause && (pause.a === i || pause.b === i), hin = paar?.tipp && (paar.a === i || paar.b === i) ? .5 + .5 * Math.sin((UHR - paar.tipp) * 6) : 0, fa = k.falsch ? clamp(1 - (UHR - k.falsch) / .7) : 0; k.an = lerp(k.an || 0, gut || k.wahl ? 1 : 0, 1 - Math.exp(-dt * 16)); const hell = k.an < .02 ? 0 : k.an, wb = welt.schwebt ? Math.sin(UHR * 1.1 + k.k * 2.1) * welt.schwebt : 0; karte(k, lerp(x + (i % 2 ? 60 : -60), x, e) + Math.sin(fa * 26) * 6 * fa, lerp(y - 40, y, e) + wb, m, { auf: e, falsch: fa, al: pause && !gut ? .38 : 1, li: hin, gut: hell, wer: pause?.wer, gr: gut ? 1 + .06 * Math.sin(clamp((UHR - pause.t) / .4) * Math.PI) : suche && !k.wahl ? 1 + .012 * Math.sin(UHR * 6 + i) : 1 }); });
      if (strafe) { const u = (UHR - strafe.t) / .8, e = weich(clamp(u)); if (u >= 1) strafe = null; else { const x = lerp(zr[0], zl[0], e), y = zr[1] - Math.sin(e * Math.PI) * 70; licht(g, x, y, 30, "255,110,150", .8); g.save(); g.translate(x, y); g.rotate(e * 5); g.fillStyle = "#c9b8ff"; g.beginPath(); g.roundRect(-11, -14, 22, 28, 5); g.fill(); g.restore(); } }
      if (erst && !suche && !pause && UHR - erst.t < 6) {   // Lichtfunke von der Karte zur Klingel, dann Lichtringe um sie
        const u = UHR - erst.t, [x, y] = m.platz[erst.i], [a, b] = m.klingel, e = weich(clamp(u / .55)); if (u < .75) for (let k = 0; k < 8; k++) { const q = weich(clamp((u - k * .025) / .55)); licht(g, lerp(x, a, q), lerp(y, b, q) - Math.sin(q * Math.PI) * 34, 20 - k * 1.8, "255,236,170", (1 - k / 8) * clamp((.75 - u) / .2)); }
        if (e >= 1) for (const s of [0, .5]) { const q = ((u - .55) * .9 + s) % 1; g.strokeStyle = `rgba(255,236,170,${(1 - q) * .85})`; g.lineWidth = 3.4 * (1 - q) + .6; g.beginPath(); g.ellipse(a, b, m.gl * (.95 + q * .5), m.gl * (.82 + q * .5), 0, 0, 7); g.stroke(); }
      }
      welt.davor?.(m, v); if (R.fertig && ich > sie && Math.random() < .12) R.funken.streue(Math.random() * R.W, m.y0 + Math.random() * 300, Math.random() * 360, 14, 1.2);
    }
    return { spielbar: n >= KL_MIN, sterne: () => stand.filter(x => x === true).length, n: () => RUNDEN, ergebnis: () => wertung.ergebnis(), punkte: () => stand, zeichne,
      ab(x, y) { const m = M(), [a, b] = m.klingel; if (Math.hypot(x - a, y - b) < m.gl * 1.02) { klingle(); return; } for (const i of [3, 2, 1, 0]) { const [p, q] = m.platz[i]; if (Math.abs(x - p) < m.kb / 2 && Math.abs(y - q) < m.kh / 2) { waehle(i); return; } } },
      tipp() { if (pause) return null; if (!paar) { R.sag("Noch passt nichts zusammen. Warte!", 2); return null; } unsauber.add(paar.p); paar.t = R.UHR; wertung.tipp(paare[paar.p].key); return { worum: paar.p, satz: `Hier passt ein Paar! Eines beginnt mit „${anfang(paare[paar.p].frage)}“.`, hilf: () => { if (paar) paar.tipp ||= R.UHR; } }; },
      zustand() {
        const m = M(), da = paar && !pause, o = i => m.platz[i], fremd = da ? [0, 1, 2, 3].find(i => offen[i] && i !== paar.a && i !== paar.b) : null, zu = l => { const noch = l.filter(i => !offen[i].wahl).map(o); return suche ? noch : [m.klingel, ...noch]; };
        return { spiel: "klingel", welt: name, rest: RUNDEN - fertig.size, ich, sie, paar: !!paar, suche: !!suche, pause: !!pause, offen: offen.map(k => k && text(k)), gewaehlt: gewaehlt(), karten: m.platz, klingel: m.klingel, taps: da ? zu([paar.a, paar.b]) : null, falsche: !paar && !pause ? [m.klingel] : null, falschwahl: da && !suche && fremd != null && !gewaehlt().length ? [m.klingel, o(paar.a), o(fremd)] : null, reaktion };
      } };
  });
}
