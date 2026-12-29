import { useEffect, useLayoutEffect, useRef } from "react";
import { NSym } from "../symbole.jsx";
import { WOCHENTAG, datumKurz, isoZuDatum } from "../logik/schule.js";
import { baueMaler } from "../welt/maler.js";
import { hex } from "../welt/rauschen.js";
import { ZIEL_SONST, groesse, weltVon } from "../welt/tag.js";
import { palette } from "../welt/themen.js";
import { bauplan, dinge, flugLage, kreist, lage, sichtbar } from "../welt/welt.js";

// 698 Startbild unten: jeder Tag ist eine kleine Welt, die mit den Wörtern wächst (Variante B: der gewählte Tag groß in der Mitte, die anderen kleiner daneben).
// Vergangene Tage und heute = Welt, kommende Tage = Ring aus neu / üben / wiederholen (die Welt fehlt noch). Um die Welt von heute liegt der Ring, solange etwas
// offen ist. Auf der großen Welt dreht der Finger sie, daneben gewischt rollen die Tage. Nur die große Welt läuft live, die kleinen werden einmal gemalt.
const WT = ["Sonntag", "Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag"], ROLLE = { neu: "var(--arbeit)", ueben: "var(--haupt)", wdh: "var(--langzeit)" }, WEIT = 2.15, GROSS = 46, KLEIN = 112;
const ORT = [0, 85, 131, 171, 208, 243], MASS = [1, .4, .33, .27, .22, .18], KRAFT = [1, 1, .82, .62, .4, 0], HOCH = [0, 7, 2, -6, -13, -18], zwischen = (l, u) => { const i = Math.min(l.length - 2, Math.floor(u)), v = Math.min(1, u - i); return l[i] + (l[i + 1] - l[i]) * v; };
const ruhig = () => matchMedia("(prefers-reduced-motion: reduce)").matches, glatt = u => u * u * (3 - 2 * u);

const mehrVon = x => Math.max(0, x.n - (x.ziel || ZIEL_SONST));

