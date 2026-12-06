import { useEffect } from "react";
import { LERNEN_TIPPEN, lernLesezeit } from "../quiz.jsx";
import { aeusserung } from "../sprache.js";

// 445: Lernen-Ablauf (aus App.jsx, Aufteilung) – Seite vorlesen bzw. Lesezeit, Pause, weiter; Lernstand mitschreiben.
export function useLernenAblauf({ lernen, lernEinstellungen, lernPause, lernenWeiter, vokLang, setzeLernStand }) {
  // Lernen: aktuelle Seite (Wort bzw. Übersetzung) ggf. vorlesen, danach die eingestellte Pause, dann weiter
  useEffect(() => {
    if (!lernen || lernen.pausiert || lernen.fertig) return;
    const v = lernen.voks[lernen.index];
    if (!v) return;
    const le = lernEinstellungen();
    // Abschnitte: 0 Wort, 1 Übersetzung, 2 Zusatzinfo – danach jeweils Lese-/Vorlesezeit plus Pause
    const spalten = lernen.phase === 0 ? lernen.zuerst : lernen.phase === 1 ? lernen.danach : lernen.info;
    const infoLang = le.infoSprache === "deutsch" ? "de-DE" : vokLang(v, "E1");
    const texte = spalten.filter(t => v[t]?.wert).map(t => [lernen.phase === 2 ? v[t].wert : v[t].wert.split('/')[0].trim(), lernen.phase === 2 ? infoLang : vokLang(v, t)]);
    const pauseS = lernPause(lernen, v);
    const pause = pauseS * 1000;
    const vorlesen = lernen.phase === 0 ? le.vorlesen1 : lernen.phase === 1 ? le.vorlesen2 : le.vorlesen3;
    let timer = null, aus = false;
    const warte = ms => { if (pauseS < LERNEN_TIPPEN) timer = setTimeout(() => { if (!aus) lernenWeiter(); }, ms); };
    if (!(vorlesen && texte.length && window.speechSynthesis)) {
      warte((texte.length ? lernLesezeit(texte.map(x => x[0]).join(" ")) : 0) + pause);
    } else {
      window.speechSynthesis.cancel();
      texte.forEach(([t, l]) => window.speechSynthesis.speak(aeusserung(t, l)));
      // Pause erst nach dem Vorlesen (Sicherung: höchstens 15 s warten)
      const start = Date.now();
      const pruefe = () => { if (aus) return; if (window.speechSynthesis.speaking && Date.now() - start < 15000) timer = setTimeout(pruefe, 150); else warte(pause); };
      timer = setTimeout(pruefe, 300);
    }
    return () => { aus = true; clearTimeout(timer); window.speechSynthesis?.cancel(); };
  }, [lernen?.lauf, lernen?.index, lernen?.phase, lernen?.pausiert, lernen?.fertig]);

  // Lernstand mitschreiben (Lernen schließen = pausieren; „Weiter lernen“ macht an derselben Stelle weiter)
  useEffect(() => {
    if (!lernen?.slot) return;
    const ende = lernen.fertig && lernen.start + lernen.voks.length >= lernen.alle.length;
    setzeLernStand(lernen.slot, lernen.art, ende ? null : { ids: lernen.alle.map(v => v.id), groesse: lernen.groesse, start: lernen.start,
      index: lernen.index, fertig: !!lernen.fertig, quizGemacht: !!lernen.quizGemacht, zeit: Date.now() });
  }, [lernen?.start, lernen?.index, lernen?.fertig, lernen?.quizGemacht]);   // eslint-disable-line react-hooks/exhaustive-deps
}
