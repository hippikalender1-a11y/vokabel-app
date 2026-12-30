import { durchlaufLesen } from "../logik/durchlauf.ts";
import { BLITZ_SEKUNDEN, FESTES_ZEICHEN, SATZ_ARTEN, STANDARD_ANTWORT_MODUS, ZUORDNUNG_FARBEN, memorySpalten, akzentVarianten, alternativen, antwortStatus, artikelInfo, eigenerSatz, ersterTeil, getQuizFeedback, istMC, istRichtigeAntwort, istRichtigeEinzeln, modiVon, jubelText, lueckenPositionen, mitHinweis, ohneHinweis, puzzleKacheln, satzFindenWoerter, satzFuer, scoreSymbole, ScoreSymbolePuls, umbruch, vokSprache, zufallMitSeed } from "../quiz.jsx";
import { CSS } from "../stil.js";
import { NSym, SymWdh } from "../symbole.jsx";
import { Fragment } from "react";
import { SK, lsGet, splitInSeiten } from "../speicher.js";
import { paketEndeStand } from "../logik/lernenSessions.jsx";
import { STIMMEN_WAHL, aktiveStimmen, gewaehlteStimme, normLang, sprich, stimmeFuer } from "../sprache.js";
import { antwortTeileVon, antwortText as wahlText, ohneVerrat, ueberschneidet } from "../logik/antworten.js";
import Tastatur, { fingerTipp, tastaturAn, tastaturFeld } from "../Tastatur.jsx";
import { testAntwortArt } from "../testmodus.js";
import { istSynonymSpalte, synonymeAus } from "../saetze.js";
import { Funkspruch } from "./Funkspruch.jsx";
import { MemorySeite } from "./Memory.jsx";
import { SpielFuss, SpielHimmel, Welle } from "./Spielseite.jsx";
import { Andocken, MemoryEnde, ZeitRakete } from "./Andocken.jsx";
import { Frachtzug } from "./Frachtzug.jsx";
import { beginnt, hinweisWort } from "../reise/tipp.js";
import { fettIm, wortKacheln } from "../logik/satzTeile.js";

// 713: was die Katze unten sagt, je Antwortart
const SAGT = { karte: "Weißt du es? Dreh die Karte um!", mc: "Was passt?", hoeren: "Hör genau hin! Was heißt das?", artikel: "Welcher Artikel gehört dazu?", tippen: "Schreib die Antwort!", puzzle: "Bau das Wort zusammen!", luecke: "Welche Buchstaben fehlen?", akzent: "Setz die Akzente!", lueckensatz: "Welches Wort fehlt?", satzbauen: "Bau den Satz!", satzfinden: "" };
const LOB = ["Genau!", "Super!", "Richtig!", "Toll!", "Prima!"], TROST = ["Fast!", "Nicht schlimm!", "Merk es dir!"];

// Phase 2 (Aufteilung): Ansicht aus App.jsx – if (ansicht === "quiz" && quiz) { … }
// app = die Zustände, Setter und Funktionen der Komponente, die diese Ansicht braucht
// 500: Überschrift der Antwortart in der Abfrage (Nebula) – Name und kurz, was zu tun ist
const ART_KOPF = {
  karte: ["Karte", "Überlege die Antwort, dann aufdecken und selbst bewerten."],
  mc: ["Multiple Choice", "Wähle die richtige Antwort."],
  tippen: ["Tastatur", "Schreibe die Antwort."],
  hoeren: ["Hören", "Hör zu und wähle die passende Bedeutung."],
  puzzle: ["Puzzle", "Tippe die Buchstaben in der richtigen Reihenfolge an."],
  luecke: ["Lücken", "Ergänze die fehlenden Buchstaben."],
  artikel: ["Artikel", "Wähle den passenden Artikel."],
  akzent: ["Akzente", "Setze die fehlenden Akzente."],
  satzfinden: ["Satz finden", "Tippe im Satz das Wort für die gesuchte Vokabel an."],
  satzbauen: ["Satz bauen", "Tippe die Wörter in der richtigen Reihenfolge an."],
  lueckensatz: ["Lückensatz", "Schreibe das fehlende Wort in der passenden Form."],
};
// 593: Buchstabenfelder (Puzzle, Lücken) je Wort zusammenhalten – umgebrochen wird nur zwischen den Wörtern
function jeWort(zeichen, feld) {
  const teile = [];
  zeichen.forEach((c, i) => { if (c === " ") teile.push({ leer: i }); else if (teile.length && !("leer" in teile[teile.length - 1])) teile[teile.length - 1].i.push(i); else teile.push({ i: [i] }); });
  // 712: die Gruppe ist so breit wie ihre Felder (24 + 4) – sonst zählen leere Felder als 0 breit; --n macht bei sehr langen Wörtern die Schrift passend kleiner
  return teile.map(t => "leer" in t ? feld(" ", t.leer) : <span key={"w" + t.i[0]} className="puzzle-wortgruppe" style={{ width: t.i.length * 28 - 4, "--n": t.i.length }} data-puzzle-wortgruppe>{t.i.map(i => feld(zeichen[i], i))}</span>);
}

