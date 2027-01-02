import { useLayoutEffect, useRef, useState } from "react";
import { NSym } from "../symbole.jsx";
import { SK, lsLesen } from "../speicher.js";
import { VOLL, planetMasse, ringTeile } from "../logik/flug.js";
import { holeMaler } from "../welt/bilder.js";
import { LANDSCHAFTEN, landschaftNr } from "../welt/tag.js";
import { kreist } from "../welt/welt.js";
import { Symbol } from "./Knoepfe.jsx";
import { PlanetLive } from "./PlanetLive.jsx";
import { HimmelBild, Staub, SternAhnung } from "./SternAhnung.jsx";
import { Ring, Umlauf, umlaufGrad } from "./TageLeiste.jsx";
import { galaxieBild } from "./rampeBuehne.js";

// 700 Der Tag im Großen (ganzer Bildschirm, klappt aus der Leiste auf): oben die Steuerung, in der Mitte der Planet mit seinem Ring – der Ring zeigt, wie groß er wird,
// wenn alles gewusst ist –, darunter die Aufteilung und der nächste Termin. 729: Tipp auf den Planeten: nächste von fünf Landschaften (vor dem Flug, in den leeren Kreis: malen, wohin es geht); Tipp auf die Rakete: zum Startbild;
// Tipp daneben: in den Sternenhimmel. An anderen Tagen heißt OK „Heute“ und führt dorthin.
const STERNE = (() => { const z = n => { const x = Math.sin(n * 127.1 + 31.7) * 43758.5453; return x - Math.floor(x); }; return Array.from({ length: 60 }, (_, k) => [z(k + 700), .02 + z(k + 800) * .7, .6 + z(k + 900) * .6, .2 + z(k + 950) * .35]).filter(([x, y]) => y > .28 || (x > .74 && y > .13)).slice(0, 34); })();
export const Himmelspunkte = () => <svg className="ta-sterne" aria-hidden="true">{STERNE.map(([x, y, r, o], i) => <circle key={i} cx={`${(x * 100).toFixed(1)}%`} cy={`${(y * 100).toFixed(1)}%`} r={r} fill="#fff" opacity={o}/>)}</svg>;

/** kleine gezeichnete Rakete: steht auf dem Planeten oder fliegt (dann mit Feuer) */
export const RaketeKlein = ({ h, fliegt }) => (
  <svg className={`rakete-klein${fliegt ? " fliegt" : ""}`} data-rakete-klein={fliegt ? "fliegt" : "steht"} width={h * .72} height={h} viewBox="-36 -100 72 100" aria-hidden="true">
    <defs><linearGradient id="rkR" x1="0" x2="1"><stop offset="0" stopColor="#dbe3ff"/><stop offset=".35" stopColor="#fff"/><stop offset=".7" stopColor="#c4cff2"/><stop offset="1" stopColor="#6675b8"/></linearGradient><linearGradient id="rkS" x1="0" x2="1"><stop offset="0" stopColor="#5b6dd0"/><stop offset=".6" stopColor="#2f3c90"/><stop offset="1" stopColor="#181f58"/></linearGradient><linearGradient id="rkT" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#4ff5ea"/><stop offset="1" stopColor="#067c84"/></linearGradient></defs>
    {fliegt ? <path className="feuer" d="M-9-6Q-7 18 0 34Q7 18 9-6z" fill="#7fe9ff"/> : <ellipse cx="0" cy="-1" rx="31" ry="4.500" fill="#080622" opacity=".35"/>}
    {[-1, 1].map(s => <path key={s} transform={`scale(${s} 1)`} d="M15-46C24-39 35-22 34 1Q32 3.400 29.500.6C26-9 19-12.500 11-13.500z" fill={s < 0 ? "#5a6cc4" : "#3a4798"}/>)}
    <path d="M-11-13L-13-4.400Q0 .4 13-4.400L11-13z" fill="#39447f"/><path d="M-14-11C-22-32-22-62-12-83C-8-91-4-97 0-100C4-97 8-91 12-83C22-62 22-32 14-11Q0-7-14-11z" fill="url(#rkR)"/><path d="M-13.200-80Q0-85.600 13.200-80C9-90 4-97 0-100C-4-97-9-90-13.200-80z" fill="url(#rkS)"/><path d="M-13.200-79.600Q0-85.200 13.200-79.600" fill="none" stroke="#19e6d8" strokeWidth="1.400"/>
    <path d="M-19.300-44.600Q0-41.600 19.300-44.600C19-33 17-21 14.600-12.600Q0-9.600-14.600-12.600C-17-21-19-33-19.300-44.600z" fill="#18215f"/><path d="M-18.900-36Q0-33 18.900-36C18-27 16.500-19 14.600-12.600Q0-9.600-14.600-12.600C-16.500-19-18-27-18.900-36z" fill="url(#rkT)"/>
    <circle cx="0" cy="-61.400" r="12.500" fill="#aeb9e4"/><circle cx="0" cy="-61.400" r="9.800" fill="#1a2468"/><path d="M-5.500-65a7 7 0 0 1 5-3.600" stroke="#fff" strokeWidth="1.600" strokeLinecap="round" fill="none" opacity=".8"/>
  </svg>);

