import { statistikFilterRegel } from "../logik/statistik.ts";
import { VOK_NEU_BG, FORTSCHRITT_BALKEN, GRUPPE_BALKEN, clampScore, hatAkzentWort, heuteAbgefragt, heuteAnteil, istFaellig, lernProzent, nrText, ohneHinweis, scoreSymbole, statistikSicht , lernGruppe , vokStand } from "../quiz.jsx";
import { SK, TYPEN, formatDatum, lsGet, lsLesen } from "../speicher.js";
import { listeSprache, mitKuerzel, sprachInfo, sprachKuerzelFuer } from "../sprache.js";
import { listenInhalt } from "../saetze.js";
import { mitSymbolen, FAELLIG_ZEICHEN, GELERNT_ZEICHEN, NSym } from "../symbole.jsx";
import { istNebula } from "../farben.js";
import { schulKopf } from "./kacheln.jsx";
import { schulwissen } from "../logik/plan.js";

// Phase 2 (Aufteilung): Zeichen-Funktionen aus App.jsx. app = die Namen der Komponente, die sie brauchen.

// Statistik-Vollbild: Kopfzeile zeigt den Lernfortschritt der EINGEBLENDETEN Gruppen
export function renderVollbildKopf(app) {
  const { einstellungen, statistikArt, statistikFilter, statistikGefilterteVoks, tt } = app;
    const schwelle = einstellungen.gelerntSchwelle ?? 0;
    const gruppe = v => lernGruppe(v.fortschritt, schwelle);   // 442
    const voks = statistikSicht(statistikGefilterteVoks, statistikArt);   // 269: immer die ganze Auswahl
    const anzahl = { gelernt: 0, arbeit: 0, nie: 0, negativ: 0 };
    voks.forEach(v => { anzahl[gruppe(v)]++; });
    const abgefragt = voks.filter(v => v.fortschritt);
    const avg = abgefragt.length ? abgefragt.reduce((sum, v) => sum + v.fortschritt.score, 0) / abgefragt.length : null;
    return (
      <div className="topbar-title" style={{display:"flex", flexDirection:"column", alignItems:"center", gap:2, padding:"0 44px"}}
        {...tt("Lernfortschritt der ganzen Auswahl")}>
        {schwelle > 0
          ? <span style={{fontWeight:800, fontSize:"1.1rem", color:"var(--haupt)", lineHeight:1}}>{Math.round(lernProzent(voks.map(v => v.fortschritt?.score), schwelle))} %</span>
          : <span style={{fontWeight:800, fontSize:"1.1rem", color:"var(--haupt)", lineHeight:1}}>Ø {avg === null ? "–" : `${avg > 0 ? "+" : ""}${avg.toFixed(1)}`}</span>}
        <div data-vollbild-balken style={{display:"flex", width:"min(200px, 100%)", height:6, borderRadius:3, overflow:"hidden", background:"var(--flaeche)"}}>
          {voks.length > 0 && FORTSCHRITT_BALKEN.map(([g, farbe]) => anzahl[g] > 0 && (
            <div key={g} data-gruppe={g} style={{width:`${anzahl[g] / voks.length * 100}%`, background:farbe}}/>
          ))}
        </div>
        <span style={{fontSize:"0.68rem", fontWeight:500, color:"var(--text2)", lineHeight:1}}>
          {schwelle > 0 ? `${anzahl.gelernt} / ${voks.length} gelernt` : `${voks.length} Vokabeln`}
        </span>
      </div>
    );
  }

// Listen-Auswahl: die Knopfzeile oben wird zum grünen Bestätigen-Knopf („☑ n ausgewählt / ✓ Bestätigen“) – antippen beendet die Auswahl
export function listenWahlKopf(app) {
  const { blitzt, exportKopiert, headerH, listenWahl, listenWahlMenue, setListenWahl, tt } = app;
    const n = listenWahl.length;
    return (
      <div className="quiz-zeile" data-einst-zeile="listen-wahl" style={{top: headerH, marginBottom:0}}>
        <div className="quiz-zeile-zelle offen"><span className="quiz-zeile-label">Auswahl</span>
          <button className={`quiz-zeile-knopf offen bestaetigen-knopf zweizeilig${blitzt("wahl")}`} data-wahl-fertig data-wahl-hinweis data-auswahl-durchlass
            onClick={() => setListenWahl(null)}
            {...tt(n ? "Auswahl beenden; lang drücken: Exportieren, Verschieben, Löschen" : "Auswahl beenden", n ? listenWahlMenue(listenWahl) : null, { langText: `${n} ausgewählt` })}>
            <span className="zeile1" data-wahl-anzahl={n}>{exportKopiert ? "✓ In die Zwischenablage kopiert" : n ? `☑ ${n} ausgewählt` : "Nichts ausgewählt"}</span>
            <span className="zeile2" data-bestaetigen>✓ Bestätigen</span>
          </button>
        </div>
      </div>
    );
  }

// Einstellungen › Listen: angetippte Liste – Knopfzeile wird grün „‹Name› öffnen“, darunter die Info (wie bei den Quiz)
export function listeOeffnenKopf(app, l) {
  const { blitzt, headerH, listenMenue, oeffneListeDetail, setListeVorschau, tt } = app;
    return (
      <div className="quiz-zeile" data-einst-zeile="liste-oeffnen" style={{top: headerH, marginBottom:0}}>
        <div className="quiz-zeile-zelle offen"><span className="quiz-zeile-label">Liste</span>
          <button className={`quiz-zeile-knopf offen bestaetigen-knopf${blitzt("lw")}`} data-liste-oeffnen={l.id}
            onClick={() => { setListeVorschau(null); oeffneListeDetail(l.id); }}
            {...tt(`„${l.name}“ öffnen: Vokabeln, Spalten, Sprache, Beispielsätze`, listenMenue(l), { langText: l.name })}>
            <span data-bestaetigen>{l.name} öffnen</span>
          </button>
        </div>
      </div>
    );
  }

