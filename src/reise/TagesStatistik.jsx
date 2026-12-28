import { useEffect, useRef, useState } from "react";
import { SK, lsLesen } from "../speicher.js";
import { NSym } from "../symbole.jsx";
import { WOCHENTAG, isoZuDatum, tagIso, tagVerschieben } from "../logik/schule.js";
import { sternbildBild } from "./rampeBuehne.js";
import { FELLE, kopfMalen } from "./weltraumkatze.js";
import { Rund } from "./Knoepfe.jsx";

// 630 Statistik der Startrampe: Woche, Monat oder die ganze Zeit; darunter der gewählte Tag (Aufteilung, neu gelernt, auf Anhieb, Lernzeit,
// Sternbild, Wörter). Tage vor dem Tagebuch kennen nur ihre Zahl.
const WT_LANG = ["Sonntag", "Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag"], MONAT = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];
const ART = [["neu", "Neu", "neu"], ["ueb", "Geübt", "ueben"], ["wdh", "Wiederholt", "wdh"]];
const kurz = iso => { const d = isoZuDatum(iso); return `${d.getDate()}.${d.getMonth() + 1}.`; }, worte = n => n === 1 ? "1 Wort" : `${n} Wörter`;
const montag = iso => tagVerschieben(iso, -((isoZuDatum(iso).getDay() + 6) % 7));

