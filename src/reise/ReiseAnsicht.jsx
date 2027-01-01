import { useEffect, useMemo, useRef, useState } from "react";
import { ANTWORT_MODUS_NAMEN } from "../quiz.jsx";
import { sprich } from "../sprache.js";
import { reiseFarbe, starteBuehne } from "./buehne.js";
import { starteMalen } from "./malen.js";
import { bildAus, sternZustaende, wortZustand } from "./sterne.js";
import { waehleMotiv } from "./motive.js";
import { SK, lsGet } from "../speicher.js";
import { Anleitung } from "./Anleitung.jsx";
import { NameFeld } from "./NameFeld.jsx";
import { MalFuss, MalKopf, SymLoeschen, SymRueckgaengig } from "./MalFuss.jsx";
import { Rund } from "./Knoepfe.jsx";
import { bildKennung, bildTitel, himmelFragen, schliesseLuecke, zaehleSterne } from "./himmel.js";
import { abflug } from "./schlussbild.js";
import { LueckenQuiz } from "./LueckenQuiz.jsx";
import { haltFest, laufWeiter, loese } from "./ueberblenden.js";
import { lernRegeln } from "../logik/lernstand.ts";
import { spielInhalt } from "../logik/spielstation.js";
import { starteBallons } from "./ballons.js";
import { starteKatze } from "./katze.js";
import { starteKreuzwort } from "./kreuzwort.js";
import { starteFernrohr } from "./fernrohr.js";
import { starteLeitungen } from "./leitungen.js";
import { starteTausch } from "./tausch.js";
import { starteSudoku } from "./sudoku.js";
import { starteWortlegen } from "./wortlegen.js";
import { flaggeInhalt } from "../logik/flaggeWoerter.js";
import { starteRubbeln } from "./rubbeln.js";
import { starteLabyrinth } from "./labyrinth.js";
import { starteSprung } from "./sprung.js";
import { starteKlingel } from "./klingel.js";
import { starteDomino } from "./domino.js";
import { startePlaneten } from "./planeten.js";
import { starteSchnuppen } from "./schnuppen.js";
import { starteWende } from "./wende.js";
import { starteMahjong } from "./mahjong.js";

// 594/595: Spielstationen – Name und Farbton des Asteroiden
export const SPIELE = { labyrinth: { name: "Labyrinth", h: 262, starte: starteLabyrinth }, ballons: { name: "Luftballons", h: 335, starte: starteBallons }, kreuzwort: { name: "Kreuzworträtsel", h: 38, starte: starteKreuzwort }, katze: { name: "Weltraumkatze", h: 178, starte: starteKatze }, tausch: { name: "Tauschen", h: 210, starte: starteTausch }, leitungen: { name: "Leitungen", h: 172, starte: starteLeitungen }, fernrohr: { name: "Fernrohr", h: 228, starte: starteFernrohr }, sudoku: { name: "Sudoku", h: 145, starte: starteSudoku }, flagge: { name: "Flagge hissen", h: 290, starte: starteWortlegen }, rubbeln: { name: "Vereiste Fenster", h: 200, starte: starteRubbeln },
  sprung: { name: "Katzensprung", h: 276, starte: starteSprung }, klingel: { name: "Klingeln", h: 36, starte: starteKlingel }, domino: { name: "Domino", h: 196, starte: starteDomino }, planeten: { name: "Planeten", h: 330, starte: startePlaneten }, schnuppen: { name: "Sternschnuppen", h: 52, starte: starteSchnuppen }, wende: { name: "Wendekacheln", h: 222, starte: starteWende }, mahjong: { name: "Mahjong", h: 244, starte: starteMahjong }, flug: { name: "Raketenflug", h: 205 } };   // 686; 696: flug = Raketenflug zwischendurch (FlugStation)

// 587 Reise: Flugansicht über die ganze Seite.
//  phase "malen": Bild zu Tagesbeginn malen (oder Überraschung) -> onBild(bild)
//  sonst: Planet antippen -> onPlanet(i) startet die Abfrage des Abschnitts; Minispiel (onMini); am Tagesziel die Auswertung.
// Die Bühne (Canvas) läuft unabhängig von React; neu gestartet wird sie über key (startNr).
export function ReiseAnsicht({ reise, onPlanet, onZiel, onZurueck, onFertig, onBild, onMini, onEinst, bildName = "", onName, himmel, tt = () => ({}) }) {
  return reise.phase === "malen"
    ? <Malen reise={reise} onBild={onBild} onZurueck={onZurueck} tt={tt}/>
    : <Flug reise={reise} onPlanet={onPlanet} onZiel={onZiel} onZurueck={onZurueck} onFertig={onFertig} onMini={onMini} onEinst={onEinst} bildName={bildName} onName={onName} himmel={himmel} tt={tt}/>;
}

