import { useEffect, useMemo, useState } from "react";
import { SK, lsLesen } from "../speicher.js";
import { istSchulordner, tagIso } from "../logik/schule.js";
import { listeSprache } from "../sprache.js";
import { passendeSpiele, zerlegeWort } from "../logik/spielstation.js";
import { SPIEL_ARTEN } from "../logik/strecke.js";
import { planWoerter } from "../bereiche/SchulPlan.jsx";
import { SPIELE, SpielStation } from "./ReiseAnsicht.jsx";
import { Sprechprobe } from "./Sprechprobe.jsx";
import { starteMahjong } from "./mahjong.js";
import { starteKurier } from "./kurier.js";
import { starteKater } from "./kater.js";
import { starteKlingel } from "./klingel.js";
import { starteDomino } from "./domino.js";
import { startePlaneten } from "./planeten.js";
import { starteWerft } from "./werft.js";
import { starteSchnuppen } from "./schnuppen.js";
import { starteWende } from "./wende.js";

// 649 Spielhalle: nur in der Testversion (aufgerufen von TestLeiste.jsx). Alle Minispiele direkt antippen oder der Reihe nach spielen, mit den eigenen
// Wörtern des Schulordners. Nichts davon zählt im Lernstand. In der echten App gibt es diese Seite nicht.
// 650/653: Entwürfe – nur hier zu spielen, noch keine Stationen der Reise
const ENTWUERFE = { kater: { name: "Schwarzer Kater", h: 282, starte: starteKater }, klingel: { name: "Klingeln", h: 36, starte: starteKlingel }, domino: { name: "Domino", h: 196, starte: starteDomino }, planeten: { name: "Planeten", h: 330, starte: startePlaneten }, werft: { name: "Werft", h: 150, starte: starteWerft }, schnuppen: { name: "Sternschnuppen", h: 52, starte: starteSchnuppen }, wende: { name: "Wendekacheln", h: 222, starte: starteWende }, mahjong: { name: "Mahjong", h: 244, starte: starteMahjong }, kurier: { name: "Sternenkurier", h: 18, starte: starteKurier } }, ALLE = [...Object.keys(ENTWUERFE), ...SPIEL_ARTEN], WAS = { ...SPIELE, ...ENTWUERFE };
const mische = l => l.map(x => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
const NOTVORRAT = "Garten=garden|Küche=kitchen|Fluss=river|Frühstück=breakfast|Traum=dream|Brücke=bridge|Wolke=cloud|Freund=friend|Berg=mountain|Fenster=window|Löffel=spoon|Schlüssel=key|Insel=island|Wald=forest|Decke=blanket|Geschenk=present|Tasche=bag|Spiegel=mirror|Feder=feather|Stern=star".split("|").map((x, i) => { const [f, a] = x.split("="); return { key: "not__" + i, f, a, sprache: "en" }; });

/** Wörter des zuletzt benutzten Schulordners (sonst des ersten mit Wörtern) */
function holeWoerter() {
  const sd = lsLesen(SK.slots, {}) || {}, anker = lsLesen("vokabel_schul_anker", null), ordner = (sd.ordner || []).filter(istSchulordner).sort((a, b) => (b.id === anker) - (a.id === anker)), index = new Map((lsLesen(SK.listenIndex, []) || []).map(l => [l.id, l]));
  for (const o of ordner) {
    const listen = new Map(), l = planWoerter(sd.gespeichert || [], o.id).map(({ key }) => { const [lid, vid] = key.split("__"); if (!listen.has(lid)) listen.set(lid, new Map((lsLesen(SK.liste(lid))?.vokabeln || []).map(v => [String(v.id), v]))); const v = listen.get(lid).get(vid), f = String(v?.D1?.wert || "").trim(), a = String(v?.E1?.wert || "").trim(); return f && a ? { key, f, a, sprache: String(index.get(lid) ? listeSprache(index.get(lid)) : "en").slice(0, 2) } : null; }).filter(Boolean);
    if (l.length >= 7) return { name: o.name, woerter: l };
  }
  return { name: "Beispielwörter", woerter: NOTVORRAT };
}
/** Vorrat wie an einer Station: 16 zufällige Wörter, je drei Antworten; Stand negativ, damit auch das Sudoku geht */
function baueVorrat(woerter) {
  const antworten = [...new Set(woerter.map(w => w.a))];
  return mische(woerter).slice(0, 16).map(e => { const falsch = mische(antworten.filter(a => a !== e.a)).slice(0, 2), w = mische([e.a, ...falsch]), t = zerlegeWort(e.a, e.sprache); return { ...e, w, ok: w.indexOf(e.a), art: t?.art || "", wort: t?.wort || "", neu: Math.random() < .4, stand: -1 - Math.floor(Math.random() * 3) }; });
}

export function Spielhalle({ onZu }) {
  const quelle = useMemo(holeWoerter, []), [lauf, setLauf] = useState(null), [vorrat, setVorrat] = useState(() => baueVorrat(quelle.woerter)), [erg, setErg] = useState({});   // lauf: { spiel, nr, reihe: [übrige] | null }
  const geht = useMemo(() => new Set(passendeSpiele(vorrat, () => 0)), [vorrat]);
  const starte = (spiel, reihe = null) => { let v = vorrat; if (ENTWUERFE[spiel]) v = baueVorrat(quelle.woerter); else for (let i = 0; i < 25 && !passendeSpiele(v = baueVorrat(quelle.woerter), () => 0).includes(spiel); i++); setVorrat(v); setLauf(l => ({ spiel, reihe, nr: (l?.nr || 0) + 1 })); };
  const alle = () => { const [a, ...r] = mische([...ALLE]); starte(a, r); };
  const weiter = e => { const { spiel, reihe } = lauf; setErg(x => ({ ...x, [spiel]: e ? (e.sterne ?? null) : "übersprungen" })); if (reihe?.length) starte(reihe[0], reihe.slice(1)); else setLauf(null); };
  // 672 Direktlink: #spiel=<name> startet das Spiel; beim Verlassen verschwindet der Zusatz, damit die App danach wieder normal öffnet
  useEffect(() => { const f = () => { const s = (location.hash.match(/^#spiel=(\w+)$/) || [])[1]; if (s && Object.hasOwn(WAS, s)) starte(s); }; f(); addEventListener("hashchange", f); return () => removeEventListener("hashchange", f); }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  const ohneLink = () => { if (location.hash) history.replaceState(history.state, "", location.pathname + location.search); };
  if (lauf?.spiel === "sprechen") return <Sprechprobe woerter={quelle.woerter} onZu={() => setLauf(null)}/>;
  if (lauf) return <SpielStation key={lauf.nr} reise={{ datum: tagIso(), erst: {}, spiel: { i: 0 }, abschnitte: [{ art: "spiel", keys: [], spiel: lauf.spiel, vorrat, ...(ENTWUERFE[lauf.spiel] && { starte: ENTWUERFE[lauf.spiel].starte, inhalt: { paare: vorrat.map(e => ({ key: e.key, frage: e.f, antwort: e.a })), woerter: vorrat.filter(e => e.wort).map(e => ({ key: e.key, frage: e.f, art: e.art, wort: e.wort, sprache: e.sprache })) } }) }] }} onFertig={e => { ohneLink(); weiter(e); }} onNochmal={() => setLauf(l => ({ ...l, nr: l.nr + 1 }))} onZurueck={() => { ohneLink(); setLauf(null); }}/>;
  return (
    <div className="reise halle" data-halle>
      <header><button className="rundknopf reise-zurueck" data-halle-zu onClick={() => { ohneLink(); onZu(); }} aria-label="Zurück">‹</button><div><h1>Spielhalle</h1><small>{quelle.name} · {quelle.woerter.length} Wörter · zählt nicht im Lernstand</small></div></header>
      <button className="halle-alle" data-halle-alle onClick={alle}>Alle nacheinander</button>
      <div className="halle-spiele">
        {ALLE.map(s => <button key={s} data-halle-spiel={s} disabled={!geht.has(s) && !ENTWUERFE[s] && quelle.woerter.length < 12} onClick={() => starte(s)}><i style={{ background: `radial-gradient(circle at 32% 28%, hsl(${WAS[s].h + 14} 85% 80%), hsl(${WAS[s].h} 70% 56%) 42%, hsl(${WAS[s].h - 14} 70% 24%))` }}/><b>{WAS[s].name}</b><small>{erg[s] == null ? (ENTWUERFE[s] ? "neu" : "") : typeof erg[s] === "number" ? `★ ${erg[s]}` : erg[s]}</small></button>)}
        <button data-halle-spiel="sprechen" onClick={() => setLauf({ spiel: "sprechen", nr: 0 })}><i style={{ background: "radial-gradient(circle at 32% 28%, #fff, #ff9fb0 42%, #7a2340)" }}/><b>Sprechen</b><small>Versuch</small></button>
      </div>
    </div>
  );
}
