import { useLayoutEffect, useRef, useState } from "react";
import { NSym } from "../symbole.jsx";
import { SK, lsLesen } from "../speicher.js";
import { planetMasse, ringTeile } from "../logik/flug.js";
import { holeMaler } from "../welt/bilder.js";
import { Symbol } from "./Knoepfe.jsx";
import { PlanetLive } from "./PlanetLive.jsx";
import { Staub, SternAhnung, bildOrte, obenFrei } from "./SternAhnung.jsx";
import { Ring, Umlauf, umlaufGrad } from "./TageLeiste.jsx";
import { galaxieBild } from "./rampeBuehne.js";

// 700 Der Tag im Großen (ganzer Bildschirm, klappt aus der Leiste auf): oben die Steuerung, in der Mitte der Planet mit seinem Ring – der Ring zeigt, wie groß er wird,
// wenn alles gewusst ist –, darunter die Aufteilung und der nächste Termin. 705: Tipp auf den Planeten: zum Startbild (vor dem Flug: malen, wohin es geht);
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
/** 707: das Sternbild des Tages klein oben rechts, direkt am Himmel */
const Sternbild = ({ bild, g }) => { const q = g * .86, P = bildOrte(bild.S).map(([x, y]) => [(g - q) / 2 + x * q, (g - q) / 2 + y * q]), auf = i => bild.z?.[i] === "o"; return (
  <svg width={g} height={g} aria-hidden="true">{(bild.L || []).map(([a, b], i) => P[a] && P[b] && <line key={i} x1={P[a][0]} y1={P[a][1]} x2={P[b][0]} y2={P[b][1]} stroke="#7fe3dc" strokeWidth="1.1" strokeLinecap="round" opacity={auf(a) || auf(b) ? .25 : .85}/>)}{P.map(([x, y], i) => <circle key={"s" + i} cx={x} cy={y} r={auf(i) ? 2.2 : 1.6} fill={auf(i) ? "var(--falsch)" : "#fff"}/>)}</svg>); };
