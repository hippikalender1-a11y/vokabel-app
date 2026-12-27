import puppeteer from "puppeteer-core";
import { menueShim } from "./hilfen.mjs";

// 503 Schritt 3: Tagesplan im Schulordner – Heute-Karte (Los/Weiter ▶ startet eine Runde nur mit den Wörtern von heute,
// danach zurück in den Schulordner), Tagesziel geschafft → Morgen vorziehen / Fertig für heute, Säulen der Tage,
// Tag-Fenster (frei, neue Wörter −/+ festlegen, Wochentag immer frei, Zurücksetzen).
const URL = process.env.URL || "http://localhost:4199/vokabel-app/";
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--no-first-run"] });
const page = await browser.newPage();
await page.setViewport({ width: 390, height: 900 });
await page.evaluateOnNewDocument(menueShim);
page.on("pageerror", e => console.log("PAGEERROR", e.message));
let fehler = 0;
const ok = (cond, msg) => { if (!cond) fehler++; console.log(cond ? "OK  " : "FAIL", msg); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const zwei = n => String(n).padStart(2, "0");
const iso = d => `${d.getFullYear()}-${zwei(d.getMonth() + 1)}-${zwei(d.getDate())}`;
const tagPlus = n => { const d = new Date(); d.setDate(d.getDate() + n); return iso(d); };
const HEUTE = tagPlus(0), MORGEN = tagPlus(1), UEBERMORGEN = tagPlus(2);
const W = Array.from({ length: 12 }, (_, i) => [`word${i + 1}`, `Wort${i + 1}`]);

const lade = async (neb, termin = null) => {
  await page.goto(URL);
  await page.evaluate((W, heute, neb, termin) => {
    localStorage.clear();
    localStorage.setItem("vokabel_einstellungen", JSON.stringify({ sprache: "alle", gelerntSchwelle: 3, ...(neb ? { oberflaeche: "nebula" } : {}) }));
    const sp = Object.fromEntries(["E1","E2","E3","D1","D2","i1","i2"].map(t => [t, { name: {E1:"Englisch",D1:"Deutsch"}[t] || "", aktiv: ["E1","D1"].includes(t) }]));
    localStorage.setItem("vokabel_liste_l_en", JSON.stringify({ id:"l_en", name:"Unit 2", sprache:"en", spalten: sp, naechste_id: 13,
      vokabeln: W.map(([e, d], i) => ({ id: i + 1, E1: { wert: e, falsch: [] }, D1: { wert: d, falsch: [] } })) }));
    localStorage.setItem("vokabel_listen_index", JSON.stringify([{ id:"l_en", name:"Unit 2", sprache:"en" }]));
    const keys = W.map((_, i) => `l_en__${i + 1}`);
    const k = { listenIds:["l_en"], vokabelAuswahl: keys, bereichTyp:"bereich", quizBereichTyp:"bereich", quizAusgewaehlt:["D1","E1"], quizFrageTyp:"D1",
      quizAntwortTypenGeordnet:["E1"], quizInfoTypenSession:[], quizSpalteModus:{ E1:"karte" }, quizZeigeInfo:{} };
    localStorage.setItem("vokabel_slots", JSON.stringify({ verlauf:[], ordner:[{ id:"o1", name:"Englisch", platz:{z:0,s:0}, schule:{ seit: 1 } }],
      gespeichert:[{ id:"a1", name: "Unit 2", timestamp: 1, konfiguration: k, sessionFortschritt: null, ordner:"o1", platz:{z:0,s:0}, schule:{ art:"aufgabe", datum: heute } }] }));
    if (termin) {
      const sl = JSON.parse(localStorage.getItem("vokabel_slots"));
      sl.gespeichert.push({ id: "t1", name: "Ex", timestamp: 2, konfiguration: { ...k }, sessionFortschritt: null, ordner: "o1", platz: { z: 1, s: 0 },
        schule: { art: "ex", termin, auffrischen: 3, generalprobe: true, schwerpunkt: "seit", aufgaben: ["a1"] } });
      localStorage.setItem("vokabel_slots", JSON.stringify(sl));
    }
  }, W, HEUTE, neb, termin);
  await page.reload(); await sleep(600);
  await page.evaluate(() => [...document.querySelectorAll(".tab")].find(t => t.textContent.includes("Quiz"))?.click()); await sleep(300);
  await page.evaluate(() => { const k = document.querySelector("[data-slot-kopf]"); if (k && k.dataset.slotKopf !== "offen") document.querySelector("[data-slot-kopf-name]")?.click(); }); await sleep(300);
  for (let i = 0; i < 3 && await page.evaluate(() => document.querySelector("[data-auswahl-umschalter]")?.dataset.auswahlUmschalter !== "quiz"); i++) {
    await page.evaluate(() => (document.querySelector('[data-auswahl-stufe="quiz"]') || document.querySelector("[data-auswahl-umschalter]"))?.click()); await sleep(250); }
  await page.evaluate(() => document.querySelector('[data-auswahl-stufe="schule"]')?.click()); await sleep(400); await page.evaluate(() => document.querySelector('[data-schul-ordner="o1"]')?.click()); await sleep(500);   // 517: Schulordner unter Schule
};
const slots = () => page.evaluate(() => JSON.parse(localStorage.getItem("vokabel_slots")));
const karte = () => page.evaluate(() => {
  const h = document.querySelector("[data-plan-heute]");
  return h && { zustand: h.dataset.planHeute, zahl: h.querySelector("[data-plan-zahl]")?.dataset.planZahl, teile: h.querySelector("[data-plan-teile]")?.textContent, los: h.querySelector("[data-plan-weiter] [data-plan-offen]")?.textContent,
    vorziehen: h.querySelector("[data-plan-vorziehen]")?.dataset.planVorziehen || null, fertig: !!h.querySelector("[data-plan-fertig]"),
    vorTag: h.querySelector("[data-plan-vorziehen]")?.dataset.planVorziehenTag || null, vorText: h.querySelector("[data-plan-vorziehen]")?.textContent.trim() || null,
    anim: h.querySelector("[data-plan-anim]")?.dataset.planAnim || null, deltas: [...h.querySelectorAll("[data-plan-delta]")].map(x => +x.dataset.planDelta),
    tage: Object.fromEntries([...h.querySelectorAll("[data-plan-tag]")].map(t => [t.dataset.planTag, { g: +t.dataset.planGesamt, neu: +t.dataset.planNeu, vg: +(t.dataset.planVorgezogen || 0), frei: "planFrei" in t.dataset, fest: "planFest" in t.dataset, oben: t.querySelector(".plan-oben").textContent }])) };
});
const titel = () => page.evaluate(() => document.querySelector(".topbar-title")?.textContent.trim());
const frageWoerter = [];
// Runde: alle Karten „Gewusst“, dann über die Auswertung schließen
const rundeDurch = async () => {
  for (let i = 0; i < 10; i++) {
    if (!(await page.$("[data-karte-verdeckt]"))) break;
    frageWoerter.push(await page.evaluate(() => document.querySelector(".quiz-frage-text")?.textContent.trim()));
    await page.evaluate(() => document.querySelector(".sektion").click()); await sleep(250);
    await page.evaluate(() => [...document.querySelectorAll(".karte-btn-ja")].find(b => b.textContent.includes("Gewusst"))?.click()); await sleep(1200);
  }
  if (await page.$("[data-zur-auswertung]")) { await page.evaluate(() => document.querySelector("[data-zur-auswertung]").click()); await sleep(400); }
  const zu = await page.evaluate(() => { const b = [...document.querySelectorAll("button")].find(x => x.textContent.trim() === "Schließen"); b?.click(); return !!b; });
  await sleep(700);
  return zu;
};
const neuReihe = (k, von, n) => Array.from({ length: n }, (_, i) => k.tage[tagPlus(von + i)]?.neu).join(",");

for (const neb of [false, true]) {
  const wo = neb ? "Nebula" : "Klassisch";
  await lade(neb);
  let k = await karte();
  ok(k?.zustand === "offen" && k.zahl === "0/2" && k.los === "2 neu", `${wo}: Heute-Karte – 0/2, „Los ▶ 2 neu“ (544) (${JSON.stringify(k && { z: k.zustand, zahl: k.zahl, los: k.los })})`);
  ok(neuReihe(k, 0, 7) === "2,2,2,2,2,1,1", `${wo}: 12 neue Wörter ohne Schulaufgabe auf 7 Lerntage (${neuReihe(k, 0, 7)})`);
  ok(Object.keys(k.tage).length >= 7 && k.tage[HEUTE], `${wo}: Säulen ab heute (${Object.keys(k.tage).length} Tage)`);

  // ── Los ▶: Runde nur mit den 2 Wörtern von heute ──
  frageWoerter.length = 0;
  await page.click("[data-plan-weiter]"); await sleep(1200);
  ok(await titel() === "1 / 2", `${wo}: „Los ▶“ startet eine Runde mit 2 Wörtern (${await titel()})`);
  let d = await slots();
  ok(d.ordner[0].plan?.tag?.datum === HEUTE && d.ordner[0].plan.tag.keys.join() === "l_en__1,l_en__2", `${wo}: Tagesaufgabe festgehalten (${d.ordner[0].plan?.tag?.keys})`);
  ok(await rundeDurch(), `${wo}: Runde beendet und geschlossen`);
  ok(frageWoerter.sort().join() === "Wort1,Wort2", `${wo}: abgefragt wurden Wort1, Wort2 (${frageWoerter.join()})`);
  k = await karte();
  ok(k?.zustand === "geschafft" && k.zahl === "2/2", `${wo}: zurück im Schulordner – Tagesziel geschafft 2/2 (${k?.zustand} ${k?.zahl})`);
  ok(k?.vorziehen === "4" && k.fertig && k.vorText === "Morgen vorziehen (+4)" && k.vorTag === MORGEN && k.vorziehen == k.tage[MORGEN].g, `${wo}: „Morgen vorziehen (+4)“ = Säule von morgen, und „Fertig für heute“ (${k?.vorText})`);
  const vorherG = Object.fromEntries(Object.entries(k.tage).map(([d, x]) => [d, x.g]));

  // ── 568: Morgen vorziehen holt den ganzen Tag – die Säulen ändern sich sofort, morgen ist leer, abgefragt wird mit „Weiter ▶“ ──
  frageWoerter.length = 0;
  await page.click("[data-plan-vorziehen]"); await sleep(1200);
  k = await karte();
  ok(k.zahl === "2/6" && k.tage[HEUTE].g === 6 && k.tage[MORGEN].g === 0 && k.tage[MORGEN].vg === 4 && k.tage[UEBERMORGEN].g === vorherG[UEBERMORGEN],
    `${wo}: 568 – vorgezogen: heute 6 (2/6), morgen leer, übermorgen unverändert (${k.zahl} ${k.tage[HEUTE].g} ${k.tage[MORGEN].g}/${k.tage[MORGEN].vg} ${k.tage[UEBERMORGEN].g})`);
  ok(k.los === "4 Wörter" && k.teile === "2 neu · 2 üben", `${wo}: 567 – Los nennt 4, Zeile nur das Offene (${k.los} | ${k.teile})`);
  ok(await titel() !== "1 / 4", `${wo}: Vorziehen startet keine Runde`);
  await page.click("[data-plan-weiter]"); await sleep(1200);
  ok(await titel() === "1 / 4", `${wo}: „Weiter ▶“ fragt 2 neue + 2 Übe-Wörter ab (${await titel()})`);
  await rundeDurch();
  ok(frageWoerter.sort().join() === "Wort1,Wort2,Wort3,Wort4", `${wo}: vorgezogen: Wort3, Wort4 neu, Wort1, Wort2 noch einmal (${frageWoerter.join()})`);
  const sc12 = await page.evaluate(() => JSON.parse(localStorage.getItem("vokabel_liste_l_en")).vokabeln.slice(0, 4).map(v => v.fortschritt?.score));
  ok(sc12.join() === "2,2,1,1", `${wo}: Übe-Wörter heute ein zweites Mal gestiegen (1 → 2), neue auf 1 (${sc12})`);
  k = await karte();
  ok(k?.zahl === "6/6" && k.tage[HEUTE].g === 6 && k.tage[MORGEN].g === 0, `${wo}: 6/6 heute, morgen bleibt bis „Fertig“ leer (${k?.zahl} ${k.tage[MORGEN].g})`);
  ok(k.anim && !k.deltas.length, `${wo}: Säulen animiert, ohne +n (531) (${k.anim} ${k.deltas})`);
  ok(k.vorText === "Übermorgen vorziehen (+2)" && k.vorTag === UEBERMORGEN, `${wo}: 509 – nächster Knopf heißt „Übermorgen vorziehen“ (ohne die heute schon zweimal abgefragten) (${k.vorText})`);
  await page.click("[data-plan-fertig]"); await sleep(400);
  k = await karte();
  const rest = Array.from({ length: 6 }, (_, i) => k.tage[tagPlus(1 + i)]?.neu || 0);
  ok(rest.reduce((a, b) => a + b, 0) === 8 && Math.max(...rest) <= 2 && !k.tage[MORGEN].vg, `${wo}: nach „Fertig für heute“ restliche 8 neue neu verteilt (${rest.join(",")})`);
  ok(k.anim && !k.deltas.length, `${wo}: Neuverteilung animiert, ohne −n (531) (${k.anim})`);
  ok(k.vorziehen && !k.fertig && (await slots()).ordner[0].plan.tag.fertig === true, `${wo}: 571 – nach „Fertig für heute“ kein Fertig-Knopf mehr, Vorziehen geht weiter (${k.vorText})`);

  // ── Tag-Fenster: morgen frei ──
  await page.click(`[data-plan-heute] [data-plan-tag="${MORGEN}"]`); await sleep(400);
  ok(await page.evaluate(() => document.querySelector("[data-plan-fenster]")?.dataset.planFenster) === MORGEN && !(await page.$(".modal [data-plan-tag]")), `${wo}: 530 – Säule antippen: Einstellen direkt unter den Säulen (kein Fenster)`);
  ok(await page.evaluate(() => document.querySelector("[data-plan-tag-titel]")?.dataset.planTagTitel) === MORGEN, `${wo}: Karte zeigt den gewählten Tag`);
  await page.click(`[data-plan-heute] [data-plan-tag="${MORGEN}"]`); await sleep(300);
  const vorschau = await page.evaluate(d => ({ frei: "planFrei" in (document.querySelector(`[data-plan-heute] [data-plan-tag="${d}"]`)?.dataset || {}), zzz: !!document.querySelector(`[data-plan-heute] [data-plan-tag="${d}"] [data-nsym="frei"]`), text: !!document.querySelector("[data-plan-frei-text]") }), MORGEN);
  ok(vorschau.frei && vorschau.zzz && vorschau.text, `${wo}: 539 – nochmal antippen: morgen frei (zzz, „frei“) (${JSON.stringify(vorschau)})`);
  await page.click("[data-plan-uebernehmen]"); await sleep(400);
  k = await karte(); d = await slots();
  ok(k.tage[MORGEN].frei && d.ordner[0].plan.tage[MORGEN]?.frei === true && k.tage[MORGEN].g === 0, `${wo}: morgen frei gespeichert, Säule gestrichelt`);
  const rest2 = Object.entries(k.tage).filter(([t]) => t > HEUTE).reduce((a, [, x]) => a + x.neu, 0);
  ok(rest2 === 8, `${wo}: die 8 neuen verteilen sich auf die anderen Tage (${rest2})`);

  // ── 526: keine eigene Zahl „Neue Wörter“ je Tag mehr ──
  await page.click(`[data-plan-heute] [data-plan-tag="${UEBERMORGEN}"]`); await sleep(400);
  ok(!(await page.evaluate(() => !!document.querySelector("[data-plan-neu-schritt]"))) && await page.evaluate(() => !!document.querySelector("[data-plan-menge-feld]")), `${wo}: Tag-Fenster ohne „Neue Wörter“, mit „Höchstens am Tag“`);
  await page.click("[data-plan-abbrechen]"); await sleep(300);

  // ── Wochentag immer frei, Zurücksetzen ──
  const wdUeber = new Date(UEBERMORGEN + "T12:00").getDay();
  await page.click(`[data-plan-heute] [data-plan-tag="${UEBERMORGEN}"]`); await sleep(400);
  await page.evaluate(d => { const b = document.querySelector(`[data-plan-heute] [data-plan-tag="${d}"]`), r = b.getBoundingClientRect(); b.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: r.x + 5, clientY: r.y + 5 })); }, UEBERMORGEN); await sleep(400);
  ok(await page.evaluate(() => [...document.querySelectorAll("[data-info-aktion]")].some(b => b.dataset.infoAktion.startsWith("Jeden "))), `${wo}: 539 – langer Druck auf den gewählten Tag bietet „Jeden … frei“`);
  await page.evaluate(() => [...document.querySelectorAll("[data-info-aktion]")].find(b => b.dataset.infoAktion.startsWith("Jeden "))?.click()); await sleep(300);
  await page.click("[data-plan-uebernehmen]"); await sleep(400);
  k = await karte(); d = await slots();
  ok(d.ordner[0].plan.freiWochentage?.includes(wdUeber) && k.tage[UEBERMORGEN].frei && k.tage[tagPlus(9)].frei, `${wo}: „Jeden … frei“ – übermorgen und eine Woche später frei`);
  await page.click(`[data-plan-heute] [data-plan-tag="${MORGEN}"]`); await sleep(400);
  await page.click("[data-plan-zuruecksetzen]"); await sleep(250);
  await page.click("[data-plan-uebernehmen]"); await sleep(400);
  k = await karte(); d = await slots();
  ok(!d.ordner[0].plan.tage[MORGEN] && !k.tage[MORGEN].frei, `${wo}: Zurücksetzen – morgen wieder Lerntag`);
  ok(d.ordner[0].plan.tag?.fertig === true, `${wo}: Tagesaufgabe von heute bleibt erhalten`);
}

