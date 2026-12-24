// 653 Entwurf „Wendekacheln“ (Idee des Nutzers): die Sonnensegel der Raumstation tragen auf jeder Seite einen Buchstaben. Antippen dreht ein Segel um. Ergeben alle
// zusammen das gesuchte Wort, trifft das Sonnenlicht auf, in der Station geht ein Fenster an, und eine Katze schaut heraus. Fünf Wörter = fünf Fenster.
// Auf der falschen Seite steht ein Buchstabe, den man leicht verwechselt (é/è, m/n); beim Artikel ein anderer Artikel. Umdrehen ist nie ein Fehler.
import { FELLE, kopfMalen } from "./weltraumkatze.js";
import { ARTIKEL, SCHRIFT, clamp, lerp, machSterne, mische, sterneMalen, verwechselbar } from "./spielbau.js";
import { machWertung } from "./paarspiel.js";
import { weich } from "./paarbuehne.js";
import { UNTEN, frageSchild, kugel, licht, spielRahmen, tafel } from "./spielrahmen.js";

export const WE_WOERTER = 5, WE_MAX = 10;
/** Segel eines Worts: { gut, schlecht: null = nur eine Seite, art }; falsch = zeigt am Anfang die falsche Seite (mindestens zwei, höchstens zwei Drittel) */
export function baueSegel({ art, wort, sprache }, zuf = Math.random) {
  const l = []; if (art) { const gr = (ARTIKEL[sprache] || []).find(g => g.includes(art.toLowerCase())), a = (gr || []).filter(x => x !== art.toLowerCase()); l.push({ gut: art, schlecht: a.length ? a[zuf() * a.length | 0] : null, art: true }); }
  for (const z of wort) { const v = [...(verwechselbar(z, sprache) || "")], x = v.length ? v[zuf() * Math.min(3, v.length) | 0] : null; l.push({ gut: z, schlecht: x && (z === z.toLowerCase() ? x : x.toUpperCase()) }); }
  const kann = mische(l.filter(s => s.schlecht)); kann.slice(0, Math.max(2, Math.round(kann.length * (.4 + zuf() * .25)))).forEach(s => { s.falsch = true; }); return l;
}
export const wendeWort = w => !!w.wort && [...w.wort].length >= 3 && [...w.wort].length + (w.art ? 1 : 0) <= WE_MAX;

