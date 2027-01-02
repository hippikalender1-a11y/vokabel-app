import { haltFest, laufWeiter } from "./ueberblenden.js";
import { Besucher } from "./Besucher.jsx";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { heuteAbgefragt } from "../quiz.jsx";
import { SchulAufgabeFenster } from "../bereiche/SchulAufgabe.jsx";
import { merkeVerlauf, planFuer, planHandlungen, saeulenDaten, speicherePlan } from "../bereiche/SchulPlan.jsx";
import { FLUG_MAX, SCHRITT, falschUnterwegs, luecken, planFlug, testStand, verfuegbar } from "../logik/flug.js";
import { PLAN_SICHT_MAX, ohneTag, tagStand } from "../logik/plan.js";
import { datumKurz, isoZuDatum, istSchulordner, tageAb, tagIso, tagVerschieben, testArtName } from "../logik/schule.js";
import { tagZahl, tageReihe } from "../logik/tagebuch.js";
import { SK, lsGet, lsLesen, lsSet } from "../speicher.js";
import { LIVE, bereiteVor, landBild } from "../welt/bilder.js";
import { naechsteLandschaft } from "../welt/tag.js";
import { galaxieBild, rampeMasse, starteRampe } from "./rampeBuehne.js";
import { MalAnsicht } from "./ReiseAnsicht.jsx";
import { GROSS, HimmelBild, ahnungG, bildOrte, himmelHoch } from "./SternAhnung.jsx";
import { ReglerFeld, TagAnsicht, tagMasse } from "./TagAnsicht.jsx";
import { RUNDE, TageLeiste } from "./TageLeiste.jsx";
import { TagesStatistik } from "./TagesStatistik.jsx";

// 630/700 Startrampe: der Startbildschirm eines Schulordners (nur Nebula, mit „Tagesplan als Reise“). Gerechnet wird in logik/plan.js und logik/flug.js.
// Startbild: wir stehen auf dem Planeten der letzten Landung (Landschaft im Hintergrund, sie wächst mit den Vokabeln); Rakete = losfliegen, Tank = Vokabeln dieses Flugs,
// Buch = Aufgaben, Katze = was gerade dran ist, Feld oben rechts = Ziel von heute, unten die Planeten der Tage. Ein Tag aufgeklappt = TagAnsicht.jsx.
const FARBTON = [190, 322, 32, 262, 145, 8, 50, 225];
export const ordnerPlanet = i => ({ h: FARBTON[i % FARBTON.length], nr: i + 1 });
const WT = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"], MONAT = ["Jan.", "Feb.", "März", "April", "Mai", "Juni", "Juli", "Aug.", "Sept.", "Okt.", "Nov.", "Dez."], clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ruhig = () => matchMedia("(prefers-reduced-motion: reduce)").matches, W = n => n === 1 ? "1 Vokabel" : `${n} Vokabeln`;
// 707: Wechsel zwischen Startbild und Tagesansicht als Kamerafahrt: auf die Rakete zu, überblenden, im Startbild noch ein Stück näher (zurück umgekehrt).
// false = wieder das Fenster, das von unten hochfährt
const KAMERAFAHRT = true;
let MERK = null;   // beim Weg ins Sternbild: welcher Tag offen war (die Rampe entsteht danach neu)
/** 705: im Sternenhimmel ein anderes Sternbild gewählt – sein Tag gilt danach auch in Leiste, Planetenansicht und Statistik */
export const merkeTag = datum => { if (MERK && datum) MERK.datum = datum; };
/** 708: nach einer beendeten Runde oder Reise zuerst die Planetenansicht von heute zeigen */
export const zeigeHeute = ordnerId => { if (ordnerId) MERK = { id: ordnerId, datum: tagIso(), offen: true }; };
// Buchstabenfolge für Schlauch und Tank: die fremdsprachigen Wörter ohne Lücke hintereinander, alle klein
function buchstabenfolge(keys) {
  const listen = new Map(); return keys.slice(0, 60).map(key => { const [lid, vid] = key.split("__"); if (!listen.has(lid)) listen.set(lid, new Map((lsLesen(SK.liste(lid))?.vokabeln || []).map(v => [String(v.id), v]))); const v = listen.get(lid).get(vid);
    return (String(v?.E1?.wert || v?.D1?.wert || "").normalize("NFC").replace(/\([^)]*\)/g, "").replace(/^to\s+/i, "").toLowerCase().match(/\p{L}/gu) || []).join(""); }).join("");
}