const BROCKEN = 74;   // so groß schwebt der Gesteinsbrocken eines leeren Tages
/**
 * 710/714: am Tagesziel landet die Rakete. Sie kreist auf dem Ring (Halbmesser r), kommt links herauf, verlässt ihn und steigt weiter, legt sich über dem Landeplatz in eine enge Kurve, wird dabei
 * langsamer und richtet sich auf, dann sinkt sie senkrecht mit Bremsfeuer. boden = so hoch über der Mitte steht ihre Mitte am Ende, h = Höhe im Flug, h1 = am Boden, onBoden = setzt auf.
 * Alles ist vorausberechnet (nur Verschieben und Drehen), danach läuft nichts weiter.
 */
const AB = 300;   // Winkel, bei dem sie den Ring verlässt (0 = oben, im Uhrzeigersinn)
function Landung({ r, boden, h, h1, onBoden, onFertig }) {
  const ref = useRef(null), staub = useRef(null), fertig = useRef(null); fertig.current = onFertig;
  useLayoutEffect(() => {
    const G = Math.PI / 180, von = umlaufGrad(), ziel = AB - von < 50 ? AB + 360 : AB, T1 = klemm((ziel - von) * 4.6, 500, 1700), v = (ziel - von) * G * r / T1, weich = u => u * u * (3 - 2 * u), P = [];
    const aus = [Math.sin(AB * G) * r, -Math.cos(AB * G) * r], kurs = (AB + 90) * G, oben = -(Math.max(boden, r) + Math.max(39, h * 1.27)), L = Math.hypot(aus[0], aus[1] - oben), c1 = [aus[0] + Math.sin(kurs) * L * .56, aus[1] - Math.cos(kurs) * L * .56], c2 = [-L * .3, oben - 5], bez = u => [0, 1].map(k => (1 - u) ** 3 * aus[k] + 3 * (1 - u) ** 2 * u * c1[k] + 3 * (1 - u) * u * u * c2[k] + u ** 3 * [0, oben][k]);
    let weg = 0; const W = [0]; for (let i = 1; i <= 60; i++) { const a = bez((i - 1) / 60), b = bez(i / 60); W.push(weg += Math.hypot(b[0] - a[0], b[1] - a[1])); } const beiWeg = s => { let i = 1; while (i < 60 && W[i] < s) i++; return (i - 1 + (s - W[i - 1]) / Math.max(.001, W[i] - W[i - 1])) / 60; };
    const T2 = klemm(1.75 * weg / v, 430, 900), fall = -oben - boden, T3 = klemm(fall * 9.5, 480, 900), T4 = 460, T = T1 + T2 + T3 + T4;    // T2: bremst von der Geschwindigkeit auf dem Ring fast bis zum Stillstand
    const punkt = (t, x, y, w, s = 1) => P.push({ offset: Math.min(1, t / T), transform: `translate(-50%,-50%) translate(${x.toFixed(1)}px,${y.toFixed(1)}px) rotate(${w.toFixed(1)}deg) scale(${s.toFixed(3)})` });
    for (let i = 0; i <= 24; i++) { const w = von + (ziel - von) * i / 24; punkt(T1 * i / 24, Math.sin(w * G) * r, -Math.cos(w * G) * r, w - (ziel - AB) + 90); }
    for (let i = 1; i <= 24; i++) { const t = i / 24, u = klemm(beiWeg(weg * (1 - (1 - t) ** 1.75)), 0, 1), [x, y] = bez(u), [x2, y2] = bez(Math.min(1, u + .02)), [x1, y1] = bez(Math.max(0, u - .02)), kurve = 360 + Math.atan2(x2 - x1, y1 - y2) / G, auf = weich(klemm((t - .5) / .5, 0, 1)); punkt(T1 + T2 * t, x, y, kurve * (1 - auf) + 360 * auf, 1 + (h1 / h - 1) * .35 * weich(t)); }
    for (let i = 1; i <= 12; i++) { const u = i / 12; punkt(T1 + T2 + T3 * u, 0, lerp(oben, -boden, weich(u) * .6 + u * .4), 360, lerp(1 + (h1 / h - 1) * .35, h1 / h, weich(u))); } punkt(T, 0, -boden, 360, h1 / h);
    const a = ref.current.animate(P, { duration: T, fill: "forwards" }), am = T1 + T2 + T3, feuer = ref.current.querySelector(".feuer")?.animate([{ opacity: 1 }, { opacity: 0 }], { delay: am - 40, duration: 120, fill: "forwards" }); a.onfinish = () => fertig.current();
    const st = [...staub.current.children].map((e, i) => { const s = i % 2 ? 1 : -1, k = .5 + (i >> 1) * .32; return e.animate([{ opacity: 0, transform: "translate(-50%,-50%) scale(.3)" }, { opacity: .55, offset: .18, transform: `translate(-50%,-50%) translate(${(s * h1 * .22 * k).toFixed(1)}px,0px) scale(.8)` }, { opacity: 0, transform: `translate(-50%,-50%) translate(${(s * h1 * .75 * k).toFixed(1)}px,${(-h1 * .1 * k).toFixed(1)}px) scale(1.5)` }], { delay: am - 70, duration: 480, easing: "ease-out", fill: "both" }); });
    const id = setTimeout(() => onBoden(), am); return () => { clearTimeout(id); a.cancel(); feuer?.cancel(); st.forEach(x => x.cancel()); };
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  return <><span className="ta-staub" ref={staub} style={{ top: `calc(50% - ${(boden - h1 * .46).toFixed(1)}px)`, "--g": `${(h1 * .3).toFixed(1)}px` }} aria-hidden="true"><i/><i/><i/><i/><i/><i/></span><span className="ta-landung" data-landung ref={ref}><RaketeKlein h={h} fliegt/></span></>;
}
function Galaxie({ h, nr }) { const zeig = el => { if (el && el.dataset.nr !== `${nr}`) { el.dataset.nr = nr; galaxieBild(el, h, nr); } }; return <canvas ref={zeig} width={220} height={176}/>; }

/**
 * 718 solange Wörter eingestellt werden: feiner Umriss des Planeten, wie groß er mit ihnen wird; ab VOLL dazu die Umrisse der Monde, die hinzukommen (Wahl 147) –
 * jeder an einem festen Platz am Nachthimmel, nie vor dem Planeten und immer ganz im Bild.
 */
const MONDE = [325, 145, 215, 35, 90, 62, 118];   // Richtung vom Planeten aus in Grad, 0 = rechts, im Uhrzeigersinn
function Vorschau({ g, d, jetzt, ziel }) {
  const r = planetMasse({ richtig: ziel, ziel }, g).d / 2, da = kreist(jetzt - VOLL), bald = kreist(ziel - VOLL);
  return (
    <svg className="ta-vorschau" data-vorschau={`${Math.round(2 * r)}/${bald - da}`} width="2" height="2" viewBox="-1 -1 2 2" aria-hidden="true">
      {r > d / 2 + 1.5 && <circle r={r}/>}
      {MONDE.slice(da, bald).map(w => <circle key={w} cx={Math.cos(w * Math.PI / 180) * r * 1.6} cy={Math.sin(w * Math.PI / 180) * r * 1.6} r={r * .28}/>)}
    </svg>);
}

/** Einstellfeld: Regler mit − und +; während des Ziehens nur ein Entwurf, gespeichert wird beim Loslassen */
export function ReglerFeld({ titel, text, wert, von, bis, schritt, onEntwurf, onWert, fuss, style, name, tt = () => ({}) }) {
  const rund = v => v >= bis ? bis : Math.max(von, Math.round(v / schritt) * schritt), stufe = s => onWert(Math.max(von, Math.min(bis, s > 0 ? Math.floor(wert / schritt) * schritt + schritt : Math.ceil(wert / schritt) * schritt - schritt)));
  return (
    <div className="flug-feld" data-flug-feld={name} style={style} onPointerDown={e => e.stopPropagation()} onClick={e => e.stopPropagation()}>
      <p><span>{titel}</span><b data-flug-wert={wert}>{text(wert)}</b></p>
      <div><button data-flug-schritt="-1" disabled={wert <= von} onClick={() => stufe(-1)} aria-label="weniger" {...tt("weniger")}>−</button>
        <input type="range" min={von} max={Math.max(von, bis)} step={1} value={wert} aria-label={titel} onChange={e => onEntwurf(rund(+e.target.value))} onPointerUp={e => onWert(rund(+e.currentTarget.value))} onKeyUp={e => onWert(rund(+e.currentTarget.value))} onTouchEnd={e => onWert(rund(+e.currentTarget.value))}/>
        <button data-flug-schritt="+1" disabled={wert >= bis} onClick={() => stufe(1)} aria-label="mehr" {...tt("mehr")}>+</button></div>
      {fuss}
    </div>);
}

/**
 * tag: Eintrag der Leiste (gewählter Tag) mit geuebt = Text unter dem Namen, gross = { zahl, gruen, tipp }, neu / wdh; mass = { b, h };
 * ziel = { S, L } gemaltes Bild von heute (null = noch keines), frage = „Wohin fliegen wir?“ zeigen, rakete = steht hier, unterwegs = kreist (Reise unterbrochen oder noch Lücken)
 */
/** Maße der Tagesansicht: b = Breite des Inhalts, g = größter Planet, d / ring = Planet und Ring, R = Halbmesser des Kreises, x / y = seine Mitte auf der Seite */
export function tagMasse(tag, mass) { const b = Math.min(mass.b, 560), h = mass.h, g = Math.min(b * .66, h * .36), { d, ring } = planetMasse(tag, g); return { b, h, g, d, ring, R: Math.max(d, ring + 3.5, 60) / 2, rakete: g * .2, x: mass.b / 2, y: h * .488 }; }
export function TagAnsicht({ app, ordnerId, tag, mass, ziel, frage, rakete, unterwegs, galaxie, test, feld, onFeld, onPlanet, onLandschaft, onOrdner, onStatistik, onVerlassen, onZu, onWisch, onHeute, onHimmel, onBild, wachs = null, onGewachsen }) {
  const { tt } = app, { b, h, g, d, ring, R } = tagMasse(tag, mass), dEnde = wachs ? planetMasse({ richtig: wachs.ende, ziel: 1e6 }, g).d : d, flugH = klemm(g * .15, 30, 42), dreher = useRef({ dreh: 0, schwung: 0, zx: 0, zy: 0, dran: false }), z = useRef(null), [worte, setWorte] = useState(false), [punkte, setPunkte] = useState(0);
  // 711: ist er vollständig, ploppt er in dem Moment, in dem sich der Ring schließt, noch einmal auf
  const voll = wachs?.phase === "wachsen" && wachs.voll && wachs.n >= wachs.ende; useLayoutEffect(() => { if (voll) dreher.current.stoss?.(1); }, [voll]);
  const teile = ringTeile(tag), hoch = rakete && !unterwegs && !wachs && d > 0 ? g * .2 : 0, leer = !tag.ziel, raum = hoch > 0 && !!holeMaler();
  const zeiger = {   // auf dem Planeten dreht der Finger ihn, daneben wechselt Wischen den Tag; 706: zum Startbild geht es nur über OK (bzw. den Planeten) von heute
    onPointerDown: e => { if (e.target.closest("button:not([data-planet-knopf]),input,.flug-feld")) return; z.current = { x: e.clientX, y: e.clientY, ly: e.clientY, x0: e.clientX, t: e.timeStamp, planet: !!e.target.closest("[data-planet-knopf]") && (d > 40 || leer), zug: false }; dreher.current.schwung = 0; },
    onPointerMove: e => { const q = z.current; if (!q) return; const dx = e.clientX - q.x; if (!q.zug && Math.hypot(e.clientX - q.x0, e.clientY - q.y) > 9) { q.zug = true; if (q.planet) dreher.current.dran = true; } if (q.zug && q.planet) { const k = 2 / (leer ? BROCKEN : d), dt = Math.max(1, e.timeStamp - q.t) / 1000; dreher.current.zx += dx * k; dreher.current.zy += (e.clientY - q.ly) * k; dreher.current.schwung = dreher.current.schwung * .6 + dx * k / dt * .4; } q.x = e.clientX; q.ly = e.clientY; q.t = e.timeStamp; },
    onPointerUp: e => { const q = z.current; z.current = null; dreher.current.dran = false; if (!q?.zug) return; dreher.current.zug = Date.now(); const dx = e.clientX - q.x0, dy = e.clientY - q.y; if (q.planet) return; if (Math.abs(dx) > 50 && Math.abs(dx) > 2 * Math.abs(dy)) onWisch(dx < 0 ? 1 : -1); },
    onPointerCancel: () => { z.current = null; dreher.current.dran = false; },
  };
  const wort = key => { const [lid, vid] = key.split("__"), v = lsLesen(SK.liste(lid))?.vokabeln?.find(y => String(y.id) === vid); return v ? [v.E1?.wert, v.D1?.wert].filter(Boolean) : null; }, keys = tag.keys || [];
  return (
    <div className="ta" data-tag-ansicht={tag.datum} data-wisch-aus data-wachs={wachs ? `${wachs.phase}:${wachs.n}/${wachs.ende}` : undefined} {...zeiger} onClickCapture={e => { if (wachs && (!e.target.closest("button") || e.target.closest("[data-planet-knopf]"))) { e.stopPropagation(); onGewachsen(); } }} onClick={e => { if (feld) onFeld(null); else if (!e.target.closest("button,input,.flug-feld,.ta-liste") && Date.now() - (dreher.current.zug || 0) > 250) onHimmel(); }}>
      <Himmelspunkte/>
      <div className="ta-mitte" style={{ width: b }}>
        <div className="ta-kopf" style={{ top: h * .05 }}>
          <button className="ta-rund" data-rampe-zurueck onClick={onVerlassen} aria-label="Schulmodus verlassen" {...tt("Schulmodus verlassen – zu den Quiz, Sammlungen und Listen")}><Symbol art="verlassen" g={25} w={2.1}/></button>
          <button className="ta-rund" data-rampe-planet onClick={onOrdner} aria-label="Schulordner wechseln" {...tt("Zu einem anderen Schulordner fliegen")}><Galaxie {...galaxie}/></button>
          <span/>
          <button className="ta-rund" data-rampe-statistik onClick={onStatistik} {...tt("Statistik: was du an welchem Tag gelernt hast")}><NSym name="statistik" groesse="1.5rem"/></button>
          <button className="ta-rund" data-rampe-einstellungen onClick={() => app.geheZuBereich("einstellungen")} {...tt("Einstellungen")}><NSym name="einstellungen" groesse="1.5rem"/></button>
        </div>
        <div className="ta-titel" style={{ top: h * .125 }}><b>{tag.name}</b>{wachs ? <span data-tag-geuebt><i>{wachs.n}</i>von {tag.ziel} gewusst</span> : tag.geuebt && <span data-tag-geuebt><i>{tag.geuebt[0]}</i>{tag.geuebt[1]}</span>}</div>
        {tag.gross && <button className={`ta-zahl${tag.gross.gruen ? " gruen" : ""}`} data-tag-zahl={tag.gross.zahl} disabled={!tag.gross.tipp} style={{ top: h * .125, fontSize: klemm(h * .072, 34, 62) * (tag.gross.gruen ? .8 : 1) }} onClick={e => { e.stopPropagation(); onFeld(feld?.art === "zahl" ? null : { art: "zahl" }); }} {...tt(tag.gross.tipp || "")}>{tag.gross.zahl}</button>}
        {keys.length > 0 && <button className="ta-rund ta-buch" data-tag-worte style={{ top: h * .165 }} onClick={e => { e.stopPropagation(); onFeld(null); setWorte(true); }} aria-label="Wörter dieses Tages" {...tt("Wörter dieses Tages ansehen")}><NSym name="vokabeln" groesse="1.5rem"/></button>}
        {tag.bild?.S && <HimmelBild className="ta-bild" data-tag-bild mass={mass} bild={tag.bild} name={tag.bild.n} onClick={e => { e.stopPropagation(); onBild(); }} aria-label={tag.bild.n || "Sternbild"} {...tt("Zurück zum Startbild – in den freien Himmel tippen zeigt alle Sternbilder")}/>}
        <button className="ta-planet" data-planet-knopf data-planet-d={Math.round(d)} data-planet-ring={Math.round(ring)} style={{ top: h * .488, width: Math.max(2 * R, 110), height: Math.max(2 * R, 110) }} onClick={e => { e.stopPropagation(); if (Date.now() - (dreher.current.zug || 0) < 250) return; if (feld) { onFeld(null); return; } if (d > 0 && !leer && !wachs && !e.target.closest("[data-rakete-griff]")) { onLandschaft(); setPunkte(p => p + 1); return; } onPlanet(); }} aria-label={d > 0 && !leer ? "Andere Landschaft" : tag.planetTipp || "Planet"} {...tt(d > 0 && !leer ? `Antippen: eine andere Landschaft – ${LANDSCHAFTEN} zur Auswahl. Drehen: mit dem Finger ziehen` : tag.planetTipp || "")}>
          {!d && tag.ziel > 0 && <Staub r={R}/>}{!d && ziel?.S && <SternAhnung bild={ziel} r={R}/>}
          {feld?.art === "zahl" && tag.ziel > 0 && <Vorschau g={g} d={d} jetzt={tag.richtig} ziel={tag.ziel}/>}
          {ring > 0 && <Ring teile={teile} r={ring / 2} dick={3.5} luecke={9} klasse={wachs?.phase === "landen" ? "geht" : ""}/>}
          {dEnde > 0 ? <PlanetLive ordnerId={ordnerId} datum={tag.datum} n={wachs ? wachs.ende : tag.richtig} zeigN={wachs ? wachs.n : tag.richtig} d={d} dEnde={dEnde} waechst={!!wachs} dreher={dreher} rakete={raum ? hoch : 0}/> : leer ? <PlanetLive ordnerId={ordnerId} datum={tag.datum} d={BROCKEN} dreher={dreher} leer/> : null}
          {punkte > 0 && <span className="ta-punkte" key={`${tag.datum}${punkte}`} data-landschaft={landschaftNr(ordnerId, tag.datum)} aria-hidden="true">{Array.from({ length: LANDSCHAFTEN }, (_, i) => <i key={i} className={i === landschaftNr(ordnerId, tag.datum) ? "an" : ""}/>)}</span>}
          {raum && <span className="ta-griff" data-rakete-griff ref={el => { dreher.current.griff = el; }} style={{ width: Math.max(44, hoch), height: Math.max(44, hoch * 1.25) }}/>}
          {frage && !d && <><span className="ta-frage" style={{ bottom: `calc(100% + ${2 * R < 110 ? -(110 - 2 * R) / 2 + 10 : 10}px)` }}>Wohin fliegen wir?</span><b className="ta-raetsel" style={{ fontSize: klemm(2 * R * .42, 26, 120) }}>?</b></>}
          {wachs?.phase === "landen" ? <Landung r={ring / 2} boden={(.985 * dEnde / 2 + g * .1) * .93} h={flugH} h1={g * .2} onBoden={() => dreher.current.stoss?.(-.45)} onFertig={onGewachsen}/> : (unterwegs || wachs) && ring > 0 ? <Umlauf r={ring / 2} runde={wachs?.phase === "runde"}><RaketeKlein h={flugH} fliegt/></Umlauf> : hoch > 0 && !raum ? <span className="ta-rakete" style={{ bottom: `calc(50% + ${d / 2 - klemm(d * .05, 2, 7)}px)` }}><RaketeKlein h={hoch}/></span> : null}
        </button>
        {test && tag.art !== "war" && <button className="ta-termin" data-tag-termin={test.termin} style={{ top: h * .768, height: h * .06 }} onClick={e => { e.stopPropagation(); onFeld(feld?.art === "test" ? null : { art: "test" }); }} {...tt("Stand für die Schulaufgabe und ob andere fällige Wörter solange warten")}>Nächster Termin: {test.kurz}</button>}
        <div className="ta-fuss" style={{ top: h * .855, height: h * .065 }}>
          {tag.ziel > 0 && !tag.nur && <button className="ta-misch" data-tag-misch={`${tag.neuZeig ?? tag.neu}/${tag.wdhZeig ?? tag.wdh}`} disabled={tag.art !== "heute" || !tag.mischTipp} onClick={e => { e.stopPropagation(); onFeld(feld?.art === "neu" ? null : { art: "neu" }); }} {...tt(tag.mischTipp || "")}><span><b className="neu">{tag.neuZeig ?? tag.neu}</b>neue</span><span><b className="wdh">{tag.wdhZeig ?? tag.wdh}</b>{(tag.wdhZeig ?? tag.wdh) === 1 ? "Wiederholung" : "Wiederholungen"}</span></button>}
          {tag.art === "heute" ? <button className="ta-ok" data-tag-ok onClick={onZu} {...tt("Zurück zum Startbild")}>OK</button> : <button className="ta-ok" data-heute onClick={onHeute} {...tt("Zu heute")}>Heute</button>}
        </div>
      </div>
      {worte && <div className="ta-liste" data-tag-liste onClick={e => { e.stopPropagation(); setWorte(false); }}><div onClick={e => e.stopPropagation()}><h2>{tag.name}</h2><div>{keys.map(([k, a]) => { const v = wort(k); return v && <p key={k}><span><b>{v[0]}</b>{v[1]}</span><em className={a.includes("+") ? "gut" : a.includes("-") ? "schwer" : ""}>{a.includes("+") ? "★ gelernt" : a.includes("-") ? "noch schwierig" : { n: "neu", u: "geübt", w: "wiederholt" }[a[0]]}</em></p>; })}</div><button className="ta-ok" onClick={() => setWorte(false)}>OK</button></div></div>}
    </div>);
}
const klemm = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, u) => a + (b - a) * u;