/** Knöpfe oben (696: ohne Schulordner und Datum): Zurück steht nur in den Spielen hier (unten links ist dort die Katze), sonst unten links (678) */
function Kopf({ onZurueck, tt, rechts, zurueckTipp }) {
  return (
    <div className="reise-kopf">
      {onZurueck && <Rund art="zurueck" data-reise-zurueck onClick={onZurueck} aria-label="Zurück" {...tt(zurueckTipp)}/>}
      <span style={{ flex: 1 }}/>
      {rechts}
    </div>
  );
}

/** 700: Ziel schon vor dem Start malen (von der Tagesansicht); teile = zuletzt gemalt, zum Weiterzeichnen; platz(S) = Orte der Sterne auf der Seite, an die das fertige Bild schrumpft. onBild(bild, teile | null = Überraschung) */
export const MalAnsicht = ({ ordnerId, teile = null, fertigText, platz, onBild, onZurueck, tt }) => <Malen reise={{ ordnerId }} teile={teile} fertigText={fertigText} platz={platz} onBild={onBild} onZurueck={onZurueck} tt={tt}/>;
function Malen({ reise, teile = null, fertigText, platz = null, onBild, onZurueck, tt }) {
  const ref = useRef(null), mRef = useRef(null), fussRef = useRef(null), kopfRef = useRef(null);
  const [st, setSt] = useState({ n: 0, teile: 0, zoom: 1 }), [wandelt, setWandelt] = useState(false), [name, setName] = useState(teile?.name || "");   // 619: Name des Bildes (freiwillig)
  useEffect(() => {
    const m = starteMalen(ref.current, { aenderung: setSt, platz: () => ({ oben: (kopfRef.current?.offsetHeight || 130) + 10, unten: (fussRef.current?.offsetHeight || 90) + 12 }) });
    requestAnimationFrame(() => requestAnimationFrame(loese)); mRef.current = m; window.__reiseMalen = m;   // für Tests
    if (teile?.liste?.length) m.setzeTeile(teile.liste);
    return () => { m.stop(); if (window.__reiseMalen === m) window.__reiseMalen = null; };
  }, []);
  const los = () => { const m = mRef.current; if (!m || !st.teile) return; const titel = name.trim(), bild = { ...bildAus(m.teile()), ...(titel ? { titel } : {}) }; setWandelt(true); const liste = m.teile(); m.wandeln(bild, () => onBild(bild, { liste, name: titel }), platz?.(bild.S)); };
  return (
    <div className="reise" data-reise data-reise-malen data-reise-sterne-neu={st.n}>
      <canvas ref={ref} className="reise-buehne reise-malflaeche" data-reise-buehne onPointerDown={() => document.activeElement?.blur?.()}/>
      {!wandelt && <>
        <MalKopf kopfRef={kopfRef} gemalt={st.teile > 0} name={name} onName={setName} tt={tt}/>
        {(st.teile > 0 || st.schritte > 0 || st.zoom > 1.01) && <div className="mal-werkzeug" style={{ top: (kopfRef.current?.offsetHeight || 130) + 22 }}>
          {st.zoom > 1.01 && <button className="app-rund" data-reise-eins onClick={() => mRef.current?.einsZuEins()} {...tt("Zoom zurücksetzen")}>1:1</button>}
          <button className="app-rund" data-reise-rueckgaengig disabled={!st.schritte && !st.teile} onClick={() => mRef.current?.rueckgaengig()} aria-label="Rückgängig" {...tt("Letzten Schritt zurücknehmen")}><SymRueckgaengig/></button>
          <button className="app-rund" data-reise-leeren disabled={!st.teile} onClick={() => mRef.current?.leeren()} aria-label="Alles löschen" {...tt("Alles löschen")}><SymLoeschen/></button>
        </div>}
        <MalFuss fussRef={fussRef} gemalt={st.teile > 0} onZurueck={onZurueck} onLos={los} text={fertigText} tt={tt}
          onUeberraschung={() => onBild(waehleMotiv((lsGet(SK.himmel(reise.ordnerId), null)?.bilder || []).map(b => b.n)), null)}/>
      </>}
    </div>
  );
}

