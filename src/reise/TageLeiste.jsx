import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { planetMasse, ringTeile } from "../logik/flug.js";
import { brockenBild, weltBild } from "../welt/bilder.js";
import { weltVon } from "../welt/tag.js";
import { weitVon } from "../welt/welt.js";

// 700 Leiste der Planeten: vergangene Tage als kleine Welten, heute mit kräftigem Ring, kommende Tage (nur vor einer Schulaufgabe) als dünner Ring, am Ende der Termin.
// Der gewählte Tag fährt immer in die Mitte. Das weiße Raketenzeichen steht auf dem Planeten der letzten Landung; ist eine Reise unterbrochen oder fehlen noch Vokabeln (711), kreist es um ihn.
const FARBE = { gewusst: "var(--gelernt)", neu: "var(--arbeit)", ueben: "var(--haupt)", wdh: "var(--langzeit)" }, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ruhig = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const bogen = (r, a, b) => { const p = w => `${(Math.sin(w) * r).toFixed(2)} ${(-Math.cos(w) * r).toFixed(2)}`; return `M${p(a)}A${r} ${r} 0 ${b - a > Math.PI ? 1 : 0} 1 ${p(b)}`; };
/** Ring aus Teilen [[Art, Anteil]], r = Halbmesser der Linie, luecke in Bildpunkten */
export function Ring({ teile, r, dick, luecke = 0, klasse = "" }) {
  const R = r + dick / 2, l = teile.length > 1 ? luecke / r / 2 : 0; let w = 0;
  return <svg className={`planet-ring ${klasse}`} width={2 * R} height={2 * R} viewBox={`${-R} ${-R} ${2 * R} ${2 * R}`} data-ring={teile.map(([k, x]) => `${k}:${x.toFixed(3)}`).join(" ")} aria-hidden="true">{teile.map(([k, x]) => { const a = w * 2 * Math.PI + l, e = Math.min((w + x) * 2 * Math.PI - l, w * 2 * Math.PI + 2 * Math.PI - .001); w += x; return e > a ? <path key={k} d={bogen(r, a, e)} fill="none" stroke={FARBE[k]} strokeWidth={dick} strokeLinecap={l ? "round" : "butt"}/> : null; })}</svg>;
}
/** Tortenring aus neu / üben / wiederholen (Statistik: kommende Tage) */
export const TagRing = ({ teile, r, dick }) => { const l = teile.filter(([k, n]) => n > 0 && FARBE[k]), s = l.reduce((a, [, n]) => a + n, 0); return s ? <Ring teile={["neu", "ueben", "wdh"].flatMap(k => l.filter(x => x[0] === k)).map(([k, n]) => [k, n / s])} r={r - dick / 2} dick={dick}/> : null; };

export const RaketenZeichen = ({ g }) => <svg width={g} height={g} viewBox="0 0 24 24" className="raketen-zeichen" data-rakete-zeichen aria-hidden="true"><path fill="#fff" fillRule="evenodd" d="M12 .5c4 3 5.600 7.300 5 12.300l3.500 3.700v5.500l-5-2.500h-7l-5 2.500v-5.500l3.500-3.700C6.400 7.800 8 3.500 12 .5zM12 7a2.400 2.400 0 1 0 0 4.800A2.400 2.400 0 0 0 12 7z"/><path fill="#fff" d="M9.300 20.800h5.400L12 24z"/></svg>;
/** 710: etwas fliegt auf dem Fortschrittsring entlang (r = sein Halbmesser), von der Seite gesehen, die Spitze in Flugrichtung; die Phase hängt an der Uhr und wird nur einmal festgelegt – bei jedem Neuzeichnen neu gesetzt, sprang die Rakete (711). runde = zusätzlich einmal schnell ganz herum, danach geht es ohne Sprung ruhig weiter */
export const UMLAUF = 16, umlaufGrad = () => performance.now() / 1000 % UMLAUF / UMLAUF * 360;
export const RUNDE = 2000;
export function Umlauf({ r, runde = false, children }) {
  const ref = useRef(null), [phase] = useState(() => `${-(performance.now() / 1000 % UMLAUF)}s`);
  useLayoutEffect(() => { if (!runde || ruhig()) return; const a = ref.current.animate([{ transform: "rotate(0deg)" }, { transform: "rotate(360deg)" }], { duration: RUNDE, easing: "cubic-bezier(.45,0,.35,1)" }); return () => a.cancel(); }, [runde]);
  return <span className="umlauf" ref={ref} data-umlauf={r.toFixed(1)} data-runde={runde || undefined}><i style={{ animationDelay: phase }}><u style={{ transform: `translateY(${(-r).toFixed(1)}px) rotate(90deg)` }}>{children}</u></i></span>;
}

