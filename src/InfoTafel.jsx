import { useEffect, useRef, useState } from "react";
import { farbeImMenueAn, farbeHier, setzeInfoQuelle } from "./infoEreignisse.js";
import { mitSymbolen } from "./symbole.jsx";
import { blinke } from "./speicher.js";

// Erklär-Tafel: zeigt Erklärtexte (data-info) als Sprechblase an der Stelle des Fingers,
// bis man irgendwo hintippt. Info-Modus: Antippen eines Elements erklärt es, statt es auszuführen.

export default function InfoTafel() {
  const [info, setInfo] = useState(null);
  const [modus, setModus] = useState(false);
  const [gruppeOffen, setGruppeOffen] = useState(null);
  const langRef = useRef(null);   // 274: langer Druck auf einen Menü-Knopf (a.lang)
  // Lang-Druck (iPad): Der Finger liegt noch auf, wenn die Tafel aufgeht. Beim Loslassen schickt iOS
  // oft noch einen Klick hinterher – der darf die Tafel nicht gleich wieder schließen.
  const fingerAufRef = useRef(0);          // aktuell aufliegende Finger
  const haltenRef = useRef(false);         // Tafel ging bei aufliegendem Finger auf
  const sperreBisRef = useRef(0);          // Klicks bis dahin ignorieren (nach dem Loslassen)
  const infoRef = useRef(null);
  useEffect(() => { infoRef.current = info; if (!info) setzeInfoQuelle(null); }, [info]);   // 363

  useEffect(() => {
    const runter = e => { fingerAufRef.current = e.touches.length; };
    const hoch = e => {
      fingerAufRef.current = e.touches.length;
      if (haltenRef.current && e.touches.length === 0) { haltenRef.current = false; sperreBisRef.current = Date.now() + 400; }
    };
    document.addEventListener("touchstart", runter, true);
    document.addEventListener("touchend", hoch, true);
    document.addEventListener("touchcancel", hoch, true);
    return () => {
      document.removeEventListener("touchstart", runter, true);
      document.removeEventListener("touchend", hoch, true);
      document.removeEventListener("touchcancel", hoch, true);
    };
  }, []);

  useEffect(() => {
    const zeigen = e => {
      if (fingerAufRef.current > 0) haltenRef.current = true;
      // Auswahl-Tafel aktualisiert (ohne Stelle): Stelle des Lang-Drucks behalten
      setInfo(alt => e.detail.x == null && alt ? { ...e.detail, x: alt.x, y: alt.y } : e.detail);
    };
    const umschalten = () => setModus(m => !m);
    const schliessen = e => { const alt = infoRef.current; setInfo(null); if (e.detail?.wieAntippen) alt?.auswahl?.zu?.(false); };
    window.addEventListener("vokabel-info", zeigen);
    window.addEventListener("vokabel-infomodus", umschalten);
    window.addEventListener("vokabel-info-schliessen", schliessen);
    return () => {
      window.removeEventListener("vokabel-info-schliessen", schliessen);
      window.removeEventListener("vokabel-info", zeigen);
      window.removeEventListener("vokabel-infomodus", umschalten);
    };
  }, []);

  useEffect(() => {
    document.body.classList.toggle("info-modus", modus);
    if (!modus) setInfo(null);
  }, [modus]);

  // Klicks abfangen (Capture-Phase, vor React): Tafel schließen bzw. im Info-Modus erklären
  useEffect(() => {
    if (!info && !modus) return;
    const klick = e => {
      // Nachzügler-Klick vom Loslassen des Lang-Drucks: verschlucken, Tafel bleibt offen
      if (info && (haltenRef.current || Date.now() < sperreBisRef.current)) { e.preventDefault(); e.stopPropagation(); return; }
      if (e.target.closest("[data-info-schalter]") || e.target.closest("[data-info-aktion]") || e.target.closest("[data-info-farbe]") || e.target.closest("[data-info-regler]") || e.target.closest("[data-info-schliessen]")) return;
      // 395: Antippen im Panel neben den Knöpfen – Panel bleibt offen (die Erklärung oben schließt wie bisher)
      if (e.target.closest("[data-info-panel]") && !e.target.closest("[data-info-blase]")) { e.preventDefault(); e.stopPropagation(); return; }
      // Auswahl-Tafel: Kacheln wählen weiter aus, die Tafel selbst beendet die Auswahl, sonst passiert nichts
      if (info?.auswahl) {
        if (e.target.closest("[data-auswahl-durchlass]")) return;
        e.preventDefault(); e.stopPropagation();
        if (e.target.closest("[data-info-blase]")) { setInfo(null); info.auswahl.zu?.(false); }
        return;
      }
      const el = modus ? e.target.closest("[data-info]") : null;
      if (el) {
        e.preventDefault(); e.stopPropagation();
        // am angetippten Element verankern (auch bei Klicks ohne Koordinaten, z. B. Tastatur)
        const r = el.getBoundingClientRect();
        setInfo({ text: el.getAttribute("data-info"), x: r.left + r.width / 2, y: r.top + r.height / 2 });
        return;
      }
      // offene Erklärung: schließen; ein Knopf darunter bleibt antippbar (z. B. weitere Art bei der Mehrfach-Auswahl), sonst nichts auslösen
      if (info) { setInfo(null); if (!e.target.closest("button, a, input, select, textarea, label, [role=button]")) { e.preventDefault(); e.stopPropagation(); } }
    };
    document.addEventListener("click", klick, true);
    return () => document.removeEventListener("click", klick, true);
  }, [info, modus]);

  // Sprechblase weg vom Finger: Finger in der unteren Hälfte → oben am Rand, sonst unten am Rand (der Bereich um den Finger bleibt frei).
  // Menü-Knöpfe (aktionen) schweben getrennt unter der Blase.
  // Auswahl-Tafel: unten angedockt, damit die Kacheln darüber antippbar bleiben
  const unten = !!info?.auswahl;
  // Auswahl-Tafel: unten Platz schaffen (die Kacheln lassen sich über die Tafel hochscrollen)
  // und die gedrückte Kachel freilegen, falls die Tafel sie verdeckt
  const tafelRef = useRef(null);
  const warUntenRef = useRef(false);
  const zielRef = useRef(null);   // 274: Stelle des Lang-Drucks im Dokument – bleibt frei, auch wenn die Tafel danach wächst
  useEffect(() => {
    if (!unten) { warUntenRef.current = false; zielRef.current = null; document.body.style.paddingBottom = ""; document.documentElement.style.removeProperty("--tafel-platz"); return; }
    const el = tafelRef.current;
    if (!el) return;
    // Platz unten: Seite (body) und eigene Scroll-Bereiche (var(--tafel-platz), z. B. die maximierte Vokabelliste);
    // die gedrückte Kachel (≈ 60 px hoch) ganz über die Tafel, falls die Tafel sie verdeckt
    const freilegen = () => { if (zielRef.current == null) return; const frei = window.innerHeight - el.offsetHeight - 24, y = zielRef.current - window.scrollY;
      if (y > frei - 135) window.scrollBy({ top: y - frei + 145, behavior: "smooth" }); };   // 305/312: Kacheln bis ~110 px hoch, der Kopf (zweizeilig) wächst mit den Filtern
    // 305: unten genug Platz, um die unterste Kachel über die (kleine) Tafel zu holen
    // 340: nur so viel Platz, wie die unterste Kachel braucht, um über die Tafel zu kommen – passt alles, scrollt nichts
    const anpassen = () => {
      const kacheln = [...document.querySelectorAll("[data-slot-id], [data-liste-id]")].filter(k => k.offsetHeight > 0);
      const bisher = parseFloat(document.body.style.paddingBottom) || 0;
      let platz = el.offsetHeight + 104;
      if (kacheln.length) {
        const unterste = Math.max(...kacheln.map(k => k.getBoundingClientRect().bottom)) + window.scrollY;
        const ohne = document.documentElement.scrollHeight - bisher;
        platz = Math.max(0, Math.ceil(unterste + el.offsetHeight + 40 - ohne));
      }
      document.body.style.paddingBottom = `${platz}px`; document.documentElement.style.setProperty("--tafel-platz", `${el.offsetHeight + 24}px`); freilegen(); };
    if (!warUntenRef.current) { warUntenRef.current = true; zielRef.current = info.y != null ? info.y + window.scrollY : null; }
    anpassen();
    const obs = new ResizeObserver(anpassen);
    obs.observe(el);
    return () => obs.disconnect();
  }, [unten, info]);
  const breite = unten ? Math.min(480, window.innerWidth - 24) : Math.min(300, window.innerWidth - 24);
  const links = unten ? (window.innerWidth - breite) / 2 : info ? Math.max(12, Math.min(info.x - breite / 2, window.innerWidth - breite - 12)) : 0;
  // Menü: Aktionen des Elements, dazu „🎨 Farbe ändern“ (startet den Farbmodus an dieser Stelle)
  // 235: geöffnete Gruppe – ihre Unterpunkte ersetzen das Menü; 395: „‹ zurück“ am Rand des Panels
  const grp = info && gruppeOffen?.text === info.text ? (info.aktionen || []).find(a => a.gruppe && a.label === gruppeOffen.label) : null;
  const menue = !info ? [] : grp ? [...grp.gruppe]
    : [...(info.aktionen || []), ...(!modus && farbeImMenueAn() && info.x != null ? [{ label: "🎨 Farbe ändern", farbe: true, fn: () => farbeHier(info.x, info.y) }] : [])];
  const mitMenue = menue.length > 0 || !!grp || !!info?.auswahl;   // 398: Auswahl-Tafel immer als Panel (✕ am Rand)
  const obenHin = info && info.y != null && info.y > window.innerHeight / 2;
  const ausfuehren = a => { setGruppeOffen(null); setInfo(null); info.auswahl?.zu?.(!!a.behalten); a.fn(); };
  // 395: ✕ – Panel ganz zu (wie Abbrechen; die Auswahl-Tafel beendet dabei die Auswahl wie bisher das Antippen der Tafel)
  const schliessen = () => { setGruppeOffen(null); setInfo(null); info?.auswahl?.zu?.(false); };
  const knopf = (a, klein) => (
    <button key={a.label} className={a.schalter ? `quiz-zeile-knopf${a.an ? " an" : ""}` : `panel-knopf${klein ? " klein" : ""}${a.gefahr ? " gefahr" : ""}${a.haupt ? " haupt" : ""}`}
      data-info-aktion={a.label} data-info-gruppe={a.gruppe ? a.gruppe.map(u => u.label).join("|") : undefined}
      data-schalter={a.schalter} data-an={a.schalter ? (a.an ? "an" : "aus") : undefined}
      disabled={a.aus && !a.schalter} data-info-aus={a.aus ? "" : undefined} {...(a.aus && a.schalter ? { "aria-disabled": true, "data-gesperrt": "" } : {})}
      onContextMenu={a.lang ? e => { e.preventDefault(); e.stopPropagation(); if (!a.aus || a.langImmer) a.lang(e.clientX, e.clientY); } : undefined}
      onTouchStart={a.lang ? e => { const t = e.touches[0]; clearTimeout(langRef.current?.t); langRef.current = { t: setTimeout(() => { langRef.current = { fertig: true }; if (!a.aus || a.langImmer) a.lang(t.clientX, t.clientY); }, 500) }; } : undefined}
      onTouchMove={a.lang ? () => { clearTimeout(langRef.current?.t); } : undefined}
      onTouchEnd={a.lang ? e => { if (langRef.current?.fertig) e.preventDefault(); clearTimeout(langRef.current?.t); } : undefined}
      onClick={e => {
        if (langRef.current?.fertig) { langRef.current = null; return; }
        if (a.aus) { if (a.schalter) blinke(e.currentTarget); return; }   // 283: gesperrter Schalter leuchtet kurz
        if (a.schalter) { a.fn(); return; }   // 274: Schalter – Tafel bleibt offen
        if (a.gruppe) { setGruppeOffen({ text: info.text, label: a.label }); return; }   // 235: Gruppe öffnen, Tafel bleibt
        ausfuehren(a);
      }} style={a.schalter ? { gridColumn: a.breit ? "1 / -1" : undefined } : { opacity: a.aus ? 0.45 : 1, gridColumn: a.breit ? "1 / -1" : undefined, cursor: a.aus ? "default" : "pointer" }}>{mitSymbolen(a.label)}</button>
  );
  return (
    <>
      {info && mitMenue && (() => {
        // 395: Panel unten über die ganze Breite – oben am Rand ‹ zurück, Titel, 🎨, ✕; darunter die Schalter (2 Spalten),
        // dann die Aktionen im festen Raster (2 Spalten, Gleichartiges zusammen in einer Zeile); Gefährliches (Löschen) als letztes mit im Raster (396)
        const raster = menue.filter(a => a.raster);
        const farbe = menue.find(a => a.farbe);
        const rest = menue.filter(a => !a.raster && !a.farbe);
        const klein = unten && (raster.length > 0 || !!info.auswahl) && !grp;   // 281/305: Auswahl-Tafel knapp
        const reihen = panelReihen([...rest.filter(a => !a.gefahr && !a.haupt), ...rest.filter(a => a.gefahr), ...rest.filter(a => a.haupt)]);   // 397: Hauptknopf ganz unten
        const titel = grp ? grp.label.replace(/\s*›$/, "") : null;
        return (
        <div ref={tafelRef} className="info-panel" data-info-panel data-auswahl-tafel={unten ? "" : undefined} style={{
          position: "fixed", left: 0, right: 0, bottom: 0, margin: "0 auto", width: "100%", maxWidth: 560, zIndex: 10001, boxSizing: "border-box",
          maxHeight: "calc(100vh - 24px)", overflowY: "auto", background: "var(--dialog)", color: "var(--dialog-schrift)",
          borderRadius: "18px 18px 0 0", boxShadow: "0 -6px 28px rgba(0,0,0,0.28)", borderTop: "1px solid var(--rahmen)",
          padding: `${klein ? 8 : 10}px 12px calc(${klein ? 10 : 14}px + env(safe-area-inset-bottom, 0px))`,
          display: "flex", flexDirection: "column", gap: klein ? 6 : 10, fontFamily: "system-ui,sans-serif",
        }}>
          <div data-panel-kopf style={{ display: "flex", alignItems: "flex-start", gap: 8 }}>
            {grp && <button className="panel-rand" data-info-aktion="‹ zurück" data-info-zurueck onClick={() => setGruppeOffen(null)} title="Zurück">‹ zurück</button>}
            <div style={{ flex: 1, minWidth: 0, alignSelf: "center" }}>
              {titel && <div data-panel-titel style={{ fontWeight: 700, fontSize: "0.85rem", color: "var(--text2)" }}>{mitSymbolen(titel)}</div>}
              {!grp && !info.auswahl?.ohneText && <div role="status" data-info-blase style={{ fontSize: "0.85rem", fontWeight: 600, lineHeight: 1.4, color: "var(--text2)", overflowWrap: "anywhere", cursor: unten ? "pointer" : undefined }}>{mitSymbolen(info.text)}</div>}
              {!grp && info.zusatz && <div data-info-zusatz style={{ marginTop: 4, fontSize: "0.85rem", lineHeight: 1.45, color: "var(--text2)" }}>{info.zusatz}</div>}
            </div>
            {farbe && <button className="panel-rand" data-info-farbe="" title="Farbe ändern" onClick={() => ausfuehren(farbe)}>🎨</button>}
            <button className="panel-rand" data-info-schliessen title="Schließen" aria-label="Schließen" onClick={schliessen}>✕</button>
          </div>
          {info.regler && <TafelRegler key={info.text} regler={info.regler}/>}
          <div data-info-menue data-info-gruppe-offen={grp ? grp.label : undefined} style={{ display: "flex", flexDirection: "column", gap: klein ? 6 : 8 }}>
            {raster.length > 0 && <div data-schalter-raster style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>{raster.map(a => knopf(a, klein))}</div>}
            {reihen.length > 0 && <div data-tafel-unten={klein ? "klein" : undefined} data-panel-raster style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
              {reihen.flatMap((r, i) => r.map((a, j) => a.leer ? <span key={`leer${i}_${j}`} aria-hidden="true"/> : knopf(a, klein)))}
            </div>}
          </div>
        </div>); })()}
      {info && !mitMenue && (
        <div ref={tafelRef} data-auswahl-tafel={unten ? "" : undefined} style={{
          position: "fixed", left: links, width: breite, zIndex: 10001,
          ...(unten ? { bottom: 12 } : obenHin ? { top: 12 } : { bottom: 12 }), maxHeight: "calc(100vh - 24px)", overflowY: "auto",
          display: "flex", flexDirection: "column", gap: unten ? 8 : 10,
          fontFamily: "system-ui,sans-serif",
        }}>
          {!info.auswahl?.ohneText && <div role="status" data-info-blase data-info-blase-frei style={{   /* 482: Nebula – Farben über Rollen (stil.js) */
            background: "rgba(28,24,20,0.95)", color: "var(--auf-haupt)", borderRadius: 14, cursor: unten ? "pointer" : undefined,
            padding: "12px 14px", boxShadow: "0 6px 24px rgba(0,0,0,0.3)", boxSizing: "border-box",
          }}>
            <div style={{ fontSize: "0.95rem", fontWeight: 400, lineHeight: 1.5, overflowWrap: "anywhere" }}>{mitSymbolen(info.text)}</div>
            {info.zusatz && <div data-info-zusatz style={{ marginTop: 8, fontSize: "0.88rem", lineHeight: 1.5 }}>{info.zusatz}</div>}
          </div>}
          {info.regler && <TafelRegler key={info.text} regler={info.regler}/>}
        </div>
      )}
      {/* 371: kein eigener „Info-Modus beenden“-Knopf – das ⓘ oben (orange im Info-Modus) schaltet ihn aus */}
    </>
  );
}