// ── Schulaufgabe: Auffrischen, Generalprobe, ★ am Termin ──
await lade(false, tagPlus(10));
let k = await karte();
const testTag = k?.tage[tagPlus(10)], probe = k?.tage[tagPlus(9)];
ok(testTag?.oben === "★" && probe?.oben === "◆", `Schulaufgabe: ★ am Termin, ◆ Generalprobe am Tag davor (${testTag?.oben} ${probe?.oben})`);
ok(probe?.g >= 12, `Generalprobe: alle 12 Wörter (${probe?.g})`);
ok(await page.evaluate(() => document.querySelector("[data-plan-test]")?.textContent.includes("Ex")), `Heute-Karte nennt die nächste Ex`);
const neuBisPhase = Array.from({ length: 10 }, (_, i) => k.tage[tagPlus(i)]?.neu || 0);
const letzterNeu = neuBisPhase.reduce((m, n, i) => n ? i : m, -1);
ok(neuBisPhase.reduce((a, b) => a + b, 0) === 12 && letzterNeu === 5, `neue Wörter bis 2 Lerntage vor der Auffrisch-Phase (Tag 7–9) eingeführt (${neuBisPhase.join(",")})`);

// ── 512/513: Runde aus dem Tagesplan – vorgezogenes Übe-Wort auf Stand 2 wird heute gelernt (keine Sperre mehr) ──
await lade(false);
await page.evaluate((heute, morgen) => {
  const jetzt = Date.now(), l = JSON.parse(localStorage.getItem("vokabel_liste_l_en"));
  l.vokabeln[0].fortschritt = { score: 2, letzteAbfrage: new Date(jetzt - 20000).toISOString() };   // kurz vor jetzt (nicht über Mitternacht)
  localStorage.setItem("vokabel_liste_l_en", JSON.stringify(l));
  const sl = JSON.parse(localStorage.getItem("vokabel_slots"));
  sl.ordner[0].plan = { tag: { datum: heute, keys: ["l_en__1"], neu: [], vorher: [{ datum: morgen, neu: 2, arbeit: 1, wdh: 0 }],
    vor: [{ datum: morgen, keys: [], ueben: ["l_en__1"], zeit: new Date(jetzt - 10000).toISOString() }] } };
  localStorage.setItem("vokabel_slots", JSON.stringify(sl));
}, HEUTE, MORGEN);
await page.reload(); await sleep(700);
await page.evaluate(() => { const k = document.querySelector("[data-slot-kopf]"); if (k && k.dataset.slotKopf !== "offen") document.querySelector("[data-slot-kopf-name]")?.click(); }); await sleep(300);
if (!(await page.$("[data-plan-weiter]"))) { await page.evaluate(() => document.querySelector('[data-auswahl-stufe="schule"]')?.click()); await sleep(400); await page.evaluate(() => document.querySelector('[data-schul-ordner="o1"]')?.click()); await sleep(500); }
ok((await karte())?.zahl === "1/2", `512: vorgezogenes Übe-Wort zählt heute zweimal (${(await karte())?.zahl})`);
frageWoerter.length = 0;
await page.click("[data-plan-weiter]"); await sleep(1200);
await rundeDurch();
const sc1 = await page.evaluate(() => JSON.parse(localStorage.getItem("vokabel_liste_l_en")).vokabeln[0].fortschritt?.score);
ok(frageWoerter.join() === "Wort1" && sc1 === 3, `513: Wort1 noch einmal abgefragt, richtig – 2 → 3, heute gelernt (${frageWoerter} ${sc1})`);

