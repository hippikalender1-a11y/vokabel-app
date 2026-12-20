import puppeteer from "puppeteer-core";
import { menueShim, paketGroesse } from "./hilfen.mjs";

// 506: Schulordner als Anker – wer im Quiz-Tab einen Schulordner geöffnet hat, landet nach einer Plan-Runde, nach „Pause“,
// nach einem Tabwechsel und nach dem Neuladen wieder dort (Quiz-Ansicht, nicht die Listen); die oberste Ebene löst den Anker.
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
const d0 = new Date(), HEUTE = `${d0.getFullYear()}-${zwei(d0.getMonth() + 1)}-${zwei(d0.getDate())}`;
const W = Array.from({ length: 12 }, (_, i) => [`word${i + 1}`, `Wort${i + 1}`]);

const zuSchule = () => page.evaluate(() => document.querySelector('[data-bereich="schule"]')?.click());
const tab = n => page.evaluate(n => [...document.querySelectorAll(".tab")].find(t => t.textContent.includes(n))?.click(), n);
const lade = async neb => {
  await page.goto(URL);
  await page.evaluate((W, heute, neb) => {
    localStorage.clear(); localStorage.setItem("vokabel_test_ohne_tagessperre", "1");
    localStorage.setItem("vokabel_einstellungen", JSON.stringify({ sprache: "alle", gelerntSchwelle: 3, ...(neb ? { oberflaeche: "nebula" } : {}) }));
    const sp = Object.fromEntries(["E1","E2","E3","D1","D2","i1","i2"].map(t => [t, { name: {E1:"Englisch",D1:"Deutsch"}[t] || "", aktiv: ["E1","D1"].includes(t) }]));
    localStorage.setItem("vokabel_liste_l_en", JSON.stringify({ id:"l_en", name:"Unit 2", sprache:"en", spalten: sp, naechste_id: 13,
      vokabeln: W.map(([e, d], i) => ({ id: i + 1, E1: { wert: e, falsch: [] }, D1: { wert: d, falsch: [] } })) }));
    localStorage.setItem("vokabel_listen_index", JSON.stringify([{ id:"l_en", name:"Unit 2", sprache:"en" }]));
    const keys = W.map((_, i) => `l_en__${i + 1}`);
    const k = { listenIds:["l_en"], vokabelAuswahl: keys, bereichTyp:"bereich", quizBereichTyp:"bereich", quizAusgewaehlt:["D1","E1"], quizFrageTyp:"D1",
      quizAntwortTypenGeordnet:["E1"], quizInfoTypenSession:[], quizSpalteModus:{ E1:"karte" }, quizZeigeInfo:{} };
    localStorage.setItem("vokabel_slots", JSON.stringify({ verlauf:[], ordner:[{ id:"o1", name:"Englisch", platz:{z:0,s:0}, schule:{ seit: 1 } }, { id:"o2", name:"Sonstiges", platz:{z:0,s:1} }],
      gespeichert:[{ id:"a1", name: "Unit 2", timestamp: 1, konfiguration: k, sessionFortschritt: null, ordner:"o1", platz:{z:0,s:0}, schule:{ art:"aufgabe", datum: heute } }] }));
  }, W, HEUTE, neb);
  await page.reload(); await sleep(600);
  await tab("Quiz"); await sleep(300);
  await page.evaluate(() => { const k = document.querySelector("[data-slot-kopf]"); if (k && k.dataset.slotKopf !== "offen") document.querySelector("[data-slot-kopf-name]")?.click(); }); await sleep(300);
  for (let i = 0; i < 3 && await page.evaluate(() => document.querySelector("[data-auswahl-umschalter]")?.dataset.auswahlUmschalter !== "quiz"); i++) {
    await page.evaluate(() => (document.querySelector('[data-auswahl-stufe="quiz"]') || document.querySelector("[data-auswahl-umschalter]"))?.click()); await sleep(250); }
  await page.evaluate(() => document.querySelector('[data-auswahl-stufe="schule"]')?.click()); await sleep(400); await page.evaluate(() => document.querySelector('[data-schul-ordner="o1"]')?.click()); await sleep(500);   // 517: Schulordner unter Schule
};
// im Schulordner? (Heute-Karte sichtbar, Quiz-Ansicht)
const imSchulordner = () => page.evaluate(() => !!document.querySelector("[data-plan-heute], [data-schul-aktionen]") && document.querySelector("[data-auswahl-umschalter]")?.dataset.auswahlUmschalter === "schule");
const anker = () => page.evaluate(() => localStorage.getItem("vokabel_schul_anker"));
const karten = async n => {
  for (let i = 0; i < n; i++) {
    if (!(await page.$("[data-karte-verdeckt]"))) break;
    await page.evaluate(() => document.querySelector(".sektion").click()); await sleep(250);
    await page.evaluate(() => [...document.querySelectorAll(".karte-btn-ja")].find(b => b.textContent.includes("Gewusst"))?.click()); await sleep(1200);
  }
};
const schliessen = async () => {
  if (await page.$("[data-zur-auswertung]")) { await page.evaluate(() => document.querySelector("[data-zur-auswertung]").click()); await sleep(400); }
  await page.evaluate(() => [...document.querySelectorAll("button")].find(x => x.textContent.trim() === "Schließen")?.click()); await sleep(800);
};

