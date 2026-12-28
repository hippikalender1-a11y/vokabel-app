// 665 „Wendekacheln“ (Idee des Nutzers, Entwurf 653, neue Gestaltung 664): die Kacheln tragen auf jeder Seite einen Buchstaben, Antippen dreht um. Ergeben alle zusammen
// das gesuchte Wort, läuft Licht den Mast hinauf, in der Raumstation geht ein Fenster an, und eine Katze schaut heraus. Fünf Wörter = fünf Fenster.
// Auf der falschen Seite steht ein Buchstabe, den man leicht verwechselt (é/è, m/n); beim Artikel ein anderer Artikel. Umdrehen ist nie ein Fehler.
import { FELLE, kopfMalen } from "./weltraumkatze.js";
import { ARTIKEL, KOPF_Y, SCHRIFT, clamp, lerp, mische, verwechselbar } from "./spielbau.js";
import { machWertung } from "./paarspiel.js";
import { weich } from "./paarbuehne.js";
import { zahlwort } from "./tipp.js";
import { licht, spielRahmen } from "./spielrahmen.js";
import { WENDE_WELTEN } from "./wendewelten.js";

export const WE_WOERTER = 5, WE_MAX = 10;
/** Kacheln eines Worts: { gut, schlecht: null = nur eine Seite, art }; falsch = zeigt am Anfang die falsche Seite (mindestens zwei, höchstens zwei Drittel) */
export function baueSegel({ art, wort, sprache }, zuf = Math.random) {
  const l = []; if (art) { const gr = (ARTIKEL[sprache] || []).find(g => g.includes(art.toLowerCase())), a = (gr || []).filter(x => x !== art.toLowerCase()); l.push({ gut: art, schlecht: a.length ? a[zuf() * a.length | 0] : null, art: true }); }
  for (const z of wort) { const v = [...(verwechselbar(z, sprache) || "")], x = v.length ? v[zuf() * Math.min(3, v.length) | 0] : null; l.push({ gut: z, schlecht: x && (z === z.toLowerCase() ? x : x.toUpperCase()) }); }
  const kann = mische(l.filter(s => s.schlecht)); kann.slice(0, Math.max(2, Math.round(kann.length * (.4 + zuf() * .25)))).forEach(s => { s.falsch = true; }); return l;
}
export const wendeWort = w => !!w.wort && [...w.wort].length >= 3 && [...w.wort].length + (w.art ? 1 : 0) <= WE_MAX;
let vorrat = [];   // die Gestaltungen wechseln sich zufällig ab; erst wenn alle dran waren, beginnt es von vorn

