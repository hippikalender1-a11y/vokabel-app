import puppeteer from "puppeteer-core";
import { quizEinstellungen, listenZu, bereichZu, listeWaehlen } from "./hilfen.mjs";
import { auswahlZu } from "./hilfen.mjs";

const URL = "http://localhost:4199/vokabel-app/";
const browser = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe",
  headless: true, args: ["--no-first-run"],
});
const page = await browser.newPage();
await page.setViewport({ width: 820, height: 1200 });
page.on("pageerror", e => console.log("PAGEERROR", e.message));
let fehler = 0;
const ok = (cond, msg) => { if (!cond) fehler++; console.log(cond ? "OK  " : "FAIL", msg); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const clickText = async (sel, text, exact = false) => {
  const done = await page.evaluate((sel, text, exact) => {
    const el = [...document.querySelectorAll(sel)].find(e => exact ? e.textContent.trim() === text : e.textContent.trim().includes(text));
    if (el) el.click();
    return !!el;
  }, sel, text, exact);
  // Ende eines Durchlaufs: „Weiter →“ führt zur Quiz-Auswertung mit den Knöpfen
  if (!done && await page.$("[data-zur-auswertung]")) { await page.evaluate(() => document.querySelector("[data-zur-auswertung]").click()); await new Promise(r => setTimeout(r, 300)); return clickText(sel, text, exact); }
  if (!done && await bereichZu(page)) return clickText(sel, text, exact);   // offener Bereich blendet den Rest aus
  if (!done) throw new Error(`nicht gefunden: ${sel} "${text}"`);
  await sleep(300);
};
const text = () => page.evaluate(() => document.body.innerText);

await page.goto(URL);
await page.evaluate(() => {
  localStorage.clear(); localStorage.setItem("vokabel_test_ohne_tagessperre", "1");
  const sp = Object.fromEntries(["E1","E2","E3","D1","D2","i1","i2"].map(t => [t, { name: {E1:"Französisch",D1:"Deutsch"}[t] || "", aktiv: ["E1","D1"].includes(t) }]));
  const l = { id:"l_fr", name:"Verbes", sprache:"fr", spalten: sp, naechste_id:3, vokabeln: [
    { id:1, E1:{wert:"aller",falsch:[]}, D1:{wert:"gehen",falsch:[]} },
    { id:2, E1:{wert:"voir",falsch:[]},  D1:{wert:"sehen",falsch:[]} } ] };
  localStorage.setItem("vokabel_liste_l_fr", JSON.stringify(l));
  localStorage.setItem("vokabel_listen_index", JSON.stringify([{ id:"l_fr", name:l.name, sprache:"fr" }]));
});
await page.reload(); await sleep(500); await page.evaluate(() => { const u = document.querySelector('[data-auswahl-umschalter="listen"]'), n = document.querySelector("[data-slot-kopf-name]"); if (u && n && /Liste oder Quiz wählen/.test(n.textContent)) { u.click(); u.click(); } }); await sleep(300);   // 289: Start mit Listen-Auswahl → Quiz
await clickText(".tab", "Quiz"); await quizEinstellungen(page);
await listeWaehlen(page, "Verbes");
await listenZu(page);   // Listen-Auswahl zu → Quiz-Optionen sichtbar
// Abfrage-Ziel öffnen und Standard prüfen
await page.click("[data-abfrageziel]");
await sleep(300);
const aktiv = await page.evaluate(() => [...document.querySelectorAll(".typ-btn.aktiv")].map(b => b.textContent.trim()));
console.log("     aktive Knöpfe:", aktiv.join(" | "));
ok(aktiv.includes("Mit Wiederholung") && aktiv.includes("1×"), "Standard: Abfrage-Ziel „Mit Wiederholung“ 1×");
await page.click("[data-abfrageziel]"); await sleep(1300);   // zu – der Start-Knopf nennt die Paketgröße (311)
ok(await page.evaluate(() => document.querySelector("[data-start-umfang]")?.dataset.startUmfang) === "Alle", "Standard: Paketgröße „Alle“ (ein Paket)");

// Quiz: gehen gewusst, sehen beim 1. Mal nicht, danach gewusst
await clickText("[data-start-knopf]", "");
await sleep(400);
const gefragt = [];
let karten = 0, markiert = false;
let wdhLeiste = null;
for (let k = 0; k < 8; k++) {
  const t = await text();
  if (/Durchlauf abgeschlossen|Auswertung|Paket fertig/.test(t)) break;
  if (t.includes("Weiter zur Wiederholung")) {
    karten++;
    gefragt.push("[Wiederholung]");
    ok(/1 Vokabel wurde falsch beantwortet/.test(t), "Zwischenkarte nennt die Anzahl: 1 Vokabel falsch");
    await clickText("button", "Weiter zur Wiederholung");
    markiert = /Wiederholung\s*1 \/ 1/.test(await text());
    wdhLeiste = await page.evaluate(() => { const l = document.querySelector("[data-wdh-leiste]"); return l ? `${l.dataset.kopfFortschritt}|${l.querySelector("[data-wdh-gesamt]")?.textContent}|${!!document.querySelector(".kopf-balken")}` : null; });
    continue;
  }
  const v = t.includes("gehen") ? "gehen" : "sehen";
  gefragt.push(v);
  const gewusst = v === "gehen" || gefragt.filter(x => x === "sehen").length > 1;
  await page.evaluate(() => document.querySelector(".sektion[style*='pointer']")?.click());
  await sleep(250);
  await clickText(".karte-btn", gewusst ? "Gewusst" : "Nicht gewusst");
  await sleep(1300);
}
console.log("     Abfragefolge:", gefragt.join(" → "));
ok(gefragt.filter(x => x === "sehen").length === 2 && gefragt.filter(x => x === "gehen").length === 1, "Nicht gewusste Vokabel kommt wieder, bis sie 1× gewusst wurde");
ok(karten === 1 && gefragt[2] === "[Wiederholung]", "Zwischenkarte „Wiederholung“ steht zwischen regulären und zu wiederholenden Vokabeln");
ok(markiert, "Während der Wiederholung zeigt die Kopfzeile „🔁 Wiederholung 1 / 1“");
ok(wdhLeiste === "0/1|1|false", `382: Leiste unter dem Kopf zeigt den Fortschritt der Wiederholung (0 von 1, rechts 1) (${wdhLeiste})`);
const t = await text();
ok(/Durchlauf abgeschlossen|Auswertung/.test(t), "Danach ist die Runde fertig");

const scores = await page.evaluate(() => Object.fromEntries(JSON.parse(localStorage.getItem("vokabel_liste_l_fr")).vokabeln.map(v => [v.D1.wert, v.fortschritt?.score])));
console.log("     Scores:", JSON.stringify(scores));
ok(scores.sehen === -1 && scores.gehen === 1, "Nur erste Bewertung zählt: sehen −1 (nicht 0), gehen +1");
ok(/1 von 2 richtig/.test(t), "Auswertung zählt jede Vokabel einmal: 1 von 2 richtig");

// Abfrage-Ziel "Score < +2": nur Vokabeln unter dem Ziel, ein Durchgang ohne Wiederholung
await clickText("button", "Zur Übersicht");
await auswahlZu(page);   // 190: Quiz-Auswahl ist offen
await page.evaluate(() => {
  const l = JSON.parse(localStorage.getItem("vokabel_liste_l_fr"));
  l.vokabeln.forEach(v => { delete v.fortschritt; });
  localStorage.setItem("vokabel_liste_l_fr", JSON.stringify(l));
});
if (!(await page.evaluate(() => [...document.querySelectorAll(".typ-btn")].some(b => b.textContent.trim() === "Score"))))
  await page.evaluate(() => document.querySelector("[data-abfrageziel]")?.click());
await sleep(300);
await clickText(".typ-btn", "Score", true);
// Ziel-Score per Schieberegler auf +2
await page.evaluate(() => { const r = [...document.querySelectorAll('input[type="range"]')].pop(); const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set; set.call(r, "2"); r.dispatchEvent(new Event("input", { bubbles: true })); r.dispatchEvent(new Event("change", { bubbles: true })); });
await sleep(300);
const zielText = await page.evaluate(() => document.querySelector("[data-abfrageziel]")?.textContent.trim());
ok(zielText === "Bestätigen", `Knopf Abfrage-Ziel (aufgeklappt): „Bestätigen“ (${zielText})`);
const scoreRunde = async () => {
  await clickText("[data-start-knopf]", "");
  await sleep(400);
  let schritte = 0, karten = 0;
  for (; schritte < 10; schritte++) {
    const tt = await text();
    if (/Durchlauf abgeschlossen|Auswertung|Paket fertig|Weiter →/.test(tt) && !(await page.$(".karte-btn"))) break;
    if (tt.includes("Weiter zur Wiederholung")) { karten++; schritte--; await clickText("button", "Weiter zur Wiederholung"); continue; }
    if (!(await page.$(".sektion[style*='pointer']"))) break;
    await page.evaluate(() => document.querySelector(".sektion[style*='pointer']")?.click());
    await sleep(250);
    await clickText(".karte-btn", "Gewusst");
    await sleep(1300);
  }
  await clickText("button", "Zur Übersicht");
  await auswahlZu(page);   // 190: Quiz-Auswahl ist offen
  await sleep(300);
  return { schritte, karten, scores: await page.evaluate(() => JSON.parse(localStorage.getItem("vokabel_liste_l_fr")).vokabeln.map(v => v.fortschritt?.score)) };
};
let r1 = await scoreRunde();
console.log("     Score < +2, Runde 1:", JSON.stringify(r1));
ok(r1.schritte === 2 && r1.karten === 0 && r1.scores.every(x => x === 1), "Score < +2: ein Durchgang ohne Wiederholung (beide +1)");
const rest1 = await page.evaluate(() => document.querySelector("[data-start-knopf]")?.dataset.startAnzahl);
ok(rest1 === "2", `Score 1 < 2: beide weiter abfragbar (${rest1})`);
let r2 = await scoreRunde();
console.log("     Score < +2, Runde 2:", JSON.stringify(r2));
ok(r2.scores.every(x => x === 2), "zweite Runde: beide +2");
const rest = await page.evaluate(() => document.querySelector("[data-start-knopf]")?.dataset.startAnzahl);
ok(rest === "0", `Score < +2: Vokabeln mit Score 2 kommen nicht mehr in das Quiz (${rest})`);
await page.evaluate(() => {
  const l = JSON.parse(localStorage.getItem("vokabel_liste_l_fr"));
  l.vokabeln.forEach(v => { delete v.fortschritt; });
  localStorage.setItem("vokabel_liste_l_fr", JSON.stringify(l));
});
if (!(await page.evaluate(() => [...document.querySelectorAll(".typ-btn")].some(b => b.textContent.trim() === "Mit Wiederholung"))))
  await page.evaluate(() => document.querySelector("[data-abfrageziel]")?.click());
await sleep(300);
await clickText(".typ-btn", "Mit Wiederholung", true);
await clickText("[data-start-knopf]", "");
await sleep(400);
for (let k = 0; k < 2; k++) {
  await page.evaluate(() => document.querySelector(".sektion[style*='pointer']")?.click());
  await sleep(250);
  await clickText(".karte-btn", "Nicht gewusst");
  await sleep(1300);
}
let t3 = await text();
ok(/2 Vokabeln wurden falsch beantwortet/.test(t3), "Zwischenkarte: 2 Vokabeln falsch");
await clickText("button", "Wiederholung abbrechen");
t3 = await text();
ok(/Auswertung|Durchlauf abgeschlossen|Paket fertig/.test(t3) && !/Abgebrochen|Pausiert/.test(t3) && /0 von 2 richtig/.test(t3), "Wiederholung abbrechen → normale Auswertung, 0 von 2 richtig");
await browser.close();
console.log(fehler ? `\n${fehler} FEHLER` : "\nALLES OK");
process.exit(fehler ? 1 : 0);