for (const neb of [false, true]) {
  const wo = neb ? "Nebula" : "Klassisch";
  await lade(neb);
  ok(await imSchulordner() && JSON.parse(await anker()) === "o1", `${wo}: Schulordner geöffnet → Anker gemerkt (${await anker()})`);

  // Bereichswechsel (582: Bereichsleiste statt Tabs): Listen → Schule, Statistik → Schule
  await tab("Listen"); await sleep(400); await zuSchule(); await sleep(700);
  ok(await imSchulordner(), `${wo}: nach dem Tabwechsel wieder im Schulordner`);
  await tab("Statistik"); await sleep(400); await tab("Statistik"); await sleep(700);   // 583: Symbol nochmal = zurück
  ok(await imSchulordner(), `${wo}: nach der Statistik wieder im Schulordner`);

  // Plan-Runde (Weiter ▶) → Schließen
  await page.evaluate(() => document.querySelector("[data-plan-weiter]")?.click()); await sleep(900);
  ok(!!(await page.$("[data-karte-verdeckt]")), `${wo}: Plan-Runde läuft`);
  await karten(5); await schliessen();
  ok(await imSchulordner(), `${wo}: nach der Plan-Runde wieder im Schulordner`);

  // „Pausieren“ oben in der Abfrage (nach einer Karte) → ggf. Auswertung schließen → Schulordner
  if (!(await page.$("[data-plan-weiter]"))) { await page.evaluate(() => document.querySelector("[data-plan-vorziehen]")?.click()); await sleep(700); }   // 568: Vorziehen holt nur, „Weiter ▶“ fragt ab
  await page.evaluate(() => document.querySelector("[data-plan-weiter], [data-plan-doch]")?.click()); await sleep(900);
  const laeuft = !!(await page.$("[data-karte-verdeckt]"));
  await karten(1);
  const pz = await page.evaluate(() => { const b = document.querySelector("[data-quiz-pause]"); b?.click(); return !!b; }); await sleep(800);
  const uebersicht = await page.evaluate(() => { const b = [...document.querySelectorAll("button")].find(x => x.textContent.trim() === "Zur Übersicht"); b?.click(); return !!b; }); await sleep(900);
  ok(laeuft && pz && await imSchulordner(), `${wo}: „Pausieren“ in der Abfrage → „Zur Übersicht“ → wieder im Schulordner (Runde ${laeuft}, Knopf ${pz}, „Zur Übersicht“ ${uebersicht})`);
  // 571: „Beenden“ – nur die Runde endet, direkt zurück in die Tagesansicht, der Tag bleibt offen
  await page.evaluate(() => document.querySelector("[data-plan-weiter]")?.click()); await sleep(900);
  await karten(1);
  const bd = await page.evaluate(() => { const b = document.querySelector("[data-quiz-beenden]"); b?.click(); return !!b; }); await sleep(900);
  const offen = await page.evaluate(() => !!document.querySelector("[data-plan-weiter]") && !!document.querySelector("[data-plan-fertig]"));
  ok(bd && await imSchulordner() && offen && !(await page.evaluate(() => JSON.parse(localStorage.getItem("vokabel_slots")).ordner.find(o => o.plan?.tag)?.plan.tag.fertig)),
    `${wo}: 571 – „Beenden“ → Tagesansicht, Tag offen (Weiter ▶ und „Fertig für heute“ da) (Knopf ${bd}, offen ${offen})`);

  // Neu laden → Quiz-Tab startet im Schulordner
  await page.reload(); await sleep(2500);   // Quiz-Tab ist Starttab; erneutes Antippen würde die offene Auswahl zuklappen
  ok(await imSchulordner(), `${wo}: nach dem Neuladen im Schulordner`);

  // 584: Antippen einer Aufgabe markiert nur – keine Auswahl, nichts geladen, der Kopf bleibt beim Schulordner (Zahl schaltet)
  if (!(await page.$('[data-slot-id="a1"]'))) { await page.evaluate(() => document.querySelector("[data-schul-ansicht]")?.click()); await sleep(400); }   // 548: Kacheln in der Aufgabenliste
  await page.evaluate(() => document.querySelector('[data-slot-id="a1"]')?.click()); await sleep(900);
  const nachTipp = await page.evaluate(() => ({ nr: !!document.querySelector("[data-multi-nr]"), ansicht: !!document.querySelector("[data-schul-ansicht]"), geladen: localStorage.getItem("vokabel_letzter_slot") }));
  ok(!nachTipp.nr && nachTipp.ansicht && nachTipp.geladen !== JSON.stringify("a1"), `${wo}: 584 – Aufgabe antippen: nur markiert, Kopf zeigt den Schulordner (${JSON.stringify(nachTipp)})`);
  await page.evaluate(() => document.querySelector("[data-schul-ansicht]")?.click()); await sleep(500);
  ok(!!(await page.$("[data-plan-heute]")), `${wo}: 584 – Zahl im Kopf schaltet zur Tagesansicht`);
  await page.evaluate(() => localStorage.setItem("vokabel_letzter_slot", JSON.stringify("a1")));   // zuletzt geladen: eine Aufgabe des Schulordners

  // Neustart mit geladenem Quiz aus dem Schulordner (z. B. Zeitreise): die Auswahl klappt nicht zu
  await page.reload(); await sleep(2500);
  const kopfOffen = await page.evaluate(() => document.querySelector("[data-slot-kopf]")?.dataset.slotKopf === "offen");
  ok(kopfOffen && await imSchulordner(), `${wo}: Neustart mit geladenem Quiz → Auswahl bleibt offen im Schulordner (offen ${kopfOffen})`);

  // 524: zu den Quiz (oberste Ebene) → Anker gelöst; Tabwechsel bleibt dort
  await page.evaluate(() => document.querySelector('[data-auswahl-stufe="quiz"]')?.click()); await sleep(500);
  const oben = !(await page.$("[data-plan-heute]")) && !!(await page.$("[data-alle-sessions]"));
  ok(oben && (await anker()) === null, `${wo}: Quiz gewählt → Anker gelöst (oben ${oben}, Anker ${await anker()})`);
  await tab("Listen"); await sleep(400); await tab("Quiz"); await sleep(700);
  ok(!(await page.$("[data-plan-heute]")), `${wo}: danach kein Sprung mehr in den Schulordner`);
  // gewöhnlicher Ordner setzt keinen Anker
  await page.evaluate(() => { const k = document.querySelector("[data-slot-kopf]"); if (k && k.dataset.slotKopf !== "offen") document.querySelector("[data-slot-kopf-name]")?.click(); }); await sleep(400);
  await page.evaluate(() => document.querySelector('[data-auswahl-stufe="quiz"]')?.click()); await sleep(400);   // 517: von Schule zu den Quiz
  await page.evaluate(() => document.querySelector("[data-alle-sessions]")?.click()); await sleep(400);
  await page.evaluate(() => document.querySelector('[data-ordner-id="o2"]')?.click()); await sleep(400);
  const pf = await page.evaluate(() => document.querySelector("[data-ordner-pfad]")?.textContent);
  ok((await anker()) === null, `${wo}: gewöhnlicher Ordner → kein Anker (${await anker()}, ${pf})`);
}

await browser.close();
console.log(fehler ? `\n${fehler} FEHLER` : "\nALLES OK");
process.exit(fehler ? 1 : 0);
