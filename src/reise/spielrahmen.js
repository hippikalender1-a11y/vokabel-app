// 653 Gemeinsamer Ablauf der neuen Entwürfe (Klingeln, Domino, Planeten, Sternschnuppen, Wendekacheln):
// Uhr, Zeiger, Katzenstreifen unten mit Sprechblase und Tipp, Funken, Endbild. Das Spiel selbst liefert nur Regeln und Bild.
import { hoereZeiger, licht, starteLeinwand, tafel, tonRgb } from "./spielbau.js";
import { UNTEN, katzenPlatz, leiste, machFunken, tippGetroffen } from "./paarbuehne.js";
import { schlussBild } from "./schlussbild.js";
import { tippStufen } from "./tipp.js";

export const FARBE = { frage: ["#f7f4ff", "#c9c2f2"], antwort: ["#d9ccff", "#ab9bec"], wahl: ["#c9fffa", "#2fe3d6"], falsch: ["#ffa3b0", "#e84a68"], gut: ["#ffffff", "#dff8ff"] };
export const OBEN = 66;   // 673: beide Sprachen hell in derselben Farbe, die Fremdsprache eine Stufe kräftiger (FARBE.antwort)
/** Planet mit Lichtseite oben links; h Farbton */
export function kugel(g, x, y, r, h, s = 65, l = 50) { const v = g.createRadialGradient(x - r * .4, y - r * .48, r * .06, x, y, r * 1.08); v.addColorStop(0, `hsl(${h + 14},${s + 15}%,${Math.min(96, l + 26)}%)`); v.addColorStop(.5, `hsl(${h},${s}%,${l}%)`); v.addColorStop(1, `hsl(${h - 16},${s}%,${l * .45}%)`); g.fillStyle = v; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }

/**
 * tipp() liefert (696) { worum, satz, hilf } – erst sagt die Katze den Satz, beim zweiten Drücken hilft das Spiel – oder null; guete?: 0..1 für die Sterne.
 * bau(R) liefert { katze: false = sie spielt groß mit, bild = Zusätze fürs Schlussbild, spielbar, sterne(), n(), ergebnis(), punkte(), zeichne(dt), zustand(), ab?, bew?, los?, tipp?, groesse?, vorne?, raeume? }.
 * R: { g, W, H, UHR, funken, fertig, sag(text, dauer, ab), schluss(Satz der Katze im Schlussbild, Sekunden bis dahin, Titel) }
 */
export function spielRahmen(cv, cb, bau) {
  const g = cv.getContext("2d"), funken = machFunken(); let beendet = false;
  const R = { g, W: 390, H: 800, UHR: 0, funken, fertig: 0, warte: 0, ende: null, froh: -9, uff: -9, satz: { t: "", ab: 0, bis: 0 }, sag(t, d = 2.4, ab = 0) { R.satz = { t, ab: R.UHR + ab, bis: R.UHR + ab + d }; }, schluss(t, s = 2.8, titel) { if (R.fertig) return; R.fertig = R.UHR; R.warte = s; R.ende0 = { satz: t, titel }; } };
  const druecke = tippStufen(), S = bau(R), beenden = () => { if (beendet) return; beendet = true; cb.fertig?.({ sterne: S.sterne(), fehler: 0, ergebnis: S.ergebnis() }); };
  const zu = hoereZeiger(cv, {
    ab(x, y) { if (R.ende) { if (R.ende.knopf && Math.abs(y - R.ende.knopf) < 32) beenden(); return; } if (!S.spielbar || R.fertig || R.UHR < .8) return; if (S.tipp && tippGetroffen(R.W, R.H, x, y, S.katze === false)) { const h = S.tipp(); if (h) druecke(h.worum, h.satz, S.sag || R.sag, h.hilf); return; } S.ab?.(x, y); },
    bew(x, y) { if (S.spielbar && !R.fertig) S.bew?.(x, y); }, los(gut, x, y) { if (S.spielbar && !R.fertig) S.los?.(gut, x, y); },
  });
  if (!S.spielbar) setTimeout(beenden, 0);
  const lw = starteLeinwand(cv, { groesse(w, h) { R.W = w; R.H = h; S.groesse?.(); }, zeichne(dt) {
    if (!S.spielbar) return; R.UHR += dt; if (R.fertig && !R.ende && R.UHR - R.fertig > R.warte) R.ende = { t: R.UHR };
    S.zeichne(dt); funken.male(g, dt); const { W, H, UHR, satz: s } = R;
    leiste(g, W, H, UHR, { text: UHR > s.ab && UHR < s.bis ? s.t : "", seit: UHR - s.ab, froh: UHR >= R.froh && UHR - R.froh < 1.1, uff: UHR - R.uff < 1.2, tipp: !!S.tipp && !R.fertig, punkte: S.punkte(), ende: !!R.ende, katze: S.katze }); S.vorne?.();
    if (R.ende) { const n = S.n(), k = Math.min(n, S.sterne()); R.ende.knopf = schlussBild(g, W, H, UHR, UHR - R.ende.t, { ...R.ende0, rakete: S.rakete, k, n, guete: S.guete?.(), von: katzenPlatz(W, H), ...S.bild }); }
  } }); lw.los();
  return { stop() { lw.stop(); zu(); S.raeume?.(); }, weiter: beenden, zustand: () => ({ W: R.W, H: R.H, bereit: R.UHR >= .8 && !R.fertig, sterne: S.sterne(), n: S.n(), ergebnis: S.ergebnis(), ende: !!R.ende, knopf: R.ende?.knopf, ...S.zustand() }) };
}
export { UNTEN, licht, tafel, tonRgb };
