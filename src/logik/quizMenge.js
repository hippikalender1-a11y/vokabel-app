import { LERN_GRUPPEN, heuteAbgefragt, imFilter, lernGruppe, schalterGruppe } from "../quiz.jsx";

// 440: EINE Berechnung für alles, was ein Quiz zählt – Übersicht (Schalter, Überschrift, Start-Knopf), Quiz-Start,
// Paket-Leiste, Paket-Ende, Auswahl-Tafel. Alle Anzeigen lesen hier ab, damit die Zahlen überall gleich sind.
//
// Regeln:
// 1. Welche Vokabeln dazugehören: erst „Zu lernen“ mit seinem Filter (Neu · Vergessen · Gewusst) und die Stufe des
//    Fällige-Schalters (Fällige / Gelernte / aus); „Heute“ wirkt danach nur auf diese Gruppe (aus = heute schon
//    abgefragte fallen weg, an = sie bleiben). Das Langzeitgedächtnis bringt Fällige aus anderen Listen dazu.
// 2. Jede Vokabel steht in genau einer Kategorie: fällig > heute > gelernt > zu lernen (Langzeit getrennt).
// 3. Was in diesem Durchlauf schon abgefragt wurde, zählt nur noch als „abgefragt“ (wechselt nicht mehr die Kategorie).
//    Gesamtzahl = abgefragt + alle offenen Kategorien.
// 4. Fällige der Auswahl: ein Prozentsatz bezogen auf „Zu lernen“ (null = alle); ohne „Zu lernen“ kommen alle.
//    Langzeitgedächtnis: Prozentsatz bezogen auf „Zu lernen“ + die eigenen Fälligen, die dazukommen.
//
// voks: Auswahl (nach Spalten-/Akzent-Filter); eigene/fremde: fällige der Auswahl bzw. außerhalb (faelligePool);
// stufe: "faellig" | "gelernt" | "aus"; abgefragt/faelligAbgefragt/zuLernenAbgefragt: IDs dieses Durchlaufs (Slot)
export function quizMenge({ voks, feld = "fortschritt", schwelle = 0, eigene = [], fremde = [], grund = true, lernFilter = LERN_GRUPPEN,
  stufe = "aus", eigeneAnteil = null, fremdeAn = false, fremdeAnteil = 0, heuteAn = false, heuteSperre = false,
  zielOk = null, begrenze = null, abgefragt = null, faelligAbgefragt = null, zuLernenAbgefragt = null, jetzt = Date.now() }) {   // 443: jetzt als Eingabe
  const abg = new Set(abgefragt || []);
  const fAbg = new Set(faelligAbgefragt || []);
  const lf = grund === "abgefragt" ? lernFilter.filter(g => g !== "nie") : lernFilter;
  const auswahlIds = new Set(voks.map(v => v.id));
  const eigeneIds = new Set(eigene.map(v => v.id));
  const k = { zuLernen: [], heute: [], gelernt: [], faellig: [], langzeit: [] };
  // Gruppen-Zahlen für Schalter und Teile von „Zu lernen“ (offen, ohne heute abgefragte und ohne Fällige)
  const anz = { nie: 0, abgefragt: 0, negativ: 0, gelernt: 0 };
  let dabei = [];
  voks.forEach(v => {
    if (abg.has(v.id) || eigeneIds.has(v.id)) return;
    const f = v[feld], g = schalterGruppe(f, schwelle), heute = heuteSperre && heuteAbgefragt(f, jetzt);
    if (!heute) anz[g === "grund" ? (lernGruppe(f, schwelle) === "nie" ? "nie" : "abgefragt") : g]++;   // 442: eine Einteilung
    if (!imFilter(f, schwelle, grund, stufe === "gelernt", lf)) return;
    if (zielOk && !zielOk(v)) return;
    dabei.push({ v, kat: heute ? "heute" : g === "gelernt" ? "gelernt" : "zuLernen" });
  });
  if (begrenze) { const bleibt = new Set(begrenze(dabei.map(x => x.v)).map(v => v.id)); dabei = dabei.filter(x => bleibt.has(x.v.id)); }
  dabei.forEach(x => k[x.kat].push(x.v));

  // Fällige der Auswahl
  const eigeneOffen = eigene.filter(v => !abg.has(v.id));
  const eigeneSchon = [...fAbg].filter(id => auswahlIds.has(id)).length;
  const zlSchon = zuLernenAbgefragt ? zuLernenAbgefragt.length : [...abg].filter(id => !fAbg.has(id)).length;
  const basis = (grund !== false ? k.zuLernen.length : 0) + zlSchon;
  let eigeneZiel = 0;
  if (stufe === "faellig") {
    const verf = eigeneOffen.length + eigeneSchon;
    eigeneZiel = eigeneAnteil == null || basis === 0 ? verf : Math.min(verf, Math.round(basis * eigeneAnteil / 100));
    k.faellig = eigeneOffen.slice(0, Math.max(0, eigeneZiel - eigeneSchon));
  } else if (stufe === "gelernt") {   // alle gelernten – die fälligen darunter in ihrer eigenen Kategorie (Vorrang)
    k.faellig = eigeneOffen; eigeneZiel = eigeneOffen.length + eigeneSchon;
  }
  // Langzeitgedächtnis (fällige außerhalb der Auswahl)
  const fremdeOffen = fremde.filter(v => !abg.has(v.id));
  const fremdeSchon = [...fAbg].filter(id => !auswahlIds.has(id)).length;
  const fremdeZiel = Math.min(fremdeOffen.length + fremdeSchon, Math.round((basis + eigeneZiel) * fremdeAnteil / 100));
  const fremdeWenn = Math.max(0, Math.min(fremdeOffen.length, fremdeZiel - fremdeSchon));
  if (fremdeAn) k.langzeit = fremdeOffen.slice(0, fremdeWenn);

  const heuteDabei = heuteAn ? k.heute : [];
  const neue = [...k.zuLernen, ...heuteDabei, ...k.gelernt];   // reguläre Vokabeln des Quiz (Reihenfolge ordnet der Aufrufer)
  const faelligQ = [...k.faellig, ...k.langzeit];
  const offen = neue.length + faelligQ.length;
  return {
    k, anz, neue, faelligQ, offen, abgefragt: abg.size, gesamt: abg.size + offen,
    heuteAus: heuteAn ? 0 : k.heute.length,   // heute gesperrt (kommen morgen wieder)
    eigeneVerf: eigeneOffen.length, fremdeWenn, fremdeVerf: fremdeOffen.length,
    // Aufschlüsselung für den Start-Knopf (nur Kategorien mit Vokabeln)
    teile: [["zuLernen", k.zuLernen.length], ["faellig", k.faellig.length], ["heute", heuteDabei.length], ["gelernt", k.gelernt.length], ["langzeit", k.langzeit.length]]
      .filter(([, n]) => n > 0),
  };
}
