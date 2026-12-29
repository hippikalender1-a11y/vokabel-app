import { useEffect, useRef, useState } from "react";
import { SK, lsLesen } from "../speicher.js";
import { NSym } from "../symbole.jsx";
import { isoZuDatum, tagIso, tagVerschieben } from "../logik/schule.js";
import { tagZahl } from "../logik/tagebuch.js";
import { NAMEN, weltVon } from "../welt/tag.js";
import { sternbildBild } from "./rampeBuehne.js";
import { TageBalken } from "./TageBalken.jsx";
import { TagRing } from "./TageLeiste.jsx";
import { weltBild } from "../welt/bilder.js";
import { weitVon } from "../welt/welt.js";
import { VOLL } from "../logik/flug.js";
import { FELLE, kopfMalen } from "./weltraumkatze.js";
import { Rund } from "./Knoepfe.jsx";

// 630 Statistik der Startrampe: oben die Balken aller Tage, auch der kommenden (698, bis dahin unten auf dem Startbild), darunter der gewählte Tag (Aufteilung, neu gelernt, auf Anhieb, Lernzeit,
// Sternbild, Wörter). Tage vor dem Tagebuch kennen nur ihre Zahl.
const WT_LANG = ["Sonntag", "Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag"], MONAT = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];
const ART = [["neu", "Neu", "neu"], ["ueb", "Geübt", "ueben"], ["wdh", "Wiederholt", "wdh"]];

