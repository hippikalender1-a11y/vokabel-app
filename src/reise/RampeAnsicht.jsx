import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { heuteAbgefragt } from "../quiz.jsx";
import { NSym } from "../symbole.jsx";
import { merkeVerlauf, mitAnteil, planFuer, planHandlungen, saeulenDaten, speicherePlan } from "../bereiche/SchulPlan.jsx";
import { PLAN_SICHT_MAX, istLerntag, ohneTag, tagStand } from "../logik/plan.js";
import { WOCHENTAG, datumKurz, isoZuDatum, istSchulordner, tageAb, tagIso, tagVerschieben, testArtName } from "../logik/schule.js";
import { tagZahl, tageReihe } from "../logik/tagebuch.js";
import { SK, lsGet, lsLesen, lsSet } from "../speicher.js";
import { MOTIVE } from "./motive.js";
import { galaxieBild, rampeMasse, starteRampe } from "./rampeBuehne.js";
import { sternZustaende } from "./sterne.js";
import { TagesStatistik } from "./TagesStatistik.jsx";
import { Rund, Symbol } from "./Knoepfe.jsx";
import { TageWelten } from "./TageWelten.jsx";
import { KREIST, kreist } from "../welt/welt.js";
import { ZIEL_SONST } from "../welt/tag.js";

// 630 Startrampe: der Startbildschirm eines Schulordners (nur Nebula, mit „Tagesplan als Reise“). Ersetzt die Plan-Karte; gerechnet wird
// weiter in logik/plan.js. Fenster der Rakete = abfragen, Tank = Wörter pro Tag, Buch = Aufgaben, Sternbild = Himmel, Planet = Schulordner
// wechseln, Katze = was ihre Sprechblase gerade sagt (631), unten die Tage. Beschriftungen stehen nur im langen Druck.
const FARBTON = [190, 322, 32, 262, 145, 8, 50, 225];
export const ordnerPlanet = i => ({ h: FARBTON[i % FARBTON.length], nr: i + 1 });
const STUFE = 5, MEHR_SONST = 20, MEHR_MAX = 100, MENGE_MAX = 100;   // darüber: keine Menge (∞, alles was ansteht)
const zahl = n => ["", "einen", "zwei", "drei", "vier", "fünf"][n] || n;
const ruhig = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
// Buchstabenfolge für Schlauch und Tank: die fremdsprachigen Wörter ohne Lücke hintereinander, alle klein
function buchstabenfolge(keys) {
  const listen = new Map(); return keys.slice(0, 60).map(key => { const [lid, vid] = key.split("__"); if (!listen.has(lid)) listen.set(lid, new Map((lsLesen(SK.liste(lid))?.vokabeln || []).map(v => [String(v.id), v]))); const v = listen.get(lid).get(vid);
    return (String(v?.E1?.wert || v?.D1?.wert || "").normalize("NFC").replace(/\([^)]*\)/g, "").replace(/^to\s+/i, "").toLowerCase().match(/\p{L}/gu) || []).join(""); }).join("");
}