export function starteWende(cv, inhalt, cb = {}) {
  if (!vorrat.length) vorrat = mische(Object.keys(WENDE_WELTEN)); const name = vorrat.pop();
  return spielRahmen(cv, cb, R => {
    const g = R.g, woerter = inhalt.woerter.filter(wendeWort).slice(0, WE_WOERTER).sort((a, b) => a.wort.length - b.wort.length), n = woerter.length, wertung = machWertung(woerter.map(w => w.key)), stand = Array(n).fill("offen"), KATZEN = mische([0, 1, 2, 3, mische([1, 2, 3])[0]]);
    const welt = WENDE_WELTEN[name](R, g), NEIG = -.105; let nr = 0, S = [], t0 = .5, fertig = null, zuviel = 0, geholfen = false, v = 0; const an = [], voll = w => w.art ? (/['’]$/.test(w.art) ? w.art : w.art + " ") + w.wort : w.wort;
    function lade() { S = baueSegel(woerter[nr]).map(s => ({ ...s, ton: Math.random() < .5, dreh: 0, t: -9 })); t0 = R.UHR; fertig = null; zuviel = 0; geholfen = false; }
    if (n >= 2) lade(); R.sag("Dreh die Kacheln um, bis das Wort stimmt!", 4.2, .4);
    function M() {
      const { W, H } = R, bb = Math.min(W, 640), k = S.map(s => s.art ? Math.max(1, .55 + .42 * Math.max(s.gut.length, s.schlecht?.length || 0)) : 1), sum = k.reduce((a, b) => a + b, 0), kb = Math.min((bb - 14) / sum, 74), kh = clamp(kb * 1.08, 58, 80), y = H * .655, st = [W / 2 + (welt.versatz || 0) * bb, H * .35], r = Math.min(bb * .455, 230) * (welt.breite || 1); let x = W / 2 - kb * sum / 2;
      return { W, H, bb, kb, kh, y, r, st, hh: r * (welt.dick || .235), q: r * (welt.dick || .235) * .61, platz: k.map(b => { const q = [x + kb * b / 2, kb * b - 5]; x += kb * b; return q; }) };
    }
    function drehe(s) { if (!s.schlecht || fertig || s.fest) { s.klemmt = R.UHR; return; } if (!s.falsch) zuviel++; s.falsch = !s.falsch; s.t = R.UHR; navigator.vibrate?.(8); pruefe(); }
    function pruefe() { if (S.some(s => s.falsch)) return; fertig = R.UHR + .38; const w = woerter[nr]; wertung.richtig(w.key); if (geholfen || zuviel > 2) wertung.tipp(w.key); stand[nr] = !geholfen && zuviel <= 2; R.sag(`${w.frage} – ${voll(w)}`, 2.6, .4); }
    function lauf() { if (!fertig || R.fertig) return; const u = R.UHR - fertig; if (u > 1 && an.length === nr) { an.push(R.UHR); R.froh = R.UHR; const [x, y] = fensterOrt(M(), nr); R.funken.streue(x, y, welt.funke, 26, 1.1); } if (u > 2.6) { if (nr + 1 < n) { nr++; lade(); } else R.schluss(welt.schluss, 3.4); } }

    const schweb = () => Math.sin(R.UHR * .7) * 4, neig = () => NEIG + Math.sin(R.UHR * .45) * .012, fensterX = (m, i) => (welt.fensterMitte || 0) * m.r + (i - (n - 1) / 2) * m.r * (welt.fensterWeite || .365);
    const lokal = (m, x, y) => { const a = neig(); return [m.st[0] + Math.cos(a) * x - Math.sin(a) * y, m.st[1] + schweb() + Math.sin(a) * x + Math.cos(a) * y]; }, fensterOrt = (m, i) => lokal(m, fensterX(m, i), 0);
    function fenster(m) {
      const { UHR } = R, q = m.q; for (let i = 0; i < n; i++) {
        const li = an[i] != null ? clamp((UHR - an[i]) / .5) : 0; g.save(); g.translate(fensterX(m, i), 0); if (li) licht(g, 0, 0, q * 2.3, "255,215,120", .8 * li); welt.loch(q, li); g.beginPath(); g.arc(0, 0, q, 0, 7); g.clip(); const f = g.createRadialGradient(-q * .3, -q * .4, q * .1, 0, 0, q * 1.1), [d0, d1] = welt.dunkel; f.addColorStop(0, li ? "#fff0b4" : d0); f.addColorStop(1, li ? "#ffb23e" : d1); g.fillStyle = f; g.fillRect(-q, -q, 2 * q, 2 * q);
        if (li) { g.save(); g.rotate(-neig()); g.translate(0, q * .2 + (1 - weich(clamp((UHR - an[i] - .2) / .5))) * q * 2 - (R.fertig ? Math.abs(Math.sin(UHR * 5 + i)) * q * .16 : 0)); kopfMalen(g, q * .78, FELLE[KATZEN[i]], { t: UHR + i, freut: UHR - an[i] < 2 || !!R.fertig, blinzelt: (UHR + i) % 3.8 < .12, blick: [.1, .7] }); g.restore(); }
        else { const s = g.createLinearGradient(0, -q, 0, q * .3); s.addColorStop(0, "rgba(0,0,20,.45)"); s.addColorStop(1, "rgba(0,0,20,0)"); g.fillStyle = s; g.fillRect(-q, -q, 2 * q, 2 * q); } g.restore();
      }
    }
    function kacheln(m) {
      const { UHR } = R, u = fertig ? UHR - fertig : -1, neu = UHR - t0;
      S.forEach((s, i) => {
        const [x, b] = m.platz[i], d = clamp((UHR - s.t) / .42), da = weich(clamp((neu - i * .05) / .4)), aus = u > 2.1 && nr + 1 < n ? weich(clamp((u - 2.1 - i * .03) / .35)) : 0, halb = d < .5, zeigt = halb && d < 1 && s.t > 0 ? !s.falsch : s.falsch, c = Math.max(.03, Math.abs(Math.cos(d * Math.PI))) * da * (1 - aus), kl = s.klemmt != null ? clamp((UHR - s.klemmt) / .3) : 1; if (c < .02) return;
        const hell = u > .05 ? clamp((u - .05 - i * .05) / .28) : 0, hub = Math.sin(d * Math.PI), seite = (zeigt ? !s.ton : s.ton) ? 0 : 1, sprung = u > 0 ? Math.max(0, Math.sin(clamp((u - i * .05) / .4) * Math.PI)) * 9 : 0;
        g.save(); g.translate(x + Math.sin(kl * 14) * 2.5 * (1 - kl), m.y - hub * 7 - sprung); g.scale(c, 1 + .06 * hub); welt.kachel(b, m.kh, { seite, hell, k: i, fest: s.fest ? 1 - clamp((UHR - s.fest) / 1.4) : 0, hub });
        const z = zeigt ? s.schlecht : s.gut; let f = s.art ? Math.min(m.kh * .46, 32) : Math.min(m.kh * .6, b * .8); g.font = `800 ${f}px ${SCHRIFT}`; const w = g.measureText(z).width; if (w > b - 10) { f *= (b - 10) / w; g.font = `800 ${f}px ${SCHRIFT}`; } g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = welt.text(hell, seite); g.fillText(z, 0, 1); g.textBaseline = "alphabetic"; if (hub > .02) { g.fillStyle = `rgba(255,255,255,${.35 * hub})`; g.beginPath(); g.roundRect(-b / 2, -m.kh / 2, b, m.kh, 12); g.fill(); } g.restore();
      });
    }
    /** Licht läuft von den Kacheln den Mast hinauf und durch die Station zum neuen Fenster */
    function energie(m) {
      const u = fertig ? R.UHR - fertig : -1; if (u < .35 || u > 1.05) return; const q = clamp((u - .35) / .65), A = [m.W / 2, m.y - m.kh / 2], B = lokal(m, m.W / 2 - m.st[0], m.hh * .5), C = fensterOrt(m, nr), [x, y] = q < .55 ? [lerp(A[0], B[0], q / .55), lerp(A[1], B[1], q / .55)] : [lerp(B[0], C[0], (q - .55) / .45), lerp(B[1], C[1], (q - .55) / .45)]; licht(g, x, y, 52, welt.kraft, 1); licht(g, x, y, 18, "255,255,255", 1); R.funken.streue(x, y, welt.funke, 2, .35);
    }
    function zeichne(dt) {
      lauf(); const m = M(), { UHR } = R; v = lerp(v, an.length / n, 1 - Math.exp(-dt * 1.6)); welt.hinter(m, v, dt); const unten = lokal(m, (m.W / 2 - m.st[0]) / Math.cos(neig()), m.hh * .8); g.save(); welt.mast(m, unten, m.y - m.kh / 2 + 3); g.restore(); g.save(); g.translate(m.st[0], m.st[1] + schweb()); g.rotate(neig()); welt.station(m, v); fenster(m); welt.davor?.(m, v); g.restore(); energie(m); kacheln(m);
      if (!R.fertig) { const a = clamp((UHR - t0) / .3); g.save(); g.globalAlpha = a; g.translate(R.W / 2, KOPF_Y + 26 - (1 - a) * 10); welt.schild(Math.min(R.W - 40, 350), woerter[nr].frage); g.restore(); }
      if (R.fertig && Math.random() < dt * 7) { const [x, y] = fensterOrt(m, Math.random() * n | 0); R.funken.streue(x, y - 30, welt.funke + Math.random() * 50, 12, 1.1); }
    }
    return { spielbar: n >= 2, sterne: () => stand.filter(x => x === true).length, n: () => n, ergebnis: () => wertung.ergebnis(), punkte: () => stand, zeichne,
      ab(x, y) { const m = M(), i = m.platz.findIndex(([a, b]) => Math.abs(x - a) <= b / 2 + 2.5); if (i >= 0 && Math.abs(y - m.y) < m.kh / 2 + 16) drehe(S[i]); },
      guete: () => wertung.guete(),
      tipp() { const s = !fertig && S.find(q => q.falsch); if (!s) return null; geholfen = true; const i = S.indexOf(s) - (S[0].art ? 1 : 0); return { worum: `${nr}|${i}`, satz: s.art ? "Schau dir den Artikel an!" : `Schau dir den ${zahlwort(i)} Buchstaben an!`, hilf: () => { s.falsch = false; s.t = R.UHR; s.fest = R.UHR; pruefe(); } }; },
      zustand() { const m = M(), i = S.findIndex(s => s.falsch), j = S.findIndex(s => !s.falsch && s.schlecht); return { spiel: "wende", welt: name, rest: n - an.length, wort: S.map(s => s.falsch ? s.schlecht : s.gut).join(""), ziel: S.map(s => s.gut).join(""), taps: fertig || i < 0 ? null : [[m.platz[i][0], m.y]], falsche: fertig || j < 0 ? null : [[m.platz[j][0], m.y]] }; } };
  });
}