function Flug({ reise, nur = null, onPlanet, onZiel, onZurueck, onFertig, onMini, onEinst, bildName, onName, himmel, tt }) {
  const ref = useRef(null), cbRef = useRef({}), bRef = useRef(null);
  const [phase, setPhase] = useState(null);
  const [einst, setEinst] = useState(() => ({ zeigen: true, vorlesen: false, ...(reise.miniEinst || {}) }));
  cbRef.current = { onPlanet, onZiel, onMini };
  useEffect(() => {
    const stationen = (nur ? [] : reise.abschnitte).map((a, i) => a.art === "spiel" ? { name: SPIELE[a.spiel]?.name || "Tauschen", h: SPIELE[a.spiel]?.h ?? 210, spiel: a.spiel }
      : { name: a.art === "mix" ? "Gemischt" : ANTWORT_MODUS_NAMEN[a.art] || a.art, h: reiseFarbe(a.art, i) });
    const saat = [...(reise.datum || "")].reduce((s, c) => s * 31 + c.charCodeAt(0), 7) >>> 0;
    const alleKeys = [...new Set((reise.sterne || []).flat())], woerter = Object.fromEntries(alleKeys.map(k => [k, wortZustand(reise, k)]));
    const unterwegs = reise.unterwegs || [], oben = (reise.oben || []).filter(i => !unterwegs.includes(i));
    const mini = (reise.miniTore || []).filter(x => (x.etappe || null) === nur).map(x => ({ ...x, erledigt: x.key in (reise.mini || {}) ? reise.mini[x.key] : x.key in (reise.miniExtra || {}) ? reise.miniExtra[x.key] : null }));
    const lr = lernRegeln(), optik = { bahn: lr.reiseBahn, nebel: lr.reiseNebel, ring: lr.reiseRing };   // 617: Aussehen
    const b = starteBuehne(ref.current, { stationen, nurFlug: !!nur, start: nur ? { modus: "ende", von: -1, nach: 0 } : reise.start, saat, bild: reise.bild, bildName: reise.bild ? bildTitel(reise.bild, reise.datum) : "", sterne: { woerter, keys: reise.sterne, oben, unterwegs }, mini, einst, einblenden: !!nur || !!reise.einblenden, optik },
      { planet: i => cbRef.current.onPlanet?.(i), ziel: () => cbRef.current.onZiel?.(), mini: (k, ok, gew) => cbRef.current.onMini?.(k, ok, gew),
        sprich: (text, lang) => sprich(text, lang), phase: setPhase });
    requestAnimationFrame(() => requestAnimationFrame(loese)); bRef.current = b; window.__reiseBuehne = b;   // für Tests
    return () => { b.stop(); if (window.__reiseBuehne === b) window.__reiseBuehne = null; };
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (bildName) bRef.current?.setzeBildName(bildName); }, [bildName]);
  const schalte = k => { const anders = k === "zeigen" ? "vorlesen" : "zeigen", neu = { ...einst, [k]: !einst[k] }; if (!neu.zeigen && !neu.vorlesen) neu[anders] = true;
    setEinst(neu); bRef.current?.setzeEinst(neu); onEinst?.(neu); };
  const keys = [...new Set(reise.abschnitte.flatMap(a => a.keys))], erst = reise.erst || {};
  const fertigN = Math.min(reise.idx, reise.abschnitte.length), gesamtN = reise.abschnitte.length;
  const anhieb = keys.filter(k => erst[k] === "richtig").length, nachgeholt = keys.filter(k => erst[k] === "nachgeholt").length;
  const gew = (reise.miniTore || []).filter(x => x.gewertet), hoch = gew.filter(x => reise.mini?.[x.key] === true).length, zurueck = gew.filter(x => reise.mini?.[x.key] === false).length;
  const sz = reise.ziel ? sternZustaende(reise, true) : [], zahl = z => sz.filter(x => x === z).length;
  // 718: das Sternbild von eben mit seinen Lücken – sie lassen sich gleich hier schließen, ohne Umweg über den Sternenhimmel
  const [tagBild, setTagBild] = useState(null), [luecken, setLuecken] = useState(null);
  useEffect(() => { if (!reise.ziel || !himmel) return; const l = himmel.bilder(); setTagBild(l.findLast(x => reise.id && x.id === reise.id) || l.findLast(x => x.d === reise.datum) || null); }, [!!reise.ziel]);   // eslint-disable-line react-hooks/exhaustive-deps
  const zs = zaehleSterne(tagBild), fragen = useMemo(() => tagBild && himmel ? himmelFragen(tagBild, himmel.bilder()) : [], [tagBild]);   // eslint-disable-line react-hooks/exhaustive-deps
  const imMini = phase === "mini";
  // 605: hält die Rakete an einer Spielstation, erscheint die Anleitung im Himmel (beim Antippen der Station blendet sie aus)
  const station = nur ? null : phase === "warten" || phase === "zoom" ? reise.abschnitte[bRef.current?.zustand().nach] : null, spiel = station?.art === "spiel" ? station.spiel : null;
  return (
    <div className="reise" data-reise data-reise-idx={reise.idx} data-reise-abschnitte={gesamtN} data-reise-phase={phase || ""}>
      <canvas ref={ref} className="reise-buehne" data-reise-buehne/>
      <Kopf tt={tt} rechts={imMini
        ? <Rund art="ueberspringen" data-reise-ueberspringen onClick={() => bRef.current?.ueberspringen()} aria-label="Überspringen" {...tt("Überspringen – die übrigen Wiederholungen bleiben fällig")}/>
        : !nur && gesamtN > 0 && !reise.ziel && <span className="reise-stand" data-reise-stand={`${fertigN}/${gesamtN}`}>{fertigN} / {gesamtN}</span>}/>
      {onZurueck && !reise.ziel && <Rund art="zurueck" className="reise-zurueck-unten" data-reise-zurueck onClick={onZurueck} aria-label="Zurück" {...tt(nur ? "Zurück zur Reise – der Flug wartet" : "Zurück zum Schulordner – die Reise bleibt stehen und geht mit „Weiter ▶“ weiter")}/>}
      {spiel && !reise.ziel && <Anleitung key={spiel} spiel={spiel} name={SPIELE[spiel]?.name || ""} hor={bRef.current?.ort()?.hor} geht={phase === "zoom"}/>}
      {imMini && (
        <div className="reise-frag-knoepfe">
          <Rund art="lesen" an={einst.zeigen} data-reise-zeigen={einst.zeigen ? "an" : "aus"} onClick={() => schalte("zeigen")} aria-label="Frage anzeigen" {...tt("Frage anzeigen")}/>
          <Rund art="ton" an={einst.vorlesen} data-reise-vorlesen={einst.vorlesen ? "an" : "aus"} onClick={() => schalte("vorlesen")} aria-label="Frage vorlesen" {...tt("Frage vorlesen")}/>
        </div>
      )}
      {reise.ziel && luecken && <LueckenQuiz name={bildName} fragen={luecken} onEnde={() => setLuecken(null)}
        onRichtig={f => { bRef.current?.zuende(f.k); setTagBild(b => schliesseLuecke(b, f.k)); himmel.onLuecke(bildKennung(tagBild), f.k); }}/>}
      {reise.ziel && !luecken && (
        <div className="reise-ziel" data-reise-ziel>
          <div className="reise-ziel-titel">Tagesziel erreicht</div>
          {bildName && <NameFeld name={bildName} onName={onName} tt={tt} attr="data-reise-bild-name"/>}
          <div className="reise-ziel-zahlen">
            {keys.length > 0 && <div><b>{keys.length}</b><span>Wörter</span></div>}
            {keys.length > 0 && <div><b className="gut">{anhieb}</b><span>auf Anhieb</span></div>}
            {keys.length > 0 && <div><b>{nachgeholt}</b><span>nachgeholt</span></div>}
            {(reise.ruht || []).length > 0 && <div><b>{reise.ruht.length}</b><span>morgen wieder</span></div>}
          </div>
          {gew.length > 0 && <div className="reise-ziel-zeile" data-reise-minispiel={`${hoch}/${gew.length}`}>Minispiel: {hoch} von {gew.length} Wiederholungen · {hoch} Stufen hoch · {zurueck} zurück</div>}
          {sz.length > 0 && !tagBild && <div className="reise-ziel-zeile" data-reise-sterne={`${zahl("hell")}/${zahl("schwach")}/${zahl("offen")}`}>★ {zahl("hell")} hell{zahl("schwach") > 0 && ` · ${zahl("schwach")} schwach`} · {zahl("offen")} offen</div>}
          {tagBild && <div className="reise-ziel-zeile" data-reise-sterne={`${zs.h}/${zs.s}/${zs.o}`}>★ {zs.h} hell{zs.o > 0 && ` · ${zs.o} offen`}</div>}
          {fragen.length > 0 && <button className="app-weiter" data-reise-luecken={zs.o} onClick={() => setLuecken(fragen)} {...tt("Die fehlenden Wörter wiederholen – richtig beantwortet, leuchtet der Stern. Zählt nicht im Lernstand.")}>✦ {zs.o} {zs.o === 1 ? "Lücke" : "Lücken"} schließen</button>}
          <button className={`app-weiter${fragen.length ? " ruhig" : ""}`} data-reise-fertig onClick={onFertig} {...tt("Weiter zum Planeten")}>Weiter</button>
        </div>
      )}
    </div>
  );
}

