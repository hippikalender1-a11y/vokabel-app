import { AKZENTE_FUER_LISTE, LERNSTAND_TEILE, STATISTIK_ARTEN, statistikSicht, lernGruppe } from "../quiz.jsx";
import { statistikZahlen } from "../logik/statistik.ts";
import { IcoExpand } from "../komponenten.jsx";
import { blinke } from "../speicher.js";
import { FAELLIG_ZEICHEN, NSym } from "../symbole.jsx";

// 490: Nebula – unter dem Kopf im selben Kasten (wie die Filter im Quiz-Tab): Übersetzung · Diktat · Akzente als Kacheln,
// Wert = Anteil gelernt in dieser Art; die gewählte Art ist „an“; Akzente nur, wenn für eine Sprache der Auswahl eingeschaltet
const ART_SYMBOL = { uebersetzung: "uebersetzung", diktat: "diktat", akzente: "akzente" };
export function StatistikArtZeile(app) {
  const { statistikArt, setStatistikArt, statistikGefilterteVoks, lernstandJeArt, tt } = app;
  const voks = statistikGefilterteVoks || [];
  const ls = voks.length ? lernstandJeArt(voks) : {};
  const akzenteDa = voks.some(v => AKZENTE_FUER_LISTE(v._listeId));
  return (
    <div className="quiz-zeile schalter-zeile" data-schalter-zeile data-statistik-arten style={{position:"relative", top:0, zIndex:5}}>
      {STATISTIK_ARTEN.map(([a, name]) => {
        const frei = voks.length > 0 && (a !== "akzente" || akzenteDa) && !ls[a]?.aus;
        const an = statistikArt === a;
        const pct = frei ? Math.round(ls[a]?.pct || 0) : null;
        return (
          <div key={a} className="quiz-zeile-zelle"><span className="quiz-zeile-label">{name}</span>
            <button className={`quiz-zeile-knopf${an ? " an" : ""}`} data-statistik-art={a} data-an={an ? "an" : "aus"} {...(!frei ? { "aria-disabled": true, "data-gesperrt": "" } : {})}
              onClick={e => { if (!frei) { blinke(e.currentTarget); return; } setStatistikArt(a); }}
              {...tt(frei ? `${name}: ${pct} % gelernt – ${an ? "wird angezeigt" : "antippen: Statistik für " + name}` : `${name}: ${a === "akzente" ? "keine Akzente in dieser Auswahl" : "keine Vokabeln"}`)}>
              <NSym name={ART_SYMBOL[a]}/><span className="schalter-wert">{pct === null ? "–" : <>{pct}<small> %</small></>}</span>
            </button></div>
        );
      })}
    </div>
  );
}

