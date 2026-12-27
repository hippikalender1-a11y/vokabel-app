import { useEffect, useMemo, useRef, useState } from "react";
import { bildKennung, himmelFragen, schliesseLuecke, zaehleSterne } from "./himmel.js";
import { starteHimmel } from "./himmelBuehne.js";
import { NameFeld } from "./NameFeld.jsx";

// 591 Sternenhimmel eines Schulordners: alle Sternbilder rundum (Bühne in himmelBuehne.js).
// Antippen holt ein Bild in die Mitte, unten stehen Name (antippen = umbenennen), Datum und die Sterne; hat das Bild Lücken,
// startet der Knopf darunter ein kurzes Quiz mit genau diesen Wörtern (zählt nicht im Lernstand). Langer Druck = Auswertung.
// neu = Tagesende: das neue Bild schwebt an seinen Platz (Antippen überspringt).
const langesDatum = iso => { const [j, m, t] = String(iso).split("-").map(Number); return new Date(j, m - 1, t).toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long" }); };
const mischen = a => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

const Pfeil = ({ d }) => <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d}/></svg>;
export function HimmelAnsicht({ bilder: gespeichert, neu = false, titel = "", einst: einst0, onEinst, onZurueck, onUmbenennen, onLuecke, tt = () => ({}) }) {
  const ref = useRef(null), bRef = useRef(null);
  const [bilder, setBilder] = useState(() => [...(gespeichert || [])].reverse());   // neuestes zuerst (wie am Himmel)
  const [fokus, setFokus] = useState(null), [karte, setKarte] = useState(null);
  const [einst, setEinst] = useState(() => ({ milch: true, schnuppe: true, ...(einst0 || {}) }));
  const [quiz, setQuiz] = useState(null);   // { i, fragen, k, wahl, ok }
  useEffect(() => {
    const b = starteHimmel(ref.current, { bilder, neu, einst, start: 0 }, { fokus: setFokus, lang: i => setKarte(i) });
    bRef.current = b; window.__himmel = b;   // für Tests
    return () => { b.stop(); if (window.__himmel === b) window.__himmel = null; };
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  const schalte = k => { const e = { ...einst, [k]: !einst[k] }; setEinst(e); bRef.current?.setzeEinst(e); onEinst?.(e); };

  const t = fokus != null ? bilder[fokus] : null, z = zaehleSterne(t);
  const kt = karte != null ? bilder[karte] : null;
  const fragen = useMemo(() => t ? himmelFragen(t, bilder) : [], [t, bilder]);
  const starteQuiz = () => {
    if (!t || !fragen.length) return;
    setKarte(null);
    setQuiz({ i: fokus, fragen: fragen.map(f => ({ ...f, w: mischen(f.w) })), k: 0, wahl: null });
    bRef.current?.quiz(fokus);
  };
  const quizEnde = () => { setQuiz(null); bRef.current?.quiz(null); };
  const antworte = w => {
    if (!quiz || quiz.wahl != null) return;
    const f = quiz.fragen[quiz.k], ok = w === f.a;
    setQuiz({ ...quiz, wahl: w, ok });
    if (ok) {
      const alt = bilder[quiz.i], neuB = schliesseLuecke(alt, f.k);
      setBilder(bs => bs.map((x, j) => j === quiz.i ? neuB : x));
      onLuecke?.(bildKennung(alt), f.k);
      [...neuB.z].forEach((c, j) => { if (c === "h" && alt.z[j] === "o") bRef.current?.zuenden(quiz.i, j, !neuB.z.includes("o")); });
    }
    const letzte = quiz.k + 1 >= quiz.fragen.length;
    setTimeout(() => { if (letzte) quizEnde(); else setQuiz(q => q && { ...q, k: q.k + 1, wahl: null }); }, ok ? 900 : 1500);
  };
  const benenne = n => { setBilder(bs => bs.map(x => x === t ? { ...x, n } : x)); onUmbenennen?.(bildKennung(t), n); };
  const f = quiz ? quiz.fragen[quiz.k] : null;

  return (
    <div className="reise himmel" data-himmel data-himmel-bilder={bilder.length} data-himmel-fokus={fokus ?? ""} data-himmel-neu={neu ? "" : undefined}>
      <canvas ref={ref} className="reise-buehne" data-himmel-buehne/>
      <div className="reise-kopf">
        <b>Himmel</b>{titel && <span className="reise-datum">· {titel}</span>}
        <span style={{ flex: 1 }}/>
        <button className={"reise-rund himmel-schalter" + (einst.milch ? " an" : "")} data-himmel-milch={einst.milch ? "an" : "aus"} onClick={() => schalte("milch")} {...tt("Milchstraße ein/aus")}>🌌</button>
        <button className={"reise-rund himmel-schalter" + (einst.schnuppe ? " an" : "")} data-himmel-schnuppe={einst.schnuppe ? "an" : "aus"} onClick={() => schalte("schnuppe")} {...tt("Sternschnuppen ein/aus")}>☄️</button>
      </div>
      {/* 675: am Tagesende geht es hier normal weiter – „Weiter“ unten rechts; sonst (von der Startrampe geöffnet) Zurück unten links */}
      {!quiz && (neu ? <button className="mal-gross mal-los himmel-weiter" data-himmel-zurueck data-himmel-weiter onClick={onZurueck} {...tt("Weiter zur Startrampe")}>Weiter<Pfeil d="M9.500 5l6.500 7-6.500 7"/></button>
        : <button className="mal-rund himmel-zurueck" data-himmel-zurueck onClick={onZurueck} aria-label="Zurück" {...tt("Zurück zum Schulordner")}><Pfeil d="M14.500 5L8 12l6.500 7"/></button>)}
      {!quiz && !kt && t && (
        <div className="himmel-schild" data-himmel-schild={t.d}>
          <NameFeld key={bildKennung(t)} name={t.n} onName={benenne} tt={tt} attr="data-himmel-name"/>
          <div className="himmel-datum">{langesDatum(t.d)}</div>
          <div className="himmel-zahlen" data-himmel-zahlen={`${z.h}/${z.s}/${z.o}`}>
            <b className="hell">★ {z.h}</b>{z.s > 0 && <b className="schwach">☆ {z.s}</b>}{z.o > 0 && <b className="offen">○ {z.o}</b>}
          </div>
          {z.o > 0 && fragen.length > 0 && (
            <button className="reise-pille himmel-nachholen" data-himmel-nachholen={z.o} onClick={starteQuiz} {...tt("Die fehlenden Wörter wiederholen – richtig beantwortet, leuchtet der Stern. Zählt nicht im Lernstand.")}>
              ✦ {z.o} {z.o === 1 ? "Lücke" : "Lücken"} schließen</button>)}
        </div>
      )}
      {kt && !quiz && (
        <div className="himmel-karte" data-himmel-karte onClick={() => setKarte(null)}>
          <b>{kt.n}</b>
          <span className="himmel-datum">{langesDatum(kt.d)}</span>
          {kt.c && <div className="reise-ziel-zahlen">
            <div><b>{kt.c.w}</b><span>Wörter</span></div>
            <div><b className="gut">{kt.c.a}</b><span>auf Anhieb</span></div>
            <div><b>{kt.c.n}</b><span>nachgeholt</span></div>
            {kt.c.r > 0 && <div><b>{kt.c.r}</b><span>morgen wieder</span></div>}
          </div>}
          <button className="btn btn-primary" data-himmel-karte-zu>Schließen</button>
        </div>
      )}
      {quiz && f && (
        <div className="himmel-quiz" data-himmel-quiz={`${quiz.k + 1}/${quiz.fragen.length}`}>
          <div className="himmel-quiz-stand">{bilder[quiz.i]?.n} · {quiz.k + 1} / {quiz.fragen.length}</div>
          <div className="himmel-quiz-frage" data-himmel-frage>{f.f}</div>
          <div className="himmel-quiz-wahl">
            {f.w.map(w => <button key={w} className={"himmel-wahl" + (quiz.wahl != null && w === f.a ? " ok" : quiz.wahl === w ? " falsch" : "")} data-himmel-wahl={w} onClick={() => antworte(w)}>{w}</button>)}
          </div>
          <button className="himmel-spaeter" data-himmel-spaeter onClick={quizEnde}>später</button>
        </div>
      )}
    </div>
  );
}