// Eine Zeichenfläche für die ganze Laufzeit – sie zieht mit um, wenn das Startbild neu entsteht (das Einrichten kostet Zeit)
let MALER = null, versucht = 0; const bilder = new Map();
function holeMaler() {
  if (MALER || versucht > 2) return MALER; versucht++;
  try { MALER = baueMaler(); } catch (e) { console.warn("Welten ohne WebGL:", e); MALER = null; versucht = 9; }
  MALER?.cv.addEventListener("webglcontextlost", e => { e.preventDefault(); MALER?.cv.remove(); MALER = null; });
  return MALER;
}
/** einfache Kugel für Geräte ohne WebGL 2: ruhig, aber in den Farben der Welt */
function malEinfach(cv, px, weit, plan, n) {
  const P = palette(plan.thema, plan.ton), g = cv.getContext("2d"), r = px / 2 / weit, m = px / 2; cv.width = cv.height = px; const v = g.createRadialGradient(m - r * .4, m - r * .45, r * .1, m, m, r * 1.05), [a, b, c] = P.boden; v.addColorStop(0, n < 3 ? "#ffffff" : c); v.addColorStop(.5, n < 3 ? "#dfe4ff" : b); v.addColorStop(1, n < 3 ? "#7c84c4" : a); g.fillStyle = v; g.beginPath(); g.arc(m, m, r, 0, 7); g.fill();
  if (n < 6) return; g.save(); g.clip(); g.fillStyle = `rgba(${hex(P.natur)},.55)`; for (let i = 0; i < dinge(n); i++) { const w = i * 2.4 + plan.saat, d = Math.sqrt((i + .5) / 26) * r; g.beginPath(); g.ellipse(m + Math.cos(w) * d, m + Math.sin(w) * d, r * .16, r * .1, w, 0, 7); g.fill(); } g.restore();
  for (let i = 0; i < kreist(mehrVon({ n })); i++) { const w = plan.saat + i * 2.4; g.fillStyle = "#dfe4ff"; g.beginPath(); g.arc(m + Math.cos(w) * r * 1.6, m + Math.sin(w) * r * .6, r * .12, 0, 7); g.fill(); }
}
/** Welt eines Tages als stehendes Bild (gemerkt): { cv, neu } */
export function weltBild(ordnerId, x, px) {
  const key = `${ordnerId}|${x.datum}|${x.n}|${x.ziel || 0}|${px}`; let c = bilder.get(key); if (c) return c; c = document.createElement("canvas"); c.width = c.height = px; const plan = weltVon(ordnerId, x.datum), m = holeMaler(), weit = WEIT / groesse(x.n), mehr = mehrVon(x);
  if (m) { const b = bauplan(plan, dinge(x.n), kreist(mehr)), w = m.lade(b); m.male(w, px, weit, lage(b.start), q => flugLage(q, 0), sichtbar(b, x.n, mehr)); c.getContext("2d").drawImage(m.cv, 0, 0); m.wirfWeg(w); } else malEinfach(c, px, weit, plan, x.n);
  if (bilder.size > 70) bilder.clear(); bilder.set(key, c); return c;
}
const bogen = (r, a, b) => { const p = w => `${(Math.sin(w) * r).toFixed(2)} ${(-Math.cos(w) * r).toFixed(2)}`; return `M${p(a)}A${r} ${r} 0 ${b - a > Math.PI ? 1 : 0} 1 ${p(b)}`; };
/** Ring aus neu / üben / wiederholen; getan (0 … 1) = dieser Teil leuchtet kräftig, der Rest ist blass */
export function TagRing({ teile, r, dick, getan = null, klasse = "" }) {
  const l = teile.filter(([k, n]) => n > 0 && ROLLE[k]).sort((a, b) => ["neu", "ueben", "wdh"].indexOf(a[0]) - ["neu", "ueben", "wdh"].indexOf(b[0])), s = l.reduce((a, [, n]) => a + n, 0), R = r - dick / 2; let w = 0; if (!s) return null; const T = 2 * Math.PI, luecke = l.length > 1 ? .05 : 0;
  return <svg className={`tw-ring ${klasse}`} viewBox={`${-r} ${-r} ${2 * r} ${2 * r}`} style={{ width: 2 * r, height: 2 * r }} aria-hidden="true">{l.map(([k, n]) => {
    const a = w + luecke, e = Math.min(w + n / s * T - luecke, w + T - .001), g = getan == null ? e : Math.max(a, Math.min(e, getan * T)); w += n / s * T; if (e <= a) return null;
    return <g key={k} fill="none" stroke={ROLLE[k]} strokeWidth={dick}>{getan != null && g < e && <path d={bogen(R, g, e)} opacity=".28"/>}{g > a && <path d={bogen(R, a, g)}/>}</g>; })}</svg>;
}

/**
 * tage: [{ datum, n (geübte Wörter), ziel, gesamt, teile, jetzt, war, frei, test, erledigt, vorgezogen }], datum = gewählter Tag, onWahl(datum | null = heute),
 * plus: so viele Wörter würden dazukommen (Auswahl „Noch mehr üben“, sonst null), aktiv: läuft (nicht beim Abflug), zahlVon(x) = Zahl unter dem Tag
 */