// kleine Planeten werden nacheinander gemalt, höchstens einer je Bild
const warten = []; let laeuft = 0;
const naechster = () => { laeuft = 0; const f = warten.shift(); f?.(); if (warten.length) laeuft = requestAnimationFrame(naechster); };
const spaeter = f => { warten.push(f); if (!laeuft) laeuft = requestAnimationFrame(naechster); return () => { const i = warten.indexOf(f); if (i >= 0) warten.splice(i, 1); }; };
export function PlanetKlein({ ordnerId, datum, n, d }) {
  // 707: wird die Leiste kleiner (Tagesansicht), bleibt das gemalte Bild und wird nur verkleinert gezeigt – neu malen würde beim Öffnen stocken
  const ref = useRef(null), gross = useRef(["", 0]), seite = d * weitVon(n), soll = Math.ceil(seite * Math.min(2, devicePixelRatio || 1) / 8) * 8, { saat } = weltVon(ordnerId, datum), art = `${ordnerId}|${datum}|${n}|${saat}`; if (gross.current[0] !== art || soll > gross.current[1]) gross.current = [art, soll]; const px = gross.current[1];
  useEffect(() => spaeter(() => { const cv = ref.current; if (!cv) return; const b = weltBild(ordnerId, { datum, n }, px); cv.width = cv.height = px; cv.getContext("2d").drawImage(b, 0, 0); }), [ordnerId, datum, n, px, saat]);
  return <canvas ref={ref} className="planet-klein" style={{ width: seite, height: seite }}/>;
}

/** 705: ein Tag ohne Vokabeln – ein winziger Gesteinsbrocken */
function BrockenKlein({ datum, d }) {
  const ref = useRef(null), gross = useRef(0), px = gross.current = Math.max(gross.current, Math.ceil(d * Math.min(3, devicePixelRatio || 1) / 4) * 4);
  useEffect(() => spaeter(() => { const cv = ref.current; if (!cv) return; const b = brockenBild(datum, px); cv.width = cv.height = px; cv.getContext("2d").drawImage(b, 0, 0); }), [datum, px]);
  return <canvas ref={ref} className="planet-klein" data-brocken style={{ width: d, height: d }}/>;
}

