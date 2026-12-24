// 653 Entwurf „Klingeln“ (Reihum-Klingeln, Idee des Nutzers): auf vier Plätzen werden reihum Karten aufgedeckt. Liegen ein Wort und seine Übersetzung
// offen, schnell auf die Klingel hauen – bevor die Katze es tut. Zu früh geklingelt kostet eine Karte. Das Tempo der Katze passt sich an.
import { FELLE, katzeMalen } from "./weltraumkatze.js";
import { SCHRIFT, clamp, lerp, machSterne, mische, sterneMalen } from "./spielbau.js";
import { machWertung, waehlePaare } from "./paarspiel.js";
import { kurzeZuerst, steinText, weich } from "./paarbuehne.js";
import { FARBE, OBEN, TEXT, UNTEN, licht, spielRahmen, tafel } from "./spielrahmen.js";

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
let letzteKatze = 0;

export function starteKlingel(cv, inhalt, cb = {}) {
  return spielRahmen(cv, cb, R => {
    const g = R.g, paare = waehlePaare(kurzeZuerst(inhalt.paare), 14), n = paare.length, RUNDEN = Math.min(KL_RUNDEN, n), wertung = machWertung(paare.map(p => p.key)), stand = Array(RUNDEN).fill("offen"), HST = machSterne(90), katze = letzteKatze = mische([1, 2, 3].filter(k => k !== letzteKatze))[0], fertig = new Set();
    const offen = [null, null, null, null], weg = []; let nr = 0, naechst = 1, seit = 0, geplant = 3, paar = null, pause = null, ich = 0, sie = 0, reaktion = 5.4, takt = 2.3, schlag = -9, fehl = -9, wer = 0, strafe = null;
    const text = k => k.s ? paare[k.p].antwort : paare[k.p].frage;
    R.sag("Wort und Übersetzung offen? Klingeln!", 4.4, .4);
    function decke() {
      const zu = paar ? [paar.a, paar.b] : []; let i = offen.findIndex(k => !k); if (i < 0) do { i = REIHE[nr++ % 4]; } while (zu.includes(i));
      const k = naechsteKarte(offen, i, !paar && seit >= geplant, fertig, n); if (offen[i]) weg.push({ k: offen[i], i, t: R.UHR, zu: "unter" }); offen[i] = { p: k.p, s: k.s, t: R.UHR, w: (Math.random() - .5) * .09 }; seit++;
      if (k.mit >= 0) paar = { a: k.mit, b: i, p: k.p, t: R.UHR, tipp: 0 }; naechst = R.UHR + (offen.some(x => !x) ? .75 : takt);
    }
    function geholt(w) {   // w: 0 ich, 1 die Katze
      const { a, b, p, tipp } = paar, key = paare[p].key; pause = { a, b, p, t: R.UHR, wer: w }; wer = w; schlag = R.UHR; if (w) { sie++; wertung.tipp(key); reaktion = Math.min(8, reaktion + .9); takt = Math.min(2.8, takt + .15); R.uff = R.UHR; } else { ich++; R.froh = R.UHR; reaktion = Math.max(2.3, reaktion - .35); takt = Math.max(1.6, takt - .07); }
      wertung.richtig(key); stand[fertig.size] = !w && !tipp; fertig.add(p); paar = null; R.sag(`${paare[p].frage} – ${paare[p].antwort}`, 2);
    }
    function klingle() {
      if (pause || R.UHR - fehl < .8) return; navigator.vibrate?.(25); if (paar) { geholt(0); return; }
      schlag = fehl = R.UHR; wer = 0; naechst = Math.max(naechst, R.UHR + 1.3); R.uff = R.UHR; if (ich) { ich--; sie++; strafe = { t: R.UHR }; R.sag("Zu früh! Eine Karte geht an die Katze.", 2.2); } else R.sag("Noch passt nichts zusammen!", 2.2);
    }
    function M() { const { W, H } = R, bb = Math.min(W, 640), y0 = OBEN + 6, unten = H - UNTEN - 6, gl = clamp((unten - y0) * .19, 62, 104), hoch = unten - y0 - gl * 1.95, kb = Math.min((bb - 30) / 2, 260), kh = Math.min(hoch / 2 - 12, kb * .86); return { bb, y0, unten, gl, kb, kh, platz: [0, 1, 2, 3].map(i => [W / 2 + (i % 2 ? 1 : -1) * (kb / 2 + 5) + [2, -2, -4, 3][i], y0 + kh / 2 + 4 + (i >> 1) * (kh + 12) + (i % 2 ? 7 : 0)]), klingel: [W / 2 + bb * .165, unten - gl * .72], katze: [W / 2 - bb * .32, unten - gl * 1.62] }; }
    function runde() {
      const { UHR } = R; if (R.fertig) return;
      if (pause) {
        if (UHR - pause.t < 1.7) return; for (const i of [pause.a, pause.b]) { weg.push({ k: offen[i], i, t: UHR, zu: pause.wer ? "katze" : "ich" }); offen[i] = null; } pause = null; seit = 0; geplant = 1 + (Math.random() * 4 | 0); naechst = UHR + .5; if (fertig.size < RUNDEN) return;
        if (ich >= sie) R.froh = UHR + .3; R.schluss(ich === sie ? `Unentschieden, ${ich} zu ${sie}!` : ich > sie ? `Gewonnen, ${ich} zu ${sie}!` : `Die Katze war schneller: ${ich} zu ${sie}`, 2.6);
      } else if (paar && UHR - paar.t > reaktion) geholt(1); else if (UHR > naechst && UHR > 1) decke();
    }

    // ── Bild ──
    function raum(m) { const { W, H, UHR } = R, b = g.createLinearGradient(0, 0, W * .3, H); b.addColorStop(0, "#0b1a4a"); b.addColorStop(.55, "#1c1c63"); b.addColorStop(1, "#0c0d33"); g.fillStyle = b; g.fillRect(0, 0, W, H); sterneMalen(g, W, H * .7, HST, UHR); licht(g, W * .1, H * .2, m.bb * .7, "60,170,255", .26); licht(g, W * .95, H * .45, m.bb * .6, "220,80,200", .2); const y = m.unten - m.gl * 1.02, v = g.createLinearGradient(0, y - 20, 0, H); v.addColorStop(0, "#5a4aa8"); v.addColorStop(.4, "#352c7a"); v.addColorStop(1, "#17153f"); g.fillStyle = v; g.beginPath(); g.moveTo(-10, y + 22); g.quadraticCurveTo(W * .42, y - 30, W + 10, y + 30); g.lineTo(W + 10, H); g.lineTo(-10, H); g.fill(); }
    function karte(k, x, y, m, o = {}) { g.save(); g.translate(x, y); g.rotate(k.w || 0); const e = o.auf == null ? 1 : Math.max(.03, Math.abs(o.auf * 2 - 1)), s = o.gr || 1; g.scale(e * s, s); g.globalAlpha = o.al ?? 1; if ((o.auf ?? 1) < .5) tafel(g, m.kb - 4, m.kh - 4, 20, ["#8f78ea", "#4a37a4"]); else { tafel(g, m.kb - 4, m.kh - 4, 20, k.s ? FARBE.antwort : FARBE.frage, { li: o.li || 0, c: o.c || "255,222,140", glanz: k.s ? .24 : .4, schatten: 6 }); steinText(g, k, text(k), m.kb - 26, m.kh - 20, TEXT(k.s), Math.min(34, m.kh * .3)); } g.restore(); }
    function klingel(m) {
      const [x, y] = m.klingel, r = m.gl * .72, u = R.UHR - schlag, d = u < .25 ? Math.sin(u / .25 * Math.PI) * r * .14 : 0, f = R.UHR - fehl < .8;
      if (u < 1.1) for (const v of [0, .18, .36]) { const q = clamp((u - v) / .7); if (q > 0 && q < 1) { const R1 = r * (1 + q * 1.9), c = f ? "255,110,130" : wer ? "160,190,255" : "255,230,140", gr = g.createRadialGradient(x, y, R1 * .78, x, y, R1); gr.addColorStop(0, `rgba(${c},0)`); gr.addColorStop(.7, `rgba(${c},${.5 * (1 - q)})`); gr.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gr; g.beginPath(); g.arc(x, y, R1, 0, 7); g.fill(); } }
      licht(g, x, y, r * 1.9, f ? "255,90,120" : "255,205,110", .35 + .08 * Math.sin(R.UHR * 2)); g.fillStyle = "rgba(4,4,30,.4)"; g.beginPath(); g.ellipse(x + 4, y + r * .56, r * 1.14, r * .32, 0, 0, 7); g.fill();
      const s = g.createLinearGradient(x - r, 0, x + r, 0); s.addColorStop(0, "#8d97d8"); s.addColorStop(.4, "#e8ecff"); s.addColorStop(1, "#4c5599"); g.fillStyle = s; g.beginPath(); g.ellipse(x, y + r * .46, r * 1.1, r * .3, 0, 0, 7); g.fill(); g.fillStyle = "#363d82"; g.beginPath(); g.ellipse(x, y + r * .4, r * .98, r * .24, 0, 0, 7); g.fill();
      const v = g.createRadialGradient(x - r * .36, y - r * .3, r * .05, x, y + r * .1, r * 1.15); v.addColorStop(0, "#fffbe0"); v.addColorStop(.3, f ? "#ff9fb0" : "#ffd35e"); v.addColorStop(.75, f ? "#d63a5e" : "#e8902c"); v.addColorStop(1, f ? "#7a1c44" : "#9a4a1c"); g.fillStyle = v; g.beginPath(); g.moveTo(x - r * .92, y + r * .4); g.bezierCurveTo(x - r * .92, y - r * .62 + d, x - r * .4, y - r * .78 + d, x, y - r * .78 + d); g.bezierCurveTo(x + r * .4, y - r * .78 + d, x + r * .92, y - r * .62 + d, x + r * .92, y + r * .4); g.quadraticCurveTo(x, y + r * .72, x - r * .92, y + r * .4); g.fill();
      const kn = g.createRadialGradient(x - r * .05, y - r * .9 + d * 1.6, 1, x, y - r * .82 + d * 1.6, r * .2); kn.addColorStop(0, "#fff"); kn.addColorStop(1, "#b7c0f0"); g.fillStyle = kn; g.beginPath(); g.ellipse(x, y - r * .82 + d * 1.6, r * .19, r * .14, 0, 0, 7); g.fill(); g.fillStyle = "rgba(255,255,255,.45)"; g.beginPath(); g.ellipse(x - r * .42, y - r * .28 + d * .5, r * .1, r * .26, .5, 0, 7); g.fill();
    }
    function zahl(x, y, z, farbe) { g.save(); g.translate(x + 3, y - 1); g.rotate(.12); tafel(g, 32, 40, 8, ["#8f78ea", "#4a37a4"]); g.restore(); g.save(); g.translate(x, y); g.rotate(-.05); tafel(g, 32, 40, 8, ["#a48ff2", "#5a45ba"]); g.restore(); g.font = `900 22px ${SCHRIFT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = farbe; g.fillText(z, x, y); g.textBaseline = "alphabetic"; }
    function zeichne() {
      runde(); const m = M(), { UHR } = R; raum(m);
      const merkt = paar && UHR - paar.t > reaktion - 1.2 ? clamp((UHR - paar.t - reaktion + 1.2) / 1.2) : 0, siegt = pause?.wer === 1; g.save(); g.translate(m.katze[0] + weich(merkt) * m.bb * .1 + (siegt ? m.bb * .1 : 0), m.katze[1] - (siegt ? Math.abs(Math.sin(UHR * 6)) * 6 : 0)); katzeMalen(g, m.gl * .42, FELLE[katze], { t: UHR, winkt: merkt > 0 || siegt || (R.fertig && sie > ich), freut: siegt || (R.fertig && sie > ich), sorge: pause?.wer === 0 ? .5 : 0, blinzelt: UHR % 4.1 < .12, blick: merkt ? [1, .6] : [.3 + Math.sin(UHR * .9) * .5, -.8], schweif: -1 }); g.restore();
      zahl(m.katze[0] + m.gl * .78, m.unten - 24, sie, "#fff"); zahl(Math.min(m.klingel[0] + m.gl * 1.08, R.W - 21), m.unten - 24, ich, "#ffe08a"); klingel(m);
      for (let i = weg.length - 1; i >= 0; i--) { const w = weg[i], u = (UHR - w.t) / .55, [x, y] = m.platz[w.i]; if (u >= 1) { weg.splice(i, 1); continue; } if (w.zu === "unter") karte(w.k, x, y, m, { al: 1 - clamp((u - .5) * 2) }); else { const [a, b] = w.zu === "katze" ? [m.katze[0] + m.gl * .78, m.unten - 24] : [m.klingel[0] + m.gl * .98, m.unten - 20], e = weich(clamp(u)); karte(w.k, lerp(x, a, e), lerp(y, b, e), m, { gr: 1 - .82 * e, li: .7 * (1 - e) }); } }
      offen.forEach((k, i) => { if (!k) return; const [x, y] = m.platz[i], e = weich(clamp((UHR - k.t) / .42)), gut = pause && (pause.a === i || pause.b === i), hin = paar?.tipp && (paar.a === i || paar.b === i) ? .5 + .5 * Math.sin((UHR - paar.tipp) * 6) : 0; karte(k, lerp(x + (i % 2 ? 60 : -60), x, e), lerp(y - 40, y, e), m, { auf: e, al: pause && !gut ? .35 : 1, li: gut ? .95 : hin, c: gut && pause.wer ? "160,190,255" : "255,222,140", gr: gut ? 1 + .05 * Math.sin(clamp((UHR - pause.t) / .4) * Math.PI) : 1 }); });
      if (strafe) { const u = (UHR - strafe.t) / .8, e = weich(clamp(u)); if (u >= 1) strafe = null; else { g.save(); g.translate(lerp(m.klingel[0] + m.gl, m.katze[0], e), m.unten - 20 - Math.sin(e * Math.PI) * 60); g.rotate(e * 5); tafel(g, 30, 40, 7, ["#8f78ea", "#4a37a4"]); g.restore(); } }
      if (R.fertig && ich > sie && Math.random() < .12) R.funken.streue(Math.random() * R.W, m.y0 + Math.random() * 300, Math.random() * 360, 14, 1.2);
    }
    return { spielbar: n >= KL_MIN, sterne: () => stand.filter(x => x === true).length, n: () => RUNDEN, ergebnis: () => wertung.ergebnis(), punkte: () => stand, zeichne,
      ab(x, y) { const m = M(), [a, b] = m.klingel; if (Math.hypot(x - a, y - b) < m.gl * .95) klingle(); },
      tipp() { if (pause) return; if (!paar) { R.sag("Noch passt nichts zusammen. Warte!", 2); return; } paar.tipp ||= R.UHR; paar.t = R.UHR; wertung.tipp(paare[paar.p].key); },
      zustand() { return { spiel: "klingel", rest: RUNDEN - fertig.size, ich, sie, paar: !!paar, offen: offen.map(k => k && text(k)), taps: paar && !pause ? [M().klingel] : null, falsche: !paar && !pause ? [M().klingel] : null, reaktion }; } };
  });
}