// ── 511: Einstellung „Tagesplan: neue Wörter – Gemischt“ (Vorgabe: Listen-Reihenfolge) ──
await lade(false);
await page.evaluate(() => { const e = JSON.parse(localStorage.getItem("vokabel_einstellungen")); e.lernRegeln = { planNeuZufall: true, reise: false }; localStorage.setItem("vokabel_einstellungen", JSON.stringify(e)); });
await page.reload(); await sleep(700);
await page.evaluate(() => { const k = document.querySelector("[data-slot-kopf]"); if (k && k.dataset.slotKopf !== "offen") document.querySelector("[data-slot-kopf-name]")?.click(); }); await sleep(300);
if (!(await page.$("[data-plan-weiter]"))) { await page.evaluate(() => document.querySelector('[data-auswahl-stufe="schule"]')?.click()); await sleep(400); await page.evaluate(() => document.querySelector('[data-schul-ordner="o1"]')?.click()); await sleep(500); }
await page.click("[data-plan-weiter]"); await sleep(1200);
const gemKeys = (await slots()).ordner[0].plan?.tag?.keys || [];
ok(gemKeys.length === 2 && gemKeys.join() !== "l_en__1,l_en__2", `511: gemischt – heute andere neue Wörter als die ersten der Liste (${gemKeys})`);

console.log(fehler ? `\n${fehler} FEHLER` : "\nALLES OK");
await browser.close();
process.exit(fehler ? 1 : 0);