/** 710: am Tagesziel landet die Rakete: auf dem Ring (Halbmesser r) weiter bis nach oben, dabei richtet sie sich auf, dann setzt sie federnd auf. boden = so hoch über der Mitte steht ihre Mitte am Ende, h = Höhe im Flug, h1 = am Boden */
function Landung({ r, boden, h, h1, onFertig }) {
  const ref = useRef(null), fertig = useRef(null); fertig.current = onFertig;
  useLayoutEffect(() => {
    const von = umlaufGrad(), bis = 360 - von < 80 ? 720 : 360, grad = bis - von, T1 = klemm(grad * 4.6, 600, 1900), T2 = 620, T = T1 + T2, K = [], weich = u => u * u * (3 - 2 * u);
    for (let i = 0; i <= 36; i++) { const u = i / 36, w = von + grad * (u * (1.35 - .35 * u)), auf = weich(klemm((w - bis + 80) / 80, 0, 1)), a = w * Math.PI / 180; K.push({ offset: T1 * u / T, transform: `translate(-50%,-50%) translate(${(Math.sin(a) * r).toFixed(1)}px,${(-Math.cos(a) * r).toFixed(1)}px) rotate(${((w + 90) * (1 - auf) + bis * auf).toFixed(1)}deg)` }); }
    for (let i = 1; i <= 18; i++) { const u = i / 18, f = u < .62 ? (u / .62) ** 2 : 1 - .16 * Math.sin((u - .62) / .38 * Math.PI) * (1 - (u - .62) / .38); K.push({ offset: (T1 + T2 * u) / T, transform: `translate(-50%,-50%) translate(0px,${(-(r + (boden - r) * f)).toFixed(1)}px) rotate(${bis}deg) scale(${(1 + (h1 / h - 1) * Math.min(1, u * 1.4)).toFixed(3)})` }); }
    const a = ref.current.animate(K, { duration: T, fill: "forwards" }); a.onfinish = () => fertig.current(); return () => a.cancel();
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  return <span className="ta-landung" data-landung ref={ref}><RaketeKlein h={h} fliegt/></span>;
}
function Galaxie({ h, nr }) { const zeig = el => { if (el && el.dataset.nr !== `${nr}`) { el.dataset.nr = nr; galaxieBild(el, h, nr); } }; return <canvas ref={zeig} width={220} height={176}/>; }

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
 * ziel = { S, L } gemaltes Bild von heute (null = noch keines), frage = „Wohin fliegen wir?“ zeigen, rakete = steht hier, unterwegs = kreist
 */
/** Maße der Tagesansicht: b = Breite des Inhalts, g = größter Planet, d / ring = Planet und Ring, R = Halbmesser des Kreises, x / y = seine Mitte auf der Seite */
export function tagMasse(tag, mass) { const b = Math.min(mass.b, 560), h = mass.h, g = Math.min(b * .66, h * .36), { d, ring } = planetMasse(tag, g); return { b, h, g, d, ring, R: Math.max(d, ring + 3.5, 60) / 2, rakete: g * .2, x: mass.b / 2, y: h * .488 }; }
export function TagAnsicht({ app, ordnerId, tag, mass, ziel, frage, rakete, unterwegs, galaxie, test, feld, onFeld, onPlanet, onOrdner, onStatistik, onVerlassen, onZu, onWisch, onHeute, onHimmel, wachs = null, onGewachsen }) {
  const { tt } = app, { b, h, g, d, ring, R } = tagMasse(tag, mass), dEnde = wachs ? planetMasse({ richtig: wachs.ende, ziel: 1e6 }, g).d : d, flugH = klemm(g * .15, 30, 42), dreher = useRef({ dreh: 0, schwung: 0, zx: 0, zy: 0, dran: false }), z = useRef(null), [worte, setWorte] = useState(false);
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
        {tag.bild?.S && <button className="ta-bild" data-tag-bild style={{ top: h * .178, maxWidth: b * .42 }} onClick={e => { e.stopPropagation(); onHimmel(); }} aria-label={tag.bild.n || "Sternbild"} {...tt("Zum Sternbild dieses Tages")}>{tag.bild.n && <b style={{ marginBottom: -obenFrei(tag.bild.S, klemm(b * .23, 74, 120), .86) }}>{tag.bild.n}</b>}<Sternbild bild={tag.bild} g={klemm(b * .23, 74, 120)}/></button>}
        <button className="ta-planet" data-planet-knopf data-planet-d={Math.round(d)} data-planet-ring={Math.round(ring)} style={{ top: h * .488, width: Math.max(2 * R, 110), height: Math.max(2 * R, 110) }} onClick={e => { e.stopPropagation(); if (Date.now() - (dreher.current.zug || 0) < 250) return; if (feld) { onFeld(null); return; } onPlanet(); }} aria-label={tag.planetTipp || "Planet"} {...tt(tag.planetTipp || "")}>
          {!d && tag.ziel > 0 && <Staub r={R}/>}{!d && ziel?.S && <SternAhnung bild={ziel} r={R}/>}
          {ring > 0 && <Ring teile={teile} r={ring / 2} dick={3.5} luecke={9} klasse={wachs?.phase === "landen" ? "geht" : ""}/>}
          {dEnde > 0 ? <PlanetLive ordnerId={ordnerId} datum={tag.datum} n={wachs ? wachs.ende : tag.richtig} zeigN={wachs ? wachs.n : tag.richtig} d={d} dEnde={dEnde} waechst={!!wachs} dreher={dreher} rakete={raum ? hoch : 0}/> : leer ? <PlanetLive ordnerId={ordnerId} datum={tag.datum} d={BROCKEN} dreher={dreher} leer/> : null}
          {raum && <span className="ta-griff" data-rakete-griff ref={el => { dreher.current.griff = el; }} style={{ width: Math.max(44, hoch), height: Math.max(44, hoch * 1.25) }}/>}
          {frage && !d && <><span className="ta-frage" style={{ bottom: `calc(100% + ${2 * R < 110 ? -(110 - 2 * R) / 2 + 10 : 10}px)` }}>Wohin fliegen wir?</span><b className="ta-raetsel" style={{ fontSize: klemm(2 * R * .42, 26, 120) }}>?</b></>}
          {wachs?.phase === "landen" ? <Landung r={ring / 2} boden={(.985 * dEnde / 2 + g * .1) * .93} h={flugH} h1={g * .2} onFertig={onGewachsen}/> : (unterwegs || wachs) && ring > 0 ? <Umlauf r={ring / 2}><RaketeKlein h={flugH} fliegt/></Umlauf> : hoch > 0 && !raum ? <span className="ta-rakete" style={{ bottom: `calc(50% + ${d / 2 - klemm(d * .05, 2, 7)}px)` }}><RaketeKlein h={hoch}/></span> : null}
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
const klemm = (v, a, b) => Math.max(a, Math.min(b, v));