export function TageLeiste({ ordnerId, tage, wahl, onWahl, hoehe, breite, rakete, unterwegs, tt }) {
  const ref = useRef(null), S = useRef({ fahrt: 0, stelle: null }), i = Math.max(0, tage.findIndex(x => x.datum === wahl)), g = clamp(hoehe * .56, 16, 62), schrift = clamp(hoehe * .135, 9.5, 14), tw = Math.max(g * 1.32, hoehe * .62, schrift * 5.5), rand = Math.max(0, (breite - tw) / 2);
  const [mitte, setMitte] = useState(i);   // Planeten weit außerhalb werden nicht gemalt
  const lies = () => { const el = ref.current; return el ? el.scrollLeft / S.current.tw : i; }, stelle = p => { if (ref.current) ref.current.scrollLeft = p * S.current.tw; };
  useLayoutEffect(() => { const s = S.current; if (s.tw && s.tw !== tw) { const p = s.stelle ?? lies(); s.tw = tw; stelle(p); } s.tw = tw; }, [tw]);   // eslint-disable-line react-hooks/exhaustive-deps
  useLayoutEffect(() => { S.current.tw = tw; stelle(i); S.current.stelle = i; setMitte(i); }, [ordnerId]);   // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {   // sanft in die Mitte
    const s = S.current, von = s.stelle ?? lies(), t0 = performance.now(), dauer = clamp(320 + 60 * Math.abs(i - von), 380, 700); cancelAnimationFrame(s.fahrt); if (ruhig() || Math.abs(i - von) < .02) { stelle(i); s.stelle = i; return; }
    const lauf = t => { const x = clamp((t - t0) / dauer, 0, 1), q = x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; s.stelle = von + (i - von) * q; stelle(s.stelle); if (x < 1) s.fahrt = requestAnimationFrame(lauf); }; s.fahrt = requestAnimationFrame(lauf); return () => cancelAnimationFrame(s.fahrt);
  }, [i, tage.length]);   // eslint-disable-line react-hooks/exhaustive-deps
  const anhalten = () => { cancelAnimationFrame(S.current.fahrt); S.current.finger = true; };
  return (
    <div className="tl" ref={ref} data-plan-tage data-wisch-aus style={{ padding: `0 ${rand}px`, fontSize: schrift }} onPointerDown={anhalten}
      onScroll={() => { const p = lies(); if (S.current.finger) S.current.stelle = p; const m = Math.round(p); if (Math.abs(m - mitte) > 2) setMitte(m); }}>
      {tage.map((x, k) => { const heute = x.art === "heute", G = heute ? g : g * .86, nah = Math.abs(k - mitte) < 9; return (
        <button key={x.datum} data-plan-tag={x.datum} data-plan-art={x.art} data-plan-gesamt={x.ziel} data-plan-richtig={x.richtig} className={`tl-tag ${x.art}${x.datum === wahl ? " an" : ""}`} style={{ width: tw }} onClick={() => { S.current.finger = false; onWahl(x.datum); }} aria-label={`${x.name}: ${x.titel}`} {...tt(x.titel)}>
          <span className="tl-ding" style={{ width: G, height: G }}>{x.art === "test" || x.art === "termin" ? <i className={`tl-termin ${x.art}`} style={{ fontSize: G * .5 }}>{x.art === "test" ? "★" : "＋"}</i> : nah ? <Tag x={x} g={G} ordnerId={ordnerId} rakete={rakete === x.datum} kreist={(heute && unterwegs) || (rakete === x.datum && x.fehlt > 0)}/> : null}</span>
          <b>{x.name}</b>
        </button>); })}
    </div>);
}
function Tag({ x, g, ordnerId, rakete, kreist }) {
  if (!x.ziel) return x.art === "war" ? <BrockenKlein datum={x.datum} d={g * .42}/> : <i className="tl-punkt" style={{ width: g * .3, height: g * .3 }}/>;
  const heute = x.art === "heute", kommt = x.art === "kommt", { fertig } = planetMasse(x, 100), dick = heute ? g * .13 : 1.7, innen = fertig ? g * .86 : (g - 2 * dick) * .94, p = x.richtig > 0 ? innen * (fertig ? 1 : Math.max(.25, Math.sqrt(x.richtig / x.ziel))) : 0;
  return (<>
    {!fertig && <Ring teile={ringTeile(x)} r={(g - dick) / 2} dick={dick}/>}
    {p > 0 ? <PlanetKlein ordnerId={ordnerId} datum={x.datum} n={x.richtig} d={p}/> : null}
    {!x.richtig && <em style={{ fontSize: g * (kommt ? .32 : .27), fontWeight: kommt ? 500 : 800 }}>{x.zahl ?? x.ziel}</em>}
    {kreist ? <Umlauf r={(g - dick) / 2}><RaketenZeichen g={g * .42}/></Umlauf> : rakete ? <span className="tl-rakete"><RaketenZeichen g={Math.max(p * .62, g * .4)}/></span> : null}
  </>);
}