export function TageWelten({ ordnerId, tage, datum, onWahl, onTipp, plus = null, aktiv = true, hoehe, breite, onWeg, tt, startN = null, onGezeigt }) {
  const huelle = useRef(null), knoepfe = useRef(new Map()), live = useRef(null), iHeute = Math.max(0, tage.findIndex(x => x.jetzt)), iWahl = Math.max(0, tage.findIndex(x => x.datum === datum));
  const f = Math.max(.78, Math.min(1.5, Math.min(hoehe / 140, breite / 370))), S = useRef(null); S.current ||= { pos: iWahl, ziel: iWahl, dreh: 0, schwung: 0, t: 0, zeig: startN };
  const D = useRef(null); D.current = { tage, iHeute, iWahl, plus, aktiv, f, breite, ordnerId, onWahl, onWeg, onGezeigt, hoehe };
  useEffect(() => { const s = S.current; if (!s.griff) s.ziel = iWahl; }, [iWahl]);
  useLayoutEffect(() => { const s = S.current; s.pos = s.ziel = iWahl; s.dreh = 0; s.live = null; }, [ordnerId]);   // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const s = S.current, RUHIG = ruhig(), m = holeMaler(), dpr = Math.min(2, devicePixelRatio || 1); let id, vor = 0, bild = 0;
    if (m) { live.current.append(m.cv); m.cv.className = "tw-live"; } else { s.einfach = document.createElement("canvas"); s.einfach.className = "tw-live"; live.current.append(s.einfach); }
    const legeHin = () => {   // Orte und Größen aller sichtbaren Tage
      const { tage, f, breite, plus } = D.current, k = f * Math.min(1.35, Math.max(1, breite / 390 / f));
      for (const [i, el] of knoepfe.current) { const d = i - s.pos, u = Math.min(5, Math.abs(d)); if (!tage[i]) continue; const weg = u >= 4.6; el.style.visibility = weg ? "hidden" : "visible"; if (weg) continue; const gr = zwischen(MASS, u), nah = Math.max(0, 1 - u);
        el.style.transform = `translate(${(Math.sign(d) * zwischen(ORT, u) * k).toFixed(1)}px,${(zwischen(HOCH, u) * f).toFixed(1)}px)`; el.style.opacity = plus != null && nah < .5 ? 0 : zwischen(KRAFT, u).toFixed(2); el.style.pointerEvents = plus != null ? "none" : "auto"; el.style.setProperty("--gr", (gr * f).toFixed(3)); el.style.setProperty("--nah", nah.toFixed(2)); el.style.zIndex = nah > .5 ? 3 : 1; }
      const nr = Math.round(s.pos), d = nr - s.pos, u = Math.abs(d); live.current.style.transform = `translate(${(Math.sign(d) * zwischen(ORT, u) * k).toFixed(1)}px,${(zwischen(HOCH, u) * f).toFixed(1)}px) scale(${zwischen(MASS, u).toFixed(3)})`;
    };
    const kleineBilder = () => {   // höchstens eines je Takt, damit nichts stockt
      const { tage, ordnerId } = D.current, nr = Math.round(s.pos), px = Math.round(KLEIN * dpr);
      for (const j of [0, -1, 1, -2, 2, -3, 3, -4, 4]) { const x = tage[nr + j], el = x && x.n > 0 && !(x.frei && !x.n) && knoepfe.current.get(nr + j)?.querySelector("canvas"); if (!el) continue; const key = `${ordnerId}|${x.datum}|${x.n}|${x.ziel || 0}`; if (el.dataset.bild === key) continue; const c = weltBild(ordnerId, x, px); el.width = el.height = px; el.getContext("2d").drawImage(c, 0, 0); el.dataset.bild = key; return true; }
      return false;
    };
    const takt = jetzt => {
      id = requestAnimationFrame(takt); const dt = Math.min(.05, (jetzt - vor) / 1000 || 0), E = D.current; vor = jetzt; bild++; if (!E.aktiv && !s.neu) return; s.neu = false; if (document.hidden) return;
      if (!s.griff) { const d = s.ziel - s.pos; if (Math.abs(d) > .001) { s.pos = RUHIG || Math.abs(d) < .004 ? s.ziel : s.pos + d * (1 - Math.exp(-dt * 9)); s.bewegt = true; } }
      legeHin(); const gemalt = kleineBilder(), nr = Math.round(s.pos), x = E.tage[nr], hat = !!x && !x.kommt && (x.n > 0 || E.plus != null);
      if (hat) {
        const key = `${E.ordnerId}|${x.datum}`; if (s.live?.key !== key) { if (s.live?.w && m) m.wirfWeg(s.live.w); const plan = weltVon(E.ordnerId, x.datum), b = m ? bauplan(plan) : null; s.live = { key, plan, b, w: m ? m.lade(b) : null }; s.dreh = b?.start || 0; s.schwung = 0; }
        // heute wächst die Welt sichtbar vom zuletzt gezeigten Stand auf den neuen
        let n = x.n + (E.plus || 0); if (x.jetzt && E.plus == null) { if (s.zeig == null || s.zeig > x.n || RUHIG) s.zeig = x.n; if (s.zeig < x.n && Math.abs(s.pos - nr) < .05) { s.wuchs ??= { von: s.zeig, t: 0 }; s.wuchs.t += dt; const u = Math.min(1, Math.max(0, s.wuchs.t - .5) / Math.min(3.2, 1.2 + (x.n - s.wuchs.von) / 40)); s.zeig = s.wuchs.von + (x.n - s.wuchs.von) * glatt(u); if (u >= 1) { s.zeig = x.n; s.wuchs = null; } } n = s.zeig; if (s.zeig === x.n && s.gemeldet !== x.n) { s.gemeldet = x.n; E.onGezeigt?.(x.n); } }
        s.t += dt; if (!s.dran) { if (!RUHIG) s.dreh += dt * .16; s.dreh += s.schwung * dt; s.schwung *= Math.pow(.04, dt); }
        const mehr = Math.max(0, n - (x.ziel || ZIEL_SONST)), seite = GROSS * E.f * WEIT * 2, px = Math.round(seite * dpr);
        if (gemalt || s.dran || s.bewegt || Math.abs(s.schwung) > .05 || bild % 2 === 0) { if (m) m.male(s.live.w, px, WEIT / groesse(n), lage(s.dreh), q => flugLage(q, s.t), sichtbar(s.live.b, Math.round(n), mehr)); else if (s.einfachKey !== key + Math.round(n)) { s.einfachKey = key + Math.round(n); malEinfach(s.einfach, px, WEIT / groesse(n), s.live.plan, n); } }
        const cv = m ? m.cv : s.einfach; cv.style.width = cv.style.height = `${seite}px`; s.n = n;
      }
      live.current.style.visibility = hat ? "visible" : "hidden"; huelle.current.dataset.tagWelt = hat ? s.live.plan.thema : ""; for (const [i, el] of knoepfe.current) el.classList.toggle("live", hat && i === nr);
      const weg = Math.abs(s.pos - E.iHeute) < .6 ? "" : s.pos > E.iHeute ? "links" : "rechts"; if (weg !== s.weg) { s.weg = weg; E.onWeg?.(weg); } s.bewegt = false;
    };
    s.neu = true; id = requestAnimationFrame(takt);
    window.__welten = { zustand: () => ({ pos: s.pos, dreh: s.dreh, n: s.n, thema: s.live?.plan.thema, webgl: !!m }) };   // für Tests
    return () => { cancelAnimationFrame(id); if (s.live?.w && MALER === m) m?.wirfWeg(s.live.w); s.live = null; (m?.cv || s.einfach)?.remove(); delete window.__welten; };
  }, []);

  // ── Finger: auf der großen Welt drehen, daneben die Tage rollen; Antippen wählt einen Tag ──
  const zeiger = {
    onPointerDown: e => { if (plus != null && !e.target.closest("[data-welt-gross]")) return; const s = S.current, welt = !!e.target.closest("[data-welt-gross]") && s.live; s.griff = { x: e.clientX, x0: e.clientX, pos0: s.pos, t: e.timeStamp, welt, v: 0 }; s.dran = welt; s.schwung = 0; s.gezogen = false; },
    onPointerMove: e => { const s = S.current, q = s.griff; if (!q) return; const dx = e.clientX - q.x, dt = Math.max(1, e.timeStamp - q.t) / 1000; if (!s.gezogen && Math.abs(e.clientX - q.x0) > 7) { s.gezogen = true; try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* egal */ } } if (!s.gezogen) return;
      if (q.welt) { const k = 1 / (GROSS * f * .75); s.dreh += dx * k; s.schwung = s.schwung * .6 + dx * k / dt * .4; } else { s.pos = Math.max(-.4, Math.min(tage.length - .6, q.pos0 - (e.clientX - q.x0) / (62 * f))); q.v = q.v * .6 - dx / (62 * f) / dt * .4; } q.x = e.clientX; q.t = e.timeStamp; },
    onPointerUp: () => { const s = S.current, q = s.griff; s.griff = null; s.dran = false; if (!q || !s.gezogen || q.welt) return; const nr = Math.max(0, Math.min(tage.length - 1, Math.round(s.pos + q.v * .22))); s.ziel = nr; onWahl(tage[nr].jetzt ? null : tage[nr].datum); },
    onPointerCancel: () => { const s = S.current; s.griff = null; s.dran = false; s.ziel = Math.max(0, Math.min(tage.length - 1, Math.round(s.pos))); },
    onClickCapture: e => { if (S.current.gezogen) { e.stopPropagation(); e.preventDefault(); S.current.gezogen = false; } },
  };
  return (
    <div className="tw" ref={huelle} data-plan-tage data-wisch-aus data-tage-welten={plus == null ? "" : "mehr"} style={{ height: hoehe, "--f": f }} {...zeiger}>
      <div className="tw-bahn"/>
      {tage.map((x, i) => { const d = isoZuDatum(x.datum), n = x.jetzt || x.war ? x.n : x.gesamt, offen = x.jetzt && x.gesamt > 0 && x.erledigt < x.gesamt, zahl = x.jetzt ? offen ? x.gesamt : x.n || x.gesamt : n; return (
        <button key={x.datum} ref={el => { if (el) knoepfe.current.set(i, el); else knoepfe.current.delete(i); }} data-plan-tag={x.datum} data-plan-gesamt={x.gesamt} data-plan-vergangen={x.war ? x.gesamt : undefined} data-plan-frei={x.frei ? "" : undefined}
          className={`tw-tag${x.jetzt ? " jetzt" : x.war ? " war" : " plan"}${x.datum === datum ? " an" : ""}`} style={{ visibility: "hidden" }} onClick={() => onTipp(x.datum)} aria-label={`${datumKurz(x.datum)}: ${zahl} Wörter`}
          {...tt(x.war ? `${datumKurz(x.datum)}: ${zahl} Wörter geübt` : x.jetzt ? "Die Welt von heute: sie wächst mit jedem Wort" : `${datumKurz(x.datum)}: ${x.frei ? "frei" : `${zahl} Wörter geplant`}`)}>
          <span className="tw-ding" {...(x.datum === datum ? { "data-welt-gross": "" } : {})}>
            {(x.war || x.jetzt) && x.n > 0 ? <canvas className="tw-bild"/> : null}
            {offen ? <TagRing teile={x.teile} r={54} dick={4.5} getan={x.erledigt / x.gesamt} klasse="heute"/> : null}
            {!x.war && !x.jetzt && !x.frei && x.gesamt > 0 ? <TagRing teile={x.teile} r={Math.max(17, 46 * groesse(x.gesamt))} dick={Math.max(6, 13 * groesse(x.gesamt))} klasse="kommt"/> : null}
            {x.frei ? <NSym name="frei" groesse="2.6rem" className="tw-frei"/> : !zahl || x.jetzt && !x.n && !offen ? <i className="tw-punkt"/> : null}
          </span>
          <span className="tw-text"><em>{x.test ? <u className="rampe-test">★</u> : null}{zahl || ""}</em><b>{WOCHENTAG[d.getDay()]}</b></span>
          <span className="tw-name">{x.test ? <u className="rampe-test">★ </u> : null}{WT[d.getDay()]}, {d.getDate()}.</span>
        </button>); })}
      <div className="tw-buehne" ref={live}/>
    </div>
  );
}
