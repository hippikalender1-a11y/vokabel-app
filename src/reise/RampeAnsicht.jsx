import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { heuteAbgefragt } from "../quiz.jsx";
import { NSym } from "../symbole.jsx";
import { merkeVerlauf, planFuer, planHandlungen, saeulenDaten, speicherePlan } from "../bereiche/SchulPlan.jsx";
import { PLAN_SICHT_MAX, istLerntag } from "../logik/plan.js";
import { WOCHENTAG, datumKurz, isoZuDatum, istSchulordner, tageAb, tagIso, tagVerschieben, testArtName } from "../logik/schule.js";
import { tageReihe } from "../logik/tagebuch.js";
import { MOTIVE } from "./motive.js";
import { planetBild, rampeMasse, starteRampe } from "./rampeBuehne.js";
import { sternZustaende } from "./sterne.js";
import { TagesStatistik } from "./TagesStatistik.jsx";

// 630 Startrampe: der Startbildschirm eines Schulordners (nur Nebula, mit „Tagesplan als Reise“). Ersetzt die Plan-Karte; gerechnet wird
// weiter in logik/plan.js. Rakete = abfragen, Buch = Aufgaben, Sternbild = Himmel, Planet = Schulordner wechseln, Katze = Wörter pro Tag,
// unten die Tage (zurück und voraus rollbar). Beschriftungen stehen nur im langen Druck.
const FARBTON = [190, 322, 32, 262, 145, 8, 50, 225];
export const ordnerPlanet = i => ({ h: FARBTON[i % FARBTON.length], nr: i + 1 });
const TAG_B = 46, STUFE = 5, MENGE_MAX = 100;