// Phase 2 (Aufteilung): Bereich aus dem Haupt-return von App.jsx (tab === "statistik")
// app = Zustände, Setter und Funktionen der Komponente (siehe „const app“ in App.jsx)
export function StatistikTab(app) {
  const { einstellungen, setGruppenQuiz, setStatistikArt, setStatistikFilter, setStatistikVollbild, statistikArt, statistikBereichTyp, statistikCheckboxAuswahl, statistikFilter, statistikGefilterteVoks, statistikListenIds, statistikVollbild, tt } = app;
  return (
(() => {
          const schwelleS = einstellungen.gelerntSchwelle ?? 0;
          // Kennzahlen immer über alle Vokabeln; der Gelernt-Knopf blendet nur Graph + Liste aus
          const alleVoks = statistikSicht(statistikGefilterteVoks, statistikArt);
          // Drei Bewertungsgruppen + nie abgefragt; Score 0 zählt als "in Arbeit"
          const gruppeVon = v => lernGruppe(v.fortschritt, schwelleS);   // 442: eine Einteilung für alles

          // Akzente-Sicht ohne Wörter mit Akzent: gleiches Layout (Kopfzeile, Kreis-Mitte an derselben Stelle), Hinweis statt Segmenten
          const keineAkzente = alleVoks.length === 0 && statistikArt === "akzente" && statistikGefilterteVoks.length > 0;
          if (alleVoks.length === 0 && !keineAkzente) return (
            <div className="sektion">
              <div className="leer"><div className="leer-text">
                {(statistikListenIds !== null && statistikListenIds.size === 0)
                  ? "Keine Liste ausgewählt."
                  : statistikBereichTyp === "bereich" && statistikCheckboxAuswahl.size === 0
                  ? "Keine Vokabeln ausgewählt."
                  : statistikArt === "akzente" ? "Keine Vokabeln mit Akzent vorhanden."
                  : "Keine Vokabeln vorhanden."}
              </div></div>
              {statistikArt !== "uebersetzung" && (
                <div style={{textAlign:"center"}}>
                  <button className="btn btn-ghost btn-sm" onClick={() => setStatistikArt("uebersetzung")}
                    {...tt("Statistik wieder für die Übersetzung anzeigen")}>Zur Übersetzungs-Statistik</button>
                </div>
              )}
            </div>
          );

          // 302: Filter (Gruppen und Langzeit-Stufen) und alle Zahlen des Tabs aus EINEM Baustein (logik/statistik.ts)
          const z = statistikZahlen(alleVoks, schwelleS, statistikFilter, statistikArt);
          const kopfVoks = z.eingeblendeteVoks;   // „Lernstand · n Vokabeln“ zählt die eingeblendeten Vokabeln



          // Filter-Boxen (Multi-Select: alle standardmäßig aktiv)

          return (<>
            {/* 449: die Kopfzeile „Lernfortschritt“ entfällt – oben steht die Info-Zeile der Auswahl (App.jsx, renderSlotInfo) */}
            <div className="sektion" style={{paddingTop:12, paddingBottom:0}}>
              {/* 269: Balken statt Kreisdiagramm – Lernstand (Negativ · Kurzzeit · Gelernt), Langzeit (je Raute), Gesamtübersicht */}
              {(() => {
                const NAME = { gelernt:"Gelernt", arbeit:"Gewusst", nie:"Neu", negativ:"Vergessen" };   // 416
                const TEXTFARBE = { gelernt:"var(--haupt)", arbeit:"var(--gelb-dunkel)", nie:"var(--text2)", negativ:"var(--falsch)" };
                const nieAus = z.nieAus;
                const n = z.basis;   // 100 % der Balken
                const umschalten = g => setStatistikFilter(prev => { const s = new Set(prev); s.has(g) ? s.delete(g) : s.add(g); return s; });
                const quizMenue = g => {
                  const gv = alleVoks.filter(v => gruppeVon(v) === g);
                  return [{ label: `▶ Quiz mit ${gv.length} Vokabel${gv.length !== 1 ? "n" : ""}`, fn: () => setGruppenQuiz({
                    name: NAME[g], art: statistikArt, ids: gv.map(v => v.id), listenIds: [...new Set(gv.map(v => v._listeId))] }) }];
                };
                const pct = (x, von = n) => von > 0 ? Math.round(x / von * 100) : 0;
                // Balken: Rahmen = 100 %, Teile füllen von unten (erster Teil ganz unten)
                const balken = ({ key, teile, von, attrs = {}, aus = false, titel, unter, tipp, menue, onClick }) => (
                  <div key={key} className="st-spalte" style={{opacity: aus ? 0.45 : 1}}>
                    <button className="st-balken" {...attrs} onClick={onClick} {...tt(tipp, menue)}>
                      {(() => { let unten = 0; return teile.filter(t => t.n > 0).map(t => { const h = von > 0 ? t.n / von * 100 : 0; const el = (
                        <span key={t.k} className={`st-teil${t.hohl ? " st-hohl" : ""}`} data-st-teil={t.k} style={{bottom:`${unten}%`, height:`${h}%`, background:t.farbe}} title={`${t.name}: ${t.n}`}/>); unten += h; return el; }); })()}
                    </button>
                    <div className="st-name" {...(attrs["data-kreis-gruppe"] ? { "data-legende": attrs["data-kreis-gruppe"] } : {})} onClick={onClick}
                      style={{color: titel.farbe, textDecoration: aus ? "line-through" : "none"}} {...tt(tipp, menue)}>{titel.text}</div>
                    <div className="st-zahl">{unter}</div>
                  </div>
                );
                // 284: Teile und Farben wie in der Quiz-Auswertung (unten → oben); die Zahlen aus logik/statistik.ts
                const tNeg = LERNSTAND_TEILE.negativ.map(([k, , farbe], i) => ({ k, n: z.negativ[i], farbe }));
                const tArb = LERNSTAND_TEILE.arbeit.map(([k, , farbe], i) => ({ k, n: z.arbeit[i], farbe }));
                const neg2 = tNeg[0].n, neg1 = tNeg[1].n;
                const k = tArb.map(t => t.n);
                const gel = z.gelernt;
                const langzeit = z.langzeitAn;
                const gelernte = z.gelernte;
                const faelligAnz = z.faellig;   // = Summe der hohlen Teile
                const nieAnz = z.nie, abgefragt = z.abgefragt;
                return (
                  <div data-statistik-balken style={{marginBottom:16, borderRadius:12, border:"1px solid var(--rahmen)", background:"var(--flaeche-hell)", padding:"8px 10px 12px", position:"relative"}}>
                    {!statistikVollbild && <button data-statistik-vollbild-knopf onClick={() => setStatistikVollbild(true)} style={{position:"absolute", top:6, right:6, zIndex:1, background:"none", border:"none", padding:"4px 6px", cursor:"pointer", color:"var(--text2)", display:"flex"}}
                        {...tt("Statistik im Vollbild anzeigen")}><IcoExpand s={18}/></button>}
                    {keineAkzente ? <div data-keine-akzente style={{textAlign:"center", color:"var(--text)", fontWeight:600, padding:"30px 0"}}>Für dieses Quiz sind keine Akzente vorhanden.</div> : (<>
                    {/* 286: Gesamtzahl in der Überschrift (antippen: alles wieder einblenden) */}
                    <div className="st-titel">Lernstand <span style={{fontWeight:500, color:"var(--text3)"}}>· <button className="st-titel-knopf" data-st-kachel="gesamt" onClick={() => setStatistikFilter(new Set(['negativ', 'nie', 'arbeit', 'gelernt']))}
                      style={{color:"inherit", fontWeight:"inherit"}}
                      {...tt(`Eingeblendete Vokabeln: ${kopfVoks.length} von ${alleVoks.length} – antippen blendet alles wieder ein`)}><b data-st-anzahl>{kopfVoks.length}</b> Vokabeln</button></span></div>
                    <div className="st-reihe" data-st-lernstand>
                      {balken({ key:"nie", von: alleVoks.length, aus: nieAus, attrs: { "data-kreis-gruppe": "nie", "data-st-balken": "nie", "data-nie-aus": nieAus ? "an" : "aus" }, onClick: () => umschalten("nie"), menue: quizMenue("nie"),
                        tipp: `Neu (noch nie abgefragt): ${nieAnz} – antippen blendet sie aus (Balken nur mit schon abgefragten Vokabeln, z. B. erst ein Teil des Buches behandelt; der Kopf zählt weiter alle), lange drücken: Quiz mit diesen Vokabeln`,
                        teile: [{ k:"nie", n:nieAnz, farbe:"var(--nie)", name:NAME.nie }],
                        titel: { text: NAME.nie, farbe: TEXTFARBE.nie }, unter: `${nieAnz} · ${pct(nieAnz, alleVoks.length)} %` })}
                      <div className="st-abgefragt" data-st-abgefragt={abgefragt}>
                      <div className="st-reihe">
                      {balken({ key:"negativ", von:n, aus: !statistikFilter.has("negativ"), attrs: { "data-kreis-gruppe": "negativ", "data-st-balken": "negativ" }, onClick: () => umschalten("negativ"), menue: quizMenue("negativ"),
                        tipp: `Vergessen (Score unter 0): dunkel „Kann ich mir überhaupt nicht merken“ (${neg2}), hell „Muss ich mir noch mal ansehen“ (${neg1}) – antippen blendet sie aus, lange drücken: Quiz mit diesen Vokabeln`,
                        teile: [{ ...tNeg[0], name:"Kann ich mir überhaupt nicht merken" }, { ...tNeg[1], name:"Muss ich mir noch mal ansehen" }],
                        titel: { text: NAME.negativ, farbe: TEXTFARBE.negativ }, unter: `${neg1 + neg2} · ${pct(neg1 + neg2)} %` })}
                      {balken({ key:"arbeit", von:n, aus: !statistikFilter.has("arbeit"), attrs: { "data-kreis-gruppe": "arbeit", "data-st-balken": "arbeit" }, onClick: () => umschalten("arbeit"), menue: quizMenue("arbeit"),
                        tipp: `Gewusst (Score 0 bis 2, Kurzzeit): ●●○ ${k[2]} (oben), ●○○ ${k[1]}, ○○○ ${k[0]} (unten) – antippen blendet sie aus, lange drücken: Quiz mit diesen Vokabeln`,
                        teile: [{ ...tArb[0], name:"○○○" }, { ...tArb[1], name:"●○○" }, { ...tArb[2], name:"●●○" }],
                        titel: { text: NAME.arbeit, farbe: TEXTFARBE.arbeit }, unter: `${k[0] + k[1] + k[2]} · ${pct(k[0] + k[1] + k[2])} %` })}
                      {balken({ key:"gelernt", von:n, aus: !statistikFilter.has("gelernt"), attrs: { "data-kreis-gruppe": "gelernt", "data-st-balken": "gelernt" }, onClick: () => setStatistikFilter(prev => { const x = new Set(prev); if (x.has("gelernt")) x.delete("gelernt"); else { x.add("gelernt"); [3, 4, 5, 6].forEach(t => x.delete(`ohne${t}`)); } return x; }), menue: quizMenue("gelernt"),
                        tipp: `Gelernt (ab Score 3): ${gel} – das Ziel: alle Vokabeln hier. Antippen blendet sie aus, lange drücken: Quiz mit diesen Vokabeln`,
                        teile: [{ k:"3", n:gel, farbe:"var(--gelernt)", name:"Gelernt" }],
                        titel: { text: NAME.gelernt, farbe: TEXTFARBE.gelernt }, unter: `${gel} · ${pct(gel)} %` })}
                      </div>
                      <div className="st-klammer" {...tt(`Schon abgefragt: ${abgefragt} von ${alleVoks.length}${nieAus ? " – neue (nie abgefragte) ausgeblendet, die drei Balken beziehen sich nur auf diese" : ""}`)}>
                        <span data-st-abgefragt-pct={alleVoks.length ? Math.round(abgefragt / alleVoks.length * 100) : 0}>{abgefragt} abgefragt{nieAus ? " = 100 %" : ` · ${alleVoks.length ? Math.round(abgefragt / alleVoks.length * 100) : 0} %`}</span></div>   {/* 379: Anteil in Prozent */}
                      </div>
                    </div>
                    {langzeit && (<>
                      {/* 286: gelernt = alle Langzeit-Balken, fällig = die hohlen Teile */}
                      <div className="st-titel" style={{marginTop:14}}>Langzeitgedächtnis <span style={{fontWeight:500, color:"var(--text3)"}}>· <span data-st-kachel="gelernt"><b>{gelernte.length}</b> gelernte</span> · <span data-st-kachel="faellig">{FAELLIG_ZEICHEN} <b>{faelligAnz}</b> fällig</span></span></div>
                      <div className="st-reihe" data-st-langzeit>
                        {[[3, "◇◇◇"], [4, "◆◇◇"], [5, "◆◆◇"], [6, "◆◆◆"]].map(([s, sym]) => {
                          const lz = z.langzeit.find(x => x.stufe === s);   // Anzahl dieser Stufe (lz.n) und davon fällig
                          const f = lz.faellig, lzAus = lz.aus;   // 302: Filter wie die Lernstand-Balken
                          const lzUmschalten = () => setStatistikFilter(prev => { const x = new Set(prev);
                            if (!x.has("gelernt")) { x.add("gelernt"); [3, 4, 5, 6].forEach(t => { if (t !== s) x.add(`ohne${t}`); }); x.delete(`ohne${s}`); }
                            else x.has(`ohne${s}`) ? x.delete(`ohne${s}`) : x.add(`ohne${s}`);
                            return x; });
                          return balken({ key:`l${s}`, von: gelernte.length, aus: lzAus, attrs: { "data-st-raute": s, "data-st-raute-aus": lzAus ? "an" : "aus" }, onClick: lzUmschalten,
                            tipp: `${sym}: ${lz.n} gelernte${f ? `, davon ${f} jetzt zur Prüfung fällig (hohl)` : ""} – 100 % = alle gelernten; antippen blendet sie aus bzw. ein`,
                            teile: [{ k:"f", n:f, farbe:"var(--faellig-hell)", hohl:true, name:"fällig" }, { k:"r", n:lz.n - f, farbe:"var(--gelernt)", name:sym }],   // 285: fällige hohl
                            titel: { text: sym, farbe: "var(--haupt)" }, unter: <>{lz.n}{f ? <span data-st-faellig={f}> · {FAELLIG_ZEICHEN} {f}</span> : null}</> });
                        })}
                      </div>
                    </>)}
                    </>)}
                  </div>
                );
              })()}

            </div>
          </>);
        })()
  );
}