export function renderListeInfo(app, l, mehrere = null) {
  const { auswahlHeute, tafelBereich, gleicheListen, einstellungen, gruppenKurz, infoKlapp, infoZu, lernstandJeArt, quizListenUmschalter, renderMiniKreise, satzStand, tt } = app;
    const gruppeL = (mehrere || [l]).map(x => ({ x, liste: lsLesen(SK.liste(x.id)) })).filter(y => y.liste);
    if (!gruppeL.length) return nurUmschalter(app, null, {position:"static", marginLeft:-16, marginRight:-16});
    const liste = gruppeL[0].liste;
    const ausAnz = gruppeL.reduce((a, y) => a + y.liste.vokabeln.filter(v => v.herausgenommen).length, 0);   // 176
    // 390: Stufe „Heute“ – nur die heute abgefragten (und gefilterten) Vokabeln dieser Listen zählen
    const nur = auswahlHeute && tafelBereich && gleicheListen(tafelBereich.ids, gruppeL.map(y => y.x.id)) ? tafelBereich.auswahl : null;
    const voks = gruppeL.flatMap(y => y.liste.vokabeln.filter(v => !v.herausgenommen && (!nur || nur.has(`${y.x.id}__${v.id}`))).map(v => ({ ...v, _listeId: y.x.id })));
    const schwelle = einstellungen.gelerntSchwelle ?? 0;
    const gruppe = v => lernGruppe(v.fortschritt, schwelle);   // 442
    const anz = { gelernt: 0, arbeit: 0, nie: 0, negativ: 0 };
    voks.forEach(v => { anz[gruppe(v)]++; });
    const zuletzt = voks.flatMap(v => [v.fortschritt, v.diktatFortschritt, v.akzentFortschritt].map(f => f?.letzteAbfrage).filter(Boolean)).sort().pop() || null;
    const pct = Math.round(lernProzent(voks.map(v => v.fortschritt?.score), schwelle));
    const spalten = mehrere ? gruppeL.map(y => y.x.name) : TYPEN.filter(x => liste.spalten[x]?.aktiv).map(x => liste.spalten[x].name || x);
    const gruppenText = gruppenKurz(anz, null, ausAnz ? `🚫 ${ausAnz}` : null);
    const zu = infoZu;
    return (
      <div className={`slot-info${zu ? " mit-lasche" : ""}`} data-liste-info={mehrere ? "_wahl" : l.id} data-auswahl-durchlass data-slot-info-zu={zu ? "" : undefined} onClick={infoKlapp} style={{position:"static", marginLeft:-16, marginRight:-16}}>
        {rubrikVerborgen(app)}
        {zu && <span hidden data-info-zu-anzahl={voks.length}/>}
        {zu ? infoLasche(app, true) : (<>
          <div className="info-kopfzeile" data-liste-info-zahlen={voks.length}>   {/* 582: Anzahl und Lernstand in der ersten Zeile, ^ rechts */}
            <b>{voks.length} Vokabel{voks.length !== 1 ? "n" : ""}</b>
            <span className="info-kopf-mitte">{schwelle > 0 && voks.length > 0 && <><span data-gelernt-haken style={{color:"var(--gelernt)", fontWeight:800}}>{GELERNT_ZEICHEN}</span> {pct} % gelernt</>}</span>
            {infoPfeilAuf(app)}
          </div>
          <div className="vorschau-balken" style={{display:"flex", height:8, borderRadius:4, overflow:"hidden", margin:"6px 0 4px", background:"var(--rahmen)"}}>
            {GRUPPE_BALKEN.filter(([g]) => anz[g]).map(([g, farbe]) => <span key={g} data-gruppe={g} style={{width:`${anz[g] / Math.max(1, voks.length) * 100}%`, background:farbe}}/>)}
          </div>
          <div className="info-zeile-klein">
            <span style={{flexShrink:0}}>{zuletzt ? formatDatum(zuletzt) : "Noch nie"}</span>   {/* 349: ohne „Zuletzt abgefragt:“ */}
            <span className="info-gruppen">{gruppenText}</span>
          </div>
          {(() => {   // 202: Inhalt ausführlich – Beispielsätze und Synonyme
            const inh = gruppeL.reduce((x, y) => { const i = listenInhalt(y.liste, satzStand); return { saetze: x.saetze + i.saetze, synonyme: x.synonyme + i.synonyme }; }, { saetze: 0, synonyme: 0 });
            return (
              <div className="info-zeile-klein" data-liste-info-inhalt={`${inh.saetze}|${inh.synonyme}`}>
                <span>💬 {inh.saetze ? `${inh.saetze} Beispielsätze` : "keine Beispielsätze"}</span>
                <span>≈ {inh.synonyme ? `${inh.synonyme} Synonyme` : "keine Synonyme"}</span>
              </div>
            );
          })()}
          <div className="info-zeile-klein" style={{alignItems:"center"}}>
            <span data-liste-info-spalten style={{minWidth:0, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap"}}>({spalten.join(" · ")})</span>
            {voks.length > 0 && schwelle > 0 && <span className="mini-kreise" style={{gap:4, flexShrink:0}}>{renderMiniKreise(lernstandJeArt(voks, mehrere ? null : l.id), { groesse: 26, nurVerfuegbar: true })}</span>}
          </div>
        </>)}
      </div>
    );
  }

export function renderSlotKopf(app, statistik) {
  const { markiertMarke, heuteMarke, auswahlHeute, alsQuizSpeichern, schalterRaster, tab, setStatistikFilter, waehleBereichGeladen, waehleListenBereich, aendereQuizVokabeln, bereichWahl, tafelBereich, nichtsGeladen, zeigeListenStatistik, wahlListenIds, schalterZaehlung, schalterStand, setzeSchalter, quizFaellig, getSlotsData, kommtAusListen, wahlQuizIds, listenOrdner, aktiverSlot, auswahlListen, auswahlTafelDaten, beendeMultiAuswahl, blitzt, einListenName, getSlotEintrag, headerH, kopieName, ladeSlot, ladeSlotStatistik, lernstandJeArt, leuchte, listenFlagge, listenIndex, listenWahl, listenWahlMenue, multiAuswahl, multiVonSlot, multiZusammenstellung, oeffneListeDetail, quizArt, quizBereichTyp, quizCheckboxAuswahl, quizKombiListe, quizTabListen, quizVokMax, renderMiniKreise, sessionSpeicherAktionen, setErstellenFenster, setLoescheSlotNr, setQuizListeAufgeklappt, setSlotSektionAufgeklappt, setSlotUmbenennen, setSlotVorschau, setSlotVorschauListe, setStatistikArt, sichtbareListen, slotOrdner, slotSektionAufgeklappt, slotSektionRef, slotVorschau, statistikAktiverSlot, statistikArt, statistikBasisVoks, statistikBereichTyp, statistikCheckboxAuswahl, statistikListenIds, toggleSlotSektion, tt, uebernimmListenWahl, vokabelgruppeGeaendert, vonBis, wechsleQuizArt } = app;
    const zu = !slotSektionAufgeklappt;
    const slot = statistik ? statistikAktiverSlot : aktiverSlot;
    // 386: Vermerk hinter dem Namen – nur die heute (bzw. am Datum) abgefragten Vokabeln
    const heuteVermerk = (text, zeichen = "📅") => <span data-kopf-heute={text} style={{fontSize:"0.72em", fontWeight:600, marginLeft:8, padding:"1px 7px", borderRadius:9, border:"1.5px solid currentColor", whiteSpace:"nowrap", verticalAlign:"middle"}}>{zeichen} {text}</span>;
    const bw = !statistik && bereichWahl;   // 298: laufende Bereichswahl – der Kopf zeigt ihre Listen
    const gespeichert = !bw && slot?.typ === "gespeichert";
    const alsListe = !bw && slot?.typ === "listen";   // 217: Kopf zeigt eine Liste (294: auch in der Statistik)
    const listeE = alsListe ? listenIndex.find(l => l.id === slot.id) : null;
    const geaendert = !statistik && vokabelgruppeGeaendert;
    const gruen = (gespeichert || alsListe) && !geaendert;
    const multi = multiVonSlot(slot);
    // 435: geladenes, noch nicht gespeichertes Multiquiz – statt „Multiquiz“ die Aufzählung wie bei der Auswahl (orange, bis gespeichert)
    const multiOffen = !bw && !gespeichert && !alsListe && multi?.length ? (() => { const ids = multi.map(m => m.id);
      if (statistik) return `${ids.length} ausgewählt · ${multiZusammenstellung(ids)?.anzahl || 0} Vokabeln`;
      const z = schalterZaehlung(wahlQuizIds(ids)); return `${ids.length} ausgewählt · ${z.regulaer} Vokabeln${z.faellig ? ` + ${FAELLIG_ZEICHEN} ${z.faellig}` : ""}`; })() : null;
    const schulStatE = !bw && slot?.typ === "verlauf" ? getSlotEintrag("verlauf", slot.id) : null;   // 536/534: Statistik des Schulordners – Kopf „🎓 Name“
    const name = schulStatE?.schulStat ? schulStatE.name : bw ? `🎯 ${bw.ids.map(id => listenIndex.find(l => l.id === id)?.name).filter(Boolean).join(" + ")}` : gespeichert ? (getSlotEintrag("gespeichert", slot.id)?.name || slot.id) : alsListe ? (listeE?.name || "Liste") : multi ? (multiOffen || "Multiquiz") : statistik && !statistikListenIds ? "▦ Alle Listen" : nichtsGeladen && slotSektionAufgeklappt ? "Liste oder Quiz wählen" : (einListenName() || (quizTabListen.length >= 2 ? `📋 ${mitKuerzel(sprachKuerzelFuer(quizTabListen), `${quizTabListen.length} Listen`)}` : "Neues Quiz"));   // 216/217; 249
    const schulInfo = bw ? null : schulKopf(app, statistik, slot, zu);   // 524/535: unter Schule – Name des Schulordners (antippen: wechseln)
    const schulK = schulInfo?.inhalt || null, schulOffen = !!schulInfo && !zu;   // 549: offener Schulordner – links Ansicht-Umschalter, rechts Gesamtzahl
    const ungespeichert = !statistik && !bw && !kommtAusListen && !gespeichert && !multi && !alsListe && !(nichtsGeladen && slotSektionAufgeklappt);   // 289
    // Vokabeln der Auswahl (für die Kreise) und Info-Zeile
    let voks = [], listenIds = [];
    if (statistik) {
      voks = statistikBasisVoks || [];
      if (statistikBereichTyp === "bereich" && statistikCheckboxAuswahl.size > 0) voks = voks.filter(v => statistikCheckboxAuswahl.has(v.id));
      listenIds = statistikListenIds ? [...statistikListenIds] : sichtbareListen.map(l => l.id);
    } else if (quizKombiListe) {
      voks = quizBereichTyp === "bereich" && quizCheckboxAuswahl.size > 0 ? quizKombiListe.vokabeln.filter(v => quizCheckboxAuswahl.has(v.id)) : quizKombiListe.vokabeln;
      listenIds = quizTabListen;
    }
    const listenText = listenIds.map(id => listenIndex.find(l => l.id === id)?.name).filter(Boolean).join(" + ") || "keine Liste";
    let bereichText = "";
    const bereichAktiv = statistik ? statistikBereichTyp === "bereich" && statistikCheckboxAuswahl.size > 0 : quizBereichTyp === "bereich" && quizCheckboxAuswahl.size > 0;
    if (bereichAktiv && listenIds.length === 1) {
      const alle = lsLesen(SK.liste(listenIds[0]))?.vokabeln || [];
      const auswahl = statistik ? statistikCheckboxAuswahl : quizCheckboxAuswahl;
      const nr = alle.map((v, i) => auswahl.has(`${listenIds[0]}__${v.id}`) ? i + 1 : null).filter(Boolean);
      bereichText = nr.length && nr[nr.length - 1] - nr[0] + 1 === nr.length ? `Nr. ${nr[0]}${nr.length > 1 ? `–${nr[nr.length - 1]}` : ""}` : "Auswahl";
    } else if (bereichAktiv) bereichText = "Auswahl";
    const info = [multi ? `🧩 ${multi.map(t => t.name).join(" + ")}` : listenText, multi ? "" : bereichText, `${voks.length} Vokabel${voks.length !== 1 ? "n" : ""}`].filter(Boolean).join(" · ");
    // Lang-Druck (Quiz): Speichern und – bei einer gespeicherten Quiz – dieselbe Verwaltung wie auf ihrer Kachel
    const eintrag = !statistik && gespeichert ? getSlotEintrag("gespeichert", slot.id) : null;
    const verwaltung = eintrag ? [
      { label: "✎ Umbenennen", fn: () => setSlotUmbenennen({ id: eintrag.id, name: eintrag.name }) },
      { label: "⧉ Duplizieren", fn: () => setSlotUmbenennen({ id: eintrag.id, name: kopieName(eintrag.name), kopie: true }) },
      { label: "📝 Vokabeln ändern", fn: () => aendereQuizVokabeln(eintrag.id) },   // 298
      { label: "🗑 Löschen", gefahr: true, fn: () => setLoescheSlotNr({ typ: "gespeichert", id: eintrag.id }) },
    ] : [];
    // 217: Liste – öffnen bzw. daraus ein Quiz erstellen (kein Speichern)
    const listenAktionen = alsListe ? [{ label: "📂 Liste bearbeiten", fn: () => oeffneListeDetail(slot.id) }, { label: "💾 Als Quiz speichern", fn: () => setErstellenFenster({ name: einListenName() || listeE?.name || "Quiz", ordner: slotOrdner || null }) }] : [];
    const alleAktionen = alsListe ? listenAktionen
      : [...(!statistik ? sessionSpeicherAktionen() || [] : []), ...verwaltung];
    const aktionen = alleAktionen.length ? alleAktionen : null;
    const aendern = false, erstellen = false;   // 298: „Listen/Vokabeln ändern“ und „Quiz erstellen“ gibt es nicht mehr
    // Mehrfach-Auswahl: der Name zeigt die Auswahl als grünen Bestätigen-Knopf (mehrere → Multiquiz, eine → laden, keine → beenden)
    const schulFest = schulOffen && !statistik;   // 584: im Schulordner zeigt der Kopf immer den Schulordner (nicht in der Statistik – dort übernimmt der Kopf die angetippte Aufgabe)
    const wahl = multiAuswahl && !zu && !schulFest;
    const lwahl = !zu && auswahlListen && listenWahl;   // 294: auch in der Statistik   // 226: Listen-Mehrfach-Auswahl im Quiz-Tab
    // Angetippte Quiz: der Name wird zum grünen „✓ ‹Name› laden“
    const vorschauE = !zu && !wahl && !schulFest && slotVorschau ? getSlotEintrag(slotVorschau.typ, slotVorschau.id) : null;
    const schulFrei = schulOffen && !wahl && !lwahl && !vorschauE && !aendern;   // 535/549: nur, wenn der Kopf den Schulordner zeigt (keine Auswahl, nichts angetippt)
    const vorschauName = vorschauE ? (vorschauE.multi ? `🧩 ${vorschauE.name}` : vorschauE.istListe ? vorschauE.name : vorschauE.name || "Abfrage") : "";
    // 234: genau ein Element ausgewählt → „‹Name› laden“ (Ordner: mit seinem ganzen Inhalt)
    const einzelName = id => { const o = (getSlotsData().ordner || []).find(x => x.id === id); return o ? `📁 ${o.name}` : getSlotEintrag("gespeichert", id)?.name || "Quiz"; };
    const wahlText = wahl ? (vonBis?.art === "slot" ? "Von–Bis: Ende antippen"
      : multiAuswahl.length === 1 ? `${einzelName(multiAuswahl[0])}${(statistik ? statistikAktiverSlot : aktiverSlot)?.typ === "gespeichert" && (statistik ? statistikAktiverSlot : aktiverSlot).id === multiAuswahl[0] ? "" : " laden"}`   // 384: schon geladen → ohne „laden“
      : multiAuswahl.length ? (statistik ? `${multiAuswahl.length} ausgewählt · ${multiZusammenstellung(multiAuswahl)?.anzahl || 0} Vokabeln`
        : (() => { const z = schalterZaehlung(wahlQuizIds(multiAuswahl)); return `${multiAuswahl.length} ausgewählt · ${z.regulaer} Vokabeln${z.faellig ? ` + ${FAELLIG_ZEICHEN} ${z.faellig}` : ""}`; })())   // 274
      : "Nichts ausgewählt") : "";
    // 299: die Tafel zeigt, was schon geladen ist (z. B. nach dem Bereich) → ohne „laden“
    const tafelGeladen = lwahl && listenWahl.length === 1 && (statistik ? statistikAktiverSlot?.typ === "listen" && statistikAktiverSlot.id === listenWahl[0]   // 384
      : aktiverSlot?.typ === "listen" && aktiverSlot.id === listenWahl[0] && (tafelBereich
      ? quizBereichTyp === "bereich" && quizCheckboxAuswahl.size === tafelBereich.auswahl.size && [...tafelBereich.auswahl].every(k => quizCheckboxAuswahl.has(k))
      : !(quizBereichTyp === "bereich" && quizCheckboxAuswahl.size)));
    const lEinzelName = id => { const o = (listenOrdner || []).find(x => x.id === id); if (o) return `📁 ${o.name}`;
      const n = listenIndex.find(l => l.id === id)?.name || "Liste";   // 308: ohne 📋
      return n; };   // 301: der Bereich steht rechts in der Anzahl
    // 169: Fortschrittsbalken immer – bei offener Auswahl für das, was der Kopf zeigt (Vorschau bzw. Mehrfachauswahl)
    const kopfVoks = e => { const k = e?.konfiguration || {};
      let v = (k.listenIds || []).flatMap(id => (lsLesen(SK.liste(id))?.vokabeln || []).map(x => ({ ...x, _key: `${id}__${x.id}`, _listeId: id })));
      if (k.bereichTyp === "bereich" && k.vokabelAuswahl?.length) { const a = new Set(k.vokabelAuswahl); v = v.filter(x => a.has(x._key)); }
      return v; };
    const lwTb = lwahl && listenWahl.length ? (ids => tafelBereich && [...tafelBereich.ids].sort().join() === [...ids].sort().join() ? tafelBereich.auswahl : null)(wahlListenIds(listenWahl)) : null;
    // 676: zeigt der Kopf den Schulordner, gilt der Balken für alle seine Wörter (wie „N V gesamt“ und die Kacheln darunter), nicht für das zuletzt geladene Quiz
    const schulVoks = schulFrei && !statistik ? (keys => { const je = new Map(); for (const k of keys) { const [lid, vid] = k.split("__"); if (!je.has(lid)) je.set(lid, new Set()); je.get(lid).add(vid); }
      return [...je].flatMap(([lid, ids]) => (lsLesen(SK.liste(lid))?.vokabeln || []).filter(v => ids.has(String(v.id))).map(v => ({ ...v, _key: `${lid}__${v.id}`, _listeId: lid }))); })(schulwissen(app.getSlotsData().gespeichert, schulInfo.so.id)) : null;
    const balkenVoks = schulVoks || (lwahl && listenWahl.length ? kopfVoks({ konfiguration: { listenIds: wahlListenIds(listenWahl), ...(lwTb ? { bereichTyp: "bereich", vokabelAuswahl: [...lwTb] } : {}) } })   // 328: Listen-Wahl live
      : wahl && multiAuswahl.length ? [...new Map(wahlQuizIds(multiAuswahl).flatMap(id => kopfVoks(getSlotEintrag("gespeichert", id))).map(v => [v._key, v])).values()]
      : vorschauE ? kopfVoks(vorschauE) : voks);
    const balkenPct = balkenVoks.length ? Math.round(lernstandJeArt(balkenVoks)[schulVoks ? "uebersetzung" : statistik ? statistikArt : quizArt]?.pct || 0) : null;
    // 288: Listen-Auswahl wie die Quiz-Auswahl – die Schalter der Tafel gelten fürs geladene Quiz, Zeile eingeklappt
    const kopfKlick = lwahl && statistik ? () => zeigeListenStatistik(listenWahl)
      : lwahl ? () => { const st = schalterStand(); uebernimmListenWahl(listenWahl);
          const zu = () => setzeSchalter(st); zu(); setTimeout(zu, 0); }
      : wahl ? () => { const st = schalterStand(); beendeMultiAuswahl(multiAuswahl, statistik ? ladeSlotStatistik : ladeSlot); leuchte("slotkopf");
          if (!statistik) { const zu = () => setzeSchalter(st); zu(); setTimeout(zu, 0); } }   // 278: Zeile eingeklappt   // 274: die Schalter der Auswahl gelten fürs geladene Quiz
      : vorschauE ? () => { const s = slotVorschau; setSlotVorschau(null); setSlotVorschauListe(false); (statistik ? ladeSlotStatistik : ladeSlot)(s.typ, s.id); leuchte("slotkopf"); }
      : aendern ? () => { setQuizListeAufgeklappt(false); leuchte("slotkopf"); }
      : erstellen && zu ? () => setErstellenFenster({ name: einListenName() || "Quiz", ordner: slotOrdner || null })
      : app.kopfWechsel;   // 485: Nebula-Quiz – erst die Kopfbreite, dann die Ansicht
    // 301: rechts im Kopf die Vokabel-Anzahl mit dem Bereich („Alle“ bzw. „Nr. 9–33“) – lang drücken: Bereich wählen;
    // antippen: Quiz-Tab Filter-Zeile auf/zu, Statistik alle Gruppen einblenden
    const nrKurz = (ids, a) => { if (ids.length !== 1) return "Auswahl";
      const nr = (lsLesen(SK.liste(ids[0]))?.vokabeln || []).map((v, i) => a.has(`${ids[0]}__${v.id}`) ? i + 1 : null).filter(Boolean);
      return nr.length && nr[nr.length - 1] - nr[0] + 1 === nr.length ? `Nr. ${nr[0]}${nr.length > 1 ? `–${nr[nr.length - 1]}` : ""}` : "Auswahl"; };
    const eckigKopf = lwahl || ((alsListe || (!statistik && kommtAusListen && !geaendert)) && !wahl && !vorschauE) || vorschauE?.istListe || vorschauE?.paket;   // 263: Listen eckig, Quiz abgerundet
    const anzahlSeg = (() => {
      if (bw || vorschauE || aendern) return null;
      if (schulFrei) {   // 549: Gesamtzahl der Wörter des Schulordners; 574: antippen wechselt Tagesansicht ↔ Aufgabenliste
        const n = schulwissen(app.getSlotsData().gespeichert, schulInfo.so.id).length;
        return { n, text: "gesamt", schul: true, lang: null, tipp: () => { app.setMultiAuswahl(null); app.setSchulListe(v => !v); }, aktionen: null,   // 584: beendet dabei eine Auswahl
          erklaerung: `${n} Wörter im Schulordner „${schulInfo.so.name}“ – antippen: ${app.schulListe ? "zurück zur Tagesansicht mit den Balken" : "Aufgabenliste mit „＋ Aufgegeben“ und „＋ Schulaufgabe“"}` };
      }
      // 427: auch in der Auswahl rechts die Anzahl (351 zurückgenommen)
      if (statistik) return null;   // 358: Statistik – statt des Knopfs die Pfeile ‹ ›; 383: auch in der Auswahl kein Bereichsknopf
      const klapp = null;
      if (wahl) {
        if (!multiAuswahl.length) return null;
        return { n: balkenVoks.length, text: "Alle", lang: null, tipp: klapp, erklaerung: `Vokabeln der gewählten Quiz: ${balkenVoks.length}${klapp ? " – antippen: Filter ein-/ausblenden" : ""}` };
      }
      if (lwahl) {
        if (!listenWahl.length) return null;
        const ids = wahlListenIds(listenWahl), tb = tafelBereich && [...tafelBereich.ids].sort().join() === [...ids].sort().join() ? tafelBereich.auswahl : null;
        const n = tb ? tb.size : ids.reduce((s, id) => s + (lsLesen(SK.liste(id))?.vokabeln?.length || 0), 0);
        // 383: in der Statistik keine Bereichswahl; 427: antippen wählt den Bereich; 428: lang drücken – als Quiz speichern (wie in den Quiz-Einstellungen)
        return { n, text: tb ? "Auswahl" : "Alle", lang: null, tipp: statistik ? null : () => waehleListenBereich(),
          aktionen: statistik ? null : [{ label: "💾 Als Quiz speichern", fn: () => alsQuizSpeichern() }],
          erklaerung: `${tb ? "Bereich" : "Alle Vokabeln"} der gewählten Liste${ids.length > 1 ? "n" : ""}: ${n}${statistik ? "" : " – antippen: Bereich wählen; lang drücken: als Quiz speichern"}` };
      }
      if (!statistik && !quizTabListen.length) return null;
      // 339: ein gespeichertes Quiz misst am Gespeicherten – seine gespeicherte Auswahl ist „Alle“, nur Abweichungen sind „Auswahl“
      const wieGespeichert = gespeichert && (statistik ? (() => { const k = getSlotEintrag("gespeichert", slot.id)?.konfiguration;
        const g = k?.bereichTyp === "bereich" ? (k.vokabelAuswahl || []) : []; return g.length === statistikCheckboxAuswahl.size && g.every(id => statistikCheckboxAuswahl.has(id)); })() : !geaendert);
      const text = bereichAktiv && !multi && !wieGespeichert ? "Auswahl" : "Alle";   // Multiquiz: kein eigener Bereich; 309: ohne Nr.
      // 351: Quiz-Tab – antippen öffnet die Vokabelauswahl (die Filter-Zeile ist immer offen), lang ohne Funktion
      if (!statistik && multi) return null;   // 360: Multi-Quiz – keine eigene Vokabelauswahl, der Name geht über die ganze Breite
      // 413: geänderte Vokabelauswahl – lang drücken: speichern wie im Menü des Namens (Liste: „Als Quiz speichern“; Quiz: Überspeichern / Als neues Quiz)
      const speichern = text === "Auswahl" ? (alsListe ? listenAktionen.filter(a => a.label === "💾 Als Quiz speichern") : (sessionSpeicherAktionen() || []).filter(a => a.label.startsWith("💾"))) : [];
      if (!statistik) return { n: voks.length, text, lang: null, tipp: multi ? null : () => waehleBereichGeladen("quiz"), aktionen: speichern.length ? speichern : null,
        erklaerung: `${text === "Auswahl" ? "Bereich" : "Alle Vokabeln"}: ${voks.length}${multi ? "" : " – antippen: Vokabeln auswählen"}${speichern.length ? "; lang drücken: als Quiz speichern" : ""}` };
      return { n: voks.length, text,
        lang: null,   // 383: in der Statistik keine Bereichswahl per Lang-Druck
        tipp: () => setStatistikFilter(new Set(["negativ", "nie", "arbeit", "gelernt"])),
        erklaerung: `${text === "Auswahl" ? "Bereich" : "Alle Vokabeln"}: ${voks.length} – antippen: alle Gruppen einblenden` };
    })();
    // 462 (Nutzer): Statistik-Kopf ohne ‹ › und Punkte (358/368 entfernt)
    return (
      <div ref={slotSektionRef} data-slot-kopf={zu ? (gruen ? "gruen" : "zu") : "offen"} className={`slot-kopf${gruen ? " gruen" : ""}`}
        style={{top:headerH, ...(statistik && !istNebula(app.einstellungen) ? {} : {marginLeft:"-16px", marginRight:"-16px"}),   /* 490: Nebula – Statistik im Kasten wie das Quiz */
        ...(!statistik && quizVokMax ? {display:"none"} : {})}}>
        <div className="slot-kopf-kachel" style={{display:"flex", alignItems:"stretch", gap:8}}>
          {/* 574: links das Symbol der Rubrik – Schule Hut (573), Sammlungen Blatt (580), Quiz Karte mit ? (581), Listen Buch; der Umschalter ist jetzt die Vokabelzahl */}
          {istNebula(app.einstellungen) && (schulFrei || gruen) && <NSym name={schulFrei ? "schule" : auswahlHeute ? "aufgabenliste" : alsListe || app.auswahlStufe === 1 ? "vokabeln" : "quiz"} className="kopf-symbol" data-kopf-symbol={schulFrei ? "schule" : auswahlHeute ? "aufgabenliste" : alsListe || app.auswahlStufe === 1 ? "vokabeln" : "quiz"}/>}
          <button onClick={schulFrei ? schulInfo.wechsel : kopfKlick} className={`toggle-opt aktiv slot-kopf-name${wahl || lwahl || aendern || vorschauE || (erstellen && zu) ? " bestaetigen-knopf" : ""}${nichtsGeladen && !zu && !wahl && !lwahl && !vorschauE ? " ohne-haken" : ""}${eckigKopf ? " eckig" : ""}${blitzt("slotkopf")}${lwahl ? blitzt("wahl") : ""}`} data-slot-kopf-name data-geaendert={geaendert ? "" : undefined} data-multi-offen={multiOffen ? "" : undefined}
            data-kopf-art={alsListe ? "liste" : erstellen ? "erstellen" : gespeichert ? "quiz" : undefined}
            {...(wahl || lwahl ? { "data-wahl-fertig": true, "data-wahl-hinweis": true, "data-auswahl-durchlass": true } : {})} {...(aendern ? { "data-aendern-bestaetigen": true } : {})}
            {...(vorschauE ? { "data-slot-laden": `${slotVorschau.typ}:${slotVorschau.id}` }
              : wahl && multiAuswahl.length === 1 ? { "data-slot-laden": `gespeichert:${multiAuswahl[0]}` }   // 234: eines ausgewählt = laden
              : lwahl && listenWahl.length === 1 ? { "data-slot-laden": `listen:${listenWahl[0]}` } : {})}
            style={geaendert && zu && !aendern ? {background:"var(--falsch)", color:"var(--auf-falsch)"} : multiOffen && !wahl && !lwahl && !vorschauE && !aendern ? {background:"var(--bestaetigen)", color:"var(--auf-bestaetigen)", borderColor:"var(--bestaetigen)"} : undefined}
            {...(schulFrei ? tt(`🎓 ${schulInfo.so.name} – antippen: Schulordner wechseln${schulInfo.verwaltung ? "; lang drücken: neuer Schulordner, umbenennen, kein Schulordner mehr, löschen" : ""}`, schulInfo.verwaltung, { langText: schulInfo.so.name }) : tt(wahl || lwahl ? "Auswahl übernehmen: eines → laden, mehrere → ein Quiz aus allen (Einstellungen von Nr. 1); ein Ordner zählt mit seinem ganzen Inhalt"
              : vorschauE ? `„${vorschauName}“ laden (Listen, Vokabelauswahl, Einstellungen, Fortschritt)`
              : aendern ? "Ändern beenden – Listen und Vokabeln übernehmen"
              : geaendert ? `${name} – Vokabelauswahl geändert, noch nicht gespeichert; lang drücken: überspeichern, als neues Quiz speichern, verwerfen, umbenennen, duplizieren, Vokabeln ändern oder löschen`
              : gespeichert ? `${name} – antippen: gespeicherte Konfigurationen anzeigen${aktionen ? "; lang drücken: speichern, umbenennen, duplizieren, Vokabeln ändern, löschen" : ""}` : `Verlauf und Gespeichert anzeigen${aktionen ? "; lang drücken: speichern" : ""}`, (lwahl ? (listenWahl.length ? [listenWahl.length === 1 && listenIndex.some(l => l.id === listenWahl[0]) && { label: "📂 Liste bearbeiten", fn: () => oeffneListeDetail(listenWahl[0]) },
                { label: "💾 Als Quiz speichern", fn: () => alsQuizSpeichern() }].filter(Boolean) : null) : wahl ? (auswahlTafelDaten.current.slot?.()?.aktionen || null) : aktionen), { langText: name }))}>
            {balkenPct !== null && <span className="kopf-balken" data-kopf-balken={balkenPct}><span style={{width:`${balkenPct}%`}}/></span>}
            <span className="slot-kopf-text">{lwahl ? <span data-wahl-anzahl={listenWahl.length} data-listen-wahl-kopf>{listenWahl.length === 1 ? <>{`${lEinzelName(listenWahl[0])}${tafelGeladen ? "" : " laden"}`}{auswahlHeute && heuteVermerk("heute")}</> : listenWahl.length
                ? statistik ? `${listenWahl.length} ausgewählt · ${wahlListenIds(listenWahl).reduce((s, id) => s + (lsLesen(SK.liste(id))?.vokabeln?.length || 0), 0)} Vokabeln`
                : mitSymbolen((() => { const z = schalterZaehlung(wahlListenIds(listenWahl), "liste"); return `${listenWahl.length} ausgewählt · ${z.regulaer} Vokabeln${z.faellig ? ` + ${FAELLIG_ZEICHEN} ${z.faellig}` : ""}`; })())   // 288
                : "Nichts ausgewählt"}</span>
              : wahl ? <span data-wahl-anzahl={multiAuswahl.length}>{mitSymbolen(wahlText)}</span> : vorschauE ? <span data-bestaetigen>{vorschauName} laden</span> : aendern ? <span data-bestaetigen>Bestätigen</span>
              : erstellen && zu ? <span data-bestaetigen>＋ Quiz erstellen</span>
              : schulK || <>{alsListe && listeE && <span aria-hidden="true" data-kopf-liste>{listenFlagge(listeE)} </span>}{mitSymbolen(name)}{heuteMarke && !bw && heuteVermerk(heuteMarke)}{markiertMarke && !bw && heuteVermerk("markiert", "🚩")}{ungespeichert && !heuteMarke && !markiertMarke && <span data-nicht-gespeichert style={{fontSize:"0.72em", fontWeight:500, opacity:0.8, marginLeft:8}}>nicht gespeichert</span>}</>}</span>
          </button>
          {anzahlSeg && (
            <button className={`toggle-opt aktiv slot-kopf-anzahl${eckigKopf ? " eckig" : ""}${anzahlSeg.text === "Auswahl" ? " mit-auswahl" : ""}`} data-auswahl-durchlass data-kopf-anzahl={anzahlSeg.n} data-schul-gesamt={anzahlSeg.schul ? anzahlSeg.n : undefined} data-schul-ansicht={anzahlSeg.schul ? (app.schulListe ? "liste" : "plan") : undefined} data-kopf-bereich={anzahlSeg.text} onClick={anzahlSeg.tipp || undefined}
              {...tt(anzahlSeg.erklaerung, anzahlSeg.aktionen || null, anzahlSeg.lang ? { lang: anzahlSeg.lang } : {})}>
              <b>{anzahlSeg.n} V</b><span>{anzahlSeg.text}{istNebula(app.einstellungen) && <NSym name="klappe" className="kopf-pfeil" offen={anzahlSeg.schul && app.schulListe}/>}</span>
            </button>
          )}
          {/* 370: keine Kreise Ü / D / A im Statistik-Kopf – die Art wählt der Knopf „Übersetzung ⇄“ in der Statistik */}
        </div>
      </div>
    );
  }

// feststehend unter dem Kopf (Quiz und Vokabel-Liste scrollen darunter hindurch), mit dem Pfeil auf eine Zeile einklappbar (gespeichert);
// „📋 Vokabeln ansehen“ hängt die enthaltenen Vokabeln mit Listen-Nr. darunter an (Lücken als Trennzeile)
// Gruppen kurz und einzeilig: „● 2850 nie · ● 11 ✗ · ● 98 in Arbeit · ● 112 ✓“ – der Punkt in der Farbe des Balken-Abschnitts (185, 275)
export function gruppenKurz(app, anz, vorn = null, hinten = null) {
  const {  } = app;
    const farbe = Object.fromEntries(GRUPPE_BALKEN);
    const teile = [["negativ", "vergessen"], ["arbeit", "gewusst"], ["gelernt", "gelernt"], ["nie", "neu"]].filter(([g]) => anz[g])   // 416
      .map(([g, l]) => <span key={g} data-gruppe-text={g}><span className="gruppen-punkt" style={{background:farbe[g]}}/>{anz[g]} {l}</span>);
    return [vorn, ...teile, hinten].filter(Boolean).flatMap((x, i) => i ? [" · ", x] : [x]);
  }

// 219: zuklappen schließt auch die Vokabel-Liste
// 427: Info-Sektion ohne Inhalt (nichts geladen) – nur die Kopfzeile mit dem Umschalter Quiz · Listen · Heute
function nurUmschalter(app, ref, stil) {
  return (
    <div ref={ref || undefined} className="slot-info ohne-inhalt" data-slot-info="_leer" data-slot-info-zu="" data-auswahl-durchlass style={stil}>
      {rubrikVerborgen(app)}
    </div>
  );
}

// 582: die Rubrik-Zeile „Quiz · Listen · Sammlungen · Schule“ entfällt (die Bereichsleiste oben wählt) – sie bleibt unsichtbar im Baum,
// weil sie die gewählte Rubrik trägt (data-auswahl-umschalter), auf die sich die Tests stützen
function rubrikVerborgen(app) { return <div hidden data-rubrik-verborgen>{app.quizListenUmschalter(true)}</div>; }
// 582: zugeklappt – unten rechts eine Lasche mit ▾ (öffnet die Info); aufgeklappt – ^ rechts in der ersten Zeile
function infoLasche(app, zu) {
  const neb = istNebula(app.einstellungen);
  return (
    <div className="info-lasche-zeile">
      <span className="slot-info-pfeil info-lasche" data-slot-info-pfeil={zu ? "zu" : "auf"} {...app.tt("Info aufklappen – auch Antippen der Fläche (bleibt so)")}>{neb ? <NSym name="klappe" offen={false}/> : "▼"}</span>
    </div>
  );
}
function infoPfeilAuf(app) {
  return <span className="slot-info-pfeil" data-slot-info-pfeil="auf" {...app.tt("Info einklappen – auch Antippen der Fläche (bleibt so)")}>{istNebula(app.einstellungen) ? <NSym name="klappe" offen/> : "▲"}</span>;
}

export function renderSlotInfo(app, statistik) {
  const { FORTSCHRITT_FELD, einstellungen, getSlotEintrag, gruppenKurz, headerH, infoEintrag, infoKlapp, infoZu, lernstandJeArt, listenIndex, quizArt, quizListenUmschalter, renderMiniKreise, setSlotVorschauListe, slotH, slotInfoRefCb, slotVorschauListe, slots, statistikArt, statistikFilter, tt } = app;
    const eintrag = infoEintrag(statistik);
    if (!eintrag) return nurUmschalter(app, slotInfoRefCb, {top: headerH + slotH, ...(statistik && !istNebula(einstellungen) ? {} : {marginLeft:-16, marginRight:-16})});
    const multi = eintrag.multi;
    const k = eintrag.konfiguration || {};
    const ks = multi ? multi.map(m => getSlotEintrag("gespeichert", m.id)?.konfiguration).filter(Boolean) : [k];
    const listenIds = [...new Set(ks.flatMap(x => x.listenIds || []))];
    const auswahl = new Set(ks.flatMap(x => x.bereichTyp === "bereich" && (x.vokabelAuswahl || []).length ? x.vokabelAuswahl : (x.listenIds || []).map(id => `${id}__*`)));
    const schwelle = einstellungen.gelerntSchwelle ?? 0;
    // 461: in der Statistik zählt die Info wie die Statistik darunter – Abfrageart (Diktat/Akzente) und Balken-Filter (ausgeblendete Gruppen)
    const feldS = statistik ? FORTSCHRITT_FELD[statistikArt] || "fortschritt" : "fortschritt";
    const regel = statistik ? statistikFilterRegel(schwelle, statistikFilter, statistikArt) : null;
    const inArt = v => !statistik || statistikArt !== "akzente" || hatAkzentWort(v);
    const eingeblendet = v => !regel || regel({ ...v, fortschritt: v[feldS] });
    let gesamtN = 0;
    const teile = listenIds.map(id => {
      const liste = lsLesen(SK.liste(id));
      if (!liste) return null;
      const voks = [];
      liste.vokabeln.forEach((v, i) => { if (!v.herausgenommen && (auswahl.has(`${id}__*`) || auswahl.has(`${id}__${v.id}`))) { const x = { ...v, _nr: i + 1, _listeId: id }; if (inArt(x)) { gesamtN++; if (eingeblendet(x)) voks.push(x); } } });
      return { id, liste, idx: listenIndex.find(l => l.id === id) || liste, voks, ganz: voks.length === liste.vokabeln.filter(v => !v.herausgenommen).length };
    }).filter(Boolean);
    const alle = teile.flatMap(x => x.voks);
    const gefiltert = alle.length < gesamtN;   // 461: „4 von 6 Vokabeln“
    const gruppe = v => lernGruppe(v[feldS], schwelle);   // 442
    const anz = { gelernt: 0, arbeit: 0, nie: 0, negativ: 0 };
    alle.forEach(v => { anz[gruppe(v)]++; });
    const zuletzt = alle.flatMap(v => [v.fortschritt, v.diktatFortschritt, v.akzentFortschritt].map(f => f?.letzteAbfrage).filter(Boolean)).sort().pop() || null;
    const ls = lernstandJeArt(alle);
    const pct = Math.round(lernProzent(alle.map(v => v[feldS]?.score), schwelle));
    const faelligN = alle.filter(v => vokStand(v[statistik ? feldS : FORTSCHRITT_FELD[quizArt] || "fortschritt"], schwelle).faellig).length;   // 446
    const gruppenText = gruppenKurz(anz, faelligN ? <span key="f" data-faellig-text={faelligN}>{FAELLIG_ZEICHEN} {faelligN} fällig</span> : null);
    // 184: Anteil der heute (in der gewählten Abfrageart) abgefragten – wie die Füllung der Kachel
    const heuteFeld = FORTSCHRITT_FELD[statistik ? statistikArt : quizArt] || "fortschritt";
    const heuteP = heuteAnteil(alle, heuteFeld, schwelle);
    const zu = infoZu;
    // Name wie im Kopf: gespeichertes Quiz → ihr Name; Multiquiz aus dem Verlauf → seine Teile; Verlauf → Datum
    const gespeichert = slots.gespeichert.some(g => g.id === eintrag.id);
    const name = eintrag.id === "_wahl" ? eintrag.name : `${multi ? "🧩 " : ""}${gespeichert ? eintrag.name : multi ? multi.map(m => m.name).join(" + ") : eintrag.id === "_auswahl" ? eintrag.name : eintrag.istListe ? `📋 ${eintrag.name}` : eintrag.paket ? `📋 ${(eintrag.konfiguration?.listenIds || []).map(id => listenIndex.find(l => l.id === id)?.name).filter(Boolean).join(" + ")}` : `🕘 ${eintrag.name || "Abfrage"}`}`;   // 249: Listen-Paket nennt seine Listen   // 217: Liste mit 📋
    const listenText = teile.map(x => `${sprachInfo(listeSprache(x.idx)).flagge} ${x.liste.name} · ${x.ganz ? `alle ${x.voks.length}` : `Nr. ${nrText(x.voks.map(v => v._nr))}`}`).join(" + ");
    return (<>
      <div ref={slotInfoRefCb} className={`slot-info${zu || !slotVorschauListe ? " mit-lasche" : ""}`} data-slot-info={eintrag.id} data-slot-vorschau={eintrag.id} data-slot-info-zu={zu ? "" : undefined} data-auswahl-durchlass onClick={infoKlapp}
        style={{top: headerH + slotH, ...(statistik && !istNebula(einstellungen) ? {} : {marginLeft:-16, marginRight:-16})}}>
        {rubrikVerborgen(app)}
        {zu && <span hidden data-info-zu-anzahl={alle.length}/>}
        {zu ? infoLasche(app, true) : (<>
          <div className="info-kopfzeile" data-vorschau-zahlen={alle.length}>   {/* 582: Anzahl und Lernstand in der ersten Zeile (statt der Rubrik-Namen), ^ rechts */}
            <span style={{minWidth:0, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap"}} data-vorschau-gesamt={gesamtN}><b>{gefiltert ? `${alle.length} von ${gesamtN}` : alle.length} Vokabel{(gefiltert ? gesamtN : alle.length) !== 1 ? "n" : ""}</b></span>   {/* 349: ohne „▶ x/n abgefragt“ */}
            <span className="info-kopf-mitte">{schwelle > 0 && alle.length > 0 ? <><span data-gelernt-haken style={{color:"var(--gelernt)", fontWeight:800}}>{GELERNT_ZEICHEN}</span> {pct} % gelernt</> : ""}</span>
            {statistik && alle.length > 0 && <span className="mini-kreise" style={{gap:4, flexShrink:0}}>{renderMiniKreise(ls, { groesse: 22, nurVerfuegbar: true })}</span>}
            {infoPfeilAuf(app)}
          </div>
          <div className="vorschau-balken" data-vorschau-balken style={{display:"flex", height:8, borderRadius:4, overflow:"hidden", margin:"6px 0 4px", background:"var(--rahmen)"}}>
            {GRUPPE_BALKEN.filter(([g]) => anz[g]).map(([g, farbe]) => <span key={g} data-gruppe={g} style={{width:`${anz[g] / Math.max(1, alle.length) * 100}%`, background:farbe}}/>)}
          </div>
          <div className="info-zeile-klein">
            <span data-vorschau-zuletzt style={{flexShrink:0}}>{zuletzt ? formatDatum(zuletzt) : "Noch nie"}{zuletzt && heuteAbgefragt({ letzteAbfrage: zuletzt }) ? <span data-vorschau-heute={heuteP}> {heuteP} %</span> : null}</span>   {/* 349: „Heute 100 %“ */}
            <span data-vorschau-gruppen className="info-gruppen">{gruppenText}</span>
          </div>
          {/* 582: Vokabeln einblenden – zu: nur ▾ in der Lasche; offen: die Zeile mit Liste und Nr.-Bereich, darunter die Vokabeln */}
          <div className={`info-klapp-zeile${slotVorschauListe ? "" : " als-lasche"}`} data-vorschau-vokabeln={slotVorschauListe ? "auf" : "zu"} style={alle.length ? undefined : {opacity:0.4, pointerEvents:"none"}}
            onClick={e => { e.stopPropagation(); setSlotVorschauListe(v => !v); }}
            {...tt(slotVorschauListe ? "Vokabel-Liste schließen" : `Die Vokabeln dieses Quiz mit ihrem Listenplatz anzeigen${teile.length ? ` (${listenText})` : ""}`)}>
            <span data-vorschau-listen style={{minWidth:0, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap"}}>{teile.length ? listenText : "\u00a0"}</span>
            <span className={`slot-info-pfeil${slotVorschauListe ? "" : " info-lasche"}`}>{istNebula(einstellungen) ? <NSym name="klappe" offen={slotVorschauListe}/> : slotVorschauListe ? "▲" : "▼"}</span>
          </div>
        </>)}
      </div>
      {slotVorschauListe && alle.length > 0 && (
        <div data-vorschau-vokliste data-auswahl-durchlass style={{padding:"4px 0 10px", ...(statistik ? {margin:"0 16px"} : {})}}>
          {teile.map(x => {
            const fremd = TYPEN.find(y => y.startsWith("E") && x.liste.spalten[y]?.aktiv), deutsch = TYPEN.find(y => y.startsWith("D") && x.liste.spalten[y]?.aktiv);
            const zeilen = [];
            let vorher = 0;
            const luecke = (a, b) => zeilen.push(<div key={`l${a}`} className="vorschau-luecke" data-vorschau-luecke={`${a}-${b}`}>⋯ Nr. {a === b ? a : `${a}–${b}`} {gefiltert ? "nicht angezeigt" : "nicht enthalten"} ⋯</div>);
            x.voks.forEach(v => {
              if (v._nr > vorher + 1) luecke(vorher + 1, v._nr - 1);
              const sc = v[feldS] ? clampScore(v[feldS].score) : null;   // 461: Score der Abfrageart der Statistik
              zeilen.push(
                <div key={v.id} className="vorschau-zeile" data-vorschau-nr={v._nr} data-vok-neu={v[heuteFeld]?.score == null ? "" : undefined}
                  style={v[heuteFeld]?.score == null ? { background: VOK_NEU_BG } : undefined}>   {/* 466: neue grau, je Abfrageart */}
                  <span className="vorschau-nr">{v._nr}</span>
                  <span className="vorschau-wort">{ohneHinweis(v[fremd]?.wert || "")}</span>
                  <span className="vorschau-de">{ohneHinweis(v[deutsch]?.wert || "")}</span>
                  {scoreSymbole(v[feldS]?.score, true)}
                  {sc !== null && <span className={`score-badge ${sc > 0 ? "score-pos" : sc < 0 ? "score-neg" : "score-null"}`}>{sc > 0 ? "+" : ""}{sc}</span>}
                </div>);
              vorher = v._nr;
            });
            if (!x.ganz && vorher < x.liste.vokabeln.length) luecke(vorher + 1, x.liste.vokabeln.length);
            return (
              <div key={x.id} style={{marginTop:6}}>
                {teile.length > 1 && <div style={{fontWeight:700, fontSize:"0.8rem", margin:"4px 0"}}>{sprachInfo(listeSprache(x.idx)).flagge} {x.liste.name}</div>}
                {zeilen}
              </div>
            );
          })}
          <button className="btn btn-ghost btn-sm" data-vorschau-ausblenden style={{width:"100%", marginTop:8}} onClick={() => setSlotVorschauListe(false)}
            {...tt("Vokabel-Liste schließen")}>▲ Vokabeln ausblenden</button>
        </div>
      )}
    </>);
  }