export function AbfrageAnsicht(app) {
  const { starteNochmal, markiereVokabel, setzeQuizFort, aendereStimmen, akzentStand, beendeQuiz, beendeVerzoegerung, bewerteKarte, blitzKey, brecheQuizAb, brecheWiederholungAb, deckeKarteAuf, eingabeRef, einstellungen, farbModusUI, farbRadUI, geheZurueck, getAktVok, kachelMitAkzent, karteWeiter, klickeButton, memoryTippe, naechsteVokabel, naechstesPaketUI, nimmVokabelHeraus, oeffneVokabelBearbeiten, pruefeAkzente, pruefeAntwort, quiz, quizRegeln, renderKopfFortschritt, renderPaketLeiste, renderRundenErgebnis, renderVokabelEditor, sessionAuswertungSeite, setQuiz, setQuizPaketGroesse, setzeAkzentVariante, speichereEinst, starteQuiz, starteWiederholung, tt, ttFeld, ueberspringeWeitere, updateSessionSlotFortschritt, verlasseRunde, vokLang, waehleAkzentKachel, wechsleStimme, weiterZurAuswertung, zeigeLosung, zuordnungMixWeiter, zuordnungRunde, zuordnungTippe, zurRundenStatistik, zurueckZumLernen, zurueckZurStatistik } = app;

    if (quiz.phase === "fertig") {
      if (quiz.istSessionModus) {
        // 440: Stand des ganzen Quiz – Gesamtzahl zentral berechnet (samt Fälliger), abgefragt samt diesem Paket
        const stand = paketEndeStand(durchlaufLesen(), quiz);
        const istLetzteBatch = stand.letzte;
        const doBeende = (letzteRunde, pause = false) => { updateSessionSlotFortschritt(quiz.sessionVokIds || [], letzteRunde); beendeQuiz(pause ? "pause" : true); };   // 420
        const doWeiter = (n) => { updateSessionSlotFortschritt(quiz.sessionVokIds || [], false); setQuizPaketGroesse(n); starteQuiz(); };
        const r = quiz.quizRichtigAnzahl || 0;
        const f = quiz.quizFalschAnzahl || 0;
        const ges = r + f;
        const feedback = getQuizFeedback(r, ges);
        const sessionPct = stand.pct;
        const heuteGesperrt = stand.heute;
        const heuteFertig = stand.heuteFertig;
        if (istLetzteBatch && !quiz.abgebrochen && quiz.sessionAuswertung) return sessionAuswertungSeite(quiz, (<>
          {/* 347: Zur Übersicht zuerst (hervorgehoben), Nochmal! darunter */}
          <button data-zur-uebersicht {...tt("Durchlauf beenden und zur Quiz-Übersicht")} className="btn btn-primary" style={{width:"100%", marginBottom:8, fontSize:"1.05rem"}} onClick={() => doBeende(true)}>Zur Übersicht</button>
          <button data-nochmal {...tt("Quiz gleich noch einmal von vorn durchlaufen – Scores bleiben, der Abgefragt-Stand beginnt neu")} className="btn btn-ghost-filled" style={{width:"100%"}}
            onClick={() => { updateSessionSlotFortschritt(quiz.sessionVokIds || [], true); starteNochmal(); }}><SymWdh/> Nochmal!</button>   {/* 441: mit „Heute“ – sonst wäre am selben Tag nichts übrig */}
          <button className="btn btn-ghost" style={{width:"100%", marginTop:8}} onClick={() => zurRundenStatistik(() => doBeende(true))} {...tt("Statistik zu dieser Abfragerunde öffnen")}>📊 Zur Statistik</button>
        </>), () => doBeende(true));
        return (
          <>
            <style>{CSS}</style>{farbModusUI}{farbRadUI}
            <SpielHimmel/>
            <div className="app spiel ruhig">
              <div className="topbar">
                {quiz.abgebrochen && quiz.pause ? <button {...tt("Fortsetzen – weiter mit der Vokabel, bei der pausiert wurde")} className="topbar-back" data-quiz-fortsetzen onClick={setzeQuizFort}>▶ Fortsetzen</button>   /* 253 */
                  : <button {...tt("Schließen – Fortschritt wird gespeichert, zurück zur Übersicht")} className="topbar-back" onClick={() => doBeende(istLetzteBatch)}>Schließen</button>}
                <span className="topbar-title">{quiz.abgebrochen ? "Pausiert" : istLetzteBatch ? "Durchlauf abgeschlossen" : heuteFertig ? "Für heute fertig" : "Paket fertig"}</span>
                <span className="quiz-fortschritt" data-paket-ende-stand={`${stand.abgefragt}/${stand.gesamt}`}>{stand.abgefragt}/{stand.gesamt}</span>
              </div>
              <div className="sektion">
                {/* Quiz-Fortschritt: wie viele Vokabeln der Vokabelgruppe schon abgefragt */}
                <div style={{padding:"8px 0 16px"}} {...tt("So viele Vokabeln dieser Vokabelgruppe wurden in diesem Durchlauf schon abgefragt")}>
                  <div style={{display:"flex", justifyContent:"space-between", alignItems:"baseline", marginBottom:6}}>
                    <span style={{fontWeight:700, fontSize:"1.05rem", color:"var(--text)"}}>{stand.abgefragt} von {stand.gesamt} Vokabeln abgefragt</span>
                    <span style={{fontSize:"0.85rem", color:"var(--text2)"}}>{sessionPct} %</span>
                  </div>
                  <div className="ende-balken" style={{background:"var(--flaeche)", borderRadius:8, height:10, overflow:"hidden"}}>
                    <div className="ende-balken-fuellung" style={{width:`${sessionPct}%`, height:"100%", background:"var(--haupt)", borderRadius:8}}/>
                  </div>
                </div>
                {istLetzteBatch && !quiz.abgebrochen && (
                  <div className="jubel" data-jubel>
                    <span className="jubel-emoji">🎉</span>
                    <div className="jubel-titel">{jubelText((quiz.sessionVokIds || []).join())}</div>
                    <div className="jubel-sub">Alle {stand.gesamt} Vokabeln dieses Quiz abgefragt</div>
                  </div>
                )}
                {/* Paket-Auswertung */}
                {ges > 0 && (<>
                  {renderRundenErgebnis(quiz, r, f, quiz.abgebrochen ? "Bis zur Pause" : istLetzteBatch ? "Letztes Paket" : "Dieses Paket")}
                  {feedback && (
                    <div style={{background:"var(--info-kasten)", borderRadius:12, padding:"14px 16px", margin:"0 0 16px", fontSize:"1rem", lineHeight:1.6, color:"var(--text)", fontStyle:"italic", textAlign:"center"}}>
                      „{feedback}"
                    </div>
                  )}
                </>)}
                {quiz.abgebrochen ? (
                  <><button {...tt("Zu den Quiz-Einstellungen")} className="btn btn-primary" style={{width:"100%"}} onClick={() => beendeQuiz("pause")}>Zur Übersicht</button>
                  <button className="btn btn-ghost" style={{width:"100%", marginTop:8}} onClick={() => zurRundenStatistik(beendeQuiz)} {...tt("Statistik zu dieser Abfragerunde öffnen")}>📊 Zur Statistik</button></>
                ) : istLetzteBatch ? weiterZurAuswertung : (
                  naechstesPaketUI(stand.rest, doWeiter, doBeende, heuteGesperrt)   // 440: Rest des ganzen Quiz (samt Fälliger)
                )}
              </div>
            </div>
          </>
        );
      }
      {
        const r = quiz.quizRichtigAnzahl || 0;
        const f = quiz.quizFalschAnzahl || 0;
        const ges = r + f;
        const feedback = getQuizFeedback(r, ges);
        const rundenKnoepfe = quiz.ausLernen ? (
          <button data-weiter-lernen {...tt("Zurück ins Lernen – weiter mit dem nächsten Paket")} className="btn btn-primary" style={{width:"100%"}} onClick={zurueckZumLernen}>🎬 Weiter lernen</button>
        ) : quiz.ausStatistik ? (<>
          <button data-zurueck-statistik {...tt("Zurück zur Statistik, aus der diese Runde gestartet wurde")} className="btn btn-primary" style={{width:"100%"}} onClick={zurueckZurStatistik}>📊 Zurück zur Statistik</button>
          <button {...tt("Zur Quiz-Übersicht")} className="btn btn-ghost" style={{width:"100%", marginTop:8}} onClick={() => { beendeQuiz(quiz.abgebrochen ? "pause" : true); }}>Zur Übersicht</button>
        </>) : (<>
          <button {...tt("Zur Quiz-Übersicht")} className="btn btn-primary" style={{width:"100%"}} onClick={() => { beendeQuiz(quiz.abgebrochen ? "pause" : true); }}>
            Zur Übersicht
          </button>
          <button className="btn btn-ghost" style={{width:"100%", marginTop:8}} onClick={() => zurRundenStatistik(beendeQuiz)} {...tt("Statistik zu dieser Abfragerunde öffnen")}>📊 Zur Statistik</button>
        </>);
        if (quiz.sessionAuswertung && !quiz.abgebrochen) return sessionAuswertungSeite(quiz, rundenKnoepfe, () => { verlasseRunde(); });
        return (
          <>
            <style>{CSS}</style>{farbModusUI}{farbRadUI}
            <SpielHimmel/>
            <div className="app spiel ruhig">
              <div className="topbar">
                {quiz.abgebrochen && quiz.pause ? <button {...tt("Fortsetzen – weiter mit der Vokabel, bei der pausiert wurde")} className="topbar-back" data-quiz-fortsetzen onClick={setzeQuizFort}>▶ Fortsetzen</button>   /* 253 */
                  : <button {...tt(quiz.ausLernen ? "Schließen und weiter lernen" : quiz.ausStatistik ? "Auswertung schließen und zurück zur Statistik" : "Auswertung schließen und zur Quiz-Übersicht")} className="topbar-back" onClick={() => { verlasseRunde(); }}>Schließen</button>}
                <span className="topbar-title">{quiz.abgebrochen ? "Pausiert" : "Auswertung"}</span>
                <span className="quiz-fortschritt">{r}/{ges}</span>
              </div>
              <div className="sektion">
                <div style={{height:8}}/>
                {renderRundenErgebnis(quiz, r, f, quiz.abgebrochen ? "Bis zur Pause" : "Diese Runde")}
                {feedback && (
                  <div style={{background:"var(--info-kasten)", borderRadius:12, padding:"14px 16px", margin:"0 0 16px", fontSize:"1rem", lineHeight:1.6, color:"var(--text)", fontStyle:"italic", textAlign:"center"}}>
                    „{feedback}"
                  </div>
                )}
                {quiz.abgebrochen ? rundenKnoepfe : weiterZurAuswertung}
              </div>
            </div>
          </>
        );
      }
    }

    if (quiz.phase === "spielEnde") {
      const blitz = quiz.abfrageZiel?.modus === "blitz", n = quiz.spielZaehler || 0, rek = quiz.spielRekord || {};
      return (
        <>
          <style>{CSS}</style>{farbModusUI}{farbRadUI}
          <SpielHimmel/>
          <div className="app spiel ruhig">
            <div className="topbar">
              <span className="topbar-back" style={{visibility:"hidden"}}>·</span>
              <span className="topbar-title">{blitz ? "⚡ Blitzrunde" : "🔥 Serie"}</span>
              <span className="quiz-fortschritt"/>
            </div>
            <div className="sektion">
              <div className="quiz-frage-box" data-spiel-ende style={{padding:"34px 16px", textAlign:"center"}}>
                <div style={{fontSize:"2.4rem", lineHeight:1}}>{rek.neu && n > 0 ? "🏆" : blitz ? "⚡" : "🔥"}</div>
                <div data-spiel-ergebnis style={{fontSize:"3rem", fontWeight:800, color:"var(--haupt)", marginTop:8}}>{n}</div>
                <div style={{fontSize:"1rem", color:"var(--text2)"}}>{blitz ? `richtig in ${quiz.abfrageZiel.sek || BLITZ_SEKUNDEN} Sekunden` : "am Stück richtig"}</div>
                <div data-spiel-rekord style={{marginTop:14, fontWeight:700, color: rek.neu && n > 0 ? "var(--richtig)" : "var(--text2)"}}>
                  {rek.neu && n > 0 ? (rek.alt ? `Neuer Rekord! (bisher ${rek.alt})` : "Erster Rekord!") : `Rekord: ${rek.alt || 0}`}
                </div>
              </div>
              <button className="btn btn-primary app-ende" data-spiel-weiter style={{width:"100%", marginTop:14}} onClick={() => setQuiz(prev => ({ ...prev, phase: "fertig" }))}
                {...tt("Weiter zur Auswertung")}>Weiter</button>
            </div>
          </div>
        </>
      );
    }

    if (quiz.phase === "wiederholungHinweis") {
      const n = quiz.vokabeln.length;
      const grund = quiz.abfrageZiel?.modus === "score"
        ? "haben das Score-Ziel noch nicht erreicht"
        : quiz.abfrageZiel?.wiederholung > 1 ? `wurden noch nicht ${quiz.abfrageZiel.wiederholung}× richtig beantwortet` : "wurden falsch beantwortet";
      return (
        <>
          <style>{CSS}</style>{farbModusUI}{farbRadUI}
          <SpielHimmel/>
          <div className="app spiel ruhig">
            <div className="topbar">
              <button {...tt("Wiederholung abbrechen und zur Auswertung")} className="topbar-back" onClick={brecheWiederholungAb}>Beenden</button>
              <span className="topbar-title">Wiederholung</span>
              <span className="quiz-fortschritt">{n} Vok.</span>
            </div>
            <div className="sektion">
              <div className="quiz-frage-box wiederholung-karte" onClick={starteWiederholung} style={{cursor:"pointer", padding:"34px 16px"}}
                {...tt("Antippen: weiter zu den Vokabeln, die wiederholt werden")}>
                <span className="wiederholung-plakette"><NSym name="faellig"/></span>
                <div className="quiz-frage-text" style={{textAlign:"center", marginTop:10}}>
                  Wiederholung{quiz.wiederholungDurchgang > 1 ? ` ${quiz.wiederholungDurchgang}` : ""}
                </div>
                <div className="wiederholung-text" style={{textAlign:"center", fontSize:"0.9rem", color:"var(--text2)", marginTop:10, lineHeight:1.5}}>
                  {quiz.wiederholungDurchgang > 1 ? "Weiter geht's" : "Alle Vokabeln wurden abgefragt"}.<br/>
                  {n === 1 ? "1 Vokabel" : `${n} Vokabeln`} {n === 1 ? grund.replace(/^haben/, "hat").replace(/^wurden/, "wurde") : grund} und {n === 1 ? "kommt" : "kommen"} jetzt noch einmal.
                </div>
              </div>
              <button className="btn btn-primary" style={{width:"100%", marginTop:14}} onClick={starteWiederholung}
                {...tt("Weiter zu den Vokabeln, die wiederholt werden")}><NSym name="start"/>Weiter zur Wiederholung</button>
              <button className="btn btn-ghost" style={{width:"100%", marginTop:8}} onClick={brecheWiederholungAb}
                {...tt("Wiederholung auslassen und direkt zur Auswertung – die Wertung der Runde bleibt gleich")}><NSym name="abbrechen"/>Wiederholung abbrechen</button>
            </div>
          </div>
        </>
      );
    }

    if (quiz.phase === "zuordnung" && quiz.zuordnung && quiz.zuordnung.art === "memory" && !quiz.zuordnung.anzeige) {   // 696: eigene Seite
      const z = quiz.zuordnung, da = z.ids.filter(id => id in z.erledigt).length;
      return <><style>{CSS}</style>{farbModusUI}{farbRadUI}<MemorySeite z={z} stand={`${da} / ${z.ids.length}`} onPause={brecheQuizAb} onKarte={memoryTippe} tt={tt}/></>;
    }
    if (quiz.phase === "zuordnung" && quiz.zuordnung) {
      const z = quiz.zuordnung;
      const n = z.spalten.length;
      const gesamt = z.mix ? z.ids.length : (z.beantwortet || []).length + z.ids.filter(id => !(id in z.erledigt)).length + z.queue.length;
      const fertigAnz = z.mix ? z.ids.filter(id => id in z.erledigt).length : (z.beantwortet || []).length;
      const vokNr = Object.fromEntries(z.ids.map((id, k) => [id, k]));
      const loesung = z.anzeige === "loesung";
      const zeilenAnsicht = z.anzeige === "ergebnis";
      const vokVon = id => quiz.vokabeln.find(v => v.id === id);
      const statusVon = id => z.erledigt[id] === "richtig" ? "richtig" : z.erledigt[id] === "falsch" ? "falsch" : "offen";
      const rang = { falsch: 0, offen: 1, richtig: 2 };
      // „deine Wahl“ (am Ende): die übrigen Karten der Gruppe, die mit der Karte dieser Vokabel begann
      const deineWahl = id => {
        if (!z.amEnde) return null;
        const g = z.gruppen.find(gr => z.karten[gr.erst][gr.wahl[gr.erst]].id === id);
        if (!g) return null;
        const andere = Object.entries(g.wahl).filter(([sp]) => Number(sp) !== g.erst).map(([sp, k]) => z.karten[sp][k]).filter(k => k.id !== id);
        return andere.length ? andere.map(k => k.text).join(" · ") : null;
      };
      const dauer = z.zeitBis ? Math.max(0, z.zeitBis - Date.now()) : 0;
      const schrift = n === 2 ? "0.95rem" : n === 3 ? "0.85rem" : "0.78rem";
      return (
        <>
          <style>{CSS}</style>{farbModusUI}{farbRadUI}
          <SpielHimmel/>
          <div className="app spiel" data-spiel="zuordnung">
            <div className="topbar">
              <button {...tt("Abfrage pausieren – Beantwortetes ist gespeichert, beim nächsten Start geht es weiter")} className="topbar-back" data-quiz-pause onClick={brecheQuizAb}><NSym name="pausieren"/>Pausieren</button>
              <span className="topbar-title">{z.art === "memory" ? "Memory" : "Zuordnung"}</span>
              <span className="quiz-fortschritt" data-zuo-fortschritt>{fertigAnz} / {gesamt}</span>
            </div>
            <div className="sektion" data-zuordnung={z.amEnde ? "am-ende" : "sofort"}>
              <div className="zuo-zeit" data-zuo-zeit={z.zeitBis ? "an" : "aus"}>
                {z.zeitBis && !z.anzeige && <><div key={z.zeitBis} className="zuo-zeit-balken" style={{animationDuration:`${dauer}ms`}}/><ZeitRakete key={`r${z.zeitBis}`} dauer={dauer} start={z.zeitBis}/></>}
              </div>
              {z.art === "memory" && !z.anzeige ? (
                <div className="memory-raster" data-memory style={{gridTemplateColumns:`repeat(${memorySpalten(z.mKarten.length)}, minmax(0, 1fr))`}}>
                  {z.mKarten.map((k, i) => {
                    const gefunden = k.id in z.erledigt, auf = gefunden || z.mOffen.includes(i);
                    const farbe = gefunden && z.paarFarbe?.[k.id] != null ? ZUORDNUNG_FARBEN[z.paarFarbe[k.id]] : null;
                    const falsch = z.mOffen.length === 2 && z.mOffen.includes(i) && z.mKarten[z.mOffen[0]].id !== z.mKarten[z.mOffen[1]].id;
                    return (
                      <button key={i} className={`memory-karte${auf ? " auf" : ""}${falsch ? " falsch" : ""}`} data-memory-karte={i} data-memory-id={k.id} data-memory-seite={k.seite}
                        style={{fontSize: schrift, ...(farbe ? { borderColor: farbe, background: `${farbe}26` } : {})}} onClick={() => memoryTippe(i)}
                        {...tt("Antippen: Karte aufdecken – zwei zusammengehörige (Frage und Antwort) bilden ein Paar")}>
                        {gefunden && <span className="zuo-nr" style={{background:"var(--richtig)"}}>✓</span>}
                        {auf ? mitHinweis(k.text) : <span className="memory-rueck">?</span>}
                      </button>
                    );
                  })}
                </div>
              ) : zeilenAnsicht && z.art === "memory" ? (
                <MemoryEnde tt={tt} paare={z.ids.map(id => { const v = vokVon(id); return { id, status: statusVon(id), a: v?.[z.spalten[0]]?.wert || "", b: v?.[z.spalten[1]]?.wert || "" }; })} onLies={p => { const v = vokVon(p.id), t = z.spalten.find(x => x.startsWith("E")) || z.spalten[1]; sprich(v?.[t]?.wert || "", vokLang(v, t)); }}/>
              ) : zeilenAnsicht && n === 2 && !z.amEnde ? <div data-zuo-ergebnis><Andocken z={z} ende tippe={(sp, i) => { const k = z.karten[sp][i], v = vokVon(k.id), t = k.typ || z.spalten[sp]; sprich(v?.[t]?.wert || "", vokLang(v, t)); }} tt={tt}/></div> : zeilenAnsicht ? (
                <div className="zuo-ergebnis" data-zuo-ergebnis>
                  <div className="zuo-raster" style={{gridTemplateColumns:`repeat(${n}, minmax(0, 1fr))`, marginBottom:6}}>
                    {z.spalten.map(t => <div key={t} className="zuo-kopf">{quiz.liste.spalten[t]?.name || t}</div>)}
                  </div>
                  {[...z.ids].sort((a, b) => rang[statusVon(a)] - rang[statusVon(b)]).map(id => {
                    const v = vokVon(id), st = statusVon(id), wahl = st === "falsch" ? deineWahl(id) : null;
                    return (
                      <div key={id} className={`zuo-reihe ${st}`} data-zuo-reihe={id} data-zuo-status={st}>
                        <span className="zuo-nr" style={{background: st === "richtig" ? "var(--richtig)" : st === "falsch" ? "var(--falsch)" : "var(--text3)"}}>{st === "richtig" ? "✓" : st === "falsch" ? "✗" : "–"}</span>
                        <div className="zuo-raster" style={{gridTemplateColumns:`repeat(${n}, minmax(0, 1fr))`}}>
                          {z.spalten.map(t => (
                            <button key={t} className="zuo-karte" style={{fontSize: schrift}} onClick={() => sprich(v?.[t]?.wert || "", vokLang(v, t))}
                              {...tt("Antippen: vorlesen")}>{mitHinweis(v?.[t]?.wert || "")}</button>
                          ))}
                        </div>
                        {wahl && <div className="zuo-wahl" data-zuo-wahl>deine Wahl: {wahl}</div>}
                        <div className="zuo-score" data-zuo-score={id}>{scoreSymbole(quiz.liste.vokabeln.find(x => x.id === id)?.fortschritt?.score ?? v?.fortschritt?.score, true)}</div>   {/* 258 */}
                      </div>
                    );
                  })}
                </div>
              ) : n === 2 && !z.amEnde && !loesung ? <Andocken z={z} tippe={zuordnungTippe} tt={tt}/> : (
              <div className="zuo-raster" style={{gridTemplateColumns:`repeat(${n}, minmax(0, 1fr))`}}>
                {!z.wechselnd && z.spalten.map(t => <div key={t} className="zuo-kopf">{quiz.liste.spalten[t]?.name || t}</div>)}
                {z.ids.map((_, zeile) => z.spalten.map((t, sp) => {
                  const k = z.karten[sp][zeile];
                  const erl = z.erledigt[k.id];
                  const gi = z.gruppen.findIndex(g => g.wahl[sp] === zeile);
                  const g = gi >= 0 ? z.gruppen[gi] : null;
                  const geprueft = g && z.geprueft ? z.geprueft[gi] : undefined;
                  // Farbe: Lösung = je Vokabel; „am Ende“ = Farbe der Gruppe; „sofort“ = Farbe des gefundenen Paars
                  const farbe = loesung ? ZUORDNUNG_FARBEN[vokNr[k.id] % ZUORDNUNG_FARBEN.length]
                    : g ? ZUORDNUNG_FARBEN[g.farbe] : erl && z.paarFarbe?.[k.id] != null ? ZUORDNUNG_FARBEN[z.paarFarbe[k.id]] : null;
                  const wahl = !z.amEnde && z.offen?.wahl[sp] === zeile;
                  const blink = z.blink?.s === sp && z.blink?.i === zeile;
                  // ✓ / ✗: „sofort“ je gefundenem Paar, „am Ende“ nach dem Prüfen je Gruppe
                  const marke = loesung ? null : z.amEnde ? (geprueft === true ? "✓" : geprueft === false ? "✗" : null) : erl === "richtig" ? "✓" : erl === "falsch" ? "✗" : null;
                  const cls = ["zuo-karte", marke === "✓" ? "ok" : "", marke === "✗" ? "falsch-erl" : "", wahl ? "wahl" : "", blink ? "blink" : "",
                    z.anzeige && !marke && !loesung ? "offen-geblieben" : ""].filter(Boolean).join(" ");
                  return (
                    <button key={`${sp}-${zeile}`} className={cls} data-zuo-karte={`${sp}:${zeile}`} data-zuo-id={k.id}
                      style={{fontSize: schrift, ...(farbe ? { borderColor: farbe, background: `${farbe}26` } : {})}}
                      onClick={() => zuordnungTippe(sp, zeile)}
                      {...tt(z.amEnde ? "Antippen: in die farbige Gruppe aufnehmen – eingefärbte Karte antippen nimmt sie wieder heraus" : "Antippen: Karte wählen – die erste bestimmt die Vokabel, weitere werden sofort geprüft")}>
                      {marke ? <span className="zuo-nr" data-zuo-marke={marke === "✓" ? "richtig" : "falsch"} style={{background: marke === "✓" ? "var(--richtig)" : "var(--falsch)"}}>{marke}</span>
                        : g && !loesung ? <span className="zuo-nr" style={{background: farbe}}>{gi + 1}</span> : null}
                      {mitHinweis(k.text)}
                    </button>
                  );
                }))}
              </div>
              )}
              {z.anzeige && z.amEnde && z.art !== "memory" && (
                <div className="quiz-aktionen">
                    <button className="btn btn-ghost" data-zuo-eigene style={{flex:1}}
                      onClick={() => setQuiz({ ...quiz, zuordnung: { ...z, anzeige: zeilenAnsicht ? "eigene" : "ergebnis" } })}
                      {...tt(zeilenAnsicht ? "Meine Zuordnung: die eigenen Gruppen mit ✓ / ✗" : "Zurück zur Lösung (ein richtiges Paar je Zeile)")}>{zeilenAnsicht ? "Meine Zuordnung" : "Lösung"}</button>
                </div>
              )}
            </div>
            {(() => { const offen = z.offen && Object.values(z.offen.wahl).length === 1 ? z.karten[z.offen.erst]?.[z.offen.wahl[z.offen.erst]]?.text : null, gut = z.ids.filter(id => z.erledigt[id] === "richtig").length;
              return <SpielFuss tt={tt} froh={!!z.anzeige && gut > 0} traurig={!!z.blink} art={z.anzeige ? "kurz" : ""} sagt={z.anzeige ? z.art === "memory" && gut === z.ids.length ? "Alle Paare gefunden!" : gut === z.ids.length ? "Alles angedockt!" : `${gut} von ${z.ids.length} geschafft!` : z.blink ? "Das passt nicht zusammen." : offen ? <>„{mitHinweis(offen.length > 34 ? `${offen.slice(0, 32)}…` : offen)}“ – was passt?</> : "Was gehört zusammen?"}>
                {z.anzeige && <button className="btn btn-primary app-ende" data-zuo-weiter onClick={() => setQuiz(z.mix ? zuordnungMixWeiter(quiz) : zuordnungRunde(quiz))}
                  {...tt(z.mix ? "Weiter mit der nächsten Frage – nicht Beantwortete kommen später wieder" : z.queue.length ? "Nächste Runde – nicht Beantwortete kommen wieder" : "Zur Auswertung")}>Weiter</button>}</SpielFuss>; })()}
          </div>
        </>
      );
    }

    const aktVokRaw = quiz.vokabeln[quiz.index];
    const aktVok = getAktVok();
    const frageLabel = quiz.liste.spalten[quiz.frageTyp]?.name || quiz.frageTyp;
    const aktAntwortTyp = quiz.antwortTypen[quiz.antwortTypIndex];
    const antwortLabel = quiz.liste.spalten[aktAntwortTyp]?.name || aktAntwortTyp;
    const aktSpaltModus = (__TESTVERSION__ && testAntwortArt(aktAntwortTyp)) || quiz.spalteModus?.[aktAntwortTyp] || STANDARD_ANTWORT_MODUS;   // Testversion: Antwortart erzwingen
    // 505: eigene Tastatur (Handy-Tastatur bleibt zu, der Bildschirm verschiebt sich nicht); Sonderzeichen nach Sprache der Antwort
    const tastAn = tastaturAn(einstellungen), tf = tastaturFeld(tastAn);
    const tastatur = tastAn ? <Tastatur sprache={aktAntwortTyp?.startsWith("E") ? vokSprache(aktVokRaw) : null} /> : null;
    // 500: Nebula – Überschrift der aktuellen Antwortart (groß, darunter kurz, was zu tun ist), wenn die Arten gemischt sind
    // oder eine Satz-Art dran ist; bei Satz-Arten steht die Frage platzsparend oben in der Antwort-Karte (keine eigene Frage-Karte)
    const artenGemischt = modiVon(quiz.spalteModusBasis?.[aktAntwortTyp] ?? quiz.spalteModus?.[aktAntwortTyp]).filter(x => x !== "akzent").length > 1;
    const eigSatz = aktSpaltModus === "satzbauen" ? eigenerSatz(aktVokRaw, aktAntwortTyp) : null;   // 603: die Vokabel ist selbst der Satz
    const satzKopf = SATZ_ARTEN.includes(aktSpaltModus);
    const artKopf = ART_KOPF[aktSpaltModus] && (artenGemischt || satzKopf) ? ART_KOPF[aktSpaltModus] : null;
    const isKarteEingabe = aktSpaltModus === "karte" && quiz.phase === "eingabe";
    const isKarteAufgedeckt = aktSpaltModus === "karte" && quiz.phase === "aufgedeckt" && !quiz.karteNeinFlash;
    const richtigAufgedeckt = !!quiz.richtigAufgedeckt && quiz.phase === "aufgedeckt";
    const infoSpalten = (quiz.sitzungsInfoTypen || []).filter(t => aktVokRaw[t]?.wert);
    const karteInfoSpalten = infoSpalten.filter(x => !istSynonymSpalte(quiz.liste.spalten[x]));
    // Karten-Modus: Info-Kasten unter der Antwort ("i" in der Kopfzeile schaltet ihn dauerhaft, Pinnadel hält ihn offen)
    // Kasten und "i" gibt es, sobald das Quiz eine Info-Spalte hat – auch für Vokabeln ohne Info-Text
    // Synonym-Spalten: eigener Kasten „Synonyme“ (nur, wenn die Vokabel welche hat), sonst wie Info-Spalten
    const sitzungsInfo = [...new Set(quiz.sitzungsInfoTypen || [])];
    const synTypen = sitzungsInfo.filter(x => istSynonymSpalte(quiz.liste.spalten[x]));
    const karteInfoTypen = sitzungsInfo.filter(x => !synTypen.includes(x));
    const synSpalten = synTypen.filter(x => aktVokRaw[x]?.wert);
    const karteMitInfo = aktSpaltModus === "karte" && karteInfoTypen.length > 0;
    const karteMitSyn = aktSpaltModus === "karte" && synTypen.length > 0;
    const karteSynAn = einstellungen.karteSyn !== false;
    const karteSynPin = !!einstellungen.karteSynPin;
    const karteSynOffen = karteSynPin || quiz.synSichtbar;
    const karteInfoAn = einstellungen.karteInfo !== false;
    const karteInfoPin = !!einstellungen.karteInfoPin;
    const karteInfoOffen = karteInfoPin || quiz.infoSichtbar;
    // 453: Info-Kasten der Karte – vor dem Aufdecken über den Knöpfen, danach unter Gewusst/Nicht gewusst (die Knöpfe bleiben,
    // wo der Kasten war; Beispielsätze verraten oft die Antwort und sollen erst nach dem Aufdecken angesehen werden können)
    const karteInfoKasten = () => (
        <div data-karte-info={karteInfoOffen ? "offen" : "zu"} onClick={e => { e.stopPropagation(); if (!karteInfoPin) setQuiz(prev => ({...prev, infoSichtbar: !prev.infoSichtbar})); }}
          {...tt(karteInfoPin ? "Info-Text (angeheftet)" : karteInfoOffen ? "Info einklappen" : "Info aufklappen",
            infoAktionen(karteInfoTypen), { langText: "Info: lang drücken zum Bearbeiten" })}
          style={{background:"var(--gelb-flaeche)", border:"1px solid var(--gelb-zart)", borderRadius:12, padding: karteInfoOffen ? "10px 12px" : "7px 12px", marginBottom:14, cursor: karteInfoPin ? "default" : "pointer"}}>
          <div style={{display:"flex", alignItems:"center", gap:8}}>
            <span style={{flex:1, fontSize:"0.72rem", fontWeight:700, textTransform:"uppercase", letterSpacing:".05em", color:"var(--orange)"}}>Info</span>
            {karteInfoOffen ? (
              <button data-karte-info-pin={karteInfoPin ? "an" : "aus"}
                onClick={e => { e.stopPropagation(); speichereEinst({...einstellungen, karteInfoPin: !karteInfoPin}); if (karteInfoPin) setQuiz(prev => ({...prev, infoSichtbar: true})); }}
                {...tt(karteInfoPin ? "Lösen – der Info-Kasten kommt wieder eingeklappt" : "Anheften – der Info-Kasten bleibt dauerhaft aufgeklappt")}
                style={{background: karteInfoPin ? "var(--gelb-zart)" : "none", border:"none", borderRadius:6, padding:"2px 6px", cursor:"pointer", fontSize:"0.95rem", lineHeight:1,
                  opacity: karteInfoPin ? 1 : 0.45, transform: karteInfoPin ? "none" : "rotate(45deg)"}}>📌</button>
            ) : (
              <span style={{fontSize:"0.75rem", color:"var(--gelb)"}}>▼</span>
            )}
          </div>
          {karteInfoOffen && karteInfoSpalten.length === 0 && (
            <div style={{marginTop:6, fontSize:"0.85rem", color:"var(--text3)", fontStyle:"italic"}}>Keine Zusatzinfo vorhanden</div>
          )}
          {karteInfoOffen && karteInfoSpalten.map(typ => (
            <div key={typ} style={{marginTop:6}}>
              {karteInfoSpalten.length > 1 && <div style={{fontSize:"0.68rem", fontWeight:700, color:"var(--gelb)"}}>{quiz.liste.spalten[typ]?.name || typ}</div>}
              <div style={{fontSize:"0.88rem", lineHeight:1.45, whiteSpace:"pre-wrap"}}>{aktVokRaw[typ].wert}</div>
            </div>
          ))}
        </div>
    );
    const akz = aktSpaltModus === "akzent" ? akzentStand(quiz) : null;
    const akzLang = vokLang(aktVok, aktAntwortTyp);
    const akzLoesung = !!akz && quiz.phase === "aufgedeckt" && !akz.geprueft && !quiz.flash;
    const isWeitere = quiz.phase === "weitere";
    const frageWert = aktVokRaw[quiz.frageTyp]?.wert || "";
    const frageGezeigt = quiz.phase === "eingabe" && !quiz.flash ? ohneVerrat(frageWert, ...(quiz.antwortTypen || [aktAntwortTyp]).map(t => aktVokRaw[t]?.wert)) : frageWert;   // 697: Klammern, die die Lösung nennen, erst danach
    // 713: im deutschen Satz steht die Vokabel fett; ist sie dort nicht zu erkennen (stark gebeugt), steht sie klein darunter
    const satzDeutsch = (ueb, zeigen = true) => { const f = fettIm(ueb, frageWert); return <>{f.teile.map((x, i) => x.fett ? <b key={i}>{x.t}</b> : x.t)}{!f.da && zeigen && frageWert && <small className="satz-vokabel" data-satz-vokabel>{mitHinweis(umbruch(frageGezeigt))}</small>}</>; };
    const karteLetzte = quiz.antwortTypIndex >= quiz.antwortTypen.length - 1;
    const karteUrteilOffen = !!quiz.karteBewertungOffen && quiz.phase === "aufgedeckt";
    // Tipp ins Freie: verdeckte Karte umdrehen, sonst weiter – solange keine Auswahl (Gewusst / Nicht gewusst) ansteht
    const freiKlick = (quiz.flash || quiz.karteNeinFlash) ? beendeVerzoegerung
      : isKarteEingabe ? deckeKarteAuf
      : isKarteAufgedeckt ? (karteLetzte ? undefined : karteWeiter)
      : quiz.phase === "aufgedeckt" && !karteUrteilOffen && !quiz.flash ? naechsteVokabel : undefined;

    // Lang-Druck: Frage, richtige Antwort, Info, beantwortete Spalten und eigene falsche MC-Antworten einzeln bearbeiten
    const vokListeId = aktVokRaw._listeId ?? quiz.liste.id;
    const bearbeite = (typ, falsch = null) => oeffneVokabelBearbeiten(aktVokRaw, vokListeId, typ, falsch);
    const spaltenName = t => quiz.liste.spalten[t]?.name || t;
    const vorlesenKlick = (text, typ) => ({ "data-vorlesen": typ, style: { cursor: "pointer" },
      onClick: e => { e.stopPropagation(); sprich(text, vokLang(aktVok, typ)); } });
    // Gesamt-Tempo als Regler in der Tafel (lang drücken auf eine Karte); beim Loslassen mit neuem Tempo vorlesen
    const tempoRegler = (text, typ) => () => ({ label: "Tempo (alle Sprachen)", min: 0.6, max: 1.4, step: 0.1, wert: STIMMEN_WAHL.tempo || 1,
      format: v => `${v.toFixed(1).replace(".", ",")}×`,
      aendern: v => aendereStimmen({ ...STIMMEN_WAHL, tempo: v === 1 ? undefined : v }), fertig: () => sprich(text, vokLang(aktVok, typ)) });
    const basisVon = typ => normLang(vokLang(aktVok, typ)).split("-")[0];
    const stimmeKnopf = (text, typ, wo) => {
      const aktiv = aktiveStimmen(basisVon(typ));
      if (aktiv.length < 2) return null;
      const nr = Math.max(0, aktiv.indexOf(gewaehlteStimme(basisVon(typ)) || stimmeFuer(vokLang(aktVok, typ)))) + 1;
      return (
        <button className="karten-knopf stimme" data-stimme-wechsel={wo} data-stimme-nr={`${nr}/${aktiv.length}`} onClick={e => { e.stopPropagation(); wechsleStimme(text, vokLang(aktVok, typ)); }}
          {...tt(`Stimme ${nr} von ${aktiv.length} – antippen: mit der nächsten aktivierten Stimme vorlesen (bleibt dann für diese Sprache eingestellt)`)}>{nr}/{aktiv.length}</button>);
    };
    // Automatisches Vorlesen je Spalte (oben der Hauptschalter): gilt für alle weiteren Karten
    const vorleseSpalten = einstellungen.vorlesen || ["E1"];
    const lautKnopf = typ => {
      const an = vorleseSpalten.includes(typ), haupt = !!einstellungen.autoplay;
      return (
        <button className={`karten-knopf laut${an ? " an" : ""}${haupt ? "" : " gedimmt"}`} data-spalte-vorlesen={typ} data-an={an ? "ja" : "nein"}
          onClick={e => { e.stopPropagation(); speichereEinst({...einstellungen, vorlesen: an ? vorleseSpalten.filter(x => x !== typ) : [...vorleseSpalten, typ]}); }}
          {...tt(`${spaltenName(typ)} automatisch vorlesen: ${an ? "an" : "aus"} – antippen schaltet um (gilt für alle weiteren Karten)${haupt ? "" : ". Das automatische Vorlesen ist oben gerade ausgeschaltet."}`)}>
          <NSym name={an ? "lautsprecher" : "stumm"}/></button>);
    };
    // Rechte Seite der Kopfzeile: (Score) · Vorlesen, die Stimme schwebend darunter (345: erscheint erst mit der Antwort –
    // so verschiebt sie weder die Score-Symbole noch die Höhe der Kopfzeile)
    // 403: Fähnchen – Vokabel markieren (gesammelt in „Sammlungen“ › „🚩 Markiert“), noch einmal antippen hebt es auf
    const markierKnopf = () => { const an = !!quiz.vokabeln[quiz.index]?.markiert;
      return <button className={`karten-knopf markier${an ? " an" : ""}`} data-markieren={an ? "an" : "aus"}
        onClick={e => { e.stopPropagation(); markiereVokabel(); }}
        {...tt(an ? "Markiert – antippen hebt die Markierung auf" : "Markieren – die Vokabel kommt in die Sammlung „🚩 Markiert“ (Auswahl › Sammlungen)")}><NSym name="markieren"/></button>; };
    const kartenKnoepfe = (typ, text, wo, stimme = true, vorne = null) => (
      <span className="karten-knoepfe" onClick={e => e.stopPropagation()}>{vorne}<span className="karten-laut-spalte">{lautKnopf(typ)}{stimme && stimmeKnopf(text, typ, wo)}</span></span>);
    // Antwort-Text: Teile mit „/“, Alternativen („;“) als „auch: …“ (die getippte zuerst)
    const antwortText = (teile, treffer) => (teile || []).map((teil, i) => {
      const alts = alternativen(teil);
      const haupt = alts.length > 1 && treffer ? (alts.find(a => istRichtigeEinzeln(treffer, a, true)) || alts[0]) : (alts[0] || teil);
      const rest = alts.filter(a => a !== haupt);
      return <Fragment key={i}>{i > 0 && " / "}{mitHinweis(umbruch(haupt))}{rest.length > 0 && <span className="auch-hinweis" data-auch> (auch: {rest.join(", ")})</span>}</Fragment>;
    });
    const trefferJetzt = quiz.treffer?.k === `${quiz.index}|${quiz.antwortTypIndex}` ? quiz.treffer.e : null;
    const antwortGanz = (quiz.antwortTeile || []).join(" / ");
    const antwortSichtbar = quiz.phase !== "eingabe" && !quiz.flash;
    const antwortBearbeiten = tt(antwortSichtbar ? "Antippen: Antwort vorlesen – lang drücken: Tempo, richtige Antwort bearbeiten" : "Lang drücken: Tempo, richtige Antwort bearbeiten", [
      { label: "✎ Richtige Antwort bearbeiten", fn: () => bearbeite(aktAntwortTyp) },
      { label: "🚫 Nicht mehr abfragen", fn: nimmVokabelHeraus },
    ], { langText: `${antwortLabel}: richtige Antwort bearbeiten`, regler: tempoRegler(antwortGanz, aktAntwortTyp) });
    const frageBearbeiten = tt("Antippen: Frage vorlesen – lang drücken: Tempo, Frage bearbeiten", [
      { label: "✎ Frage bearbeiten", fn: () => bearbeite(quiz.frageTyp) },
      { label: "🚫 Nicht mehr abfragen", fn: nimmVokabelHeraus },
    ], { langText: `${frageLabel}: Frage bearbeiten`, regler: tempoRegler(frageWert, quiz.frageTyp) });
    const infoAktionen = typen => typen.map(t => ({ label: `✎ ${spaltenName(t)} bearbeiten`, fn: () => bearbeite(t) }));
    const eigeneFalsche = aktVokRaw[aktAntwortTyp]?.falsch || [];

    // 713: Hilfe in zwei Stufen – erst ein Hinweis der Katze (bei der Auswahl fallen zwei falsche weg), beim zweiten Mal die Lösung
    const hilfeKey = `${quiz.index}|${quiz.antwortTypIndex}`, hilfe = quiz.hilfeStufe === hilfeKey ? 1 : 0, zielWort = ersterTeil(ohneHinweis(quiz.antwortTeile?.[0] || ""));
    const hinweis = aktSpaltModus === "hoeren" ? "Noch einmal! Zwei fallen weg." : istMC(aktSpaltModus) && aktSpaltModus !== "artikel" ? "Zwei davon fallen weg." : aktSpaltModus === "artikel" || aktSpaltModus === "akzent" ? "" : aktSpaltModus === "lueckensatz" || aktSpaltModus === "satzbauen" ? beginnt(satzFuer(aktVokRaw, `${quiz.index}|${quiz.antwortTypIndex}`, eigSatz, aktSpaltModus)?.[aktSpaltModus === "satzbauen" ? "satz" : "form"] || "") : hinweisWort(zielWort, []);
    const zugFliegt = aktSpaltModus === "satzbauen" && quiz.zugFlug === hilfeKey && quiz.phase === "aufgedeckt";   // Satz stimmt: der Zug fliegt noch
    const nr = (quiz.index * 7 + quiz.antwortTypIndex) % 15, spFalsch = quiz.spaltenErgebnisse?.[quiz.antwortTypIndex] === "falsch";
    const weiterDa = !quiz.flash && quiz.phase === "aufgedeckt" && !isKarteAufgedeckt && !karteUrteilOffen;
    const sagt = quiz.flash || quiz.phase === "aufgedeckt" ? (quiz.karteNeinFlash ? { t: "Üben wir noch einmal!", k: "" } : karteUrteilOffen || (isKarteAufgedeckt && karteLetzte) ? { t: "Hast du es gewusst?", k: "" } : quiz.feedback ? { t: quiz.feedback, k: `quiz-feedback ${quiz.falschFlash || spFalsch || quiz.feedback.startsWith("Nicht") ? "nein" : "ok"}` } : quiz.flash || richtigAufgedeckt ? { t: LOB[nr % LOB.length], k: "kurz" } : spFalsch ? { t: TROST[nr % TROST.length], k: "kurz" } : { t: isKarteAufgedeckt ? "Und weiter?" : "Merk es dir!", k: "kurz" })
      : quiz.feedback ? { t: quiz.feedback === "Nicht richtig." ? "Nicht richtig. Versuch es noch einmal!" : quiz.feedback, k: `quiz-feedback ${quiz.falschFlash || quiz.feedback.startsWith("Nicht") ? "nein" : "ok"}` } : isWeitere ? { t: "Und die andere Form?", k: "" } : hilfe ? { t: hinweis, k: "" } : { t: aktSpaltModus === "lueckensatz" && /\s/.test((satzFuer(aktVokRaw, `${quiz.index}|${quiz.antwortTypIndex}`, eigSatz, aktSpaltModus)?.form || "").trim()) ? "Setz die fehlenden Wörter ein!" : SAGT[aktSpaltModus] || "", k: "" };
    let antwortBoxKlasse = "quiz-antwort-box";
    if (quiz.flash) antwortBoxKlasse += " richtig";
    if (quiz.gelerntBlitz && quiz.gelerntBlitz === blitzKey(quiz)) antwortBoxKlasse += " gelernt-blitz";
    else if (richtigAufgedeckt) antwortBoxKlasse += " richtig";
    else if (quiz.karteNeinFlash) antwortBoxKlasse += " falsch";
    else if (quiz.falschFlash) antwortBoxKlasse += " falsch";
    else if (quiz.phase === "aufgedeckt") antwortBoxKlasse += " aufgedeckt";
    else if (isWeitere) antwortBoxKlasse += " weitere";

    return (
      <>
        <style>{CSS}</style>{farbModusUI}{farbRadUI}{renderVokabelEditor()}
        <SpielHimmel/>
        <div className="app spiel" data-spiel={aktSpaltModus} data-spiel-phase={quiz.flash ? "flash" : quiz.phase} data-tastatur-da={tastAn ? "" : undefined}>
          <div className="topbar">
            {quiz.wiederholungDurchgang ? (
              <button {...tt("Wiederholung abbrechen und zur Auswertung")} className="topbar-back" onClick={brecheWiederholungAb}>Beenden</button>
            ) : (
              <button {...tt("Quiz pausieren – Beantwortetes ist gespeichert und wird ausgewertet, beim nächsten Start geht es weiter")} className="topbar-back" data-quiz-pause onClick={() => { brecheQuizAb(); }}><NSym name="pausieren"/>Pausieren</button>
            )}
            {karteMitInfo && (
              <button data-karte-info-schalter={karteInfoAn ? "an" : "aus"} className={`rundknopf${karteInfoAn ? " an" : ""}`}
                
                onClick={() => speichereEinst({...einstellungen, karteInfo: !karteInfoAn})}
                {...tt(karteInfoAn ? "Info-Kasten ausblenden (gilt dauerhaft)" : "Info-Kasten einblenden (gilt dauerhaft)")}><NSym name="info"/></button>
            )}
            {karteMitSyn && (
              <button data-karte-syn-schalter={karteSynAn ? "an" : "aus"} className={`rundknopf${karteSynAn ? " an" : ""}`}
                style={{fontWeight:800, fontSize:"1.2rem"}}
                onClick={() => speichereEinst({...einstellungen, karteSyn: !karteSynAn})}
                {...tt(karteSynAn ? "Synonyme ausblenden (gilt dauerhaft)" : "Synonyme einblenden (gilt dauerhaft)")}>≈</button>
            )}
            {(() => {
              const an = !!einstellungen.autoplay;
              const vorlesen = einstellungen.vorlesen || ["E1"];
              const spalten = [...new Set([quiz.frageTyp, ...quiz.antwortTypen])].filter(Boolean);
              const keineDabei = an && !spalten.some(t => vorlesen.includes(t));
              return (
                <button data-autoplay-schalter={an ? "an" : "aus"} className={`rundknopf${an ? " an" : ""}`}
                  
                  onClick={() => { if (an) window.speechSynthesis?.cancel(); speichereEinst({...einstellungen, autoplay: !an}); }}
                  {...tt(an ? (keineDabei ? "Automatisches Vorlesen ist an, aber keine Spalte dieser Abfrage ist zum Vorlesen gewählt – lang drücken" : "Automatisches Vorlesen ausschalten")
                      : "Vokabeln automatisch vorlesen: Frage beim Erscheinen, Antwort beim Aufdecken", [
                    ...spalten.map(t => ({ label: `${vorlesen.includes(t) ? "✓ " : "○ "}${quiz.liste.spalten[t]?.name || t} vorlesen`,
                      fn: () => speichereEinst({...einstellungen, vorlesen: vorlesen.includes(t) ? vorlesen.filter(x => x !== t) : [...vorlesen, t]}) })),
                  ], { langText: "Lang drücken: wählen, welche Spalten automatisch vorgelesen werden" })}>
                  <NSym name={an ? "lautsprecher" : "stumm"}/>
                </button>
              );
            })()}
            {markierKnopf()}
            <span className="topbar-title">
              {quiz.wiederholungDurchgang ? <span className="wiederholung-marke" {...tt("Diese Vokabeln werden wiederholt, weil sie noch nicht sicher sitzen")}><NSym name="faellig"/> Wiederholung </span> : null}
              {quiz.spielZaehler != null ? <span data-spiel-zaehler>{quiz.abfrageZiel?.modus === "blitz" ? "⚡" : "🔥"} {quiz.spielZaehler}</span>
                : <span data-kopf-zaehler style={{whiteSpace:"nowrap"}}>{quiz.index + 1} / {quiz.vokabeln.length}</span>}   {/* 381: „15 / 15“ nie umbrechen */}
              {quiz.spielZaehler == null && renderKopfFortschritt(quiz)}
            </span>
            {quiz.ausPlan && !quiz.wiederholungDurchgang && (   /* 571: Runde aus der Tagesansicht beenden – der Tag bleibt offen */
              <button className="rundknopf" data-quiz-beenden onClick={() => verlasseRunde()}   /* Nebula: rund, nur Symbol – passt neben ⓘ, Lautsprecher und Zähler */
                {...tt("Quiz beenden – Beantwortetes zählt, zurück zur Tagesansicht; der Tag bleibt offen, „Weiter ▶“ startet später eine neue Runde mit den offenen Wörtern")}><NSym name="abbrechen"/></button>)}
            {/* 465 (Nutzer): kein „Score: +3“ mehr oben – den Stand zeigen Punkte und Rauten auf der Karte */}
          </div>
          {quiz.spielZaehler == null && renderPaketLeiste(quiz)}
          {quiz.abfrageZiel?.modus === "blitz" && quiz.abfrageZiel.ende && (
            <div className="zuo-zeit" data-blitz-zeit style={{margin:"8px 16px 0"}}>
              <div key={quiz.abfrageZiel.ende} className="zuo-zeit-balken" style={{animationDuration:`${Math.max(0, quiz.abfrageZiel.ende - Date.now())}ms`}}/>
            </div>
          )}
          <div className="sektion"
            onClick={freiKlick} data-frei-klick={freiKlick ? "" : undefined}
            style={freiKlick ? {cursor:"pointer", minHeight:"70vh"} : undefined}>

            {/* Haupt-Layout: linke Spalte (Frage + Antwort) | rechte Spalte (Info) */}
            {(() => {
              // Info-Seiten berechnen
              const alleInfoSeiten = infoSpalten.flatMap(typ => {
                const text = aktVokRaw[typ]?.wert || "";
                const name = quiz.liste.spalten[typ]?.name || typ;
                const pages = splitInSeiten(text);
                return pages.map((page, i) => ({
                  name, typ,
                  text: (i > 0 ? "…" : "") + page + (i < pages.length - 1 ? "…" : ""),
                  page: i, total: pages.length,
                }));
              });
              const aktInfoSeite = alleInfoSeiten.length > 0
                ? alleInfoSeiten[(quiz.infoSeite || 0) % alleInfoSeiten.length]
                : null;
              const infoSeitenAnzahl = alleInfoSeiten.length;

              return (<>
                {artKopf && <div className="abfrage-art-kopf" data-abfrage-art={aktSpaltModus}><div className="abfrage-art-titel">{artKopf[0]}</div><div className="abfrage-art-erkl">{artKopf[1]}</div></div>}
                <div className="frage-reihe">
                  {/* Linke Spalte */}
                  <div className={`frage-spalte${aktSpaltModus === "karte" ? ` glaskarte${isKarteEingabe ? "" : " offen"}` : ""}`} key={aktSpaltModus === "karte" ? `${quiz.index}|${isKarteEingabe}` : "s"}>
                    {!satzKopf && <div className="quiz-frage-box" style={{marginBottom:0, cursor:"pointer", position:"relative"}} data-karte-frage data-vorlesen={quiz.frageTyp} {...frageBearbeiten}
                      onClick={e => { e.stopPropagation(); if (isKarteEingabe) deckeKarteAuf(); else sprich(frageWert, vokLang(aktVok, quiz.frageTyp)); }}>
                      <div className="karten-kopf"><div className="quiz-label">{frageLabel}</div>{kartenKnoepfe(quiz.frageTyp, frageWert, "frage", !(aktSpaltModus === "hoeren" && quiz.phase === "eingabe" && !quiz.flash))}</div>
                      <div style={{display:"flex", alignItems:"baseline", gap:8, justifyContent:"center"}}>
                        <div className="quiz-frage-text" style={{textAlign:"center"}}>
                          {aktSpaltModus === "hoeren" && quiz.phase === "eingabe" && !quiz.flash
                            ? <span className="hoer-symbol" data-hoer-verdeckt><NSym name="lautsprecher"/></span> : mitHinweis(umbruch(frageGezeigt))}
                        </div>
                      </div>{aktSpaltModus !== "karte" && <Welle/>}
                    </div>}

                    {quiz.vorigeAntworten.map((v, i) => (
                      <div key={i} className={`quiz-vorig${v.richtig == null ? " offen" : v.richtig ? "" : " nicht"}`} data-vorig={v.richtig == null ? "offen" : v.richtig ? "richtig" : "falsch"}
                        {...vorlesenKlick(v.wert, v.typ)}
                        {...tt(`${v.label}: antippen liest vor – lang drücken zum Bearbeiten`, [{ label: "✎ Antwort bearbeiten", fn: () => bearbeite(v.typ) }], { langText: `${v.label}: Antwort bearbeiten` })}>
                        <div className="karten-kopf"><div className="quiz-vorig-label">{v.richtig == null ? "" : v.richtig ? "✓ " : "✗ "}{v.label}</div>{kartenKnoepfe(v.typ, v.wert, "vorig")}</div>
                        <div style={{textAlign:"center", fontSize:"1rem"}}>
                          <strong>{antwortText(antwortTeileVon(v.wert, v.typ))}</strong>
                        </div>
                      </div>
                    ))}

                    <div className={antwortBoxKlasse} style={{marginBottom:0, position:"relative", ...(antwortSichtbar ? { cursor:"pointer" } : {})}} data-karte-antwort data-karte-verdeckt={isKarteEingabe ? "" : undefined} {...antwortBearbeiten}
                      {...(antwortSichtbar ? { onClick: e => { e.stopPropagation(); sprich(antwortGanz, vokLang(aktVok, aktAntwortTyp)); } } : {})}>
                      
                      <div className="karten-kopf">
                        {satzKopf ? <div className="satz-frage" data-satz-frage data-vorlesen={quiz.frageTyp} {...frageBearbeiten} onClick={e => { e.stopPropagation(); sprich(frageWert, vokLang(aktVok, quiz.frageTyp)); }}>
                          <small>{antwortStatus(antwortBoxKlasse)}{frageLabel}</small><span className="satz-frage-wort">{mitHinweis(umbruch(frageGezeigt))}</span></div> :
                        <span className="quiz-label" style={{display:"inline-flex", alignItems:"center"}}>{antwortStatus(antwortBoxKlasse)}{antwortLabel}{isWeitere && <span style={{color:"var(--info)", marginLeft:8}}>— weitere Antwort</span>}</span>}
                        {kartenKnoepfe(aktAntwortTyp, antwortGanz, "antwort", antwortSichtbar, <ScoreSymbolePuls score={akz ? aktVok?.akzentFortschritt?.score : aktVok?.fortschritt?.score} id={`${aktVok?.id}${akz ? "|a" : ""}`}/>)}   {/* 252 */}
                      </div>
                      {/* Karte-Modus: Platzhalter in Höhe der Antwort (ohne Text), damit beim Aufdecken nichts springt */}
                      {isKarteEingabe && <div className="karte-aufdecken" aria-hidden="true" style={{visibility:"hidden"}}>&nbsp;</div>}
                      {/* MC */}
                      {aktSpaltModus === "artikel" && !quiz.flash && quiz.phase === "eingabe" && (() => {
                        const info = artikelInfo(aktVokRaw?.[aktAntwortTyp]?.wert, vokSprache(aktVokRaw));
                        return info ? <div className="artikel-wort" data-artikel-wort>{info.rest}</div> : null;
                      })()}
                      {istMC(aktSpaltModus) && !quiz.flash && quiz.phase === "eingabe" && (
                        <div className={`mc-raster${aktSpaltModus === "artikel" ? " tore" : (quiz.mcButtons || []).some(b => wahlText(b.text).length > 15) ? " lang" : ""}`} data-mc-raster>
                          {(quiz.mcButtons || []).map((btn, idx) => (
                            <button {...tt("Diese Antwort wählen – nur ein Treffer ohne Fehlklick zählt als gewusst",
                                btn.korrekt ? [{ label: "✎ Richtige Antwort bearbeiten", fn: () => bearbeite(aktAntwortTyp) }]
                                  : eigeneFalsche.includes(btn.text) ? [{ label: "✎ Falsche Antwort bearbeiten", fn: () => bearbeite(aktAntwortTyp, btn.text) }] : [],
                                { langText: btn.korrekt || eigeneFalsche.includes(btn.text) ? "Lang drücken: diese Antwort bearbeiten"
                                  : "Diese falsche Antwort stammt aus einer anderen Vokabel – bearbeiten in deren Liste" })} key={idx} data-mc-knopf className={`wahl-knopf ${btn.status}${hilfe > 0 && !btn.korrekt && idx !== (quiz.mcButtons || []).findIndex(b => !b.korrekt) ? " weg" : ""}`}
                              onClick={e => { e.stopPropagation(); quiz.phase === "eingabe" && klickeButton(idx); }}
                            >{umbruch(wahlText(btn.text))}</button>
                          ))}
                        </div>
                      )}
                      {/* Tippen */}
                      {aktSpaltModus === "tippen" && !quiz.flash && quiz.phase === "eingabe" && (
                        <><input {...ttFeld("Antwort eintippen und mit Enter oder „Prüfen“ bestätigen")} {...tf} ref={eingabeRef} className="inp"
                          value={quiz.eingabe}
                          onChange={e => setQuiz(prev => ({...prev, eingabe: e.target.value}))}
                          onKeyDown={e => e.key === "Enter" && pruefeAntwort()}
                          onClick={e => e.stopPropagation()}
                          placeholder="Antwort eingeben…"
                          style={{marginTop:4}}
                        />{tastatur}</>
                      )}
                      {SATZ_ARTEN.includes(aktSpaltModus) && !quiz.flash && (quiz.phase === "eingabe" || zugFliegt) && (() => {
                        const key = `${quiz.index}|${quiz.antwortTypIndex}|${quiz.aktuelleFehlversuche || 0}`;
                        const satz = satzFuer(aktVokRaw, `${quiz.index}|${quiz.antwortTypIndex}`, eigSatz, aktSpaltModus);
                        if (!satz) return null;
                        const antworte = richtig => { setQuiz(prev => ({ ...prev, puzzleKey: key, puzzleWahl: [], lueckeText: "" })); pruefeAntwort(richtig ? quiz.antwortTeile[0] : "\u0000", { ganz: true }); };   // Satz richtig = ganze Lösung (auch bei „a/b/c“)
                        const wahl = quiz.puzzleKey === key ? (quiz.puzzleWahl || []) : [];
                        if (aktSpaltModus === "satzfinden") {
                          // 260: alle Teile der Lösung antippen (Reihenfolge egal); ein Wort, das nicht dazugehört = falsch
                          const sw = satzFindenWoerter(satz, quiz.antwortTeile[0]);
                          const zielAnz = sw.filter(w => w.ziel).length;
                          const tippe = g => {   // 696: g = Gruppe gemeinsam unterstrichener Wörter
                            const gut = g.filter(i => sw[i].ziel || sw[i].passt); if (!gut.length) { antworte(false); return; }
                            const neu = [...new Set([...wahl, ...gut])]; if (neu.length === wahl.length) return;
                            if (neu.length >= zielAnz) antworte(true);
                            else setQuiz(prev => ({ ...prev, puzzleKey: key, puzzleWahl: neu }));
                          };
                          return <Funkspruch woerter={sw} gesucht={ohneHinweis(umbruch(frageWert) || "")} loesung={satz.form || quiz.antwortTeile[0]} gewaehlt={wahl} schluessel={key} falsch={(quiz.aktuelleFehlversuche || 0) > 0} onWahl={tippe} onHilfe={() => antworte(false)} tt={tt}/>;
                        }
                        if (aktSpaltModus === "lueckensatz") {
                          const txt = quiz.puzzleKey === key ? (quiz.lueckeText || "") : "";
                          // 697: Satzzeichen am Ende stören nicht; die Grundform („shoulder“ statt „shoulders“) ist beim ersten Mal noch kein Fehler, sondern gibt einen Hinweis
                          const andereForm = quiz.andereForm === key;
                          const pruefe = () => { const t = txt.trim().replace(/[.!?,;:]+$/, "").trim(); if (!t) return; const gut = !!istRichtigeAntwort(t, satz.form, quizRegeln().akzenteTolerant);
                            if (!gut && !andereForm && ueberschneidet(t, aktVokRaw[aktAntwortTyp]?.wert || "")) { setQuiz(prev => ({ ...prev, andereForm: key })); return; }
                            antworte(gut); };
                          // 713: fehlen mehrere Wörter, werden sie aus Kacheln eingesetzt statt getippt
                          const mehrere = satz.form.trim().split(/\s+/).length > 1, zk = zufallMitSeed(key + satz.satz), K = mehrere ? wortKacheln(satz.form, quiz.vokabeln.flatMap(v => v.id === aktVokRaw.id ? [] : (v[aktAntwortTyp]?.wert || "").split(/[\s/;,]+/)).slice(0, 60), vokSprache(aktVokRaw), zk) : null;
                          const setze = k => { if (wahl.includes(k)) return; const neu = [...wahl, k]; if (neu.length < K.woerter.length) { setQuiz(prev => ({ ...prev, puzzleKey: key, puzzleWahl: neu })); return; } antworte(neu.map(x => K.kacheln[x].toLowerCase()).join(" ") === K.woerter.join(" ").toLowerCase()); };
                          return (
                            <div data-lueckensatz={mehrere ? "kacheln" : "tippen"} onClick={e => e.stopPropagation()}>
                              <div className="spiel-satz">
                              <div className="satz-text" data-lueckensatz-text>{satz.woerter.map((w, i) => <span key={i}>{w.ziel ? <>{w.text.split(w.kern)[0]}{mehrere ? K.woerter.map((_, j) => <span key={j} className={`satz-luecke${wahl[j] != null ? " voll" : ""}`}>{wahl[j] != null ? K.kacheln[wahl[j]] : ""}</span>) : <span className={`satz-luecke${txt ? " voll" : ""}`}>{txt || "_".repeat(Math.max(4, w.kern?.length || 0))}</span>}{w.text.split(w.kern).slice(1).join(w.kern)}</> : w.text}{" "}</span>)}</div>
                              {(einstellungen.satzUebLuecke ?? true) && <div className="satz-ueb">{satzDeutsch(satz.ueb)}</div>}
                              <Welle/></div>
                              {mehrere ? <><div className="puzzle-kacheln">{K.kacheln.map((w, i) => <button key={i} className="puzzle-kachel satz-kachel" data-luecken-kachel={i} disabled={wahl.includes(i)} {...fingerTipp(() => setze(i))} aria-label={`${w} einsetzen`}>{w}</button>)}</div>
                                {wahl.length > 0 && <button className="btn btn-ghost btn-sm" onClick={() => setQuiz(prev => ({ ...prev, puzzleKey: key, puzzleWahl: wahl.slice(0, -1) }))} {...tt("Letztes Wort zurücknehmen")}>⌫ zurück</button>}</> : <>
                              <input {...tf} ref={eingabeRef} className="inp" data-lueckensatz-eingabe value={txt} autoCapitalize="none" autoCorrect="off" spellCheck={false}
                                placeholder="fehlendes Wort eintippen…" onChange={e => setQuiz(prev => ({ ...prev, puzzleKey: key, lueckeText: e.target.value }))}
                                onKeyDown={e => { if (e.key === "Enter") pruefe(); }} {...ttFeld("Das fehlende Wort in der passenden Form eintippen, Enter prüft")}/>
                              {andereForm && <div className="satz-form-hinweis" data-andere-form>Fast! Im Satz steht das Wort in einer anderen Form.</div>}
                              {tastatur}
                              {!tastatur && <button className="btn btn-primary btn-sm" data-lueckensatz-pruefen style={{marginTop:6}} onClick={pruefe} {...tt("Prüfen")}>Prüfen</button>}   {/* 697: die eigene Tastatur hat schon eine Prüfen-Taste */}</>}
                            </div>
                          );
                        }
                        // Satz bauen: Wörter gemischt, der Reihe nach antippen
                        const kacheln = satz.woerter.flatMap(w => w.text.split(" ")).map((text, i) => ({ text, i }));   // auch mehrteilige Lösungen Wort für Wort
                        const z = zufallMitSeed(hilfeKey + satz.satz);
                        for (let i = kacheln.length - 1; i > 0; i--) { const j = Math.floor(z() * (i + 1)); [kacheln[i], kacheln[j]] = [kacheln[j], kacheln[i]]; }
                        // 713: der Satz wird als Frachtzug beladen; die Antwort zählt sofort, der Zug fliegt danach zu Ende
                        const f = fettIm(satz.ueb || "", frageWert);
                        return <Frachtzug key={hilfeKey} frage={hilfeKey} deutsch={satz.ueb ? f.teile.map(x => x.fett ? x.t.split(" ").map(w => `*${w}*`).join(" ") : x.t).join("") : ohneHinweis(frageGezeigt)} vokabel={satz.ueb && !f.da ? ohneHinweis(frageGezeigt) : ""} soll={satz.woerter.map(w => w.text).join(" ").split(" ")} kisten={kacheln.map(k => k.text)}
                          hinweis={!!hilfe} onAntwort={ok => { if (ok) setQuiz(prev => ({ ...prev, zugFlug: hilfeKey })); antworte(ok); }}
                          fuss={darf => zugFliegt ? darf && <button className="btn btn-primary app-ende" onClick={() => naechsteVokabel()} {...tt("Nächste Vokabel")}>Weiter</button>
                            : <button className="app-hilfe" data-hilfe={hilfe} onClick={() => { if (hilfe || !hinweis) zeigeLosung(); else setQuiz(prev => ({ ...prev, hilfeStufe: hilfeKey })); }} aria-label={hilfe ? "Lösung anzeigen" : "Hilfe"} {...tt(hilfe ? "Lösung anzeigen – zählt als nicht gewusst" : "Hilfe: erst ein Hinweis, beim zweiten Mal die Lösung")}>?</button>}/>;
                      })()}
                      {SATZ_ARTEN.includes(aktSpaltModus) && quiz.phase !== "eingabe" && !quiz.flash && !zugFliegt && (() => {
                        const satz = satzFuer(aktVokRaw, `${quiz.index}|${quiz.antwortTypIndex}`, eigSatz, aktSpaltModus);
                        return satz && !eigSatz ? <div className="satz-text" data-satz-loesung style={{marginTop:8}}>{satz.woerter.map((w, i) => <span key={i}>{w.ziel ? <>{w.text.split(w.kern)[0]}<b>{w.kern}</b>{w.text.split(w.kern).slice(1).join(w.kern)}</> : w.text}{" "}</span>)}<div className="satz-ueb">{satz.ueb}</div></div> : null;
                      })()}
                      {(aktSpaltModus === "puzzle" || aktSpaltModus === "luecke") && !quiz.flash && (quiz.phase === "eingabe" || isWeitere) && (() => {
                        const ziel = ersterTeil(ohneHinweis(isWeitere ? quiz.antwortTeile[quiz.weitereIndices[quiz.weiterePos]] : quiz.antwortTeile[0])) || "";
                        const key = `${quiz.index}|${quiz.antwortTypIndex}|${quiz.weiterePos || 0}|${quiz.aktuelleFehlversuche || 0}`;
                        const wahl = quiz.puzzleKey === key ? (quiz.puzzleWahl || []) : [];
                        // 712: ein falsches Wort bleibt noch kurz rot stehen (bis der nächste Buchstabe kommt), damit man sieht, was gewertet wurde
                        const letzter = quiz.falschFlash ? [...((quiz.versuche?.[quiz.antwortTypIndex] || []).at(-1) || "")] : null, falschWort = letzter?.length === [...ziel].length && !(quiz.puzzleKey === key && (wahl.length || quiz.lueckeText)) ? letzter : null;
                        const falschZeile = () => jeWort(falschWort, (c, i) => <span key={i} className={`puzzle-feld daneben${c === " " ? " luecke-leer" : ""}`} data-daneben>{c}</span>);
                        if (aktSpaltModus === "puzzle") {
                          const kacheln = puzzleKacheln(ziel, key + ziel);
                          const n = kacheln.length;
                          const gelegt = wahl.map(k => kacheln[k].z);
                          let p = 0;
                          const anzeige = [...ziel].map(c => FESTES_ZEICHEN.test(c) ? c : (gelegt[p++] ?? "_"));
                          const tippe = k => {
                            if (wahl.includes(k)) return;
                            const neu = [...wahl, k];
                            if (neu.length < n) { setQuiz(prev => ({ ...prev, puzzleKey: key, puzzleWahl: neu })); return; }
                            let q = 0; const wort = [...ziel].map(c => FESTES_ZEICHEN.test(c) ? c : kacheln[neu[q++]].z).join("");
                            setQuiz(prev => ({ ...prev, puzzleKey: key, puzzleWahl: [] }));
                            pruefeAntwort(wort);
                          };
                          return (
                            <div data-puzzle onClick={e => e.stopPropagation()} style={{marginTop:6}}>
                              <div className="puzzle-zeile" data-puzzle-wort>{falschWort ? falschZeile() : jeWort(anzeige, (c, i) => { const jetzt = c === "_" && i === anzeige.indexOf("_");   // 508: nächstes freies Feld hervorgehoben
                                return <span key={i} className={`puzzle-feld${c === "_" ? " frei" : ""}${c === " " ? " luecke-leer" : ""}${jetzt ? " jetzt" : ""}`} data-puzzle-jetzt={jetzt ? "" : undefined}>{c === "_" ? "" : c}</span>; })}</div>
                              {einstellungen.puzzleTastatur ? (() => {   // 505: Puzzle als Tastatur – die Buchstaben des Worts eingefärbt
                                const frei = new Map();
                                kacheln.forEach(k => frei.set(k.z.toLowerCase(), []));
                                kacheln.forEach((k, i) => { if (!wahl.includes(i)) frei.get(k.z.toLowerCase()).push({ z: k.z, i }); });
                                return <Tastatur puzzle={{ frei, waehle: tippe, kannZurueck: wahl.length > 0, zurueck: () => setQuiz(prev => ({ ...prev, puzzleKey: key, puzzleWahl: wahl.slice(0, -1) })) }} />;
                              })() : (
                              <div className="puzzle-kacheln">
                                {kacheln.map((k, i) => (
                                  <button key={i} className="puzzle-kachel" data-puzzle-kachel={i} disabled={wahl.includes(i)} {...fingerTipp(() => tippe(i))} aria-label={`${k.z} einsetzen`}>{k.z}</button>
                                ))}
                              </div>)}
                              {wahl.length > 0 && !einstellungen.puzzleTastatur && <button className="btn btn-ghost btn-sm" data-puzzle-zurueck style={{marginTop:6}}
                                onClick={() => setQuiz(prev => ({ ...prev, puzzleKey: key, puzzleWahl: wahl.slice(0, -1) }))} {...tt("Letzten Buchstaben zurücknehmen")}>⌫ zurück</button>}
                            </div>
                          );
                        }
                        // Lücken
                        const vokJetzt = quiz.vokabeln[quiz.index];
                        const pos = lueckenPositionen(ziel, vokJetzt?.fortschritt?.score ?? 0, einstellungen.modus !== "einfach", key + ziel);
                        const eingabe = quiz.puzzleKey === key ? (quiz.lueckeText || "") : "";
                        const buchst = [...eingabe.replace(/\s/g, "")];
                        const zusammen = () => { let q = 0; return [...ziel].map((c, i) => pos.includes(i) ? (buchst[q++] || "") : c).join(""); };
                        const pruefe = text => { const b = [...text.replace(/\s/g, "")]; let q = 0; const wort = [...ziel].map((c, i) => pos.includes(i) ? (b[q++] || "") : c).join("");
                          setQuiz(prev => ({ ...prev, puzzleKey: key, lueckeText: "" })); pruefeAntwort(wort); };
                        let q = 0;
                        return (
                          <div data-luecke onClick={e => e.stopPropagation()} style={{marginTop:6}}>
                            <div className="puzzle-zeile" data-luecke-wort>{falschWort ? falschZeile() : jeWort([...ziel], (c, i) => {
                              if (!pos.includes(i)) return <span key={i} className={`puzzle-feld fest${c === " " ? " luecke-leer" : ""}`}>{c}</span>;
                              const jetzt = q === buchst.length, b = buchst[q++];   // 508: Lücke, in die als Nächstes getippt wird, hervorgehoben
                              return <span key={i} className={`puzzle-feld${b ? "" : " frei"}${jetzt ? " jetzt" : ""}`} data-luecke-feld data-luecke-jetzt={jetzt ? "" : undefined}>{b || ""}</span>;
                            })}</div>
                            <input {...tf} ref={eingabeRef} className="inp" data-luecke-eingabe value={eingabe} autoCapitalize="none" autoCorrect="off" spellCheck={false}
                              placeholder={pos.length === 1 ? "1 fehlenden Buchstaben eintippen…" : `${pos.length} fehlende Buchstaben eintippen…`}
                              onChange={e => { const t = e.target.value; if ([...t.replace(/\s/g, "")].length >= pos.length) pruefe(t); else setQuiz(prev => ({ ...prev, puzzleKey: key, lueckeText: t })); }}
                              onKeyDown={e => { if (e.key === "Enter") pruefe(zusammen() ? eingabe : eingabe); }}
                              {...ttFeld("Die fehlenden Buchstaben der Reihe nach eintippen – ist die letzte Lücke gefüllt, wird geprüft")}/>
                            {tastatur}
                          </div>
                        );
                      })()}
                      {aktSpaltModus === "tippen" && !quiz.flash && isWeitere && (
                        <><input {...ttFeld("Weitere richtige Antwort eintippen (z. B. bei was/were)")} {...tf} ref={eingabeRef} className="inp"
                          value={quiz.eingabe}
                          onChange={e => setQuiz(prev => ({...prev, eingabe: e.target.value}))}
                          onKeyDown={e => e.key === "Enter" && pruefeAntwort()}
                          onClick={e => e.stopPropagation()}
                          placeholder="Weitere Antwort eingeben…"
                          style={{marginTop:4}}
                        />{tastatur}</>
                      )}
                      {/* Akzente: Buchstaben-Kacheln (Umbruch nur zwischen Wörtern), Varianten darunter */}
                      {akz && !quiz.flash && (quiz.phase === "eingabe" || akz.geprueft || akzLoesung) && (() => {
                        // Wörter = Kachel-Indizes zwischen Leerzeichen; Kachelbreite so, dass ≥ 12 Zeichen nebeneinander passen
                        const woerter = [[]];
                        akz.kacheln.forEach((k, i) => { if (k.basis === " ") woerter.push([]); else woerter[woerter.length - 1].push(i); });
                        // „Lösung anzeigen“: Kacheln bleiben stehen und zeigen die richtigen Buchstaben
                        const zeichen = i => akzLoesung ? akz.kacheln[i].richtig : akz.wahl[i];
                        const sichtbar = w => w.filter(i => zeichen(i) !== "").length;
                        const n = Math.max(7, ...woerter.map(sichtbar));
                        const regeln = quizRegeln();
                        const hervorheben = regeln.akzentHervorheben;
                        const mitAkzent = akz.kacheln.map((k, i) => i).filter(i => kachelMitAkzent(akz.kacheln[i]));
                        const gefunden = mitAkzent.filter(i => akz.wahl[i] === akz.kacheln[i].richtig).length;
                        return (
                        <div className="akzent-rahmen" onClick={e => e.stopPropagation()}>
                          {regeln.akzentZaehler && quiz.phase === "eingabe" && (
                            <div className="akzent-zaehler" {...tt("Richtig gesetzte Akzente / Akzente im Wort")}>
                              Akzente {gefunden} / {mitAkzent.length}
                            </div>
                          )}
                          <div className="akzent-wort" style={{"--n": n}}>
                            {woerter.filter(w => w.length > 0).map((w, wi) => (
                              <span key={wi} className="akzent-wortgruppe">
                                {w.map(i => {
                                  const k = akz.kacheln[i];
                                  const z = zeichen(i);
                                  if (z === "") return null;   // von einer Ligatur (œ, æ, ß) belegt
                                  const status = akz.blink === i ? " blink"
                                    : akz.wahl[i] === k.richtig && kachelMitAkzent(k) ? " ok"
                                    : akzLoesung ? (kachelMitAkzent(k) ? " loesung" : "")
                                    : akz.geprueft ? (z === k.richtig ? (richtigAufgedeckt ? " ok" : "") : " falsch")
                                    : akz.pruefFehler && kachelMitAkzent(k) ? " falsch"
                                    : hervorheben && kachelMitAkzent(k) ? " markiert" : "";
                                  return (
                                    <button key={i} className={`akzent-kachel${akz.aktiv === i ? " aktiv" : ""}${status}`}
                                      onClick={() => waehleAkzentKachel(i)}
                                      {...tt("Buchstaben antippen und darunter den passenden Akzent wählen – ohne Akzent leuchtet er kurz rot")}>{z}</button>
                                  );
                                })}
                              </span>
                            ))}
                          </div>
                          {akz.aktiv != null && quiz.phase === "eingabe" && (
                            <div className="akzent-leiste">
                              {akzentVarianten(akz.kacheln, akz.aktiv, akzLang).map(v => (
                                <button key={v} className="akzent-variante"
                                  onClick={() => setzeAkzentVariante(v)} {...tt(`„${v}“ einsetzen`)}>{v}</button>
                              ))}
                            </div>
                          )}
                          {akzLoesung && (
                            <div style={{display:"flex", justifyContent:"center", marginTop:6}}>
                              <button {...tt("Antwort vorlesen")} className="btn-icon" style={{fontSize:"1rem", padding:"2px 4px"}}
                                onClick={() => sprich(antwortGanz, akzLang)}><NSym name="lautsprecher"/></button>
                            </div>
                          )}
                        </div>
                        );
                      })()}
                      {/* Lösung: Flash (richtig) */}
                      {quiz.flash && (
                        <div className="quiz-frage-text" style={{textAlign:"center", color:"var(--richtig-dunkel)", minHeight:"44px", display:"flex", alignItems:"center", justifyContent:"center"}}>
                          {antwortText(quiz.antwortTeile, trefferJetzt)}{" ✓"}
                        </div>
                      )}
                      {/* Lösung: Aufgedeckt */}
                      {!quiz.flash && quiz.phase === "aufgedeckt" && !akzLoesung && !zugFliegt && (
                        istMC(aktSpaltModus)
                          ? <div style={{display:"flex", alignItems:"center", justifyContent:"center", gap:8, marginTop:8, minHeight:60}}>
                              <div className="quiz-frage-text" {...vorlesenKlick(antwortGanz, aktAntwortTyp)} style={{textAlign:"center", cursor:"pointer"}}>{antwortText(quiz.antwortTeile, trefferJetzt)}</div>
                            </div>
                          : <div className="quiz-frage-text" style={{textAlign:"center", display:"flex", alignItems:"center", justifyContent:"center", gap:6, minHeight:"44px"}}>
                              <span {...vorlesenKlick(antwortGanz, aktAntwortTyp)}>{antwortText(quiz.antwortTeile, trefferJetzt)}</span>
                            </div>
                      )}
                      {/* 712: nach dem dritten Fehlversuch steht unter der Lösung, was zuletzt gewertet wurde */}
                      {!quiz.flash && quiz.phase === "aufgedeckt" && ["puzzle", "luecke", "tippen"].includes(aktSpaltModus) && quiz.spaltenErgebnisse?.[quiz.antwortTypIndex] === "falsch" && quiz.versuche?.[quiz.antwortTypIndex]?.length > 0 && <div className="rueck-eingabe" data-deine-antwort>Deine Antwort: {quiz.versuche[quiz.antwortTypIndex].at(-1)}</div>}
                      {false && quiz.feedback && !quiz.flash && (
                        <div className={`quiz-feedback ${(quiz.falschFlash || quiz.feedback.startsWith("Nicht")) ? "nein" : "ok"}`}
                          style={{textAlign:"center"}}>
                          {quiz.feedback}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Rechte Spalte: Info-Box */}
                  {quiz.phase === "aufgedeckt" && !quiz.flash && aktInfoSeite && aktSpaltModus !== "karte" && (
                    <div {...tt("Nächste Info-Seite anzeigen", infoAktionen([aktInfoSeite.typ]), { langText: `${aktInfoSeite.name}: lang drücken zum Bearbeiten` })} data-info-box
                      onClick={() => setQuiz(prev => ({...prev, infoSeite: ((prev.infoSeite || 0) + 1) % infoSeitenAnzahl}))}
                      className="info-glas" style={{ cursor: infoSeitenAnzahl > 1 ? "pointer" : "default" }}>
                      <div style={{fontSize:"0.68rem", fontWeight:700, textTransform:"uppercase",
                        letterSpacing:".05em", color:"var(--orange)"}}>
                        {aktInfoSeite.name}
                      </div>
                      <div style={{fontSize:"0.85rem", lineHeight:1.45, flex:1}}>
                        {aktInfoSeite.text}
                      </div>
                      {infoSeitenAnzahl > 1 && (
                        <div style={{fontSize:"0.7rem", color:"var(--gelb)", textAlign:"right", marginTop:"auto"}}>
                          {(quiz.infoSeite || 0) % infoSeitenAnzahl + 1} / {infoSeitenAnzahl}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </>);
            })()}

            {/* Karten-Modus: Info-Kasten (eingeklappt eine Zeile „Info“) – vor dem Aufdecken hier; aufgedeckt unter den Bewertungs-Knöpfen (453) */}
            
            {/* Karten-Modus: Synonyme (eigener Kasten, nur wenn die Vokabel welche hat) */}
            {karteMitSyn && karteSynAn && synSpalten.length > 0 && !quiz.flash && quiz.phase === "aufgedeckt" && (
              <div data-karte-syn={karteSynOffen ? "offen" : "zu"} onClick={e => { e.stopPropagation(); if (!karteSynPin) setQuiz(prev => ({...prev, synSichtbar: !prev.synSichtbar})); }}
                {...tt(karteSynPin ? "Synonyme (angeheftet)" : karteSynOffen ? "Synonyme einklappen" : "Synonyme aufklappen",
                  infoAktionen(synTypen), { langText: "Synonyme: lang drücken zum Bearbeiten" })}
                style={{background:"var(--haupt-flaeche)", border:"1px solid var(--haupt-zart)", borderRadius:12, padding: karteSynOffen ? "10px 12px" : "7px 12px", marginBottom:14, cursor: karteSynPin ? "default" : "pointer"}}>
                <div style={{display:"flex", alignItems:"center", gap:8}}>
                  <span style={{flex:1, fontSize:"0.72rem", fontWeight:700, textTransform:"uppercase", letterSpacing:".05em", color:"var(--haupt)"}}>≈ Synonyme</span>
                  {karteSynOffen ? (
                    <button data-karte-syn-pin={karteSynPin ? "an" : "aus"}
                      onClick={e => { e.stopPropagation(); speichereEinst({...einstellungen, karteSynPin: !karteSynPin}); if (karteSynPin) setQuiz(prev => ({...prev, synSichtbar: true})); }}
                      {...tt(karteSynPin ? "Lösen – der Synonym-Kasten kommt wieder eingeklappt" : "Anheften – der Synonym-Kasten bleibt dauerhaft aufgeklappt")}
                      style={{background: karteSynPin ? "var(--haupt-zart)" : "none", border:"none", borderRadius:6, padding:"2px 6px", cursor:"pointer", fontSize:"0.95rem", lineHeight:1,
                        opacity: karteSynPin ? 1 : 0.45, transform: karteSynPin ? "none" : "rotate(45deg)"}}>📌</button>
                  ) : (
                    <span style={{fontSize:"0.75rem", color:"var(--haupt)"}}>▼</span>
                  )}
                </div>
                {karteSynOffen && (
                  <div style={{display:"flex", flexWrap:"wrap", gap:6, marginTop:8}} data-syn-liste>
                    {synSpalten.flatMap(x => synonymeAus(aktVokRaw[x].wert)).map((w, i) => (
                      <span key={i} className="syn-chip" data-syn-chip>{w}</span>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Noch kommende Spalten */}
            {!quiz.flash && quiz.antwortTypen.length > 1 && (quiz.phase === "eingabe" || quiz.phase === "falsch" || isWeitere) && (
              <div style={{fontSize:"0.78rem", color:"var(--text2)", marginBottom:10}}>
                Noch: {quiz.antwortTypen.slice(quiz.antwortTypIndex + 1)
                  .map(t => quiz.liste.spalten[t]?.name || t).join(" → ")}
              </div>
            )}

            <div className="quiz-aktionen" onClick={e => e.stopPropagation()}>
              {/* Akzente: Prüfen groß und mittig, übrige Knöpfe klein darunter */}
              {!quiz.flash && quiz.phase === "eingabe" && akz && (
                <div className="akzent-aktionen">
                  <button className="btn btn-primary akzent-pruefen" onClick={pruefeAkzente}
                    {...tt("Antwort übernehmen und prüfen (alle Akzente richtig gesetzt → wird automatisch übernommen)")}>Prüfen</button>
                </div>
              )}
              {!quiz.flash && quiz.phase === "eingabe" && !isKarteEingabe && !akz && (
                <>
                  {aktSpaltModus === "tippen" && !tastAn && (
                    <button className="btn btn-primary" onClick={pruefeAntwort} {...tt("Eingegebene Antwort prüfen")}>Prüfen</button>
                  )}
                </>
              )}
              {!quiz.flash && isWeitere && (
                <>
                  <button className="btn btn-primary" onClick={pruefeAntwort} {...tt("Eingegebene Antwort prüfen")}>Prüfen</button>
                  <button className="btn btn-ghost" onClick={ueberspringeWeitere} {...tt("Vokabel ohne Wertung überspringen")}>Überspringen</button>
                </>
              )}
              {/* Karte (mehrere Spalten, nicht die letzte): Weiter ohne Bewertung */}
              {!quiz.flash && isKarteAufgedeckt && !karteLetzte && (
                <button className="btn btn-primary app-ende" data-karte-weiter style={{width:"100%"}} onClick={karteWeiter}
                  {...tt("Nächste Spalte aufdecken – bewertet wird am Ende die ganze Vokabel (auch: ins Freie tippen)")}>Weiter</button>
              )}
              {/* Karte: Gewusst / Nicht gewusst (letzte Spalte bzw. nach der letzten Spalte für die Karten-Spalten) */}
              {!quiz.flash && ((isKarteAufgedeckt && karteLetzte) || karteUrteilOffen) && (
                <div className="karte-bewertung" style={{width:"100%"}}>
                  <button className="karte-btn karte-btn-nein" onClick={() => bewerteKarte(false)} {...tt("Antwort war falsch – Score sinkt")}><><NSym name="abbrechen"/>Noch nicht</></button>
                  <button className="karte-btn karte-btn-ja" onClick={() => bewerteKarte(true)} {...tt("Antwort war richtig – Score steigt")}><><NSym name="bestaetigen"/>Gewusst</></button>
                </div>
              )}
              {/* 453: Info auch nach dem Aufdecken – unter Gewusst/Nicht gewusst */}
              {karteMitInfo && karteInfoAn && !quiz.flash && !quiz.karteNeinFlash && quiz.phase === "aufgedeckt" && <div style={{width:"100%", marginTop:14}} data-karte-info-unten>{karteInfoKasten()}</div>}
              {!quiz.flash && quiz.phase === "aufgedeckt" && !isKarteAufgedeckt && !karteUrteilOffen && (
                <>
                  {quiz.antwortTypIndex > 0 && !richtigAufgedeckt && (
                    <button className="btn btn-primary" onClick={geheZurueck} {...tt("Zur vorherigen Vokabel zurück")}>← Zurück</button>
                  )}
                </>
              )}
            </div>
          </div>
          {(aktSpaltModus === "satzfinden" && quiz.phase === "eingabe" && !quiz.flash) || (aktSpaltModus === "satzbauen" && (quiz.phase === "eingabe" || zugFliegt)) ? null : <SpielFuss tt={tt} froh={!!(quiz.flash || richtigAufgedeckt)} traurig={!!(quiz.falschFlash || quiz.karteNeinFlash)} sagt={sagt.t} art={sagt.k} stufe={hilfe}
            onHilfe={quiz.phase === "eingabe" && !quiz.flash && aktSpaltModus !== "karte" ? () => { if (hilfe || !hinweis) zeigeLosung(); else { setQuiz(prev => ({ ...prev, hilfeStufe: hilfeKey })); if (aktSpaltModus === "hoeren") sprich(frageWert, vokLang(aktVok, quiz.frageTyp)); } } : null}>
            {weiterDa && <button className="btn btn-primary app-ende" onClick={e => { e.stopPropagation(); naechsteVokabel(); }} {...tt("Nächste Vokabel")}>Weiter</button>}</SpielFuss>}
        </div>
      </>
    );
  
}
