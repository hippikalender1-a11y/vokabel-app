import { useEffect, useRef } from "react";
import { schliesseInfo } from "../infoEreignisse.js";
import { GRUPPE_VERWEILEN_MS, zielUnter } from "../raster.js";

// 445: Verschieben im Raster (aus App.jsx, Aufteilung) – Abbild der gezogenen Kachel, Lang-Druck + Ziehen (Touch), Ziehen im
// Verschieben-Modus (Maus/Stift), Verweilen über einer Kachel bildet eine Gruppe. app = Zustände, Refs und Setter der Komponente.
export function useRasterZiehen({ auswahlTafelRef, auswahlTafelStelle, auswahlTafelZeigenRef, gruppenZielRef, legeGezogenAb, listenSortModus, merkeVerschieben, rasterAuswahlRef, setGruppenZiel, setListenAuswahl, setListenSortModus, setListenWahl, setMultiAuswahl, setSlotAuswahl, setSlotDragId, setSlotDragZiel, setSlotSortModus, setZugRand, slotDragId, slotDragZiel, slotGezogenRef, slotSortModus, slotZiehenRef, tooltipShown, tooltipTimer, verweilGeht }) {
  // 246: Abbild der gezogenen Kachel folgt dem Finger (direkt im DOM, ohne neu zu zeichnen); bei mehreren mit Anzahl
  const geistRef = useRef(null);
  function geistStart(d, anzahl) {
    geistEnde();
    const el = document.querySelector(d.art === "liste" ? `[data-liste-id="${d.id}"], [data-lordner-id="${d.id}"]` : `[data-slot-id="${d.id}"]`);
    if (!el) return;
    const r = el.getBoundingClientRect();
    const g = el.cloneNode(true);
    [g, ...g.querySelectorAll("*")].forEach(n => [...n.attributes].forEach(at => { if (at.name.startsWith("data-") || at.name === "id") n.removeAttribute(at.name); }));
    g.classList.add("zug-geist"); g.setAttribute("data-zug-geist", ""); g.setAttribute("aria-hidden", "true");
    Object.assign(g.style, { position: "fixed", left: "0px", top: "0px", margin: "0px", width: `${r.width}px`, height: `${r.height}px`, pointerEvents: "none", zIndex: "10003", opacity: "0.92", transition: "none" });
    if (anzahl > 1) { const b = document.createElement("span"); b.className = "zug-geist-anz"; b.textContent = String(anzahl); g.appendChild(b); }
    document.body.appendChild(g);
    geistRef.current = { g, dx: d.x - r.left, dy: d.y - r.top };
    geistZiehen(d.x, d.y);
  }
  function geistZiehen(x, y) { const z = geistRef.current; if (z) z.g.style.transform = `translate(${x - z.dx}px, ${y - z.dy}px) scale(1.04)`; }
  function geistEnde() { geistRef.current?.g.remove(); geistRef.current = null; }

  // Lang-Druck auf einen Raster-Eintrag und dann ziehen (auch außerhalb des Verschieben-Modus):
  // sobald der Finger sich bewegt, Menü/Erklärung weg, Verschieben-Modus an, Eintrag folgt dem Finger
  useEffect(() => {
    const zelleUnter = t => zielUnter(t.clientX, t.clientY);
    const bewegen = e => {
      const d = slotZiehenRef.current;
      if (!d?.langdruck) return;
      const t = e.touches[0];
      if (!d.aktiv && Math.hypot(t.clientX - d.x, t.clientY - d.y) > 8) {
        d.aktiv = true;
        clearTimeout(tooltipTimer.current); tooltipShown.current = false; schliesseInfo();
        const r = rasterAuswahlRef.current;
        if (d.art === "liste") {
          setListenSortModus(true);
          if (r.listeWahl) { d.wahl = r.listeWahl.includes(d.id) ? r.listeWahl : [...r.listeWahl, d.id]; setListenAuswahl(d.wahl); setListenWahl(null); }   // 237: nicht ausgewählte kommt dazu
          else if (!r.liste.includes(d.id)) setListenAuswahl([]);
        } else {
          setSlotSortModus(true);
          if (r.slotWahl) { d.wahl = r.slotWahl.includes(d.id) ? r.slotWahl : [...r.slotWahl, d.id]; setSlotAuswahl(d.wahl); setMultiAuswahl(null); }   // 237: nicht ausgewählte kommt dazu
          else if (!r.slot.includes(d.id)) setSlotAuswahl([]);
        }
        setSlotDragId(d.id); setZugRand(false);
        geistStart(d, d.wahl ? d.wahl.length : ((d.art === "liste" ? r.liste : r.slot).includes(d.id) ? (d.art === "liste" ? r.liste : r.slot).length : 1));   // 246
      }
      if (!d.aktiv) return;
      if (e.cancelable) e.preventDefault();   // Seite nicht scrollen, solange gezogen wird
      geistZiehen(t.clientX, t.clientY);   // 246
      if (!d.rand) {   // 231: Finger am rechten Rand des Rasters → eine freie Spalte dazu
        const feld = document.querySelector(d.art === "liste" ? ".listen-raster[data-raster-spalten-anz]" : ".slot-raster[data-raster-spalten-anz]:not([data-quiz-listen-raster])");
        const r = feld?.getBoundingClientRect(), n = Number(feld?.dataset.rasterSpaltenAnz) || 1;
        if (r && t.clientX > r.right - (r.width / n) * 0.3) { d.rand = true; setZugRand(true); }
      }
      setSlotDragZiel(zelleUnter(t));
      if (t.clientY < 90) window.scrollBy(0, -12); else if (t.clientY > window.innerHeight - 60) window.scrollBy(0, 12);
    };
    const loslassen = e => {
      const d = slotZiehenRef.current;
      if (!d?.langdruck) return;
      slotZiehenRef.current = null;
      geistEnde();   // 246
      if (!d.aktiv) return;   // nur Lang-Druck: Menü bleibt offen
      slotGezogenRef.current = true; setTimeout(() => { slotGezogenRef.current = false; }, 400);   // nur den Klick direkt danach schlucken
      const t = e.changedTouches[0];
      const ziel = e.type === "touchend" && t ? zelleUnter(t) : null;
      setSlotDragId(null); setSlotDragZiel(null); setZugRand(null);
      // 238: in einen Ordner (Ring bzw. Pfad) gelegt – die Kacheln verlassen die Ebene, die Auswahl endet
      const inOrdner = !!ziel && (ziel.startsWith("raus") || gruppenZielRef.current === ziel);
      if (ziel) { merkeVerschieben(); legeGezogenAb(d, ziel); }
      // per Geste verschoben: Verschieben-Modus wieder aus (über das Menü „⇄ Verschieben“ bleibt er bis „Fertig“)
      if (d.art === "liste") { setListenSortModus(false); setListenAuswahl([]); } else { setSlotSortModus(false); setSlotAuswahl([]); }
      // 238: eine verschobene Auswahl bleibt ausgewählt (mit der Tafel)
      if (d.wahl && !inOrdner) {
        auswahlTafelRef.current = d.art === "liste" ? "liste" : "slot"; auswahlTafelZeigenRef.current = true;   // 399: Ziehen beginnt mit Halten
        auswahlTafelStelle.current = { x: t?.clientX ?? null, y: t?.clientY ?? null };
        (d.art === "liste" ? setListenWahl : setMultiAuswahl)([...d.wahl]);
      }
    };
    window.addEventListener("touchmove", bewegen, { passive: false });
    window.addEventListener("touchend", loslassen);
    window.addEventListener("touchcancel", loslassen);
    return () => {
      window.removeEventListener("touchmove", bewegen);
      window.removeEventListener("touchend", loslassen);
      window.removeEventListener("touchcancel", loslassen);
    };
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps

  // Raster verschieben per Ziehen: ab 8 px Bewegung wird gezogen, beim Loslassen auf den Platz darunter
  // (belegt → die übrigen rücken nach unten, 242). Ohne Bewegung bleibt es ein Antippen (Auswahl) bzw. Lang-Druck (Info).
  useEffect(() => {
    if (!slotSortModus && !listenSortModus) return;
    const zelleUnter = e => zielUnter(e.clientX, e.clientY);
    const bewegen = e => {
      const d = slotZiehenRef.current;
      if (!d || d.langdruck) return;   // Lang-Druck-Zug läuft über die Touch-Verfolgung
      if (!d.aktiv && Math.hypot(e.clientX - d.x, e.clientY - d.y) > 8) {
        d.aktiv = true; setSlotDragId(d.id);
        const ausw = rasterAuswahlRef.current[d.art === "liste" ? "liste" : "slot"];
        if (!ausw.includes(d.id)) { setSlotAuswahl([]); setListenAuswahl([]); }
        clearTimeout(tooltipTimer.current); schliesseInfo();   // Lang-Druck-Erklärung weg, sobald gezogen wird
        geistStart(d, ausw.includes(d.id) ? ausw.length : 1);   // 246
      }
      if (!d.aktiv) return;
      geistZiehen(e.clientX, e.clientY);   // 246
      setSlotDragZiel(zelleUnter(e));
      if (e.clientY < 90) window.scrollBy(0, -12); else if (e.clientY > window.innerHeight - 60) window.scrollBy(0, 12);
    };
    const loslassen = e => {
      const d = slotZiehenRef.current;
      if (d?.langdruck) return;
      slotZiehenRef.current = null;
      geistEnde();   // 246
      if (!d?.aktiv) return;
      slotGezogenRef.current = true; setTimeout(() => { slotGezogenRef.current = false; }, 400);   // nur den Klick direkt danach schlucken
      const ziel = e.type === "pointerup" ? zelleUnter(e) : null;
      setSlotDragId(null); setSlotDragZiel(null);
      if (ziel) { merkeVerschieben(); legeGezogenAb(d, ziel); }
    };
    window.addEventListener("pointermove", bewegen);
    window.addEventListener("pointerup", loslassen);
    window.addEventListener("pointercancel", loslassen);
    return () => {
      window.removeEventListener("pointermove", bewegen);
      window.removeEventListener("pointerup", loslassen);
      window.removeEventListener("pointercancel", loslassen);
    };
  }, [slotSortModus, listenSortModus]);   // eslint-disable-line react-hooks/exhaustive-deps

  // Beim Ziehen über einer anderen Quiz oder Gruppe verweilen: nach 1,2 s bildet Loslassen eine Gruppe
  // (nur auf der obersten Ebene; Gruppen selbst lassen sich nicht in Gruppen legen)
  useEffect(() => {
    gruppenZielRef.current = null; setGruppenZiel(null);
    if (!slotDragId || !slotDragZiel || slotDragZiel.startsWith("raus")) return;
    // 193: auf jeder Ebene; auf einen Ordner: hinein (Ordner nur, wenn sie samt Unterordnern noch passen),
    // auf einen Eintrag: neuer Ordner (nur Einträge, und nur wenn die Ebene noch einen Ordner tragen kann)
    const liste = slotZiehenRef.current?.art === "liste";
    const el = document.querySelector(liste ? `[data-raster-zelle="${slotDragZiel}"]:is([data-liste-id], [data-lordner-id])` : `[data-raster-zelle="${slotDragZiel}"][data-slot-id]`);
    const ausw = rasterAuswahlRef.current[liste ? "liste" : "slot"];
    const ids = ausw.includes(slotDragId) ? ausw : [slotDragId];
    const zielId = el && (liste ? el.dataset.listeId || el.dataset.lordnerId : el.dataset.slotId);
    if (!el || !verweilGeht(liste, zielId, ids)) return;
    const ziel = slotDragZiel;
    const t = setTimeout(() => { gruppenZielRef.current = ziel; setGruppenZiel(ziel); navigator.vibrate?.(30); }, GRUPPE_VERWEILEN_MS);
    return () => clearTimeout(t);
  }, [slotDragZiel, slotDragId]);   // eslint-disable-line react-hooks/exhaustive-deps
}