export function TagesStatistik({ app, ordner, reihe: roh, tage, menge, wahl, onWahl, onZurueck }) {
  const reihe = roh.map(x => ({ ...x, n: tagZahl(x), eigen: x.n, doppelt: Math.max(0, (x.p || 0) - x.n) }));   // 696: dazu die anderen Vokabeln derselben Sprache; das Tagesziel zählt nur die eigenen
  // 705: der gewählte Tag gehört allen Ansichten gemeinsam (Leiste, Planet, Sternenhimmel, Statistik)
  const { tt } = app, heute = tagIso(), setWahl = onWahl, [liste, setListe] = useState(false), von = new Map(reihe.map(x => [x.datum, x])), kommt = wahl > heute ? tage.find(x => x.datum === wahl) : null;
  const x = von.get(wahl) || (kommt ? { datum: wahl, n: 0, bilder: [] } : reihe[reihe.length - 1]), erste = reihe[0].datum, letzte = tage[tage.length - 1].datum, ziel = x.z || menge || null, geh = iso => setWahl(iso < erste ? erste : iso > letzte ? letzte : iso);
  const blaettern = (zurueck, vor, mitte) => (<div className="ts-blaettern"><button disabled={!zurueck} onClick={zurueck || undefined} aria-label="zurück">‹</button><div>{mitte}</div><button disabled={!vor} onClick={vor || undefined} aria-label="weiter">›</button></div>);
  const legende = mehr => <div className="ts-legende">{ART.map(([, n, c]) => <span key={c}><u className={`rt-${c}`}/>{n}</span>)}{mehr > 0 && <span data-ts-andere={mehr}><u className="rt-nur"/>Andere Wörter</span>}{x.doppelt > 0 && <span data-ts-doppelt={x.doppelt}><u className="rt-doppelt"/>Zweimal geübt</span>}</div>;
  const d = isoZuDatum(x.datum), name = x.datum === heute ? "Heute" : x.datum === tagVerschieben(heute, 1) ? "Morgen" : x.datum === tagVerschieben(heute, -1) ? "Gestern" : WT_LANG[d.getDay()], keys = Object.entries(x.k || {}), bild = x.bilder[x.bilder.length - 1];
  const wort = key => { const [lid, vid] = key.split("__"), v = lsLesen(SK.liste(lid))?.vokabeln?.find(y => String(y.id) === vid); return v ? [v.E1?.wert, v.D1?.wert].filter(Boolean) : null; };
  const min = x.sek ? Math.max(1, Math.round(x.sek / 60)) : null;
  return (
    <div className="reise ts" data-wisch-aus data-tages-statistik>
      <header><Rund art="zurueck" data-ts-zurueck onClick={onZurueck} aria-label="Zurück" {...tt("Zurück zur Startrampe")}/><h1>Statistik</h1>
        <button className="rampe-sym" data-ts-woerter onClick={() => app.zeigeSchulStatistik(ordner.id)} {...tt("Lernstand aller Wörter dieses Schulordners")}><NSym name="vokabeln" groesse="1.6rem"/></button><Kopf froh={!!x.n && (!ziel || (x.eigen ?? x.n) >= ziel)}/></header>
      <section><TageBalken tage={tage} menge={menge} datum={x.datum} onWahl={setWahl}/></section>
      <section data-ts-karte={x.datum}>
        {blaettern(x.datum > erste && (() => geh(tagVerschieben(x.datum, -1))), x.datum < letzte && (() => geh(tagVerschieben(x.datum, 1))), <b>{name}, {d.getDate()}. {MONAT[d.getMonth()]}</b>)}
        {x.n ? (<>
          <div className="ts-held"><div><strong>{x.n}</strong><span>{x.n === 1 ? "Wort" : "Wörter"}{ziel && Math.max(x.eigen, x.p || 0) >= ziel ? <em>Tagesziel geschafft</em> : null}</span></div></div>
          <div className="ts-schaetze"><figure><Welt ordnerId={ordner.id} x={{ datum: x.datum, n: x.n }}/><figcaption>{NAMEN[weltVon(ordner.id, x.datum).thema]}</figcaption></figure>{bild?.S && <figure><Bild bild={bild}/><figcaption>{bild.n || "Sternbild"}</figcaption></figure>}</div>
          {!x.nur && <><div className="ts-teil">{[...ART, ["mehr", "Andere", "nur"], ["doppelt", "Zweimal geübt", "doppelt"]].filter(([k]) => x[k]).map(([k, n, c]) => <u key={k} className={`rt-${c}`} style={{ flex: x[k] }} title={`${n}: ${x[k]}`}>{x[k] / x.n > .1 ? x[k] : ""}</u>)}</div>{legende(x.mehr)}</>}
          {(!x.nur || x.anhieb != null) && <div className="ts-kacheln">{!x.nur && <div><b>★ {x.gel}</b><span>neu gelernt</span></div>}{x.anhieb != null && <div><b>{x.anhieb}</b><span>auf Anhieb</span></div>}{min && <div><b>{min} Min.</b><span>Lernzeit</span></div>}</div>}
          {keys.length > 0 && <button className="ts-mehr" data-ts-liste onClick={() => setListe(v => !v)}>Wörter dieses Tages <NSym name="klappe" offen={liste}/></button>}
          {liste && keys.length > 0 && <div className="ts-woerter">{keys.map(([k, a]) => { const v = wort(k); return v && <div key={k}><span><b>{v[0]}</b>{v[1]}</span><em className={a.includes("+") ? "gut" : a.includes("-") ? "schwer" : ""}>{a.includes("+") ? "★ gelernt" : a.includes("-") ? "noch schwierig" : { n: "neu", u: "geübt", w: "wiederholt" }[a[0]]}</em></div>; })}</div>}
        </>) : kommt ? (kommt.gesamt ? <div className="ts-kommt" data-ts-kommt={kommt.gesamt}><TagRing teile={kommt.teile} r={52} dick={15}/><div><strong>{kommt.gesamt}</strong><span>{kommt.gesamt === 1 ? "Wort" : "Wörter"} geplant</span>{[["neu", "neu"], ["ueben", "üben"], ["wdh", "wiederholen"]].map(([k, n]) => { const z = kommt.teile.find(q => q[0] === k)?.[1]; return z ? <i key={k}><u className={`rt-${k}`}/>{z} {n}</i> : null; })}</div></div> : <p className="ts-frei">{kommt.frei ? "Dieser Tag ist frei." : "Noch nichts geplant."}</p>) : <p className="ts-frei">{x.datum === heute ? "Heute noch nichts gelernt." : "An diesem Tag war Pause."}</p>}
      </section>
      {x.datum !== heute && <button className="ta-ok heute-knopf" data-heute onClick={() => setWahl(heute)} {...tt("Zu heute")}>Heute</button>}
    </div>
  );
}
function Kopf({ froh }) {
  const ref = useRef(null); useEffect(() => { const g = ref.current.getContext("2d"); g.setTransform(2, 0, 0, 2, 0, 0); g.clearRect(0, 0, 60, 52); g.save(); g.translate(30, 32); kopfMalen(g, 20.5, FELLE[0], { freut: froh }); g.restore(); }, [froh]);
  return <canvas ref={ref} width={120} height={104} className="ts-katze"/>;
}
function Bild({ bild }) { const ref = useRef(null); useEffect(() => { sternbildBild(ref.current, bild); }, [bild]); return <canvas ref={ref} width={264} height={212} className="ts-bild"/>; }
function Welt({ ordnerId, x }) { const ref = useRef(null), { datum, n } = x; useEffect(() => { const c = weltBild(ordnerId, { datum, n, mehr: Math.max(0, n - VOLL) }, 330, n - VOLL >= 20 ? 2.05 : weitVon(n)); ref.current.width = ref.current.height = 330; ref.current.getContext("2d").drawImage(c, 0, 0); }, [ordnerId, datum, n]); return <span className="ts-welt"><canvas ref={ref}/></span>; }