// 696: Raketenflug zwischendurch – dieselbe Bühne wie am Ende, nur mit den Toren dieser Etappe und ohne Finale
export function FlugStation({ reise, onMini, onEinst, onFertig, onZurueck, tt = () => ({}) }) {
  const [r0] = useState(reise), etappe = r0.abschnitte[r0.spiel?.i]?.etappe, r = { ...reise, start: r0.start };
  return <Flug reise={r} nur={etappe} onMini={onMini} onEinst={onEinst} onZiel={onFertig} onZurueck={onZurueck} tt={tt}/>;
}
// 594: Spielstation – das Minispiel über die ganze Seite; Überspringen oben rechts, Zurück links zur Station (die Reise bleibt stehen)
export function SpielStation({ reise, onFertig, onZurueck, tt = () => ({}) }) {
  const ref = useRef(null), fertigRef = useRef(onFertig);
  fertigRef.current = onFertig;
  const [schluss, setSchluss] = useState(false);   // 696: im Schlussbild gibt es nichts mehr zu überspringen
  useEffect(() => { const u = setInterval(() => setSchluss(!!window.__reiseSpiel?.zustand?.()?.ende), 400); return () => clearInterval(u); }, []);
  const a0 = reise.abschnitte[reise.spiel?.i] || {}, a = a0.spiel === "schiebe" ? { ...a0, spiel: "tausch" } : a0;   // 649: laufende Reise mit dem früheren Schiebepuzzle
  useEffect(() => { document.body.dataset.spiel = a.spiel || ""; return () => { delete document.body.dataset.spiel; }; }, [a.spiel]);   // Testversion: das Schild unten links weicht
  useEffect(() => {
    // Inhalt erst beim Öffnen: Wörter, die auf den Planeten falsch waren, kommen zuerst
    let s = null, weg = false; const cv = ref.current, cb = { fertig: erg => { if (erg) { abflug(cv); haltFest(cv, { zoom: 1.08, um: "50% 70%" }); } fertigRef.current?.(erg); } };
    const los = (starte, inhalt) => { if (weg) return; s = starte(ref.current, inhalt, cb); window.__reiseSpiel = s; };   // __reiseSpiel: für Tests
    if (a.spiel === "flagge" && a.vorrat) flaggeInhalt(a.vorrat, reise.erst).then(inhalt => los(starteWortlegen, inhalt));   // lädt die Wortliste nach
    else { const inhalt = a.vorrat ? spielInhalt(a.spiel, a.vorrat, reise.erst) : { fragen: a.fragen || [] }; los(inhalt.fragen && !inhalt.woerter && !inhalt.rubbeln && !inhalt.paare ? starteLabyrinth : SPIELE[a.spiel].starte, inhalt); }
    return () => { weg = true; laufWeiter(cv, () => s?.stop()); if (window.__reiseSpiel === s) window.__reiseSpiel = null; };
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="reise" data-reise data-reise-spiel={a.spiel || ""}>
      <canvas ref={ref} className="reise-buehne" data-reise-buehne/>
      <Kopf onZurueck={onZurueck} tt={tt} zurueckTipp="Zurück zur Reise – die Station wartet" rechts={!schluss &&
        <Rund art="ueberspringen" data-reise-spiel-ueberspringen onClick={() => onFertig(null)} aria-label="Überspringen" {...tt("Spiel überspringen – weiter zum nächsten Planeten")}/>}/>
    </div>
  );
}