export function TagesStatistik({ app, ordner, reihe: roh, menge, woerter, onZurueck }) {
  const reihe = roh.map(x => x.mehr ? { ...x, n: x.n + x.mehr, eigen: x.n } : x);   // 696: dazu die anderen Vokabeln derselben Sprache; das Tagesziel zählt nur die eigenen
  const { tt } = app, heute = tagIso(), letzter = (reihe.findLast?.(x => x.n) || reihe[reihe.length - 1]).datum;
  const [zeit, setZeit] = useState("woche"), [wahl, setWahl] = useState(letzter), [liste, setListe] = useState(false);
  const von = new Map(reihe.map(x => [x.datum, x])), x = von.get(wahl) || reihe[reihe.length - 1], erste = reihe[0].datum;
  const geh = iso => setWahl(iso < erste ? erste : iso > heute ? heute : iso), ziel = menge || null, gross = Math.max(10, ziel || 0, ...reihe.map(y => y.n));
  const blaettern = (zurueck, vor, mitte) => (<div className="ts-blaettern"><button disabled={!zurueck} onClick={zurueck || undefined} aria-label="zurück">‹</button><div>{mitte}</div><button disabled={!vor} onClick={vor || undefined} aria-label="weiter">›</button></div>);
  const legende = (nur, mehr) => <div className="ts-legende">{ART.map(([, n, c]) => <span key={c}><u className={`rt-${c}`}/>{n}</span>)}{nur && <span><u className="rt-nur"/>Aufteilung unbekannt</span>}{mehr > 0 && <span data-ts-andere={mehr}><u className="rt-nur"/>Andere Wörter</span>}</div>;
  let grafik;
  if (zeit === "woche") {
    const mo = montag(x.datum), tage = Array.from({ length: 7 }, (_, i) => tagVerschieben(mo, i)), sum = tage.reduce((a, d) => a + (von.get(d)?.n || 0), 0), hh = 150;
    grafik = (<>{blaettern(mo > erste && (() => geh(tagVerschieben(wahl, -7))), tagVerschieben(mo, 7) <= heute && (() => geh(tagVerschieben(wahl, 7))), <><b>{kurz(mo)} – {kurz(tagVerschieben(mo, 6))}</b><small>{worte(sum)} in dieser Woche</small></>)}
      <div className="ts-saeulen" style={{ height: hh + 54 }}>
        {ziel && <div className="ts-linie" style={{ bottom: 30 + ziel / gross * hh }}><span>{ziel}</span></div>}
        {tage.map(d => { const y = von.get(d); return (
          <button key={d} data-ts-tag={d} className={d === x.datum ? "an" : ""} disabled={!y} onClick={() => setWahl(d)} aria-label={`${WT_LANG[isoZuDatum(d).getDay()]}: ${worte(y?.n || 0)}`}>
            <em>{y?.n || ""}</em>{y?.n ? <span className="rampe-turm" style={{ height: Math.max(4, y.n / gross * hh) }}><u className="rt-nur" style={{ flex: 1 }}/></span> : null}<b>{WOCHENTAG[isoZuDatum(d).getDay()]}</b>
          </button>); })}
      </div></>);
  } else if (zeit === "monat") {
    const d0 = isoZuDatum(x.datum), j = d0.getFullYear(), mo = d0.getMonth(), eins = tagIso(new Date(j, mo, 1, 12).getTime()), n = new Date(j, mo + 1, 0).getDate(), im = reihe.filter(y => y.datum.slice(0, 7) === eins.slice(0, 7)), voll = y => y.n > 0 && (!ziel || (y.eigen ?? y.n) >= ziel);
    grafik = (<>{blaettern(eins > erste && (() => geh(tagVerschieben(eins, -1))), eins.slice(0, 7) < heute.slice(0, 7) && (() => geh(tagVerschieben(eins, n))), <><b>{MONAT[mo]} {j}</b><small>{im.filter(y => y.n).length} Lerntage · {worte(im.reduce((a, y) => a + y.n, 0))}</small></>)}
      <div className="ts-kalender">{["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"].map(y => <small key={y}>{y}</small>)}{Array.from({ length: (isoZuDatum(eins).getDay() + 6) % 7 }, (_, i) => <i key={"l" + i}/>)}
        {Array.from({ length: n }, (_, i) => { const d = tagVerschieben(eins, i), y = von.get(d), q = y?.n ? 19 + Math.min(1, y.n / gross) * 17 : 7; return (
          <button key={d} data-ts-tag={d} className={d === x.datum ? "an" : ""} disabled={!y} onClick={() => setWahl(d)} aria-label={`${kurz(d)}: ${worte(y?.n || 0)}`}><span className={y && voll(y) ? "ts-voll" : y?.n ? "ts-halb" : "ts-leer"} style={{ width: q, height: q }}>{y?.n || ""}</span><small>{i + 1}</small></button>); })}</div>
      <div className="ts-legende"><span><u className="rund ts-voll"/>{ziel ? `${ziel} geschafft` : "gelernt"}</span>{ziel && <span><u className="rund ts-halb"/>weniger</span>}</div></>);
  } else {
    const jetzt = woerter.filter(w => (w.f?.score ?? -9) >= 3).length, P0 = reihe.filter(y => y.gesamt != null), B = 290, H = 140, hoch = Math.max(5, ...P0.map(y => y.gesamt)), st = Math.ceil(hoch / 3 / 5) * 5 || 5, max = Math.max(hoch, st * 3), px = i => P0.length > 1 ? i / (P0.length - 1) * B : B, P = P0.map((y, i) => [px(i), H - y.gesamt / max * H]), i = P0.findIndex(y => y.datum === x.datum);
    const pfad = P.map((p, k) => (k ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1)).join(""), tippe = e => { const r = e.currentTarget.getBoundingClientRect(), u = ((e.clientX - r.left) / r.width * 336 - 8) / B, k = Math.max(0, Math.min(P0.length - 1, Math.round(u * (P0.length - 1)))); if (P0[k]) setWahl(P0[k].datum); };
    grafik = (<><div className="ts-blaettern"><div><b>Seit {isoZuDatum(erste).getDate()}. {MONAT[isoZuDatum(erste).getMonth()]}</b><small>{reihe.filter(y => y.n).length} Lerntage</small></div></div>
      {P0.length > 1 && <><div className="ts-titel">Gelernte Wörter</div><svg className="ts-kurve" viewBox="-8 -12 336 176" onPointerDown={tippe}>{[0, 1, 2, 3].map(v => <g key={v}><line x1="0" x2={B} y1={H - v * st / max * H} y2={H - v * st / max * H}/><text x={B + 8} y={H - v * st / max * H + 4}>{v * st}</text></g>)}<path className="flaeche" d={`${pfad}L${B} ${H}L0 ${H}Z`}/><path className="strich" d={pfad}/>{i >= 0 && <><line className="lot" x1={P[i][0]} x2={P[i][0]} y1="0" y2={H}/><circle cx={P[i][0]} cy={P[i][1]} r="6"/></>}<text x="0" y={H + 20}>{kurz(P0[0].datum)}</text><text x={B} y={H + 20} textAnchor="end">{kurz(P0[P0.length - 1].datum)}</text></svg></>}
      <div className="ts-kacheln"><div><b>{jetzt}</b><span>gelernt</span></div><div><b>{woerter.length - jetzt}</b><span>noch offen</span></div><div><b>{reihe.reduce((a, y) => a + y.n, 0)}</b><span>abgefragt</span></div></div></>);
  }
  const d = isoZuDatum(x.datum), name = x.datum === heute ? "Heute" : x.datum === tagVerschieben(heute, -1) ? "Gestern" : WT_LANG[d.getDay()], keys = Object.entries(x.k || {}), bild = x.bilder[x.bilder.length - 1];
  const wort = key => { const [lid, vid] = key.split("__"), v = lsLesen(SK.liste(lid))?.vokabeln?.find(y => String(y.id) === vid); return v ? [v.E1?.wert, v.D1?.wert].filter(Boolean) : null; };
  const min = x.sek ? Math.max(1, Math.round(x.sek / 60)) : null;
  return (
    <div className="reise ts" data-wisch-aus data-tages-statistik={zeit}>
      <header><Rund art="zurueck" data-ts-zurueck onClick={onZurueck} aria-label="Zurück" {...tt("Zurück zur Startrampe")}/><h1>Statistik</h1>
        <button className="rampe-sym" data-ts-woerter onClick={() => app.zeigeSchulStatistik(ordner.id)} {...tt("Lernstand aller Wörter dieses Schulordners")}><NSym name="vokabeln" groesse="1.6rem"/></button><Kopf froh={!!x.n && (!ziel || (x.eigen ?? x.n) >= ziel)}/></header>
      <div className="ts-wahl">{[["woche", "Woche"], ["monat", "Monat"], ["gesamt", "Gesamt"]].map(([k, n]) => <button key={k} data-ts-zeit={k} className={k === zeit ? "an" : ""} onClick={() => setZeit(k)}>{n}</button>)}</div>
      <section>{grafik}</section>
      <section data-ts-karte={x.datum}>
        {blaettern(x.datum > erste && (() => geh(tagVerschieben(x.datum, -1))), x.datum < heute && (() => geh(tagVerschieben(x.datum, 1))), <b>{name}, {d.getDate()}. {MONAT[d.getMonth()]}</b>)}
        {x.n ? (<>
          <div className="ts-held"><div><strong>{x.n}</strong><span>{x.n === 1 ? "Wort" : "Wörter"}{ziel && (x.eigen ?? x.n) >= ziel ? <em>Tagesziel geschafft</em> : null}</span></div>{bild?.S && <Bild bild={bild}/>}</div>
          {!x.nur && <><div className="ts-teil">{[...ART, ["mehr", "Andere", "nur"]].filter(([k]) => x[k]).map(([k, n, c]) => <u key={k} className={`rt-${c}`} style={{ flex: x[k] }} title={`${n}: ${x[k]}`}>{x[k] / x.n > .1 ? x[k] : ""}</u>)}</div>{legende(false, x.mehr)}</>}
          {(!x.nur || x.anhieb != null) && <div className="ts-kacheln">{!x.nur && <div><b>★ {x.gel}</b><span>neu gelernt</span></div>}{x.anhieb != null && <div><b>{x.anhieb}</b><span>auf Anhieb</span></div>}{min && <div><b>{min} Min.</b><span>Lernzeit</span></div>}</div>}
          {keys.length > 0 && <button className="ts-mehr" data-ts-liste onClick={() => setListe(v => !v)}>Wörter dieses Tages <NSym name="klappe" offen={liste}/></button>}
          {liste && keys.length > 0 && <div className="ts-woerter">{keys.map(([k, a]) => { const v = wort(k); return v && <div key={k}><span><b>{v[0]}</b>{v[1]}</span><em className={a.includes("+") ? "gut" : a.includes("-") ? "schwer" : ""}>{a.includes("+") ? "★ gelernt" : a.includes("-") ? "noch schwierig" : { n: "neu", u: "geübt", w: "wiederholt" }[a[0]]}</em></div>; })}</div>}
        </>) : <p className="ts-frei">{x.datum === heute ? "Heute noch nichts gelernt." : "An diesem Tag war Pause."}</p>}
      </section>
    </div>
  );
}
function Kopf({ froh }) {
  const ref = useRef(null); useEffect(() => { const g = ref.current.getContext("2d"); g.setTransform(2, 0, 0, 2, 0, 0); g.clearRect(0, 0, 60, 52); g.save(); g.translate(30, 32); kopfMalen(g, 20.5, FELLE[0], { freut: froh }); g.restore(); }, [froh]);
  return <canvas ref={ref} width={120} height={104} className="ts-katze"/>;
}
function Bild({ bild }) { const ref = useRef(null); useEffect(() => { sternbildBild(ref.current, bild); }, [bild]); return <canvas ref={ref} width={264} height={212} className="ts-bild"/>; }
