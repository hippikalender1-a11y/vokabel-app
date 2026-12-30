import { useLayoutEffect, useRef } from "react";
import { VOLL } from "../logik/flug.js";
import { LIVE, ladeWelt, malBrocken, malEinfach, raketeFuer } from "../welt/bilder.js";
import { weltVon } from "../welt/tag.js";
import { BROCKEN_SICHT, aufPol, dinge, flugLage, groesse, kreist, lage, mal, sichtbar, um, weitVon, wende, zerlege } from "../welt/welt.js";

// 700 Der große Planet der Tagesansicht: dreht sich langsam um seine Achse. 705: Der Finger dreht ihn in jede Richtung; losgelassen richtet er sich wieder auf, der Pol mit
// der Rakete kommt nach oben, und er dreht sich weiter um sie. Er wächst sichtbar vom zuletzt gezeigten Stand auf den neuen.
// n = gewusste Vokabeln, d = Durchmesser in Bildpunkten, rakete = Höhe der Rakete auf dem Pol in Bildpunkten (0 = keine), leer = statt der Welt nur ein Gesteinsbrocken;
// 710: solange er wächst: zeigN = so viele Vokabeln sind schon zu sehen, dEnde = Durchmesser am Ende; er federt auf jede neue Größe, neue Dinge ploppen übergroß auf.
// dreher = Ref { zx, zy: Weg des Fingers im Bogenmaß, schwung, dran }; 711: dreher.current.stoss(k) lässt ihn einmal aufploppen (k = 1: gut ein Zehntel größer, negativ: er gibt nach) und zurückfedern
/** Größe eines Dings x Sekunden nach dem Auftauchen: schießt über das Ziel hinaus und federt zurück */
const plopp = x => x < 0 ? 0 : x < .13 ? 1.75 * (1 - (1 - x / .13) ** 2) : 1 + .75 * Math.exp(-(x - .13) * 8) * Math.cos((x - .13) * 14);
const ruhig = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
export function PlanetLive({ ordnerId, datum, n = 0, d, dreher, rakete = 0, leer = false, zeigN = n, dEnde = d, waechst = false }) {
  const ref = useRef(null), anfang = useRef(null), D = useRef(null); D.current = { n, d, rakete, zeigN, dEnde, waechst };
  useLayoutEffect(() => {   // vor dem ersten Zeigen: das erste Bild muss schon stimmen
    const { m, b, w } = ladeWelt(ordnerId, datum, n, leer) || {}, RUHIG = ruhig(), dpr = Math.min(2, devicePixelRatio || 1), plan = weltVon(ordnerId, datum), el = ref.current, cv = m ? m.cv : document.createElement("canvas"); cv.className = "planet-live"; el.append(cv);
    let id, vor = 0, t = 0, nr = 0, feder = -1, zeig = null, stand = null, frei = null, kipp = 0, achse = [1, 0, 0], v = 0, da = null; const seit = []; const s = dreher.current; Object.assign(s, { dreh: b?.start || 0, schwung: 0, zx: 0, zy: 0 });
    const takt = jetzt => { id = requestAnimationFrame(takt); const dt = Math.min(.05, (jetzt - vor) / 1000 || 0); vor = jetzt; if (!document.hidden && !LIVE.halt) schritt(dt); };
    const schritt = (dt, immer) => {
      const Z = D.current;
      zeig ??= Z.d; if (Z.waechst || Math.abs(v) > 2 || t < feder) { for (let k = 0; k < 2; k++) { v += ((Z.d - zeig) * 230 - v * 14) * dt / 2; zeig = Math.max(0, zeig + v * dt / 2); } } else if (Math.abs(zeig - Z.d) > .2) zeig = RUHIG ? Z.d : zeig + (Z.d - zeig) * (1 - Math.exp(-dt * 2.6)); else zeig = Z.d;
      t += dt;
      if (s.zx || s.zy) { frei ??= mal(um(achse, kipp), lage(s.dreh)); frei = mal(mal(um([0, 1, 0], s.zx), um([1, 0, 0], s.zy)), frei); s.zx = s.zy = 0; }
      if (!s.dran) {
        if (frei) { const q = zerlege(frei); s.dreh = q.dreh; achse = q.achse; kipp = q.w; frei = null; }   // losgelassen: ab hier Drehung um die eigene Achse, dazu die Kippung, die abklingt
        kipp = RUHIG || kipp < .003 ? 0 : kipp * Math.exp(-dt * 2.3); if (!RUHIG) s.dreh += dt * (leer ? .22 : .14); s.dreh += s.schwung * dt; s.schwung *= Math.pow(.04, dt);
      }
      // Dinge, die schon da sind; was dazukommt, taucht nacheinander auf
      const zahl = b && !leer ? Math.min(dinge(Z.zeigN), b.enden.length - 1) : 0; if (da == null) da = zahl; else if (zahl > da) { for (let i = da; i < zahl; i++) seit[i] = t + (i - da) * .055; da = zahl; } else da = zahl;
      const lebt = Z.waechst || Math.abs(v) > 2 || t < feder || seit.some(q => t - q < .75);
      if (!immer && !lebt && nr++ % 2 && !s.dran && !kipp && Math.abs(s.schwung) < .05) return;   // ruhiges Drehen: jedes zweite Bild reicht
      const Q = kipp ? um(achse, kipp) : null, M = frei || (Q ? mal(Q, lage(s.dreh)) : lage(s.dreh)), mehr = leer ? 0 : Math.max(0, Z.n - VOLL), monde = kreist(mehr), hoch = Z.rakete / Math.max(6, zeig / 2), weit = Math.max(leer ? 1.12 : lebt ? 1.05 + 1.8 * (b?.hoch || .44) * Z.dEnde / Math.max(1, zeig) / groesse(Z.n) : weitVon(Z.n), monde ? 2.05 : 0, hoch ? 1.03 + hoch : 0), seite = Math.max(12, zeig * weit), px = Math.min(1240, Math.max(48, Math.ceil(seite * dpr / 8) * 8));
      if (m) { const neig = frei ? um(...(q => [q.achse, q.w])(zerlege(frei))) : Q; b.ringLage = neig || undefined;   // Monde und Ring kippen mit
        const bahn = q => { const l = flugLage(q, t); return neig ? { M: mal(neig, l.M), T: wende(neig, l.T), B: mal(neig, l.B) } : l; }, sicht = leer ? { ...BROCKEN_SICHT, ding: b.enden[1] } : sichtbar(b, Z.n, mehr); sicht.zeit = t; if (lebt && !leer) { sicht.stufe = Z.zeigN < 3 ? 0 : Z.zeigN < 6 ? 1 : 2; sicht.schein = 0; sicht.flug = kreist(Math.max(0, Z.zeigN - VOLL)); const eng = Math.min(1.4, Z.dEnde / Math.max(1, zeig)); sicht.teile = []; for (let i = 0; i < da; i++) { const c = eng * (seit[i] == null ? 1 : plopp(t - seit[i])); if (c > .01) sicht.teile.push({ von: b.enden[i], bis: b.enden[i + 1], M: M.map(q => q * c), T: wende(M, b.orte[i]).map(q => q * (1 - c)) }); } } if (hoch) sicht.extra = [{ f: raketeFuer(m), ...aufPol(M, hoch) }]; m.male(w, px, weit, M, bahn, sicht); }
      else { const k = `${Z.n}|${px}`; if (k !== stand) { stand = k; if (leer) malBrocken(cv, px); else malEinfach(cv, px, weit, plan, Z.n, monde); } }
      cv.style.width = cv.style.height = `${seite}px`; cv.style.opacity = zeig < 3 && !leer ? 0 : ""; s.pol = wende(M, [0, 1, 0]);
      // 709: unsichtbarer Tippbereich auf der Rakete, wandert mit ihr (gehört zum Knopf des Planeten)
      if (s.griff) { const [x, y, z] = s.pol, w = zeig / 2 + Z.rakete * .5; s.griff.style.transform = `translate(-50%,-50%) translate(${(x * w).toFixed(1)}px,${(-y * w).toFixed(1)}px) rotate(${Math.atan2(x, y).toFixed(3)}rad)`; s.griff.style.visibility = z < -.35 ? "hidden" : ""; }
      s.kipp = frei ? zerlege(frei).w : kipp;
    };
    schritt(0, true); id = requestAnimationFrame(takt); s.stoss = k => { if (RUHIG) return; v += k * 3.1 * D.current.dEnde; feder = t + 1.1; }; anfang.current = () => { zeig = da = null; v = 0; seit.length = 0; schritt(0, true); }; const neu = LIVE.neu = () => schritt(0, true); window.__planet = { zustand: () => ({ dreh: s.dreh, d: zeig, n: D.current.n, thema: leer ? "brocken" : plan.thema, webgl: !!m, pol: s.pol, kipp: s.kipp, rakete: !!m && D.current.rakete > 0 }) };   // für Tests
    return () => { cancelAnimationFrame(id); if (LIVE.neu === neu) LIVE.neu = null; cv.remove(); s.stoss = null; delete window.__planet; };
  }, [ordnerId, datum, leer, n]);   // eslint-disable-line react-hooks/exhaustive-deps
  // 710: beginnt er zu wachsen, steht er sofort auf dem zuletzt gezeigten Stand – sonst wäre er (während der Kamerafahrt eingefroren) erst in voller Größe zu sehen
  useLayoutEffect(() => { if (waechst) anfang.current?.(); }, [waechst]);
  return <span className="planet-halter" ref={ref} data-planet={Math.round(d)} data-planet-n={n} data-planet-leer={leer || undefined} data-planet-rakete={rakete > 0 || undefined}/>;
}