// 395: Aktionen in Zeilen zu je 2 – Gleichartiges (z. B. In Ordner / Aus dem Ordner) steht zusammen in einer Zeile,
// Einzelne füllen die Lücken in ihrer Reihenfolge; der Hauptknopf (haupt) und breite Knöpfe nehmen eine ganze Zeile
const PANEL_ARTEN = [["ordner", /In Ordner|Aus dem Ordner|Neuer Ordner/], ["name", /Umbenennen|Duplizieren/], ["auswahl", /Auswählen|Von–Bis/],
  ["neu", /^＋/], ["ansicht", /Listenansicht|Gelernte (aus|ein)blenden/]];
function panelReihen(aktionen) {
  const art = a => a.haupt || a.breit || a.gruppe ? null : PANEL_ARTEN.find(([, re]) => re.test(a.label))?.[0] || null;
  const bloecke = [], je = new Map();
  aktionen.forEach(a => { const k = art(a);
    if (k && je.has(k)) { je.get(k).push(a); return; }
    const b = [a]; bloecke.push(b); if (k) je.set(k, b); });
  const reihen = []; let offen = null;
  const einzeln = a => { if (a.haupt || a.breit) { reihen.push([a]); return; }
    if (a.gefahr && offen !== reihen[reihen.length - 1]) offen = null;   // 396: Gefährliches füllt keine frühere Lücke, bleibt am Ende
    if (offen) { offen.push(a); offen = null; } else { offen = [a]; reihen.push(offen); } };
  bloecke.forEach(b => {
    if (b.length < 2) { einzeln(b[0]); return; }
    for (let i = 0; i + 1 < b.length; i += 2) reihen.push([b[i], b[i + 1]]);
    if (b.length % 2) einzeln(b[b.length - 1]);
  });
  // eine halbe Zeile bleibt halb (festes Raster); die Paar-Zeilen beginnen immer links
  return reihen.map(r => r.length === 1 && !(r[0].haupt || r[0].breit) ? [...r, { leer: true }] : r);
}

// Regler in der Tafel (z. B. Gesamt-Tempo beim Vorlesen): ändert sofort, beim Loslassen „fertig“ (z. B. Probe vorlesen)
function TafelRegler({ regler }) {
  const [wert, setWert] = useState(regler.wert);
  return (
    <div data-info-regler data-info-blase-frei style={{ background: "rgba(28,24,20,0.95)", color: "#fff", borderRadius: 14, padding: "10px 14px", boxSizing: "border-box", boxShadow: "0 6px 24px rgba(0,0,0,0.3)" }}>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.85rem", fontWeight: 700, marginBottom: 6 }}>
        <span>{regler.label}</span><span data-info-regler-wert>{regler.format ? regler.format(wert) : wert}</span>
      </div>
      <input type="range" min={regler.min} max={regler.max} step={regler.step} value={wert} style={{ width: "100%" }}
        onChange={e => { const v = Number(e.target.value); setWert(v); regler.aendern?.(v); }}
        onPointerUp={() => regler.fertig?.()} />
    </div>
  );
}
