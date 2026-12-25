// 653 Gemeinsamer Ablauf der neuen Entwürfe (Schwarzer Kater, Klingeln, Domino, Planeten, Werft, Sternschnuppen, Wendekacheln):
// Uhr, Zeiger, Katzenstreifen unten mit Sprechblase und Tipp, Funken, Endbild. Das Spiel selbst liefert nur Regeln und Bild.
import { KOPF_Y, clamp, endeBild, hoereZeiger, starteLeinwand, textFeld } from "./spielbau.js";
import { UNTEN, leiste, machFunken, tippGetroffen } from "./paarbuehne.js";

export const FARBE = { frage: ["#f7f4ff", "#c9c2f2"], antwort: ["#2f8fae", "#1d5a86"], wahl: ["#c9fffa", "#2fe3d6"], falsch: ["#ffa3b0", "#e84a68"], gut: ["#ffffff", "#dff8ff"] };
export const TEXT = s => s ? "#fff" : "#1d1650", OBEN = 66;
/** weicher Lichtfleck; c = "r,g,b" */
export function licht(g, x, y, r, c, a = 1) { if (a <= .01 || r <= 0) return; const v = g.createRadialGradient(x, y, 0, x, y, r); v.addColorStop(0, `rgba(${c},${a})`); v.addColorStop(.45, `rgba(${c},${a * .34})`); v.addColorStop(1, `rgba(${c},0)`); g.fillStyle = v; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
/** Fläche b × h um 0/0 mit Schatten, Verlauf und Glanz, ohne Umriss. o: { li, c } = Leuchten in der Farbe c, schatten, glanz */
export function tafel(g, b, h, r, [f0, f1], o = {}) {
  if (o.li > .02) { g.save(); g.scale(1, Math.max(.6, h / b)); licht(g, 0, 0, b * .92, o.c || "90,255,240", o.li); g.restore(); }
  if (o.schatten !== 0) { g.fillStyle = "rgba(4,4,30,.34)"; g.beginPath(); g.roundRect(-b / 2, -h / 2 + (o.schatten || 4), b, h, r); g.fill(); }
  const v = g.createLinearGradient(-b * .4, -h / 2, b * .4, h / 2); v.addColorStop(0, f0); v.addColorStop(1, f1); g.fillStyle = v; g.beginPath(); g.roundRect(-b / 2, -h / 2, b, h, r); g.fill();
  const gl = g.createLinearGradient(0, -h / 2, 0, 0); gl.addColorStop(0, `rgba(255,255,255,${o.glanz ?? .3})`); gl.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gl; g.beginPath(); g.roundRect(-b / 2, -h / 2, b, h, r); g.fill();
}
/** Planet mit Lichtseite oben links; h Farbton */
export function kugel(g, x, y, r, h, s = 65, l = 50) { const v = g.createRadialGradient(x - r * .4, y - r * .48, r * .06, x, y, r * 1.08); v.addColorStop(0, `hsl(${h + 14},${s + 15}%,${Math.min(96, l + 26)}%)`); v.addColorStop(.5, `hsl(${h},${s}%,${l}%)`); v.addColorStop(1, `hsl(${h - 16},${s}%,${l * .45}%)`); g.fillStyle = v; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
/** die Frage oben, ohne Umriss; u = Einblenden 0..1 */
export function frageSchild(g, W, t, u = 1) { const b = Math.min(W - 36, 360); g.save(); g.globalAlpha = u; g.translate(W / 2, KOPF_Y + 25 - (1 - u) * 10); tafel(g, b, 48, 24, FARBE.frage, { glanz: .5 }); textFeld(g, t, 0, 1, b - 34, 42, 25, "#1d1650", 800); g.restore(); }
/** Farbton als "r,g,b" für licht() */
export const tonRgb = h => { const f = n => { const k = (n + h / 30) % 12; return Math.round(255 * (.62 - .38 * Math.max(-1, Math.min(k - 3, 9 - k, 1)))); }; return `${f(0)},${f(8)},${f(4)}`; };

/**
 * bau(R) liefert { spielbar, sterne(), n(), ergebnis(), punkte(), zeichne(dt), zustand(), ab?, bew?, los?, tipp?, groesse?, vorne?, raeume? }.
 * R: { g, W, H, UHR, funken, fertig, sag(text, dauer, ab), schluss(text, sekunden) }
 */
export function spielRahmen(cv, cb, bau) {
  const g = cv.getContext("2d"), funken = machFunken(); let beendet = false;
  const R = { g, W: 390, H: 800, UHR: 0, funken, fertig: 0, warte: 0, ende: null, froh: -9, uff: -9, satz: { t: "", ab: 0, bis: 0 }, sag(t, d = 2.4, ab = 0) { R.satz = { t, ab: R.UHR + ab, bis: R.UHR + ab + d }; }, schluss(t, s = 2.8) { if (R.fertig) return; R.fertig = R.UHR; R.warte = s; R.sag(t, 1e9, .3); } };
  const S = bau(R), beenden = () => { if (beendet) return; beendet = true; cb.fertig?.({ sterne: S.sterne(), fehler: 0, ergebnis: S.ergebnis() }); };
  const zu = hoereZeiger(cv, {
    ab(x, y) { if (R.ende) { if (R.ende.knopf && Math.abs(y - R.ende.knopf) < 32) beenden(); return; } if (!S.spielbar || R.fertig || R.UHR < .8) return; if (S.tipp && tippGetroffen(R.W, R.H, x, y)) { S.tipp(); return; } S.ab?.(x, y); },
    bew(x, y) { if (S.spielbar && !R.fertig) S.bew?.(x, y); }, los(gut, x, y) { if (S.spielbar && !R.fertig) S.los?.(gut, x, y); },
  });
  if (!S.spielbar) setTimeout(beenden, 0);
  const lw = starteLeinwand(cv, { groesse(w, h) { R.W = w; R.H = h; S.groesse?.(); }, zeichne(dt) {
    if (!S.spielbar) return; R.UHR += dt; if (R.fertig && !R.ende && R.UHR - R.fertig > R.warte) R.ende = { t: R.UHR };
    S.zeichne(dt); funken.male(g, dt); const { W, H, UHR, satz: s } = R;
    leiste(g, W, H, UHR, { text: UHR > s.ab && UHR < s.bis ? s.t : "", seit: UHR - s.ab, froh: UHR >= R.froh && UHR - R.froh < 1.1, uff: UHR - R.uff < 1.2, tipp: !!S.tipp && !R.fertig, punkte: S.punkte() }); S.vorne?.();
    if (R.ende) { const n = S.n(), k = Math.min(n, S.sterne()); R.ende.knopf = endeBild(g, W, H, clamp((UHR - R.ende.t) / .5), "★".repeat(k) + "☆".repeat(n - k)); }
  } }); lw.los();
  return { stop() { lw.stop(); zu(); S.raeume?.(); }, weiter: beenden, zustand: () => ({ W: R.W, H: R.H, bereit: R.UHR >= .8 && !R.fertig, sterne: S.sterne(), n: S.n(), ergebnis: S.ergebnis(), ende: !!R.ende, knopf: R.ende?.knopf, ...S.zustand() }) };
}
export { UNTEN };