export function RampeAnsicht({ app, ordner }) {
  const { tt } = app, cvRef = useRef(null), bRef = useRef(null), heute = tagIso();
  const [mass, setMass] = useState({ b: 390, h: 780 }), [geht, setGeht] = useState(false), [offenerTag, setOffen] = useState(() => MERK?.id === ordner.id && MERK.offen), [wahl, setWahl] = useState(() => MERK?.id === ordner.id ? MERK.datum : heute);
  const [feld, setFeld] = useState(null), [entwurf, setEntwurf] = useState(null), [plus, setPlus] = useState(0), [blatt, setBlatt] = useState(false), [statistik, setStatistik] = useState(false), [malt, setMalt] = useState(null), [flug, setFlug] = useState(false);
  useEffect(() => { MERK = null; }, []);
  // 707: nur neu rechnen, wenn sich in der App etwas geändert hat (app ist dann ein neues Objekt) – nicht bei jedem Tipp auf der Startrampe, das stockte sonst
  const { woerter, tests, plan, erg } = useMemo(() => planFuer(app, ordner, planFlug(ordner.plan), tagVerschieben(heute, PLAN_SICHT_MAX)), [app, ordner, heute]);
  const fVon = new Map(woerter.map(w => [w.key, w.f])), h = erg ? planHandlungen(app, ordner, { heute, woerter, plan, erg, fVon }) : null;
  const t = erg?.heute || { gesamt: 0, erledigt: 0 }, offen = Math.max(0, t.gesamt - t.erledigt), abgefragt = woerter.filter(w => heuteAbgefragt(w.f)).length;
  useEffect(() => { if (erg && abgefragt !== (plan.verlauf?.[heute] || 0)) merkeVerlauf(app, ordner.id, heute, abgefragt); });

  // ── Merkzettel: gezeigte Wörter, angesehene neue, gemaltes Ziel ──
  const ordnerListe = (app.slots.ordner || []).filter(istSchulordner), nrO = Math.max(0, ordnerListe.findIndex(o => o.id === ordner.id)), galaxie = ordnerPlanet(nrO), bilder = app.himmelBilder(ordner.id);
  const merkRef = useRef(null), [, neuZeichnen] = useState(0); if (merkRef.current?.id !== ordner.id) { const g = lsGet(SK.rampe(ordner.id), null) || {}; merkRef.current = { id: ordner.id, n: g.n ?? woerter.length, angesehen: g.angesehen || null, ziel: g.ziel || null, gezeigt: g.gezeigt || null, alt: JSON.stringify(g) }; }
  const merke = () => { const { n, angesehen, ziel, gezeigt } = merkRef.current, g = { n, ...(angesehen ? { angesehen } : {}), ...(ziel?.datum === heute ? { ziel } : {}), ...(gezeigt?.datum === heute ? { gezeigt } : {}) }, j = JSON.stringify(g); if (j !== merkRef.current.alt) { merkRef.current.alt = j; lsSet(SK.rampe(ordner.id), g); } };

  // ── Heute: was geübt, gewusst und offen ist ──
  const r = app.reise, meine = r?.ordnerId === ordner.id && r.datum === heute && !r.fertig && !r.ziel && r.phase !== "malen" ? r : null, laeuft = !!meine && (meine.idx > 0 || Object.keys(meine.erst || {}).length > 0 || Object.keys(meine.mini || {}).length > 0);
  const reihe = tageReihe(app.tagebuch?.(ordner.id), heute, plan.verlauf, bilder), hz = reihe[reihe.length - 1], getan = Math.max(abgefragt, tagStand(plan.tag, woerter, heute)?.getan || 0) + (hz.mehr || 0), bildHeute = bilder.filter(b => b.d === heute && b.S?.length).pop() || null;
  const geschafft = offen <= 0, da = verfuegbar(woerter, heuteAbgefragt), mehr = geschafft && h ? h.mehr(FLUG_MAX) : null, grenze = geschafft ? Math.min(FLUG_MAX, mehr?.verfuegbar || 0) : Math.min(FLUG_MAX, da.neu + da.wdh);
  useEffect(() => { if (!geschafft && plus) setPlus(0); else if (plus > grenze) setPlus(grenze); });
  const falsch = Math.min(getan, luecken(bildHeute) + (laeuft ? falschUnterwegs(meine) : 0)), richtig = getan - falsch, unterwegs = offen > 0 && (laeuft || getan > 0);
  const flugN = laeuft ? new Set([...meine.abschnitte.flatMap(a => a.keys), ...(meine.minispiel?.gewertet || []), ...Object.keys(meine.erst || {}).filter(k => !k.startsWith("spiel:"))]).size : geschafft ? plus : offen, zahl = entwurf ?? flugN;
  const o = t.offen || { neu: 0, arbeit: 0, wdh: 0 }, wahlMehr = geschafft && plus && h ? h.mehr(plus) : null, teilHeute = geschafft ? wahlMehr ? { neu: wahlMehr.neu, wdh: wahlMehr.wdh } : { neu: 0, wdh: 0 } : { neu: o.neu, wdh: o.arbeit + o.wdh };
  const teil = entwurf != null && entwurf !== flugN ? (q => ({ neu: q, wdh: entwurf - q }))((n => Math.min(n, geschafft ? mehr.neu + mehr.wdh : da.neu, Math.max(n, entwurf - (geschafft ? mehr.wdh : da.wdh))))(Math.round(entwurf * (plan.neuAnteil ? plan.neuAnteil / 100 : (teilHeute.neu + teilHeute.wdh ? teilHeute.neu / (teilHeute.neu + teilHeute.wdh) : .5))))) : teilHeute;
  const setzeZahl = n => { setEntwurf(null); if (n === flugN) return; if (geschafft) setPlus(n); else speicherePlan(app, ordner.id, { ...ohneTag(plan), menge: Math.max(1, n + t.erledigt) }); };
  const setzeAnteil = v => { setEntwurf(null); const { neuAnteil: _n, ...p } = ohneTag(plan); speicherePlan(app, ordner.id, v >= 10 ? { ...p, neuAnteil: v } : p); };

  // ── Schulaufgabe ──
  const test = tests?.[0] || null, inTagen = test ? tageAb(test.termin, heute) : null, kurz = iso => { const d = isoZuDatum(iso); return `${d.getDate()}. ${MONAT[d.getMonth()]}`; }, stand = test ? testStand(test, woerter, t.keys || plan.tag?.keys, heuteAbgefragt) : null, testName = test ? testArtName(test.art) : "";

  // ── Tage der Leiste ──
  const name = iso => iso === heute ? "Heute" : iso === tagVerschieben(heute, -1) ? "Gestern" : iso === tagVerschieben(heute, 1) ? "Morgen" : (d => `${WT[d.getDay()]} ${d.getDate()}.${d.getMonth() + 1}.`)(isoZuDatum(iso));
  const vergangen = reihe.slice(0, -1).slice(-90).map(x => { const n = tagZahl(x), b = x.bilder[x.bilder.length - 1], f = Math.min(n, luecken(b)); return { datum: x.datum, name: name(x.datum), art: "war", ziel: n, richtig: n - f, fehlt: f, neu: x.neu || 0, wdh: x.nur ? 0 : n - (x.neu || 0), nur: x.nur, keys: Object.entries(x.k || {}), bild: b, titel: n ? `${W(n)} geübt${f ? `, ${f} noch offen` : ""}` : "nichts geübt", leer: "An diesem Tag war Pause", gross: n ? { zahl: n, gruen: true } : null, planetTipp: "" }; });
  const landung = getan > 0 && !unterwegs ? heute : [...vergangen].reverse().find(x => x.ziel)?.datum || null;
  const hat = getan + offen + (geschafft ? plus : 0) > 0, zielBild = meine?.bild || (merkRef.current.ziel?.datum === heute ? merkRef.current.ziel.bild : null), ziel = bildHeute || zielBild, zielUeb = !bildHeute && !meine && merkRef.current.ziel?.ueb;
  const HEUTE = { datum: heute, name: "Heute", art: "heute", bild: bildHeute, ziel: getan + (geschafft ? zahl : entwurf != null ? entwurf : offen), richtig, fehlt: falsch, neu: teil.neu, wdh: teil.wdh, zahl, neuZeig: geschafft && !zahl ? (hz.neu || 0) : teil.neu, wdhZeig: geschafft && !zahl ? Math.max(0, getan - (hz.neu || 0)) : teil.wdh, titel: unterwegs ? `noch ${offen} bis zur Landung` : offen ? `${W(offen)} im Tank` : getan ? `${W(getan)} geübt` : "nichts geplant",
    leer: woerter.length ? "Alles geübt" : "Noch keine Vokabeln", geuebt: !hat ? null : laeuft ? [flugN - offen, `von ${flugN} geübt`] : falsch ? [richtig, `von ${getan} gewusst`] : getan && (offen || plus) ? [getan, `von ${getan + (offen || zahl)} geübt`] : offen ? [0, `von ${zahl} geübt`] : null,
    gross: !hat && !grenze ? null : unterwegs && !laeuft && entwurf == null ? { zahl: t.gesamt, tipp: "So viele Vokabeln fliegen mit – antippen zum Ändern" } : geschafft && !zahl && getan ? { zahl: getan, gruen: true, tipp: grenze > 0 ? "Weitere Vokabeln dazunehmen" : "" } : { zahl, tipp: laeuft ? "" : "So viele Vokabeln fliegen mit – antippen zum Ändern" }, mischTipp: laeuft || !(offen || plus) ? "" : "Wie viele davon neu sein sollen", planetTipp: bildHeute || meine ? "Zum Startbild" : "Wohin fliegen wir? Male dein Ziel" };
  const kommend = test && erg ? saeulenDaten(erg, heute, h.tag, fVon).filter(d => d.t.datum > heute && d.t.datum < test.termin).map(d => ({ datum: d.t.datum, name: name(d.t.datum), art: "kommt", ziel: d.gesamt, richtig: 0, neu: d.n.neu, wdh: d.n.arbeit + d.n.wdh, titel: d.gesamt ? `${W(d.gesamt)} geplant` : "nichts geplant", leer: "Nichts geplant", gross: d.gesamt ? { zahl: d.gesamt } : null, planetTipp: "" })) : [];
  const tage = [...vergangen, HEUTE, ...kommend, test ? { datum: test.termin === heute ? `${heute}*` : test.termin, name: name(test.termin), art: "test", ziel: 0, titel: `${testName} am ${datumKurz(test.termin)}` } : { datum: "termin", name: "Termin", art: "termin", ziel: 0, titel: "Schulaufgabe eintragen" }];
  const tag = tage.find(x => x.datum === wahl && x.art !== "test" && x.art !== "termin") || HEUTE, nr = tage.indexOf(tag);
  const waehle = d => { setFeld(null); setEntwurf(null); const x = tage.find(y => y.datum === d); if (x.art === "test" || x.art === "termin") { app.setSchulFenster(test ? { ordnerId: ordner.id, id: test.id } : { ordnerId: ordner.id, typ: "test" }); return; } if (offenerTag && d === tag.datum) { if (tag.art === "heute" || raketeAuf(tag)) zu(); return; } setWahl(d); if (!offenerTag) beginneFahrt(true); };   // 709: die gewählte Karte nochmal antippen – ins Startbild, wenn es heute ist oder die Rakete dort steht
  const wische = s => { const x = tage[nr + s]; if (x && x.art !== "test" && x.art !== "termin") { setFeld(null); setWahl(x.datum); } }, zu = () => { setFeld(null); setEntwurf(null); beginneFahrt(false); };
  useEffect(() => { const f = () => { if (!document.hidden && !offenerTag) setWahl(tagIso()); }; document.addEventListener("visibilitychange", f); return () => document.removeEventListener("visibilitychange", f); }, [offenerTag]);   // Rückkehr in die App: zuerst heute
  const idRef = useRef(ordner.id); useLayoutEffect(() => { if (idRef.current === ordner.id) return; idRef.current = ordner.id; setWahl(heute); setFeld(null); setPlus(0); setEntwurf(null); }, [ordner.id]);   // eslint-disable-line react-hooks/exhaustive-deps

  // ── Bühne ──
  const tagRef = useRef(null), wurzelRef = useRef(null), fahrtRef = useRef({ war: offenerTag, laeuft: [], vorher: null }), kamera = KAMERAFAHRT && !ruhig(), raketeAuf = x => landung === x.datum && !(x.art === "heute" && unterwegs) && x.richtig > 0;   // geht = Tagesansicht wird gerade verlassen, bleibt bis zum Ende der Blende stehen
  const m = rampeMasse(mass.b, mass.h), S = m.S, gelernt = useMemo(() => woerter.filter(w => (w.f?.score ?? -9) >= 3).length, [woerter]);
  const landTag = landung === heute ? HEUTE : vergangen.find(x => x.datum === landung), dpr = Math.min(2, window.devicePixelRatio || 1) * S;
  const [, setLandNr] = useState(0);   // 729: andere Landschaft gewählt – Planet und Leiste neu zeichnen
  const land = useMemo(() => landBild(ordner.id, landung || heute, landTag?.richtig || 0, gelernt, m.W, m.R, dpr, { x: (m.rx - m.W / 2) / m.R, halb: (m.k * 22 + 10) / m.R }), [ordner.id, landung, landTag?.richtig, gelernt, m.W, m.R, m.k, dpr]);   // eslint-disable-line react-hooks/exhaustive-deps
  const folgeSig = (h?.heuteKeys || []).join(), worte = useMemo(() => buchstabenfolge(folgeSig ? folgeSig.split(",") : []), [folgeSig]), imTank = entwurf ?? (geschafft ? plus : offen);
  const laune = feld?.art === "tank" ? imTank >= 60 ? "uff" : "ruhig" : geschafft && getan && !plus ? "froh" : "";
  const zustand = { n: laeuft ? flugN - offen : 0, ziel: laeuft ? flugN : imTank, matt: false, laune, worte: imTank ? worte : "", zahl: imTank || (grenze > 0 ? "+" : "–"), land, zu: offenerTag }, zRef = useRef(zustand); zRef.current = zustand;
  const endeRef = useRef(null); endeRef.current = () => geschafft && plus ? h?.mehrStarten(plus) : h?.weiter();
  useEffect(() => {
    const cv = cvRef.current; if (!cv) return;   // Statistik oder Malfläche offen
    const b = starteRampe(cv, zRef.current, { groesse: (w, hh) => setMass({ b: w, h: hh }), ende: () => { haltFest(cv, { dauer: 760, zoom: 1.12, um: "50% 78%" }); endeRef.current?.(); }, zurueck: () => setFlug(false) });
    bRef.current = b; window.__rampe = b;   // für Tests
    return () => { laufWeiter(cv, b.stop); if (window.__rampe === b) window.__rampe = null; };
  }, [statistik, !!malt]);
  useEffect(() => { bRef.current?.setze(zustand); });
  // neue Wörter strömen durch den Schlauch in den Tank
  useEffect(() => { const M = merkRef.current, n = woerter.length - M.n; if (n > 0 && !flug && bRef.current && !ruhig()) bRef.current.stroeme(n, .3); M.n = woerter.length; merke(); });
  const buchTipp = () => app.setSchulListe(true);
  const los = () => {
    if (flug) { bRef.current?.springe(); return; }   // nochmal antippen: Start überspringen
    setFeld(null); setEntwurf(null); if (offen > 0 || plus > 0) { if (ruhig()) { endeRef.current(); return; } setFlug(true); bRef.current?.starte(unterwegs); return; }
    if (falsch) { zeigeBild(heute); return; } if (grenze > 0) setFeld({ art: "tank" }); else if (h?.wdhKeys.length && woerter.length) setFeld({ art: "alles" }); else buchTipp();
  };
  const zeigeBild = (d, tagD = d) => { MERK = { id: ordner.id, datum: tagD, offen: offenerTag }; app.oeffneHimmel(ordner.id, d); };
  // 705: neben den Planeten getippt – in den Sternenhimmel; hat der Tag kein Bild, zum nächstgelegenen
  const himmelTipp = () => { if (!bilder.length) { planetTipp(); return; } const n = x => Math.abs(tageAb(x, tag.datum)); zeigeBild([...bilder].sort((a, b) => n(a.d) - n(b.d))[0].d, tag.datum); };

  // ── Katze: was gerade dran ist ──
  const neuN = h?.lernNeu.length || 0, gesehen = merkRef.current.angesehen, neuFrisch = offen > 0 && !unterwegs && neuN > 0 && !(gesehen?.datum === heute && neuN <= gesehen.n), fehlt = stand ? Math.max(0, stand.heute - stand.getan) : 0;
  const bisTest = test ? [inTagen === 0 ? `Heute ist die ${testName}!` : `Noch ${inTagen === 1 ? "1 Tag" : `${inTagen} Tage`} bis zur ${testName}.`, `${stand.gelernt} von ${stand.alle} sitzen.`] : [];
  const [lage, rede, katzeTut] = !woerter.length ? ["leer", ["Hier ist noch nichts drin.", "Neue Vokabeln?"], buchTipp]
    : unterwegs ? ["unterwegs", [`Noch ${offen} bis zur Landung!`, "Weiter?"], los] : offen || plus ? ["bereit", [`${W(imTank)} im Tank.`, ...(test ? bisTest : ["Bist du bereit?"])], los]
    : falsch ? ["luecken", ["Gut gelandet!", falsch === 1 ? "Im Sternbild fehlt noch 1 Vokabel. Holen wir sie nach?" : `Im Sternbild fehlen noch ${falsch}. Holen wir sie nach?`], () => zeigeBild(heute)]
    : grenze > 0 ? ["gelandet", [getan ? "Gut gelandet!" : "Heute steht nichts an.", ...(fehlt ? [`Für die ${testName} heute noch ${fehlt}.`] : []), getan ? "Noch eine Reise?" : "Trotzdem fliegen?"], () => setFeld({ art: "tank" })]
    : ["geschafft", ["Alles geübt!", "Neue Vokabeln oder wiederholen?"], () => setFeld({ art: "alles" })];
  const lerneNeue = () => { merkRef.current.angesehen = { datum: heute, n: neuN }; merke(); h.lerne(); };

  // ── 710: der Planet wächst sichtbar ──
  // Einmal nach jedem Fortschritt, vom zuletzt gezeigten Stand zum neuen: in höchstens etwa acht Sprüngen (5er-, 10er-, 20er-Schritte …), danach landet die Rakete, wenn alles geübt und gewusst ist.
  // 711: fehlen noch Vokabeln, landet sie nicht: eine schnelle Runde, danach kreist sie ruhig weiter. Beim Vervollständigen ploppt der Planet noch einmal auf.
  const [katzenGruss, setKatzenGruss] = useState(null);   // 714: die Katze grüßt eine vorbeifliegende Rakete zurück
  const [wachs, setWachs] = useState(null);   // { von, n, ende, phase: "wachsen" | "landen" | "runde", warte, voll: am Ende vollständig }
  useLayoutEffect(() => {
    if (!offenerTag || tag.art !== "heute") { if (wachs) setWachs(null); return; } const g = merkRef.current.gezeigt, von = g?.datum === heute ? g.n : 0; if (richtig === von && g) return;
    merkRef.current.gezeigt = { datum: heute, n: richtig }; merke(); if (richtig > von && !ruhig()) setWachs({ von, n: von, ende: richtig, phase: "wachsen", voll: raketeAuf(HEUTE) && !falsch, warte: kamera && fahrtRef.current.war !== offenerTag ? 1000 : 650 });   // nach der Kamerafahrt
  }, [offenerTag, tag.datum, richtig]);   // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (wachs?.phase === "runde") { const id = setTimeout(() => setWachs(null), RUNDE); return () => clearTimeout(id); } if (!wachs || wachs.phase !== "wachsen") return; const alle = wachs.ende - wachs.von, schritt = [5, 10, 20, 25, 50, 100].find(x => alle / x <= 8.01) || Math.ceil(alle / 8), fertig = wachs.n >= wachs.ende;
    const id = setTimeout(() => setWachs(w => !w ? w : !fertig ? { ...w, n: Math.min(w.ende, w.n + schritt) } : raketeAuf(HEUTE) ? { ...w, phase: falsch ? "runde" : "landen" } : null), fertig ? 620 : wachs.n === wachs.von ? wachs.warte : 370); return () => clearTimeout(id);
  }, [wachs]);   // eslint-disable-line react-hooks/exhaustive-deps
  const tagS = wachs && tag.art === "heute" ? { ...tag, richtig: Math.min(wachs.n, tag.ziel - .01) } : tag;   // so wird er gerade gezeigt; der Ring bleibt bis zur Landung

  // ── Kamerafahrt (708) ──
  // Beide Bilder stehen still und werden nur als Ganzes bewegt. Es zählt der Punkt, um den sich alles dreht: er wandert ohne Sprung vom einen Bild ins andere; wie groß
  // etwas in der Blende ist, darf springen – das wirkt wie eine große Strecke. Mit Rakete bzw. Planet: das Startbild ist nah dran, die Tagesansicht weit weg.
  // Heute erst das Sternbild: vom Startbild aus fliegt man auf das Sternbild am Himmel zu, zurück davon weg.
  const beginneFahrt = auf => { const r = wurzelRef.current?.querySelector(".rampe-leiste .tl")?.getBoundingClientRect(); fahrtRef.current.vorher = r && [r.left + r.width / 2, r.top + r.height / 2, r.height]; if (!auf) setGeht(kamera); setOffen(auf); };
  useLayoutEffect(() => {
    const F = fahrtRef.current, R = wurzelRef.current, el = tagRef.current; if (F.war === offenerTag) return; F.war = offenerTag; F.laeuft.forEach(a => a.cancel()); F.laeuft = [];
    const planet = el?.querySelector(".ta-planet"), cv = cvRef.current, ende = () => { LIVE.halt = false; bRef.current?.kamera(null); }; if (!kamera || !planet || !cv) { setGeht(false); ende(); return; }
    const q = tagMasse(tagS, mass), gleich = tag.art === "heute" && !!bildHeute, stern = tag.art === "heute" && !gleich && !(q.d > 0), steht = raketeAuf(tag) && !tag.fehlt, p = steht ? -(q.d * .465 + q.rakete * .42) : 0, B = [q.x, q.y + p], feldE = R.querySelector(".rampe-feld"), fr = feldE?.querySelector("span")?.getBoundingClientRect(), wr = R.getBoundingClientRect();
    const A = stern && fr ? [fr.left + fr.width / 2 - wr.left, fr.top + fr.height / 2 - wr.top] : [m.rx * S, (m.fuss - m.h * .5) * S], weg = f => [(B[0] - A[0]) * f, (B[1] - A[1]) * f];
    // Planet mit z-facher Größe, sein Zoompunkt ist um den Anteil f vom eigenen Platz B zum Platz A im Startbild gewandert
    const P = (z, f) => { const [x, y] = weg(f); return { transform: `translate(calc(-50% + ${-x}px),calc(-50% + ${p - y - z * p}px)) scale(${z})` }; }, C = (z, f) => { const [x, y] = weg(f); return { transform: `translate(${x}px,${y}px) scale(${z})` }; }, FE = C;
    const k = stern ? 1 : .75, startNah = C(1 / k, 0), startFern = stern ? C(1.22, .1) : C(1.1, .2), tagNah = stern ? P(.42, .8) : P(2.6, .8), tagDa = P(1, 0), blass = [{ opacity: 0 }, { opacity: 1 }], weich = [{ opacity: 1 }, { opacity: 0 }];
    LIVE.halt = true; bRef.current?.kamera(k, ...A); cv.style.transformOrigin = `${A[0]}px ${A[1]}px`;
    const mach = (e, b, o) => { if (!e) return null; const a = e.animate(b, { fill: "both", ...o }); F.laeuft.push(a); return a; }, worte = el.querySelectorAll(`.ta-kopf,.ta-titel,.ta-zahl,.ta-fuss,.ta-termin,.ta-buch${gleich ? "" : ",.ta-bild"}`), rede = R.querySelector(".rampe-rede"), sterne = el.querySelector(".ta-sterne"), REIN = "cubic-bezier(.5,0,.85,.6)", RAUS = "cubic-bezier(.15,.55,.3,1)"; let letzte;
    if (stern && fr) { const f = feldE.getBoundingClientRect(); feldE.style.transformOrigin = `${fr.left + fr.width / 2 - f.left}px ${fr.top + fr.height / 2 - f.top}px`; }
    // 711: zeigen beide Ansichten dasselbe Sternbild, bleibt es über der Blende stehen – der Name rührt sich nicht, das Bild wächst oder schrumpft nur um seine Ecke oben rechts
    const feldFahrt = () => { const auf = offenerTag, nah = [{ opacity: 0 }, { opacity: 1 }]; mach(feldE?.querySelector("b"), auf ? nah : nah.reverse(), { duration: 240, delay: auf ? 260 : 60 }); const o = { duration: 460, delay: auf ? 60 : 120, easing: "cubic-bezier(.4,0,.2,1)" }, s = [{ transform: "none" }, { transform: `scale(${1 / GROSS})` }]; const hh = [{ zIndex: 5, transform: "none" }, { zIndex: 5, transform: `translateY(${himmelHoch(mass)}px)` }]; mach(feldE, auf ? hh : hh.reverse(), o); mach(feldE?.querySelector(".hb"), auf ? s : s.reverse(), o); mach(el.querySelector(".ta-bild"), [{ opacity: 0 }, { opacity: 0 }], { duration: 640 }); };
    if (offenerTag) {
      setGeht(false); mach(cv, [startNah, startFern], { duration: 320, easing: REIN }); mach(rede, weich, { duration: 110 }); if (gleich) feldFahrt(); else mach(feldE, stern ? [FE(1, 0), FE(1.9, .1)] : weich, { duration: stern ? 320 : 160, easing: stern ? REIN : "linear" });
      mach(el, blass, { duration: 220, delay: 150 }); letzte = mach(planet, [tagNah, tagDa], { duration: 500, delay: 140, easing: RAUS }); worte.forEach(e => mach(e, blass, { duration: 220, delay: 400 })); mach(sterne, [{ transform: `scale(${stern ? .85 : 1.25})` }, { transform: "none" }], { duration: 500, delay: 140, easing: RAUS });
    } else {
      mach(planet, [tagDa, tagNah], { duration: 370, easing: REIN }); worte.forEach(e => mach(e, weich, { duration: 110 })); mach(sterne, [{ transform: "none" }, { transform: `scale(${stern ? .85 : 1.25})` }], { duration: 370, easing: REIN }); mach(el, weich, { duration: 220, delay: 170 });
      letzte = mach(cv, [startFern, startNah], { duration: 470, delay: 170, easing: RAUS }); mach(rede, blass, { duration: 180, delay: 430 }); if (gleich) feldFahrt(); else mach(feldE, stern ? [FE(1.9, .1), FE(1, 0)] : blass, { duration: stern ? 470 : 200, delay: stern ? 170 : 380, easing: stern ? RAUS : "linear" });
    }
    // die Planeten der Leiste gleiten auf ihre neue Größe (nur vergrößert, nichts wird neu angeordnet), der Ordnername blendet am neuen Platz ein
    const tl = R.querySelector(".rampe-leiste .tl"), alt = F.vorher, n = tl?.getBoundingClientRect(); if (alt && n?.height) mach(tl, [{ transform: `translate(${alt[0] - n.left - n.width / 2}px,${alt[1] - n.top - n.height / 2}px) scale(${alt[2] / n.height})` }, { transform: "none" }], { duration: 460, easing: "cubic-bezier(.4,0,.2,1)" });
    mach(R.querySelector(".rampe-name"), blass, { duration: 200, delay: offenerTag ? 400 : 430 });
    letzte.onfinish = () => { if (F.war !== offenerTag) return; if (offenerTag) { F.laeuft.forEach(a => a.cancel()); F.laeuft = []; LIVE.halt = false; } else setGeht(false); };
  }, [offenerTag]);   // eslint-disable-line react-hooks/exhaustive-deps
  // erst wenn die Tagesansicht wirklich weg ist, wird die Bewegung zurückgenommen – sonst stünde sie noch einmal für ein Bild voll da
  useLayoutEffect(() => { const F = fahrtRef.current; if (geht || offenerTag || !F.laeuft.length) return; F.laeuft.forEach(a => a.cancel()); F.laeuft = []; LIVE.halt = false; bRef.current?.kamera(null); }, [geht]);   // eslint-disable-line react-hooks/exhaustive-deps

  // der Planet, der sich gleich öffnen könnte, wird in einer ruhigen Minute schon aufgebaut: der gewählte Tag und der der letzten Landung, dazu das Bild der Galaxie
  const vorher = [tag, vergangen.find(x => x.datum === landung)].filter(x => x && (x.richtig > 0 || !x.ziel)).map(x => `${x.datum}|${x.richtig || 0}|${x.ziel ? "" : "leer"}`).join();
  useEffect(() => {
    if (offenerTag || flug) return; const l = [["galaxie"], ...vorher.split(",").filter(Boolean).map(x => x.split("|"))], px = Math.min(1240, Math.round(mass.b * .66 * 1.6 * Math.min(2, devicePixelRatio || 1))); let id = 0, zeit = setTimeout(function naechster() { const x = l.shift(); if (!x) return; const f = () => { if (x[0] === "galaxie") { const c = document.createElement("canvas"); c.width = 220; c.height = 176; galaxieBild(c, galaxie.h, galaxie.nr); } else bereiteVor(ordner.id, x[0], +x[1], !!x[2], px); zeit = setTimeout(naechster, 160); }; if (window.requestIdleCallback) id = requestIdleCallback(f, { timeout: 1500 }); else f(); }, 450);
    return () => { clearTimeout(zeit); if (id) window.cancelIdleCallback?.(id); };
  }, [vorher, offenerTag, flug, mass.b]);   // eslint-disable-line react-hooks/exhaustive-deps

  // ── Ziel malen ──
  const malen = () => setMalt({ teile: merkRef.current.ziel?.datum === heute ? merkRef.current.ziel.teile : null });
  const zielFertig = (bild, teile) => { merkRef.current.ziel = { datum: heute, bild, ...(teile ? { teile } : { ueb: true }) }; merke(); setMalt(null); neuZeichnen(x => x + 1); };
  const planetTipp = () => { if (tag.art === "heute" && !bildHeute && !meine) { if (hat) malen(); else buchTipp(); return; } if (tag.art === "heute" || raketeAuf(tag)) zu(); };   // 705: der Planet führt zum Startbild; 706/708: hinein geht es über heute oder über den Planeten, auf dem die Rakete steht

  // 704: nach dem Malen schrumpft das Bild genau an seinen Platz im Kreis von heute
  const zielPlatz = S => { const { x, y, R } = tagMasse(HEUTE, mass), q = ahnungG(R); return bildOrte(S).map(([u, v]) => [x + (u - .5) * q, y + (v - .5) * q]); };

  if (statistik) return <TagesStatistik app={app} ordner={ordner} reihe={reihe} tage={statistikTage(vergangen, reihe, HEUTE, erg, heute, h, fVon, hz)} menge={erg?.menge || null} wahl={wahl} onWahl={setWahl} onZurueck={() => setStatistik(false)}/>;
  if (malt) return <MalAnsicht ordnerId={ordner.id} teile={malt.teile} fertigText="Fertig" platz={zielPlatz} onBild={zielFertig} onZurueck={() => setMalt(null)} tt={tt}/>;

  const leisteH = m.leiste * S, leisteAuf = clamp(mass.h * .078, 52, 74), nameH = clamp(leisteH * .24, 18, 30), hoehe = offenerTag ? leisteAuf : leisteH - nameH, frage = !ziel && hat && !getan;
  const ort = (x, y, b, k) => ({ left: x * S, top: y * S, width: b * S, height: k * S }), spalte = Math.min(mass.b, 460 * Math.max(1, S)), sx = f => mass.b / 2 + (f - .5) * spalte, feldB = Math.min(330, mass.b - 24);
  const avail = <p className="klein"><span>{grenze} verfügbar</span><span>{geschafft ? mehr?.neu || 0 : da.neu} neue, {geschafft ? mehr?.wdh || 0 : da.wdh} {geschafft ? "andere" : "fällige"}</span></p>;
  const zahlFeld = (nameF, style) => <ReglerFeld name={nameF} titel={getan ? "Weitere Vokabeln" : "Nächster Flug"} text={v => getan && geschafft ? `+ ${W(v)}` : W(v)} wert={entwurf ?? (geschafft ? plus : offen)} von={geschafft ? 0 : Math.min(SCHRITT, grenze)} bis={grenze} schritt={SCHRITT} onEntwurf={setEntwurf} onWert={setzeZahl} fuss={avail} style={{ width: feldB, ...style }} tt={tt}/>;
  return (
    <div ref={wurzelRef} className={`reise rampe${flug ? " flug" : ""}${offenerTag ? " auf" : ""}${kamera ? " kam" : ""}${geht ? " geht" : ""}`} data-rampe={ordner.id} data-rampe-lage={lage} data-plan-heute={geschafft ? "geschafft" : "offen"} data-land={`${land.thema}/${land.dinge}`}>
      <canvas ref={cvRef} className="reise-buehne" onClick={e => { if (!flug && !offenerTag && bilder.length && e.clientY - e.currentTarget.getBoundingClientRect().top < m.boden * m.S) himmelTipp(); }}/>
      <Besucher mass={mass} an={!flug && !offenerTag && !geht && !feld && !blatt && !app.schulFenster} onKatze={setKatzenGruss}/>
      <button className="rampe-ziel rampe-rakete" style={ort(m.rx, m.fuss - m.h * .74, m.k * 44, m.h * .5)} data-plan-weiter data-plan-offen={offen} onClick={los} aria-label={unterwegs ? "Weiter" : "Losfliegen"} {...tt(offen || plus ? unterwegs ? "Weiter: dorthin, wo deine Rakete steht" : `Los: ${W(imTank)}` : "Noch eine Reise")}/>
      <button className="rampe-ziel" style={ort(m.rx, m.fuss - m.h * .27, m.k * 44, m.h * .38)} data-rampe-tank={imTank} onClick={() => { if (laeuft) { los(); return; } if (!grenze) { if (woerter.length) setFeld({ art: "alles" }); else buchTipp(); return; } setEntwurf(null); setFeld(f => f?.art === "tank" ? null : { art: "tank" }); }} aria-label="Vokabeln dieses Flugs" {...tt("Tank: so viele Vokabeln fliegen mit – antippen zum Ändern")}/>
      <button className="rampe-ziel" style={ort(m.bx, m.by - 14, 82, 74)} data-rampe-buch onClick={buchTipp} aria-label="Aufgaben und Schulaufgaben" {...tt("Zauberbuch: Aufgaben und Schulaufgaben anlegen, ansehen und laden")}/>
      <button className="rampe-ziel" style={ort(m.kx, m.fuss + m.vorn - m.kr * 1.9, m.kr * 3, m.kr * 4.1)} data-rampe-katze={lage} onClick={katzeTut} aria-label={rede.join(" ")} {...tt("Die Katze weiß, was gerade dran ist")}/>
      <div className="rampe-rede" data-rampe-rede={lage} style={{ left: sx(.053), bottom: mass.h - (m.fuss + m.vorn - m.kr * 4.05) * S, width: Math.min(spalte * .33, (m.rx - m.k * 24) * S - sx(.053) - 6), "--spitze": `${m.kx * S - sx(.053)}px`, fontSize: clamp(14.5 * S, 13.5, 20) }} onClick={katzeTut}>
        {katzenGruss ? <span data-katzen-gruss>{katzenGruss[0]}<small>{katzenGruss[1]}</small></span> : rede.map((z, i) => <span key={i}>{z}</span>)}
        {!katzenGruss && neuFrisch && <button data-rampe-neue-ansehen={neuN} onClick={e => { e.stopPropagation(); lerneNeue(); }} {...tt(`Die ${neuN} neuen Wörter erst ansehen – ohne Abfrage`)}>{neuN} neue ansehen</button>}
      </div>
      <ZielFeld bild={ziel} gelandet={!!bildHeute} text={bildHeute ? bildHeute.n : zielUeb ? "Überraschung" : ziel ? ziel.titel && ziel.eigen ? ziel.titel : "Ziel von heute" : hat ? "Wohin fliegen wir?" : ""} mass={mass} onClick={() => { setWahl(heute); beginneFahrt(true); }} tt={tt}/>
      {feld?.art === "tank" && <><div className="flug-schleier" onClick={() => { setFeld(null); setEntwurf(null); }}/>{zahlFeld("tank", { left: clamp(m.rx * S - feldB / 2, 12, mass.b - feldB - 12), bottom: mass.h - (m.fuss - m.h * .47) * S })}</>}
      {feld?.art === "alles" && <><div className="flug-schleier" onClick={() => setFeld(null)}/><div className="flug-feld alles" data-flug-feld="alles" style={{ width: feldB, left: (mass.b - feldB) / 2, top: mass.h * .4 }}><p><b>Alles geübt!</b></p><button className="ta-ok" data-rampe-neue onClick={buchTipp}>Neue Vokabeln</button>{h?.wdhKeys.length > 0 && <button className="ta-worte" data-rampe-wiederholen={h.wdhKeys.length} onClick={() => { setFeld(null); h.wiederhole(); }} {...tt(`Die ${h.wdhKeys.length} unsichersten Wörter noch einmal`)}>Bekannte wiederholen</button>}</div></>}

      <div className="rampe-tag" ref={tagRef} aria-hidden={!offenerTag}>{(offenerTag || geht) && <TagAnsicht app={app} ordnerId={ordner.id} tag={tagS} wachs={tagS === tag ? null : wachs} onGewachsen={() => setWachs(null)} mass={mass} ziel={tag.art === "heute" ? ziel : null} frage={tag.art === "heute" && frage} rakete={landung === tag.datum} unterwegs={(tag.art === "heute" && unterwegs) || (landung === tag.datum && tag.fehlt > 0)} galaxie={galaxie} test={test && { termin: test.termin, kurz: kurz(test.termin) }}
        feld={feld} onFeld={f => { setEntwurf(null); if (f?.art === "zahl" && !grenze) { buchTipp(); return; } setFeld(f); }} onPlanet={planetTipp} onLandschaft={() => { naechsteLandschaft(ordner.id, tag.datum); setLandNr(v => v + 1); }} onOrdner={() => setBlatt(true)} onStatistik={() => setStatistik(true)} onVerlassen={() => app.geheZuBereich("quiz")} onZu={zu} onWisch={wische} onHeute={() => { setFeld(null); setWahl(heute); }} onHimmel={himmelTipp} onBild={zu}/>}
        {offenerTag && feld?.art === "zahl" && zahlFeld("zahl", { left: (mass.b - feldB) / 2, top: mass.h * .105 })}
        {offenerTag && feld?.art === "neu" && <ReglerFeld name="neu" titel="Neue Wörter, wenn möglich" text={v => v >= 10 ? `${v} %` : "Auto"} wert={entwurf ?? (plan.neuAnteil || 0)} von={0} bis={100} schritt={10} onEntwurf={v => setEntwurf(v)} onWert={setzeAnteil} style={{ width: feldB, left: (mass.b - feldB) / 2, bottom: mass.h * .19 }} tt={tt}/>}
        {offenerTag && feld?.art === "test" && test && <div className="flug-feld test" data-flug-feld="test" style={{ width: feldB, left: (mass.b - feldB) / 2, bottom: mass.h * .08 }}>
          <p><span>{testName}</span><b>{datumKurz(test.termin)}</b></p>
          <p className="klein"><span>Schon gelernt</span><span data-test-stand={`${stand.gelernt}/${stand.alle}`}>{stand.gelernt} von {stand.alle}</span></p><i className="balken"><i style={{ width: `${stand.alle ? stand.gelernt / stand.alle * 100 : 0}%` }}/></i>
          {stand.heute > 0 && <p className="klein"><span>Heute dafür nötig</span><span>{fehlt ? `${stand.getan} von ${stand.heute}` : "geschafft"}</span></p>}
          <p className="klein"><span>Übrige fällige Vokabeln</span></p>
          <div className="wahl2">{[[true, "warten"], [false, "mitüben"]].map(([v, n]) => <button key={n} className={!!plan.nurTest === v ? "an" : ""} data-test-uebrige={n} onClick={() => { const { nurTest: _n, ...p } = getan ? plan : ohneTag(plan); speicherePlan(app, ordner.id, v ? { ...p, nurTest: true } : p); }}>{n}</button>)}</div>
          <button className="ta-worte" data-test-aendern onClick={() => { setFeld(null); app.setSchulFenster({ ordnerId: ordner.id, id: test.id }); }}>Termin ändern</button>
        </div>}
      </div>

      <div className="rampe-leiste" data-rampe-leiste style={{ height: offenerTag ? leisteAuf : leisteH }}><TageLeiste ordnerId={ordner.id} tage={tage} wahl={tag.datum} onWahl={waehle} hoehe={hoehe} breite={mass.b} rakete={unterwegs ? null : landung} unterwegs={unterwegs} tt={tt}/></div>
      <b className="rampe-name" data-rampe-name style={{ top: offenerTag ? mass.h * .05 : mass.h - leisteH + nameH * .62, fontSize: offenerTag ? clamp(mass.b * .042, 15, 19) : nameH * .6, maxWidth: offenerTag ? Math.min(mass.b, 560) * .36 : "90%" }}>{ordner.name}</b>

      {blatt && (<>
        <div className="rampe-schleier" data-wisch-aus onClick={() => setBlatt(false)}/>
        <div className="rampe-blatt" data-rampe-ordner data-wisch-aus>
          <h2>Was üben wir heute?</h2>
          <div className="rampe-welten">
            {ordnerListe.map((x, i) => <button key={x.id} data-rampe-welt={x.id} className={x.id === ordner.id ? "an" : ""} onClick={() => { setBlatt(false); app.setSlotOrdner(x.id); }}><Galaxie i={i}/><b>{x.name}</b></button>)}
            <button data-rampe-neu onClick={() => { setBlatt(false); app.setSchulNeu(""); app.setSlotOrdner(null); app.setSlotSektionAufgeklappt(true); }}><span className="rampe-leerplanet">＋</span><b>Neuer Ordner</b></button>
          </div>
        </div>
      </>)}
      {app.schulFenster && SchulAufgabeFenster(app)}
    </div>
  );
}
/** Tage für die Statistik (Balken): vergangene, heute und alle geplanten */
function statistikTage(vergangen, reihe, H, erg, heute, h, fVon, hz) {
  const von = new Map(reihe.map(x => [x.datum, x])), l = vergangen.map(x => { const q = von.get(x.datum); return { datum: x.datum, gesamt: x.ziel, n: x.ziel, ziel: q.z || null, teile: [["nur", x.ziel]], split: null, war: true }; }), v = erg ? saeulenDaten(erg, heute, h.tag, fVon) : [];
  return [...l, ...(v.length ? v : [{ t: { datum: heute }, gesamt: 0, n: { neu: 0, arbeit: 0, wdh: 0 } }]).map(d => { const jetzt = d.t.datum === heute; return { datum: d.t.datum, gesamt: d.gesamt, teile: [["wdh", d.n.wdh], ["ueben", d.n.arbeit], ["neu", d.n.neu]], jetzt, kommt: !jetzt, n: jetzt ? H.richtig : 0, ziel: null, mehr: jetzt ? hz.mehr : 0, frei: false, test: d.t.test, probe: d.t.probe, erledigt: jetzt ? d.t.erledigt : 0 }; })];
}
/** Feld oben rechts: das Ziel von heute – vor dem Flug nur zu erahnen, nach der Landung das Sternbild mit seinen Lücken */
const ZielFeld = ({ bild, gelandet, text, mass, onClick, tt }) => <HimmelBild gross stumm={!!bild} staub={!gelandet} className="rampe-feld" data-rampe-feld={gelandet ? "bild" : bild ? "ziel" : "leer"} mass={mass} rand={(mass.b - Math.min(mass.b, 560)) / 2} bild={bild} name={text} onClick={onClick} aria-label={text || "Heute"} {...tt("Das Ziel von heute")}/>;
function Galaxie({ i }) {
  const ref = useRef(null); useEffect(() => { const p = ordnerPlanet(i); galaxieBild(ref.current, p.h, p.nr); }, [i]);
  return <canvas ref={ref} width={220} height={176}/>;
}