export function starteWende(cv, inhalt, cb = {}) {
  return spielRahmen(cv, cb, R => {
    const g = R.g, woerter = inhalt.woerter.filter(wendeWort).slice(0, WE_WOERTER).sort((a, b) => a.wort.length - b.wort.length), n = woerter.length, wertung = machWertung(woerter.map(w => w.key)), stand = Array(n).fill("offen"), HST = machSterne(130), KATZEN = mische([0, 1, 2, 3, mische([1, 2, 3])[0]]);
    let nr = 0, S = [], t0 = .5, fertig = null, zuviel = 0, geholfen = false; const an = [], voll = w => w.art ? (/['’]$/.test(w.art) ? w.art : w.art + " ") + w.wort : w.wort;
    function lade() { S = baueSegel(woerter[nr]).map(s => ({ ...s, ton: Math.random() < .5, dreh: 0, t: -9 })); t0 = R.UHR; fertig = null; zuviel = 0; geholfen = false; }
    if (n >= 2) lade(); R.sag("Dreh die Segel um, bis das Wort stimmt!", 4.2, .4);
    function M() { const { W, H } = R, bb = Math.min(W, 640), k = S.map(s => s.art ? Math.max(1, .55 + .42 * Math.max(s.gut.length, s.schlecht?.length || 0)) : 1), sum = k.reduce((a, b) => a + b, 0), kb = Math.min((bb - 14) / sum, 74), kh = Math.min(kb * 1.5, 100), y = H - UNTEN - 34 - Math.max(kh, 62) / 2 - clamp((H - 700) * .1, 0, 40); let x = W / 2 - kb * sum / 2; return { bb, kb, kh, y, platz: k.map(b => { const q = [x + kb * b / 2, kb * b - 4]; x += kb * b; return q; }), st: [W / 2 - bb * .06, H * .4], sr: bb * .43, sonne: [W / 2 + bb * .4, 138] }; }
    function drehe(s) { if (!s.schlecht || fertig || s.fest) { s.klemmt = R.UHR; return; } if (!s.falsch) zuviel++; s.falsch = !s.falsch; s.t = R.UHR; navigator.vibrate?.(8); pruefe(); }
    function pruefe() { if (S.some(s => s.falsch)) return; fertig = R.UHR + .38; const w = woerter[nr]; wertung.richtig(w.key); if (geholfen || zuviel > 2) wertung.tipp(w.key); stand[nr] = !geholfen && zuviel <= 2; R.sag(`${w.frage} – ${voll(w)}`, 2.6, .4); }
    function lauf() { if (!fertig || R.fertig) return; const u = R.UHR - fertig; if (u > .75 && an.length === nr) { an.push(R.UHR); R.froh = R.UHR; const m = M(), [x, y] = fensterOrt(m, nr); R.funken.streue(x, y, 45, 24, 1.1); } if (u > 2.4) { if (nr + 1 < n) { nr++; lade(); } else R.schluss("Überall Licht! Danke!", 3.2); } }

    // ── Bild ──
    const NEIG = -.09, fensterOrt = (m, i) => { const a = (i - (n - 1) / 2) * m.sr * .37, b = i % 2 ? -m.sr * .05 : m.sr * .05; return [m.st[0] + Math.cos(NEIG) * a - Math.sin(NEIG) * b, m.st[1] + schweb() + Math.sin(NEIG) * a + Math.cos(NEIG) * b]; }, schweb = () => Math.sin(R.UHR * .7) * 4;
    function weltall(m) { const { W, H, UHR } = R, b = g.createLinearGradient(W, 0, 0, H); b.addColorStop(0, "#3b2a74"); b.addColorStop(.4, "#171a58"); b.addColorStop(1, "#080a2c"); g.fillStyle = b; g.fillRect(0, 0, W, H); sterneMalen(g, W, H, HST, UHR); licht(g, m.sonne[0], m.sonne[1], m.bb * .75, "255,190,110", .55); licht(g, W * .1, H * .62, m.bb * .7, "60,140,255", .26); licht(g, m.sonne[0], m.sonne[1], m.bb * .16, "255,250,220", 1); g.fillStyle = "#fffbe6"; g.beginPath(); g.arc(m.sonne[0], m.sonne[1], m.bb * .05, 0, 7); g.fill(); g.save(); g.globalAlpha = .85; kugel(g, W * .02, H * .72, m.bb * .3, 208, 60, 40); g.restore(); }
    function station(m) {
      const [x, y] = m.st, r = m.sr, { UHR } = R; g.save(); g.translate(x, y + schweb()); g.rotate(NEIG); const v = g.createLinearGradient(0, -r * .3, 0, r * .3); v.addColorStop(0, "#f2f4ff"); v.addColorStop(.45, "#aab3ea"); v.addColorStop(1, "#434a94");
      const w = g.createLinearGradient(0, -r * .5, 0, 0); w.addColorStop(0, "#ffd49a"); w.addColorStop(1, "#8a5ab8"); g.fillStyle = w; g.beginPath(); g.moveTo(-r * .34, -r * .2); g.bezierCurveTo(-r * .32, -r * .56, r * .14, -r * .56, r * .16, -r * .2); g.fill(); g.fillStyle = "#c6ccf6"; g.beginPath(); g.roundRect(r * .42, -r * .52, r * .028, r * .4, 3); g.fill(); licht(g, r * .434, -r * .53, r * .09, "255,110,130", .5 + .5 * Math.sin(UHR * 3)); g.fillStyle = "#6b74c4"; g.beginPath(); g.roundRect(-r * .1, r * .16, r * .2, r * .22, 8); g.fill();   // Kuppel, Antenne, Mast zu den Segeln
      g.fillStyle = v; g.beginPath(); g.roundRect(-r, -r * .24, 2 * r, r * .48, r * .24); g.fill(); g.fillStyle = "rgba(40,46,120,.28)"; for (const q of [-.93, .93]) { g.beginPath(); g.ellipse(q * r, 0, r * .035, r * .17, 0, 0, 7); g.fill(); } g.fillStyle = "rgba(255,255,255,.5)"; g.beginPath(); g.roundRect(-r * .8, -r * .205, r * 1.6, r * .035, r * .02); g.fill(); g.restore();
      for (let i = 0; i < n; i++) {
        const [a, b] = fensterOrt(m, i), q = r * .145, li = an[i] != null ? clamp((UHR - an[i]) / .5) : 0; if (li) licht(g, a, b, q * 2.1, "255,220,130", .8 * li); g.fillStyle = "#5059a8"; g.beginPath(); g.arc(a, b, q * 1.12, 0, 7); g.fill(); g.save(); g.beginPath(); g.arc(a, b, q, 0, 7); g.clip(); const f = g.createRadialGradient(a - q * .3, b - q * .4, q * .1, a, b, q * 1.1); f.addColorStop(0, li ? `rgba(255,246,205,1)` : "#2b3272"); f.addColorStop(1, li ? "#ffb74d" : "#121640"); g.fillStyle = f; g.fillRect(a - q, b - q, 2 * q, 2 * q);
        if (li) { g.save(); g.translate(a, b + q * .22 + (1 - weich(clamp((UHR - an[i] - .2) / .5))) * q * 2); kopfMalen(g, q * .74, FELLE[KATZEN[i]], { t: UHR + i, freut: UHR - an[i] < 2 || !!R.fertig, blinzelt: (UHR + i) % 3.8 < .12, blick: [.2, .7] }); g.restore(); } g.restore(); g.fillStyle = "rgba(255,255,255,.3)"; g.beginPath(); g.ellipse(a - q * .42, b - q * .5, q * .3, q * .13, -.6, 0, 7); g.fill();
      }
    }
    function strahl(m) { const u = fertig ? R.UHR - fertig : -1;
      if (u > 0) { const al = clamp(u / .3) * (1 - clamp((u - 1.7) / .5)), [sx, sy] = m.sonne, x0 = m.platz[0][0] - m.platz[0][1] / 2, x1 = m.platz.at(-1)[0] + m.platz.at(-1)[1] / 2, v = g.createLinearGradient(sx, sy, (x0 + x1) / 2, m.y); v.addColorStop(0, `rgba(255,240,180,${.75 * al})`); v.addColorStop(1, `rgba(255,225,130,${.3 * al})`); g.fillStyle = v; g.beginPath(); g.moveTo(sx - 12, sy); g.lineTo(sx + 12, sy + 8); g.lineTo(x1, m.y); g.lineTo(x0, m.y); g.fill(); }
    }
    function segel(m) {
      const { UHR } = R, u = fertig ? UHR - fertig : -1, neu = UHR - t0;
      const [mx, my] = m.st, e0 = my + schweb() + m.sr * .36; g.fillStyle = "rgba(140,150,225,.75)"; g.beginPath(); g.moveTo(mx - 5, e0); g.lineTo(mx + 5, e0); g.lineTo(R.W / 2 + 7, m.y); g.lineTo(R.W / 2 - 7, m.y); g.fill(); if (u > .3 && u < 1) { const q = weich(clamp((u - .3) / .5)); licht(g, lerp(R.W / 2, mx, q), lerp(m.y - m.kh / 2, e0, q), 40, "255,235,150", 1); }
      const x0 = m.platz[0][0], x1 = m.platz.at(-1)[0], ba = g.createLinearGradient(0, m.y - 7, 0, m.y + 7); ba.addColorStop(0, "#dfe3ff"); ba.addColorStop(1, "#5961ac"); g.fillStyle = ba; g.beginPath(); g.roundRect(x0 - m.platz[0][1] / 2 - 4, m.y - 5, x1 - x0 + (m.platz[0][1] + m.platz.at(-1)[1]) / 2 + 8, 10, 5); g.fill();
      S.forEach((s, i) => {
        const [x, b] = m.platz[i], d = clamp((UHR - s.t) / .36), da = weich(clamp((neu - i * .05) / .4)), aus = u > 1.9 && nr + 1 < n ? weich(clamp((u - 1.9 - i * .03) / .35)) : 0, halb = d < .5, zeigt = halb && d < 1 && s.t > 0 ? !s.falsch : s.falsch, c = Math.max(.03, Math.abs(Math.cos(d * Math.PI))) * da * (1 - aus), kl = s.klemmt != null ? clamp((UHR - s.klemmt) / .3) : 1; if (c < .02) return;
        g.save(); g.translate(x + Math.sin(kl * 14) * 2.5 * (1 - kl), m.y); g.scale(c, 1 + .05 * Math.sin(d * Math.PI)); const hell = u > .1 ? clamp((u - .1 - i * .04) / .3) : 0, F = hell > .5 ? ["#fffbe0", "#ffcf63"] : (zeigt ? !s.ton : s.ton) ? ["#6d7bff", "#3b2fa6"] : ["#2fa6c4", "#1c4f8f"]; tafel(g, b, m.kh, Math.min(12, b * .2), F, { li: Math.max(hell * .7, s.fest ? .5 * (1 - clamp((UHR - s.fest) / 1.4)) : 0), c: "255,225,140", glanz: .34, schatten: 5 });
        g.fillStyle = hell > .5 ? "rgba(200,120,20,.13)" : "rgba(255,255,255,.075)"; for (const q of [-.25, .25]) g.fillRect(-b / 2 + 2, q * m.kh - 1, b - 4, 2); g.fillRect(-1, -m.kh / 2 + 3, 2, m.kh - 6);   // Zellen des Segels
        const z = zeigt ? s.schlecht : s.gut; let f = s.art ? Math.min(m.kh * .42, 30) : Math.min(m.kh * .56, b * .82); g.font = `800 ${f}px ${SCHRIFT}`; const w = g.measureText(z).width; if (w > b - 8) { f *= (b - 8) / w; g.font = `800 ${f}px ${SCHRIFT}`; } g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = hell > .5 ? "#4a2a08" : "#fff"; g.fillText(z, 0, 2); g.textBaseline = "alphabetic"; g.restore();
      });
    }
    function zeichne(dt) { lauf(); const m = M(); weltall(m); strahl(m); station(m); segel(m); if (!R.fertig) frageSchild(g, R.W, woerter[nr].frage, clamp((R.UHR - t0) / .3)); if (R.fertig && Math.random() < dt * 7) { const [x, y] = fensterOrt(m, Math.random() * n | 0); R.funken.streue(x, y - 30, 30 + Math.random() * 40, 12, 1.1); } }
    return { spielbar: n >= 2, sterne: () => stand.filter(x => x === true).length, n: () => n, ergebnis: () => wertung.ergebnis(), punkte: () => stand, zeichne,
      ab(x, y) { const m = M(), i = m.platz.findIndex(([a, b]) => Math.abs(x - a) <= b / 2 + 2); if (i >= 0 && Math.abs(y - m.y) < m.kh / 2 + 16) drehe(S[i]); },
      tipp() { const s = !fertig && S.find(q => q.falsch); if (!s) return; geholfen = true; s.falsch = false; s.t = R.UHR; s.fest = R.UHR; pruefe(); },
      zustand() { const m = M(), i = S.findIndex(s => s.falsch), j = S.findIndex(s => !s.falsch && s.schlecht); return { spiel: "wende", rest: n - an.length, wort: S.map(s => s.falsch ? s.schlecht : s.gut).join(""), ziel: S.map(s => s.gut).join(""), segel: S.map(s => ({ gut: s.gut, schlecht: s.schlecht, falsch: !!s.falsch })), taps: fertig || i < 0 ? null : [[m.platz[i][0], m.y]], falsche: fertig || j < 0 ? null : [[m.platz[j][0], m.y]] }; } };
  });
}
