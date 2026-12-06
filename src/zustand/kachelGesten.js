import { useEffect } from "react";
import { KACHEL_LASSO_FREI, KACHEL_WAEHLEN_MS, KACHEL_ZIEHEN_MS, haltenHaptik } from "../raster.js";

// 445: Kachel-Gesten im Raster (aus App.jsx, Aufteilung) – Touch auf Kacheln (wählen, einsammeln, anheben/ziehen) und Lasso auf freier Fläche.
// Beide Effekte laufen einmal beim Start (Abhängigkeiten []), lesen den aktuellen Stand über Refs; app = Refs und Setter der Komponente.
export function useKachelGesten({ auswahlTafelRef, auswahlTafelStelle, auswahlTafelZeigenRef, farbModusRef, haptikRef, kachelGesteRef, kachelLangRef, lassoRef, rasterAuswahlRef, setAngehoben, setLasso, setListenWahl, setMultiAuswahl, slotZiehenRef }) {
  // 234: Kachel-Gesten (Touch, Quiz, Listen und Ordner): sofort wischen scrollt; KACHEL_WAEHLEN_MS halten färbt die Kachel ein –
  // loslassen wählt sie aus (Auswahl beginnt bzw. dazu/heraus), weiterfahren sammelt weitere ein; KACHEL_ZIEHEN_MS halten hebt
  // sie an (Rückmeldung am Finger) – ziehen verschiebt (237: bei aktiver Auswahl die ganze Auswahl, eine nicht ausgewählte kommt dazu);
  // 236: angehoben und ohne Ziehen losgelassen wählt ebenfalls aus (dazu/heraus).
  useEffect(() => {
    const aus = () => {
      const g = kachelGesteRef.current;
      if (g) { clearTimeout(g.t1); clearTimeout(g.t2); if (g.stufe === 1 && !g.lasso) setLasso(null); }
      kachelGesteRef.current = null; setAngehoben(null);
    };
    const wahlVon = art => { const r = rasterAuswahlRef.current; return (art === "liste" ? r.listeWahl : r.slotWahl) || []; };
    const start = e => {
      aus();
      if (e.touches.length !== 1 || farbModusRef.current) return;
      const el = e.target.closest?.("[data-kachel-geste]");
      if (!el) return;
      const t = e.touches[0];
      const ga = el.dataset.kachelGeste;   // "slot" | "liste" | "ordner" | "lordner" (Listen-Ordner, 193)
      const id = ga === "liste" ? el.dataset.listeId : ga === "lordner" ? el.dataset.lordnerId : el.dataset.slotId;
      const art = ga === "liste" || ga === "lordner" ? "liste" : "slot";   // zu welcher Auswahl sie gehört
      const g = { art, id, x: t.clientX, y: t.clientY, stufe: 0, t0: Date.now() };
      // Stufe 1: eingefärbt (wie ausgewählt) – zählt erst beim Loslassen
      g.waehlen = () => {
        if (g.stufe >= 1) return;
        g.stufe = 1;
        const w = wahlVon(art);
        setLasso({ art, ids: w.includes(id) ? w : [...w, id] });
      };
      // Stufe 1 + weiterfahren: einsammeln (jede überstrichene Kachel kommt dazu)
      g.einsammeln = () => {
        g.lasso = true; clearTimeout(g.t1); clearTimeout(g.t2);
        const w = wahlVon(art), ids = w.includes(id) ? [...w] : [...w, id];
        lassoRef.current = { art, feld: el.closest("[data-lasso]") || el.parentElement, x: g.x, y: g.y, aktiv: true, ids };
        setLasso({ art, ids });
      };
      // Stufe 2: angehoben, Rückmeldung am Finger – ziehen verschiebt
      g.heben = () => {
        if (g.stufe >= 2 || g.lasso) return;
        g.stufe = 2; setLasso(null); setAngehoben(id); haltenHaptik(haptikRef.current);
        if (el.dataset.kachelZieh === undefined) return;
        slotZiehenRef.current = { ...(art === "liste" ? { art: "liste" } : {}), id, x: g.x, y: g.y, aktiv: false, langdruck: true };
      };
      g.t1 = setTimeout(g.waehlen, KACHEL_WAEHLEN_MS);
      g.t2 = setTimeout(g.heben, KACHEL_ZIEHEN_MS);
      kachelGesteRef.current = g;
    };
    const bewegen = e => {
      const g = kachelGesteRef.current;
      if (!g || g.lasso) return;   // Einsammeln läuft über den Lasso-Effekt
      const t = e.touches[0];
      if (Math.hypot(t.clientX - g.x, t.clientY - g.y) <= 8) return;
      g.bewegt = true;
      // Timer können sich verspäten (Browser beschäftigt): maßgeblich ist die gehaltene Zeit
      const gehalten = Date.now() - g.t0;
      if (gehalten >= KACHEL_ZIEHEN_MS) g.heben();
      else if (gehalten >= KACHEL_WAEHLEN_MS) { g.waehlen(); g.einsammeln(); if (e.cancelable) e.preventDefault(); return; }
      if (g.stufe < 2) { aus(); return; }   // sofort gewischt: Seite scrollt
      aus();                                 // angehoben und gezogen: das Verschieben läuft
    };
    const loslassen = e => {
      const g = kachelGesteRef.current;
      if (!g) return;
      if (g.stufe >= 1 && e.cancelable) e.preventDefault();   // kein Klick hinterher (würde laden bzw. die Auswahl neu beginnen)
      // iPhone: der Klick kommt nach dem Halten trotzdem – auf einem Ordner würde er ihn öffnen und die Tafel schließen
      if (g.stufe >= 1) { klickWeg = "kachel"; clearTimeout(klickWegT); klickWegT = setTimeout(() => { klickWeg = false; }, 600); }
      const ruhig = !g.bewegt && !slotZiehenRef.current?.aktiv;
      // auswählen bzw. dazu/heraus – 236: auch nach dem langen Halten (angehoben), solange nicht gezogen
      if (ruhig && g.stufe >= 1) kachelLangRef.current?.(g.art, g.id, 1);
      if (slotZiehenRef.current && !slotZiehenRef.current.aktiv) slotZiehenRef.current = null;
      if (g.stufe === 1 && !g.lasso) setLasso(null);
      kachelGesteRef.current = null; clearTimeout(g.t1); clearTimeout(g.t2); setAngehoben(null);
    };
    // 192: Maus – Kachel gedrückt halten (ab KACHEL_WAEHLEN_MS, ohne Bewegung) wirkt wie kurzes Halten mit dem Finger;
    // der Klick danach wird verschluckt. (Rechtsklick bleibt der Lang-Druck.)
    let maus = null, klickWeg = false, klickWegT = null;
    const mausAb = e => {
      maus = null;
      if (e.pointerType !== "mouse" || e.button !== 0 || farbModusRef.current) return;
      const el = e.target.closest?.("[data-kachel-geste]");
      if (!el) return;
      const ga = el.dataset.kachelGeste;   // 234: Ordner wie Kacheln
      maus = { art: ga === "liste" || ga === "lordner" ? "liste" : "slot", id: ga === "liste" ? el.dataset.listeId : ga === "lordner" ? el.dataset.lordnerId : el.dataset.slotId, x: e.clientX, y: e.clientY, t0: Date.now() };
    };
    const mausAuf = e => {
      const m = maus; maus = null;
      if (!m || e.pointerType !== "mouse" || Math.hypot(e.clientX - m.x, e.clientY - m.y) > 8 || slotZiehenRef.current?.aktiv) return;
      if (Date.now() - m.t0 < KACHEL_WAEHLEN_MS) return;
      klickWeg = true; setTimeout(() => { klickWeg = false; }, 400);
      kachelLangRef.current?.(m.art, m.id, 1);
    };
    const klickSchlucken = e => {
      if (!klickWeg || (klickWeg === "kachel" && !e.target.closest?.("[data-kachel-geste]"))) return;   // nach Touch nur den Klick auf eine Kachel
      klickWeg = false; e.stopPropagation(); e.preventDefault();
    };
    document.addEventListener("pointerdown", mausAb, true);
    document.addEventListener("pointerup", mausAuf, true);
    document.addEventListener("click", klickSchlucken, true);
    document.addEventListener("touchstart", start, { passive: true });
    window.addEventListener("touchmove", bewegen, { passive: false });   // 234: Einsammeln beginnt ohne zu scrollen
    window.addEventListener("touchend", loslassen, { passive: false });
    window.addEventListener("touchcancel", aus);
    return () => {
      document.removeEventListener("pointerdown", mausAb, true);
      document.removeEventListener("pointerup", mausAuf, true);
      document.removeEventListener("click", klickSchlucken, true);
      document.removeEventListener("touchstart", start);
      window.removeEventListener("touchmove", bewegen);
      window.removeEventListener("touchend", loslassen);
      window.removeEventListener("touchcancel", aus);
    };
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps

  // Lang-Druck auf eine freie Stelle im Raster und dann ziehen: jede überstrichene Kachel kommt in die Auswahl
  useEffect(() => {
    const setze = (art, ids) => (art === "liste" ? setListenWahl : setMultiAuswahl)(ids);
    const start = e => {
      if (e.touches.length !== 1) { if (lassoRef.current) clearTimeout(lassoRef.current.timer); lassoRef.current = null; return; }
      if (!KACHEL_LASSO_FREI) return;   // 167: Mehrfach-Auswahl durch Ziehen von einer freien Stelle ist aus (Von–Bis im Menü)
      const feld = e.target.closest?.("[data-lasso]");
      if (!feld || e.target.closest("[data-slot-id], [data-liste-id]")) return;
      const t = e.touches[0];
      const l = { art: feld.dataset.lasso, feld, x: t.clientX, y: t.clientY, aktiv: false, ids: [] };
      l.timer = setTimeout(() => {
        l.aktiv = true; navigator.vibrate?.(15);
        const r = rasterAuswahlRef.current;
        l.ids = [...((l.art === "liste" ? r.listeWahl : r.slotWahl) || [])];
        setLasso({ art: l.art, ids: l.ids });
      }, 500);
      lassoRef.current = l;
    };
    const bewegen = e => {
      const l = lassoRef.current;
      if (!l) return;
      const t = e.touches[0];
      if (!l.aktiv) { if (Math.hypot(t.clientX - l.x, t.clientY - l.y) > 8) { clearTimeout(l.timer); lassoRef.current = null; } return; }
      if (e.cancelable) e.preventDefault();   // Seite nicht scrollen, solange eingesammelt wird
      const el = document.elementFromPoint(t.clientX, t.clientY)?.closest(l.art === "liste" ? "[data-liste-id], [data-lordner-id]" : "[data-slot-id]");   // 234: Ordner auch
      const id = el && l.feld.contains(el) ? (l.art === "liste" ? el.dataset.listeId || el.dataset.lordnerId : el.dataset.slotId) : null;
      if (id && !l.ids.includes(id)) { l.ids = [...l.ids, id]; setLasso({ art: l.art, ids: l.ids }); }
      if (t.clientY < 90) window.scrollBy(0, -12); else if (t.clientY > window.innerHeight - 60) window.scrollBy(0, 12);
    };
    const ende = () => {
      const l = lassoRef.current;
      if (!l) return;
      lassoRef.current = null; clearTimeout(l.timer);
      if (!l.aktiv) return;
      setLasso(null);
      if (!l.ids.length) return;
      auswahlTafelRef.current = l.art; auswahlTafelZeigenRef.current = true;   // die Tafel geht mit der übernommenen Auswahl auf (Effekt); 399: Einsammeln beginnt mit Halten
      auswahlTafelStelle.current = { x: l.x, y: l.y };
      setze(l.art, l.ids);
    };
    document.addEventListener("touchstart", start, { passive: true });
    window.addEventListener("touchmove", bewegen, { passive: false });
    window.addEventListener("touchend", ende);
    window.addEventListener("touchcancel", ende);
    return () => {
      document.removeEventListener("touchstart", start);
      window.removeEventListener("touchmove", bewegen);
      window.removeEventListener("touchend", ende);
      window.removeEventListener("touchcancel", ende);
    };
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps
}