export function RampeAnsicht({ app, ordner }) {
  const { tt } = app, cvRef = useRef(null), bRef = useRef(null), tageRef = useRef(null);
  const [mass, setMass] = useState({ b: 390, h: 780 }), [blase, setBlase] = useState(null);   // null | "menge" | "mehr" | "himmel"
  const [wahl, setWahl] = useState(null), [weg, setWeg] = useState(""), [blatt, setBlatt] = useState(false), [statistik, setStatistik] = useState(false), [flug, setFlug] = useState(false);
  const heute = tagIso(), { woerter, tests, plan, erg } = planFuer(app, ordner, ordner.plan || {}, tagVerschieben(heute, PLAN_SICHT_MAX));
  const fVon = new Map(woerter.map(w => [w.key, w.f])), h = erg ? planHandlungen(app, ordner, { heute, woerter, plan, erg, fVon }) : null;
  const t = erg?.heute || { gesamt: 0, erledigt: 0, lerntag: true }, offen = t.gesamt - t.erledigt, frei = !!erg && !t.lerntag, geschafft = !!erg && offen <= 0;
  const abgefragt = woerter.filter(w => heuteAbgefragt(w.f)).length;
  useEffect(() => { if (erg && abgefragt !== (plan.verlauf?.[heute] || 0)) merkeVerlauf(app, ordner.id, heute, abgefragt); });

  // ── Bühne ──
  const ordnerListe = (app.slots.ordner || []).filter(istSchulordner), nrO = Math.max(0, ordnerListe.findIndex(o => o.id === ordner.id)), bilder = app.himmelBilder(ordner.id), reise = app.reise;
  const stern = useMemo(() => {
    if (reise?.ordnerId === ordner.id && reise.datum === heute && reise.bild && !reise.fertig) return { S: reise.bild.S, L: reise.bild.L, an: sternZustaende(reise).map(Boolean) };   // das Bild von heute entsteht gerade
    const b = bilder[bilder.length - 1]; if (b?.S) return { S: b.S, L: b.L, an: b.d === heute ? [...(b.z || "")].map(z => z === "h") : [], ruhig: true };
    const m = MOTIVE.find(x => x.name === "Der Stern") || MOTIVE[0]; return { S: m.S, L: m.L, an: [] };
  }, [reise, bilder, ordner.id, heute]);
  const laune = blase === "menge" ? (erg?.menge >= 50 ? "uff" : erg?.menge <= 20 ? "froh" : "") || "ruhig" : frei ? "schlaeft" : geschafft && t.gesamt ? "froh" : "";
  const zustand = { n: t.erledigt, ziel: t.gesamt, matt: geschafft, stern, planet: ordnerPlanet(nrO), laune }, zRef = useRef(zustand); zRef.current = zustand;
  const endeRef = useRef(null); endeRef.current = () => h?.weiter();
  useEffect(() => {
    if (!cvRef.current) return;   // Statistik offen
    const b = starteRampe(cvRef.current, zRef.current, { groesse: (w, hh) => setMass({ b: w, h: hh }), ende: () => endeRef.current?.(), zurueck: () => setFlug(false) });
    bRef.current = b; window.__rampe = b;   // für Tests
    return () => { b.stop(); if (window.__rampe === b) window.__rampe = null; };
  }, [statistik]);
  useEffect(() => { bRef.current?.setze(zustand); });
  const los = () => {
    setBlatt(false);
    if (flug) { bRef.current?.springe(); return; }   // nochmal antippen: Start überspringen
    if (offen > 0) { setBlase(null); if (matchMedia("(prefers-reduced-motion: reduce)").matches) { h.weiter(); return; } setFlug(true); bRef.current?.starte(t.erledigt > 0); return; }
    setBlase("mehr");
  };

  // ── Katze: Sprechblase, Wörter pro Tag ──
  const menge = erg?.menge || null, mengeZahl = menge || Math.max(STUFE, Math.round((t.gesamt || 30) / STUFE) * STUFE);
  const setzeMenge = n => speicherePlan(app, ordner.id, (({ tag: _t, ...r }) => ({ ...r, menge: n }))(plan));
  const meint = erg?.braucht ? `Für die Schulaufgabe brauchen wir ${erg.braucht}!` : mengeZahl <= 10 ? "Ganz gemütlich!" : mengeZahl <= 20 ? "Schön ruhig!" : mengeZahl <= 35 ? "Guter Plan!" : mengeZahl <= 45 ? "Ganz schön fleißig!" : "Uff, so viele?";
  const test = tests?.[0], inTagen = test ? tageAb(test.termin, heute) : null, W = n => n === 1 ? "1 Wort" : `${n} Wörter`;
  const rede = !erg ? ["Noch keine Wörter", "an Bord. Schau mal", "ins Zauberbuch!"]
    : blase === "himmel" ? ["Hier entsteht dein", "erstes Sternbild.", "Flieg los!"]
    : frei ? ["Heute ist Pause.", "Schnurr …"]
    : geschafft ? (t.gesamt ? [t.gesamt === 1 ? "Das eine Wort" : `Alle ${t.gesamt}`, "geschafft!"] : ["Heute ist", "nichts zu tun."])
    : t.erledigt ? [`${t.erledigt} geschafft,`, `${offen} noch`, "an Bord."]
    : [W(offen), "an Bord.", inTagen === 0 ? "Heute gilt’s!" : inTagen != null && inTagen <= 14 ? `Noch ${inTagen === 1 ? "1 Tag" : `${inTagen} Tage`} bis zur ${testArtName(test.art)}!` : "Bist du bereit?"];

  // ── Tage ──
  const reihe = tageReihe(app.tagebuch?.(ordner.id), heute, plan.verlauf, bilder), vergangen = reihe.slice(0, -1).slice(-90);
  const voraus = erg ? saeulenDaten(erg, heute, h.tag, fVon) : [], hz = reihe[reihe.length - 1];
  const tage = [...vergangen.map(x => ({ datum: x.datum, gesamt: x.n, teile: x.nur ? [["nur", x.n]] : [["wdh", x.wdh], ["ueben", x.ueb], ["neu", x.neu]], war: true })),
    ...(voraus.length ? voraus : [{ t: { datum: heute, lerntag: true }, gesamt: 0, n: { neu: 0, arbeit: 0, wdh: 0 } }]).map(d => {
      const jetzt = d.t.datum === heute, fertig = jetzt && d.t.fertig, n = fertig ? { neu: hz.neu, arbeit: hz.ueb, wdh: hz.wdh } : d.n;
      return { datum: d.t.datum, gesamt: d.gesamt, teile: [["wdh", n.wdh], ["ueben", n.arbeit], ["neu", n.neu]], jetzt, frei: d.t.frei, test: d.t.test, probe: d.t.probe, erledigt: jetzt ? d.t.erledigt : 0, vorgezogen: d.vorgezogen };
    })];
  const m = rampeMasse(mass.b, mass.h), feld = m.feld * m.S, hh = Math.max(40, feld - 154), max = Math.max(1, menge || 0, ...tage.map(x => x.gesamt)), hoehe = n => Math.max(n ? 4 : 0, n / max * hh);
  const iHeute = vergangen.length, datum = wahl && tage.some(x => x.datum === wahl) ? wahl : heute, w = tage.find(x => x.datum === datum);
  const pruefe = () => { const el = tageRef.current; if (!el) return; const x = iHeute * TAG_B; setWeg(el.scrollLeft > x + TAG_B * .6 ? "links" : el.scrollLeft + el.clientWidth < x + TAG_B * .4 ? "rechts" : ""); };
  const zuHeute = sanft => { const el = tageRef.current; el?.scrollTo({ left: iHeute * TAG_B - (el.clientWidth - TAG_B) / 2, behavior: sanft ? "smooth" : "auto" }); };
  useLayoutEffect(() => { zuHeute(false); setWahl(null); setBlase(null); }, [ordner.id, mass.b, statistik]);   // eslint-disable-line react-hooks/exhaustive-deps
  const wtFrei = d => (plan.freiWochentage || []).includes(isoZuDatum(d).getDay());
  const setzeTage = (tageNeu, freiWochentage = plan.freiWochentage) => speicherePlan(app, ordner.id, (g => datum === heute ? (({ tag: _t, ...r }) => r)(g) : g)({ ...plan, tage: tageNeu, ...(freiWochentage ? { freiWochentage } : {}) }));
  const schalteTag = () => { const x = { ...(plan.tage || {}) }; if (istLerntag(datum, plan)) { if (wtFrei(datum)) delete x[datum]; else x[datum] = { frei: true }; } else if (wtFrei(datum)) x[datum] = { lern: true }; else delete x[datum]; setzeTage(x); };
  const wd = isoZuDatum(datum).getDay(), jedeWoche = [{ label: wtFrei(datum) ? `Jeden ${WOCHENTAG[wd]} wieder Lerntag` : `Jeden ${WOCHENTAG[wd]} frei`, fn: () => { const x = { ...(plan.tage || {}) }; delete x[datum]; setzeTage(x, wtFrei(datum) ? (plan.freiWochentage || []).filter(y => y !== wd) : [...(plan.freiWochentage || []), wd]); } }];
  const WORT = { neu: "neu", ueben: w.war ? "geübt" : "üben", wdh: w.war ? "wiederholt" : "wiederholen", nur: "Wörter" };
  const wechsle = id => { setBlatt(false); app.setSlotOrdner(id); };

  // ── Lage der Knöpfe über der Zeichnung ──
  const ort = (x, y, b, k) => ({ left: x * m.S, top: y * m.S, width: b * m.S, height: k * m.S });
  const redeRef = useRef(null), [redeL, setRedeL] = useState(12);
  useLayoutEffect(() => { const b = (redeRef.current?.offsetWidth || 0) / m.S; const l = blase === "menge" || blase === "mehr" ? 12 : Math.max(12, Math.min(m.kx - b / 2, m.rx - 16 * m.h / 100 - b - 4)); if (Math.abs(l - redeL) > .5) setRedeL(l); });
  const kFuss = m.fuss + 22;
  if (statistik) return <TagesStatistik app={app} ordner={ordner} reihe={reihe} menge={menge} woerter={woerter} onZurueck={() => setStatistik(false)}/>;
  return (
    <div className={`reise rampe${flug ? " flug" : ""}`} data-rampe={ordner.id} data-plan-heute={frei ? "frei" : geschafft ? "geschafft" : "offen"} onClick={e => { if (e.target === cvRef.current) { if (flug) los(); else setBlase(null); } }}>
      <canvas ref={cvRef} className="reise-buehne"/>
      <div className="reise-kopf rampe-kopf">
        <button className="rundknopf reise-zurueck" data-rampe-zurueck onClick={() => app.geheZuBereich("quiz")} {...tt("Zu den Quiz, Sammlungen und Listen")}>‹</button>
        <span style={{ flex: 1 }}/>
        <button className="rampe-sym" data-rampe-statistik onClick={() => setStatistik(true)} {...tt("Statistik: was du an welchem Tag gelernt hast")}><NSym name="statistik" groesse="1.75rem"/></button>
        <button className="rampe-sym" data-rampe-einstellungen onClick={() => app.geheZuBereich("einstellungen")} {...tt("Einstellungen")}><NSym name="einstellungen" groesse="1.75rem"/></button>
      </div>
      <button className="rampe-ziel" style={ort(m.stern[0], m.stern[1], 150, 124)} data-plan-himmel={bilder.length} onClick={() => bilder.length ? app.oeffneHimmel(ordner.id) : setBlase("himmel")} aria-label="Sternbilder" {...tt("Sternenhimmel: alle Sternbilder dieses Schulordners")}/>
      <button className="rampe-ziel" style={ort(m.planet[0], m.planet[1], 124, 92)} data-rampe-planet={ordner.name} onClick={() => setBlatt(true)} aria-label={`Schulordner ${ordner.name}`} {...tt(`Schulordner „${ordner.name}“ – antippen: zu einem anderen fliegen`)}/>
      <button className="rampe-ziel rampe-rakete" style={ort(m.rx, m.fuss - m.h * .5, m.h * .6, m.h * 1.04)} data-plan-weiter data-plan-offen={offen} onClick={los} aria-label="Los"
        {...tt(!erg ? "Noch keine Wörter – neue Aufgaben kommen über das Buch dazu" : offen > 0 ? `Die Wörter von heute abfragen (${offen}) – Pausieren geht jederzeit` : "Für heute geschafft – antippen: Wörter eines kommenden Tages vorziehen")}/>
      <button className="rampe-ziel" style={ort(m.bx, m.fuss + 10, 84, 78)} data-rampe-buch onClick={() => { app.setSchulListe(true); }} aria-label="Vokabeln" {...tt("Aufgaben und Schulaufgaben: ansehen und neue Vokabeln dazunehmen")}/>
      <button className="rampe-ziel" style={ort(m.kx, kFuss - m.kr * 1.9, m.kr * 3, m.kr * 4.1)} data-rampe-katze onClick={() => erg && setBlase(b => b === "menge" ? null : "menge")} aria-label="Wörter pro Tag" {...tt("Wörter pro Tag einstellen")}/>
      <div ref={redeRef} className={`rampe-rede${blase === "menge" || blase === "mehr" ? " breit" : ""}`} data-rampe-rede={blase || ""} style={{ left: redeL * m.S, bottom: mass.h - (kFuss - m.kr * 4.05) * m.S, "--gr": Math.max(1, Math.min(1.6, m.S)), "--spitze": `${(m.kx - redeL) * m.S}px` }}
        onClick={() => erg && blase !== "mehr" && setBlase(b => b === "menge" ? null : "menge")}>
        {blase === "menge" ? (<>
          <span>Wie viele am Tag?</span>
          <div onClick={e => e.stopPropagation()}>
            <button data-plan-menge-schritt="-1" aria-label="weniger" disabled={mengeZahl <= STUFE} onClick={() => setzeMenge(Math.max(STUFE, Math.ceil(mengeZahl / STUFE - 1) * STUFE))}>−</button>
            <b data-plan-menge={mengeZahl}>{mengeZahl}</b>
            <button data-plan-menge-schritt="+1" aria-label="mehr" disabled={mengeZahl >= MENGE_MAX} onClick={() => setzeMenge(Math.min(MENGE_MAX, Math.floor(mengeZahl / STUFE + 1) * STUFE))}>+</button>
          </div>
          <small>{meint}</small>
        </>) : blase === "mehr" && h?.vorN > 0 ? (<>
          <span>Noch Lust? {h.zielName}<br/>{h.vorN === 1 ? "wartet 1 Wort." : `warten ${h.vorN} Wörter.`}</span>
          <button className="rampe-ja" data-plan-vorziehen={h.vorN} onClick={e => { e.stopPropagation(); h.zieheVor(); setBlase(null); }} {...tt("Diese Wörter schon heute – sie kommen an Bord, der Tag selbst wird leer")}>Einladen</button>
        </>) : rede.map((z, i) => <span key={i}>{z}</span>)}
      </div>

      <div className={`rampe-plan${__TESTVERSION__ ? " test" : ""}`} style={{ height: feld }}>
        <div className="rampe-zeile" data-rampe-tag={datum}>
          <b>{datum === heute ? "Heute" : datumKurz(datum).replace(/\.$/, "")}{w.jetzt && w.erledigt > 0 && w.gesamt > 0 && <i data-plan-zahl={`${w.erledigt}/${w.gesamt}`}>{w.gesamt > 45 ? `${w.erledigt}/${w.gesamt}` : `${w.erledigt} von ${w.gesamt}`}</i>}</b>
          {w.test && <span className="rampe-test">★ {testArtName(w.test)}</span>}
          {w.frei ? <span><NSym name="frei" groesse="1.1em"/>frei</span> : w.gesamt ? w.teile.filter(([, n]) => n > 0).reverse().map(([k, n]) => <span key={k}><u className={`rt-${k}`}/>{n} {WORT[k]}</span>) : <span>{w.war ? "Pause" : "nichts geplant"}</span>}
        </div>
        <div className="rampe-tage" ref={tageRef} onScroll={pruefe} data-plan-tage>
          {menge > 0 && <div className="rampe-linie" style={{ width: tage.length * TAG_B, bottom: 38 + menge / max * hh }}/>}
          {tage.map(x => { const d = isoZuDatum(x.datum); return (
            <button key={x.datum} data-plan-tag={x.datum} data-plan-gesamt={x.gesamt} data-plan-vergangen={x.war ? x.gesamt : undefined} data-plan-frei={x.frei ? "" : undefined} className={`${x.jetzt ? "jetzt" : x.war ? "war" : "plan"}${x.datum === datum ? " an" : ""}`} onClick={() => setWahl(x.datum === heute ? null : x.datum)} aria-label={`${datumKurz(x.datum)}: ${x.gesamt} Wörter`}>
              <em>{x.test ? <span className="rampe-test">★</span> : null}{x.gesamt || ""}</em>
              {x.gesamt ? <span className="rampe-turm" style={{ height: hoehe(x.gesamt) }}>{x.teile.filter(([, n]) => n > 0).map(([k, n]) => <u key={k} className={`rt-${k}`} style={{ flex: n }}/>)}{x.jetzt && x.erledigt > 0 && <i style={{ height: `${Math.min(100, x.erledigt / x.gesamt * 100)}%` }}/>}</span>
                : x.frei ? <NSym name="frei" groesse="1.1rem" className="rampe-frei"/> : <span className="rampe-punkt"/>}
              <b>{WOCHENTAG[d.getDay()]}</b><small>{d.getDate()}.{d.getDate() === 1 ? `${d.getMonth() + 1}.` : ""}</small>
            </button>); })}
        </div>
        <div className="rampe-fuss">
          <span className="rampe-heute-platz"><button data-plan-zu-heute={weg || "da"} className={weg || wahl ? "da" : ""} tabIndex={weg || wahl ? 0 : -1} onClick={() => { setWahl(null); zuHeute(true); }} {...tt("Zurück zu heute")}>{weg === "links" ? "‹ " : ""}Heute{weg === "rechts" ? " ›" : ""}</button></span>
          <span style={{ flex: 1 }}/>
          {w.war || !erg || (weg && datum === heute) ? null : datum !== heute || frei ? <button className="rampe-chip" data-rampe-frei={w.frei ? "ja" : "nein"} onClick={schalteTag} {...tt(w.frei ? "An diesem Tag doch lernen – lang drücken: jede Woche" : "Diesen Tag frei nehmen, die Wörter verteilen sich – lang drücken: jede Woche", jedeWoche)}><NSym name={w.frei ? "lernmodus" : "frei"} groesse="1.15em"/>{w.frei ? "Lerntag" : "Frei"}</button> : (<>
            {h.lernNeu.length > 0 && !geschafft && <button className="rampe-chip" data-plan-lernen={h.lernNeu.length} onClick={h.lerne} {...tt(`Lernen: die ${h.lernNeu.length} neuen Wörter von heute erst ansehen – ohne Abfrage`)}><NSym name="lernmodus" groesse="1.15em"/>{h.lernNeu.length} neu</button>}
            {!t.fertig && t.erledigt > 0 && !geschafft && <button className="rampe-chip" data-plan-fertig onClick={h.fertigMachen} {...tt("Tag abschließen – was heute offen ist, wird auf die kommenden Tage verteilt")}><NSym name="bestaetigen" groesse="1.15em"/>Fertig</button>}
            {t.erledigt === 0 && offen > 0 && <button className="rampe-chip nur-bild" data-rampe-frei="nein" onClick={schalteTag} aria-label="Heute frei" {...tt("Heute frei nehmen, die Wörter verteilen sich auf die anderen Tage – lang drücken: jede Woche", jedeWoche)}><NSym name="frei" groesse="1.15em"/></button>}
          </>)}
        </div>
      </div>

      {blatt && (<>
        <div className="rampe-schleier" data-wisch-aus onClick={() => setBlatt(false)}/>
        <div className="rampe-blatt" data-rampe-ordner data-wisch-aus>
          <h2>Wohin fliegen wir?</h2>
          <div className="rampe-welten">
            {ordnerListe.map((o, i) => <button key={o.id} data-rampe-welt={o.id} className={o.id === ordner.id ? "an" : ""} onClick={() => wechsle(o.id)}><Planet i={i}/><b>{o.name}</b></button>)}
            <button data-rampe-neu onClick={() => { setBlatt(false); app.setSchulNeu(""); app.setSlotOrdner(null); app.setSlotSektionAufgeklappt(true); }}><span className="rampe-leerplanet">＋</span><b>Neuer Ordner</b></button>
          </div>
        </div>
      </>)}
    </div>
  );
}
function Planet({ i }) {
  const ref = useRef(null); useEffect(() => { const p = ordnerPlanet(i); planetBild(ref.current, p.h, p.nr); }, [i]);
  return <canvas ref={ref} width={220} height={176}/>;
}