export function RampeAnsicht({ app, ordner }) {
  const { tt } = app, cvRef = useRef(null), bRef = useRef(null);
  const [mass, setMass] = useState({ b: 390, h: 780 }), [blase, setBlase] = useState(null);   // null | "menge" (am Tank) | an der Katze: "mehr" | "pause" | "test" | "himmel"
  const [wahl, setWahl] = useState(null), [weg, setWeg] = useState(""), [blatt, setBlatt] = useState(false), [statistik, setStatistik] = useState(false), [flug, setFlug] = useState(false);
  const [plus, setPlus] = useState(null);   // 698: „Noch mehr üben“ – so viele Wörter sind gerade gewählt (null = Auswahl zu)
  const heute = tagIso(), { woerter, tests, plan, erg } = planFuer(app, ordner, ordner.plan || {}, tagVerschieben(heute, PLAN_SICHT_MAX));
  const fVon = new Map(woerter.map(w => [w.key, w.f])), h = erg ? planHandlungen(app, ordner, { heute, woerter, plan, erg, fVon }) : null;
  const t = erg?.heute || { gesamt: 0, erledigt: 0, lerntag: true }, offen = t.gesamt - t.erledigt, frei = !!erg && !t.lerntag, geschafft = !!erg && offen <= 0;
  const abgefragt = woerter.filter(w => heuteAbgefragt(w.f)).length;
  useEffect(() => { if (erg && abgefragt !== (plan.verlauf?.[heute] || 0)) merkeVerlauf(app, ordner.id, heute, abgefragt); });

  // ── Bühne ──
  const ordnerListe = (app.slots.ordner || []).filter(istSchulordner), nrO = Math.max(0, ordnerListe.findIndex(o => o.id === ordner.id)), bilder = app.himmelBilder(ordner.id), reise = app.reise;
  const stern = useMemo(() => {
    if (reise?.ordnerId === ordner.id && reise.datum === heute && reise.bild && !reise.fertig) return { S: reise.bild.S, L: reise.bild.L, an: sternZustaende(reise).map(z => !!z && z !== "offen") };   // das Bild von heute entsteht gerade
    const b = bilder[bilder.length - 1]; if (b?.S) return { S: b.S, L: b.L, an: b.d === heute ? [...(b.z || "")].map(z => z === "h") : [], ruhig: true };
    const m = MOTIVE.find(x => x.name === "Der Stern") || MOTIVE[0]; return { S: m.S, L: m.L, an: [] };
  }, [reise, bilder, ordner.id, heute]);
  // 631: neue Wörter, vorgezogene Tage und mehr Wörter pro Tag strömen durch den Schlauch; danach wachsen die Balken
  const merkRef = useRef(null), anlass = useRef(null), [strom, setStrom] = useState(null);   // strom: { n, art, tage: Stand davor | null }
  if (merkRef.current?.id !== ordner.id) { const g = lsGet(SK.rampe(ordner.id), null); merkRef.current = { id: ordner.id, n: g?.n ?? woerter.length, tage: g?.tage || {}, angesehen: g?.angesehen || null, welt: g?.welt || null, alt: JSON.stringify(g) }; }
  const merke = () => { const { n, tage, angesehen, welt } = merkRef.current, g = { n, tage, angesehen, ...(welt ? { welt } : {}) }, j = JSON.stringify(g); if (j !== merkRef.current.alt) { merkRef.current.alt = j; lsSet(SK.rampe(ordner.id), g); } };
  const folgeKeys = frei ? [] : geschafft ? h.ziel?.keys || h.tag?.keys || [] : h?.heuteKeys || [], folgeSig = folgeKeys.join(), worte = useMemo(() => buchstabenfolge(folgeSig ? folgeSig.split(",") : []), [folgeSig]);
  const laune = blase === "menge" ? (erg?.menge >= 50 ? "uff" : erg?.menge <= 20 ? "froh" : "") || "ruhig" : strom ? "froh" : frei ? "schlaeft" : geschafft && t.gesamt ? "froh" : "";
  const zustand = { n: t.erledigt, ziel: t.gesamt, matt: geschafft, stern, planet: ordnerPlanet(nrO), laune, worte, zahl: erg ? erg.menge || null : undefined }, zRef = useRef(zustand); zRef.current = zustand;
  const endeRef = useRef(null); endeRef.current = () => h?.weiter();
  useEffect(() => {
    if (!cvRef.current) return;   // Statistik offen
    const b = starteRampe(cvRef.current, zRef.current, { groesse: (w, hh) => setMass({ b: w, h: hh }), ende: () => endeRef.current?.(), zurueck: () => setFlug(false), stromVoll: () => setStrom(x => x && { ...x, tage: null }), stromEnde: () => setTimeout(() => setStrom(x => x?.tage ? x : null), 1600) });
    bRef.current = b; window.__rampe = b;   // für Tests
    return () => { b.stop(); if (window.__rampe === b) window.__rampe = null; };
  }, [statistik]);
  useEffect(() => { bRef.current?.setze(zustand); });
  const los = () => {
    setBlatt(false);
    if (flug) { bRef.current?.springe(); return; }   // nochmal antippen: Start überspringen
    if (offen > 0) { setBlase(null); if (ruhig()) { h.weiter(); return; } setFlug(true); bRef.current?.starte(t.erledigt > 0); return; }
    mehrUeben();
  };
  // 698: nach dem Tagesziel selbst wählen, wie viele Wörter dazukommen (unten, um die Welt herum); steht nichts mehr an, bleibt es bei der Sprechblase
  const verfuegbar = geschafft && h ? h.mehr(1).verfuegbar : 0, maxPlus = Math.min(MEHR_MAX, verfuegbar), mehrUeben = () => { setWahl(null); if (maxPlus > 0) { setBlase(null); setPlus(Math.min(MEHR_SONST, maxPlus)); } else setBlase("mehr"); };
  const schrittPlus = s => setPlus(n => { const w = s > 0 ? n >= 20 ? 10 : 5 : n > 20 ? 10 : 5; return Math.max(Math.min(5, maxPlus), Math.min(maxPlus, Math.floor((n + (s > 0 ? w : -1)) / w) * w || w)); });
  useEffect(() => { if (plus != null && !(maxPlus > 0)) setPlus(null); });

  // ── Tank: Wörter pro Tag ──
  const menge = erg?.menge || null, mengeZahl = menge || Math.max(STUFE, Math.round((t.gesamt || 30) / STUFE) * STUFE);
  const setzeMenge = n => { if (!n || n > mengeZahl) anlass.current = "menge"; speicherePlan(app, ordner.id, (({ menge: _m, ...r }) => n ? { ...r, menge: n } : r)(ohneTag(plan))); };   // null = keine Menge (696)
  const anteil = plan.neuAnteil || null, setzeAnteil = schritt => { anlass.current = "menge"; speicherePlan(app, ordner.id, mitAnteil(ohneTag(plan), schritt)); };   // 697: so viel Prozent sind neue Wörter

  // ── Katze: was sie sagt und was Antippen dann tut (631) ──
  const test = tests?.[0], inTagen = test ? tageAb(test.termin, heute) : null, W = n => n === 1 ? "1 Wort" : `${n} Wörter`, neuN = h?.lernNeu.length || 0;
  const gesehen = merkRef.current.angesehen, neuFrisch = neuN > 0 && !(gesehen?.datum === heute && neuN <= gesehen.n);
  const lage = !erg ? "leer" : frei ? "pause" : geschafft ? "geschafft" : neuFrisch ? "neu" : inTagen != null && inTagen <= 14 ? "test" : "bereit";
  const stand = t.erledigt ? [`${t.erledigt} geschafft,`, `${offen} noch`] : [W(offen), "an Bord"];
  const meint = !menge ? ["Alles, was", "ansteht!"] : erg?.braucht ? ["Für die", `${testArtName(test?.art)}`, `brauchen wir ${erg.braucht}!`] : mengeZahl <= 10 ? ["Ganz", "gemütlich!"] : mengeZahl <= 20 ? ["Schön", "ruhig!"] : mengeZahl <= 35 ? ["Guter", "Plan!"] : mengeZahl <= 45 ? ["Ganz schön", "fleißig!"] : ["Uff,", "so viele?"];
  const jetztN = Math.max(woerter.filter(w => heuteAbgefragt(w.f)).length, tagStand(plan.tag, woerter, heute)?.getan || 0), zielHeute = tagStand(plan.tag, woerter, heute)?.ziel || t.gesamtOhneVor || t.gesamt || 0;
  const freut = plus == null ? null : (() => { const ueber = jetztN - (zielHeute || ZIEL_SONST), l = KREIST.slice(kreist(ueber), kreist(ueber + plus)).map(x => x[0]), q = l.filter(x => x !== "mond").pop() || l[0]; return q === "mond" ? l.length > 1 ? ["Das gibt sogar", `${zahl(l.length)} neue Monde!`] : ["Das gibt einen", "neuen Mond!"] : q ? { satellit: ["Da kommt ein", "Satellit dazu!"], station: ["Da kommt sogar", "eine Raumstation!"], ufo: ["Vielleicht", "kommt ein Ufo!"] }[q] : ["Dann wächst", "deine Welt weiter!"]; })();
  const rede = freut ? freut : blase === "menge" ? meint : blase === "himmel" ? ["Hier entsteht dein", "erstes Sternbild.", "Flieg los!"]
    : strom && strom.art !== "menge" ? strom.art === "vor" ? [`+${W(strom.n)}`, strom.name ? `von ${strom.name}!` : "an Bord!"] : [`+${strom.n} ${strom.n === 1 ? "neues Wort!" : "neue Wörter!"}`]
    : lage === "leer" ? ["Noch keine Wörter", "an Bord. Schau mal", "ins Zauberbuch!"]
    : lage === "pause" ? ["Heute ist Pause.", "Schnurr …"]
    : lage === "geschafft" ? (t.gesamt ? [t.gesamt === 1 ? "Das eine Wort" : `Alle ${t.gesamt}`, "geschafft!"] : ["Heute ist", "nichts zu tun."]).concat(verfuegbar > 0 ? ["Möchtest du noch", "weiter üben?"] : ["Wie geht es", "jetzt weiter?"])
    : lage === "neu" ? [stand[0], `${stand[1]},`, neuN === offen ? (neuN === 1 ? "ganz neu!" : "alle neu!") : `${neuN} davon neu!`]
    : lage === "test" ? [stand[0], `${stand[1]}.`, ...(inTagen === 0 ? ["Heute gilt’s!"] : [`Noch ${inTagen === 1 ? "1 Tag" : `${inTagen} Tage`} bis`, `zur ${testArtName(test.art)}!`])]
    : [stand[0], t.erledigt ? `${stand[1]} an Bord.` : `${stand[1]}.`, t.erledigt ? "Weiter?" : "Bist du bereit?"];
  const tippe = { leer: () => app.setSchulListe(true), pause: () => setBlase("pause"), geschafft: () => plus != null ? setPlus(null) : mehrUeben(), neu: () => { merkRef.current.angesehen = { datum: heute, n: neuN }; merke(); h.lerne(); }, test: () => setBlase("test"), bereit: () => los() }[lage];
  const katzeTipp = () => { if (blase) setBlase(null); else tippe(); };
  const katzeText = { leer: "Zum Zauberbuch: neue Aufgaben anlegen", pause: "Heute doch lernen", geschafft: verfuegbar > 0 ? "Noch mehr üben: selbst wählen, wie viele Wörter" : "Alles geübt: neue Vokabeln hinzufügen oder wiederholen", neu: `Die ${neuN} neuen Wörter von heute erst ansehen – ohne Abfrage`, test: `Was bis zur ${test ? testArtName(test.art) : ""} noch fehlt`, bereit: "Losfliegen" }[lage];
  const testStand = () => { const ks = test.keys.length ? test.keys.filter(k => fVon.has(k)) : [...fVon.keys()], n = ks.filter(k => (fVon.get(k)?.score ?? -9) >= 3).length; return { alle: ks.length, gelernt: n, offen: ks.length - n }; };

  // ── Tage ──
  const reihe = tageReihe(app.tagebuch?.(ordner.id), heute, plan.verlauf, bilder), vergangen = reihe.slice(0, -1).slice(-90), startN = merkRef.current.welt?.datum === heute ? merkRef.current.welt.n : 0;
  const voraus = erg ? saeulenDaten(erg, heute, h.tag, fVon) : [], hz = reihe[reihe.length - 1];
  const tage = [...vergangen.map(x => ({ datum: x.datum, gesamt: tagZahl(x), n: tagZahl(x), ziel: x.z || menge || null, teile: [["nur", tagZahl(x)]], split: x.nur ? null : [[x.neu, "neu"], [x.ueb, "geübt"], [x.wdh, "wiederholt"], [x.mehr, "andere"]], war: true })),
    ...(voraus.length ? voraus : [{ t: { datum: heute, lerntag: true }, gesamt: 0, n: { neu: 0, arbeit: 0, wdh: 0 } }]).map(d => {
      const jetzt = d.t.datum === heute, fertig = jetzt && d.t.fertig, n = fertig ? { neu: hz.neu, arbeit: hz.ueb, wdh: hz.wdh } : d.n;
      return { datum: d.t.datum, gesamt: d.gesamt, teile: [["wdh", n.wdh], ["ueben", n.arbeit], ["neu", n.neu]], jetzt, kommt: !jetzt, n: jetzt ? jetztN + hz.mehr : 0, ziel: jetzt ? zielHeute || null : null, mehr: jetzt ? hz.mehr : 0, frei: d.t.frei, test: d.t.test, probe: d.t.probe, erledigt: jetzt ? d.t.erledigt : 0, vorgezogen: d.vorgezogen };
    })];
  useEffect(() => {
    const M = merkRef.current, jetzt = Object.fromEntries(tage.filter(x => !x.war).map(x => [x.datum, x.gesamt])), vorher = M.tage[heute] ?? t.gesamt, a = anlass.current; anlass.current = null;
    let n = woerter.length - M.n, art = "neu", name = null; if (n <= 0 && a) { art = a.art || a; name = a.name; n = t.gesamt - vorher; }
    if (n > 0 && !flug && bRef.current) {
      const mehr = Math.max(0, t.gesamt - vorher), tageAlt = M.tage;
      if (ruhig()) { setStrom({ n, art, name, tage: null }); setTimeout(() => setStrom(null), 3500); }
      else { setStrom({ n, art, name, tage: tageAlt }); bRef.current.stroeme(n, t.gesamt && offen > 0 ? 1 - mehr / t.gesamt : 1); }
    }
    M.n = woerter.length; M.tage = jetzt; merke();
  });
  const m = rampeMasse(mass.b, mass.h), feld = m.feld * m.S;
  const datum = wahl && tage.some(x => x.datum === wahl) ? wahl : heute, w = tage.find(x => x.datum === datum);
  useLayoutEffect(() => { setWahl(null); setBlase(null); setPlus(null); }, [ordner.id, mass.b, statistik]);   // eslint-disable-line react-hooks/exhaustive-deps
  const wtFrei = d => (plan.freiWochentage || []).includes(isoZuDatum(d).getDay());
  const setzeTage = (tag, tageNeu, freiWochentage = plan.freiWochentage) => speicherePlan(app, ordner.id, (g => tag === heute ? ohneTag(g) : g)({ ...plan, tage: tageNeu, ...(freiWochentage ? { freiWochentage } : {}) }));
  const schalteTag = d => { const x = { ...(plan.tage || {}) }; if (istLerntag(d, plan)) { if (wtFrei(d)) delete x[d]; else x[d] = { frei: true }; } else if (wtFrei(d)) x[d] = { lern: true }; else delete x[d]; setzeTage(d, x); };
  const wd = isoZuDatum(datum).getDay(), jedeWoche = [{ label: wtFrei(datum) ? `Jeden ${WOCHENTAG[wd]} wieder Lerntag` : `Jeden ${WOCHENTAG[wd]} frei`, fn: () => { const x = { ...(plan.tage || {}) }; delete x[datum]; setzeTage(datum, x, wtFrei(datum) ? (plan.freiWochentage || []).filter(y => y !== wd) : [...(plan.freiWochentage || []), wd]); } }];
  const WORT = { neu: "neu", ueben: "üben", wdh: "wiederholen", nur: "Wörter" };   // 632: vergangene Tage ein blauer Balken (so viel wurde gelernt), die Aufteilung steht nur in der Zeile
  const wechsle = id => { setBlatt(false); app.setSlotOrdner(id); };

  // ── Lage der Knöpfe über der Zeichnung ──
  const ort = (x, y, b, k) => ({ left: x * m.S, top: y * m.S, width: b * m.S, height: k * m.S });
  const redeRef = useRef(null), [redeL, setRedeL] = useState(12), redeMax = m.rx - m.h * .245 - 18;   // 698: so breit darf die Sprechblase der Katze sein, ohne die Rakete zu verdecken
  useLayoutEffect(() => { const b = (redeRef.current?.offsetWidth || 0) / m.S; const l = blase && blase !== "menge" && blase !== "himmel" ? 12 : Math.max(12, Math.min(m.kx - b / 2, 12 + redeMax - b)); if (Math.abs(l - redeL) > .5) setRedeL(l); });
  const kFuss = m.fuss + 22, breit = blase === "mehr" && !!h || blase === "pause" || blase === "test";
  if (statistik) return <TagesStatistik app={app} ordner={ordner} reihe={reihe} tage={tage} menge={menge} onZurueck={() => setStatistik(false)}/>;
  return (
    <div className={`reise rampe${flug ? " flug" : ""}`} data-rampe={ordner.id} data-plan-heute={frei ? "frei" : geschafft ? "geschafft" : "offen"} onPointerDownCapture={e => { if (strom && !e.target.closest(".rampe-tankblase")) bRef.current?.stromAus(); }} onClick={e => { if (e.target === cvRef.current) { if (flug) los(); else setBlase(null); } }}>
      <canvas ref={cvRef} className="reise-buehne"/>
      <div className="reise-kopf rampe-kopf">
        <button className="rampe-sym" data-rampe-zurueck onClick={() => app.geheZuBereich("quiz")} aria-label="Schulmodus verlassen" {...tt("Schulmodus verlassen – zu den Quiz, Sammlungen und Listen")}><Symbol art="verlassen" g={28} w={2.1}/></button>
        <span style={{ flex: 1 }}/>
        <button className="rampe-sym" data-rampe-statistik onClick={() => setStatistik(true)} {...tt("Statistik: was du an welchem Tag gelernt hast")}><NSym name="statistik" groesse="1.75rem"/></button>
        <button className="rampe-sym" data-rampe-einstellungen onClick={() => app.geheZuBereich("einstellungen")} {...tt("Einstellungen")}><NSym name="einstellungen" groesse="1.75rem"/></button>
      </div>
      <button className="rampe-ziel" style={ort(m.stern[0], m.stern[1], 150, 124)} data-plan-himmel={bilder.length} onClick={() => bilder.length ? app.oeffneHimmel(ordner.id) : setBlase("himmel")} aria-label="Sternbilder" {...tt("Sternenhimmel: alle Sternbilder dieses Schulordners")}/>
      <button className="rampe-ziel" style={ort(m.planet[0], m.planet[1], 124, 92)} data-rampe-planet={ordner.name} onClick={() => setBlatt(true)} aria-label={`Schulordner ${ordner.name}`} {...tt(`Schulordner „${ordner.name}“ – antippen: zu einem anderen fliegen`)}/>
      <button className="rampe-ziel rampe-rakete" style={ort(m.rx, m.fuss - m.h * .74, m.h * .5, m.h * .54)} data-plan-weiter data-plan-offen={offen} onClick={los} aria-label="Los"
        {...tt(!erg ? "Noch keine Wörter – neue Aufgaben kommen über das Buch dazu" : offen > 0 ? `Die Wörter von heute abfragen (${offen}) – Pausieren geht jederzeit` : "Für heute geschafft – antippen: Wörter eines kommenden Tages vorziehen")}/>
      <button className="rampe-ziel" style={ort(Math.min(m.bx, m.W - 41), m.by - 14, 82, 74)} data-rampe-buch onClick={() => { app.setSchulListe(true); }} aria-label="Vokabeln" {...tt("Aufgaben und Schulaufgaben: ansehen und neue Vokabeln dazunehmen")}/>
      <button className="rampe-ziel" style={ort(m.rx, m.fuss - m.h * .27, m.h * .46, m.h * .38)} data-rampe-tank disabled={!erg} onClick={() => setBlase(b => b === "menge" ? null : "menge")} aria-label="Wörter pro Tag" {...tt("Tank: Wörter pro Tag einstellen")}/>
      <button className="rampe-ziel" style={ort(m.kx, kFuss - m.kr * 1.9, m.kr * 3, m.kr * 4.1)} data-rampe-katze={lage} onClick={katzeTipp} aria-label={katzeText} {...tt(katzeText)}/>
      <div ref={redeRef} className={`rampe-rede${breit ? " breit" : ""}`} data-rampe-rede={blase || ""} style={{ left: redeL * m.S, bottom: mass.h - (kFuss - m.kr * 4.05) * m.S, "--gr": Math.max(1, Math.min(1.6, m.S)), "--spitze": `${(m.kx - redeL) * m.S}px`, maxWidth: redeMax * m.S }} onClick={() => { if (!breit) katzeTipp(); }}>
        {blase === "mehr" && h ? (<>
          <span>Alles geübt! Was möchtest du jetzt?</span>
          <button className="rampe-ja" data-rampe-neue onClick={() => app.setSchulListe(true)} {...tt("Zum Zauberbuch: neue Aufgaben anlegen")}>Neue Vokabeln</button>
          {h.wdhKeys.length > 0 && <button className="rampe-ja ruhig" data-rampe-wiederholen={h.wdhKeys.length} onClick={() => { setBlase(null); h.wiederhole(); }} {...tt(`Die ${h.wdhKeys.length} unsichersten Wörter noch einmal – geordnet nach Wissensstand`)}>Wiederholen</button>}
        </>) : blase === "pause" ? (<>
          <span>Doch Lust auf<br/>ein paar Wörter?</span>
          <button className="rampe-ja" data-rampe-wecken onClick={() => { schalteTag(heute); setBlase(null); }} {...tt("Der freie Tag wird wieder ein Lerntag")}>Heute lernen</button>
        </>) : blase === "test" && test ? (s => (<>
          <span data-rampe-test={`${s.gelernt}/${s.alle}`}>{testArtName(test.art)} {inTagen === 0 ? "heute" : `am ${datumKurz(test.termin).replace(/\.$/, "")}`}:<br/>{s.offen === 0 ? "Alle Wörter sitzen!" : <>{s.gelernt} von {s.alle} sitzen,<br/>{s.offen} {s.offen === 1 ? "fehlt" : "fehlen"} noch.</>}</span>
          <button className="rampe-ja" data-rampe-test-liste onClick={() => app.setSchulListe(true)} {...tt("Zu den Aufgaben und Schulaufgaben")}>Ansehen</button>
        </>))(testStand()) : rede.map((z, i) => <span key={i}>{z}</span>)}
      </div>
      {blase === "menge" && erg && <div className="rampe-rede breit rampe-tankblase" style={{ left: m.rx * m.S, bottom: mass.h - (m.fuss - m.h * .43) * m.S, "--gr": Math.max(1, Math.min(1.6, m.S)) }}>
        <span>Wörter am Tag</span>
        <div>
          <button data-plan-menge-schritt="-1" aria-label="weniger" disabled={!!menge && menge <= STUFE} onClick={() => setzeMenge(menge ? Math.max(STUFE, Math.ceil(menge / STUFE - 1) * STUFE) : MENGE_MAX)}>−</button>
          <b data-plan-menge={menge || "alles"}>{menge || "∞"}</b>
          <button data-plan-menge-schritt="+1" aria-label="mehr" disabled={!menge} onClick={() => setzeMenge(menge >= MENGE_MAX ? null : Math.min(MENGE_MAX, Math.floor(menge / STUFE + 1) * STUFE))}>+</button>
        </div>
        <span className="zweit">davon neue</span>
        <div className="zweit" {...tt("So viel Prozent der Wörter am Tag sind neu, solange es neue gibt. Auto: gemischt nach dem, was ansteht. Vor einer Schulaufgabe gehen deren Wörter vor")}>
          <button data-plan-anteil-schritt="-1" aria-label="weniger neue" disabled={!anteil} onClick={() => setzeAnteil(-1)}>−</button>
          <b data-plan-neu-anteil={anteil || "auto"}>{anteil ? `${anteil} %` : "Auto"}</b>
          <button data-plan-anteil-schritt="+1" aria-label="mehr neue" disabled={anteil >= 100} onClick={() => setzeAnteil(1)}>+</button>
        </div>
      </div>}

      <div className={"rampe-plan"} style={{ height: feld }}>
        <div className={`rampe-zeile${plus == null && w.erledigt > 0 && w.teile?.filter(([, n]) => n > 0).length > 2 ? " eng" : ""}`} data-rampe-tag={datum}>
          <b>{plus != null ? "Noch mehr üben?" : datum === heute ? "Heute" : datumKurz(datum).replace(/\.$/, "")}{plus == null && w.jetzt && w.erledigt > 0 && w.gesamt > 0 && <i data-plan-zahl={`${w.erledigt}/${w.gesamt}`}>{geschafft ? `${w.n - w.mehr} Wörter` : `${w.erledigt} von ${w.gesamt}`}</i>}{plus == null && w.mehr > 0 && <i data-plan-andere={w.mehr}>+{w.mehr}</i>}</b>
          {plus != null ? null : <>{w.test && <span className="rampe-test">★ {testArtName(w.test)}</span>}
          {w.frei ? <span><NSym name="frei" groesse="1.1em"/>frei</span> : w.gesamt ? w.teile.filter(([, n]) => n > 0).reverse().map(([k, n]) => <span key={k}><u className={`rt-${k}`}/>{n} {k === "nur" && n === 1 ? "Wort" : WORT[k]}</span>).concat(w.split ? w.split.filter(([n]) => n > 0).map(([n, name]) => <span key={name}>{n} {name}</span>) : []) : <span>{w.war ? "Pause" : "nichts geplant"}</span>}</>}
        </div>
        <TageWelten ordnerId={ordner.id} tage={tage} datum={datum} onWahl={setWahl} onTipp={d => setWahl(d === wahl || d === heute && datum !== heute ? null : d)} plus={plus} aktiv={!flug} hoehe={feld - 84} breite={mass.b} onWeg={setWeg} tt={tt} startN={startN} onGezeigt={n => { merkRef.current.welt = { datum: heute, n }; merke(); }}/>
        {plus != null && h && (() => { const q = h.mehr(plus); return (<div className="tw-mehr" data-mehr-ueben={plus}>
          <button className="tw-schritt" data-mehr-schritt="-1" aria-label="weniger" disabled={plus <= Math.min(5, maxPlus)} onClick={() => schrittPlus(-1)}>−</button>
          <button className="tw-schritt" data-mehr-schritt="+1" aria-label="mehr" disabled={plus >= maxPlus} onClick={() => schrittPlus(1)}>+</button>
          <div className="tw-mehr-text"><b>{plus === 1 ? "1 Wort mehr" : `${plus} Wörter mehr`}</b><span>{q.neu > 0 && <i><u className="rt-neu"/>{q.neu} neu</i>}{q.wdh > 0 && <i><u className="rt-ueben"/>{q.wdh} üben</i>}</span></div>
        </div>); })()}
        {plus != null ? <div className="rampe-fuss mehr"><Rund art="zurueck" data-mehr-zu onClick={() => setPlus(null)} aria-label="Zurück"/><button className="rampe-ja" data-mehr-einladen onClick={() => { anlass.current = { art: "vor" }; h.nimmMehr(plus); setPlus(null); }} {...tt("Diese Wörter heute noch üben – sie kommen an Bord")}>Einladen</button><span/></div> : <div className="rampe-fuss">
          <span className="rampe-heute-platz"><button data-plan-zu-heute={weg || "da"} className={weg || datum !== heute ? "da" : ""} tabIndex={weg || datum !== heute ? 0 : -1} onClick={() => setWahl(null)} {...tt("Zurück zu heute")}>{weg === "links" ? "‹ " : ""}Heute{weg === "rechts" ? " ›" : ""}</button></span>
          <span style={{ flex: 1 }}/>
          {/* Frei/Lerntag: erst wenn ein Tag angetippt ist (631), auch bei heute, solange noch nichts abgefragt ist */}
          {wahl && !w.war && erg && !(weg && datum === heute) && (datum !== heute || frei || (t.erledigt === 0 && offen > 0)) && <button className="rampe-chip" data-rampe-frei={w.frei ? "ja" : "nein"} onClick={() => schalteTag(datum)} {...tt(w.frei ? "An diesem Tag doch lernen – lang drücken: jede Woche" : "Diesen Tag frei nehmen, die Wörter verteilen sich – lang drücken: jede Woche", jedeWoche)}><NSym name={w.frei ? "lernmodus" : "frei"} groesse="1.15em"/>{w.frei ? "Lerntag" : "Frei"}</button>}
          {datum === heute && !weg && erg && !frei && !t.fertig && t.erledigt > 0 && !geschafft && <button className="rampe-chip" data-plan-fertig onClick={h.fertigMachen} {...tt("Tag abschließen – was heute offen ist, wird auf die kommenden Tage verteilt")}><NSym name="bestaetigen" groesse="1.15em"/>Fertig</button>}
          {datum === heute && !weg && verfuegbar > 0 && <button className="rampe-chip haupt" data-mehr-knopf onClick={mehrUeben} {...tt("Selbst wählen, wie viele Wörter heute noch dazukommen")}>Noch mehr üben</button>}
        </div>}
      </div>

      {blatt && (<>
        <div className="rampe-schleier" data-wisch-aus onClick={() => setBlatt(false)}/>
        <div className="rampe-blatt" data-rampe-ordner data-wisch-aus>
          <h2>Was üben wir heute?</h2>
          <div className="rampe-welten">
            {ordnerListe.map((o, i) => <button key={o.id} data-rampe-welt={o.id} className={o.id === ordner.id ? "an" : ""} onClick={() => wechsle(o.id)}><Galaxie i={i}/><b>{o.name}</b></button>)}
            <button data-rampe-neu onClick={() => { setBlatt(false); app.setSchulNeu(""); app.setSlotOrdner(null); app.setSlotSektionAufgeklappt(true); }}><span className="rampe-leerplanet">＋</span><b>Neuer Ordner</b></button>
          </div>
        </div>
      </>)}
    </div>
  );
}
function Galaxie({ i }) {
  const ref = useRef(null); useEffect(() => { const p = ordnerPlanet(i); galaxieBild(ref.current, p.h, p.nr); }, [i]);
  return <canvas ref={ref} width={220} height={176}/>;
}
