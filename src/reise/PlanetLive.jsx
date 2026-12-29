import { useEffect, useRef } from "react";
import { VOLL } from "../logik/flug.js";
import { holeMaler, malEinfach } from "../welt/bilder.js";
import { weltVon } from "../welt/tag.js";
import { bauplan, flugLage, kreist, lage, sichtbar } from "../welt/welt.js";

// 700 Der große Planet der Tagesansicht: dreht sich langsam, der Finger dreht ihn mit. Er wächst sichtbar vom zuletzt gezeigten Stand auf den neuen.
// n = gewusste Vokabeln, d = Durchmesser in Bildpunkten (0 = noch keiner), griff = Ref auf das Element, auf dem gezogen wird (Zieher setzt dreh)
const ruhig = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
export function PlanetLive({ ordnerId, datum, n, d, dreher }) {
  const ref = useRef(null), D = useRef(null); D.current = { n, d };
  useEffect(() => {
    const m = holeMaler(), RUHIG = ruhig(), dpr = Math.min(2, devicePixelRatio || 1), plan = weltVon(ordnerId, datum), b = m ? bauplan(plan) : null, w = m ? m.lade(b) : null, el = ref.current, cv = m ? m.cv : document.createElement("canvas"); cv.className = "planet-live"; el.append(cv);
    let id, vor = 0, t = 0, nr = 0, zeig = null, stand = null; const s = dreher.current; s.dreh = b?.start || 0; s.schwung = 0;
    const takt = jetzt => {
      id = requestAnimationFrame(takt); const dt = Math.min(.05, (jetzt - vor) / 1000 || 0); vor = jetzt; if (document.hidden) return; const Z = D.current;
      zeig ??= Z.d; if (Math.abs(zeig - Z.d) > .2) zeig = RUHIG ? Z.d : zeig + (Z.d - zeig) * (1 - Math.exp(-dt * 2.6)); else zeig = Z.d;
      t += dt; if (!s.dran) { if (!RUHIG) s.dreh += dt * .14; s.dreh += s.schwung * dt; s.schwung *= Math.pow(.04, dt); }
      if (nr++ % 2 && !s.dran && Math.abs(s.schwung) < .05) return;   // ruhiges Drehen: jedes zweite Bild reicht
      const mehr = Math.max(0, Z.n - VOLL), monde = kreist(mehr), weit = monde ? 2.05 : 1.42, seite = Math.max(12, zeig * weit), px = Math.min(1240, Math.max(48, Math.ceil(seite * dpr / 8) * 8));
      if (m) m.male(w, px, weit, lage(s.dreh), q => flugLage(q, t), sichtbar(b, Z.n, mehr)); else { const k = `${Z.n}|${px}`; if (k !== stand) { stand = k; malEinfach(cv, px, weit, plan, Z.n, monde); } }
      cv.style.width = cv.style.height = `${seite}px`;
    };
    id = requestAnimationFrame(takt); window.__planet = { zustand: () => ({ dreh: s.dreh, d: zeig, n: D.current.n, thema: plan.thema, webgl: !!m }) };   // für Tests
    return () => { cancelAnimationFrame(id); if (w) m.wirfWeg(w); cv.remove(); delete window.__planet; };
  }, [ordnerId, datum]);   // eslint-disable-line react-hooks/exhaustive-deps
  return <span className="planet-halter" ref={ref} data-planet={Math.round(d)} data-planet-n={n}/>;
}

