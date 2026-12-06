import { useEffect, useMemo } from "react";
import { SK, lsLesen } from "../speicher.js";

// 445: Statistik – was sie zeigt (Aufteilung von App.jsx, Schritt 2). Die Statistik zeigt, was im Quiz-Tab geladen ist;
// „▦ Alle Listen“ (statistikGesamt) zeigt alle sichtbaren Listen, bis wieder etwas geladen wird.
const LEERE_AUSWAHL = new Set();   // „▦ Alle Listen“: kein Bereich

export function useStatistikAuswahl({ statistikGesamt, setStatistikGesamt, quizTabListen, quizBereichTyp, quizCheckboxAuswahl, aktiverSlot }) {
  const statistikListenIds = useMemo(() => statistikGesamt || quizTabListen.length === 0 ? null : new Set(quizTabListen), [statistikGesamt, quizTabListen]);
  useEffect(() => { setStatistikGesamt(false); }, [aktiverSlot, quizTabListen]);   // eslint-disable-line react-hooks/exhaustive-deps
  return {
    statistikListenIds,
    statistikBereichTyp: statistikGesamt ? "alle" : quizBereichTyp,
    statistikCheckboxAuswahl: statistikGesamt ? LEERE_AUSWAHL : quizCheckboxAuswahl,
    statistikAktiverSlot: statistikGesamt ? null : aktiverSlot,
  };
}

// Vokabeln der Statistik: alle sichtbaren Listen → gewählte Listen → ohne herausgenommene (mit Listen-Angaben) → Bereich
export function statistikVokabeln({ sichtbareListen, statistikListenIds, statistikBereichTyp, statistikCheckboxAuswahl }) {
  const statistikAlleListenObjekte = sichtbareListen.map(l => lsLesen(SK.liste(l.id))).filter(Boolean);   // 238: zwischengespeichert
  const statistikGewaehlteListenObjekte = statistikListenIds === null
    ? statistikAlleListenObjekte
    : statistikAlleListenObjekte.filter(l => statistikListenIds.has(l.id));
  const statistikBasisVoks = statistikGewaehlteListenObjekte.flatMap((l, lRank) =>
    l.vokabeln.map((v, vIdx) => v.herausgenommen ? null : ({...v, id: `${l.id}__${v.id}`, _origId: v.id, _listeId: l.id, _listeName: l.name, _spalten: l.spalten, _listenIndexRank: lRank, _listIndex: vIdx})).filter(Boolean)
  );
  const statistikGefilterteVoks = statistikBereichTyp === "bereich" && statistikCheckboxAuswahl.size > 0
    ? statistikBasisVoks.filter(v => statistikCheckboxAuswahl.has(v.id))
    : statistikBasisVoks;
  return { statistikAlleListenObjekte, statistikGewaehlteListenObjekte, statistikBasisVoks, statistikGefilterteVoks };
}
