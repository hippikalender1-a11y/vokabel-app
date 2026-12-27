import puppeteer from "puppeteer-core";
import { menueShim } from "./hilfen.mjs";
// 588: Schule ohne Schulordner (z. B. Daten frisch aus der echten App) – oben keine geladene Liste, nur das Feld für den ersten Schulordner;
// im Quiz-Bereich bleibt die Liste geladen; nach dem Anlegen zeigt der Kopf den Schulordner
const URL = process.env.URL || "http://localhost:4199/vokabel-app/";
let fehler = 0; const ok = (c, m) => { if (!c) fehler++; console.log(c ? "OK  " : "FAIL", m); };
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--no-first-run"] });
const page = await browser.newPage(); await page.setViewport({ width: 390, height: 844 }); await page.evaluateOnNewDocument(menueShim);
const fehlerSeite = []; page.on("pageerror", e => { fehlerSeite.push(e.message); console.log("PAGEERROR", e.message); });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const W = Array.from({ length: 30 }, (_, i) => [`word${i + 1}`, `Wort${i + 1}`]);
for (const OBERFL of ["nebula", "klassisch"]) {
await page.goto(URL);
await page.evaluate((W, OBERFL) => {
  localStorage.clear();
  localStorage.setItem("vokabel_einstellungen", JSON.stringify({ sprache: "alle", gelerntSchwelle: 3, oberflaeche: OBERFL, lernRegeln: { an: true, reise: false } }));
  const sp = Object.fromEntries(["E1","E2","E3","D1","D2","i1","i2"].map(t => [t, { name: {E1:"Englisch",D1:"Deutsch"}[t] || "", aktiv: ["E1","D1"].includes(t) }]));
  localStorage.setItem("vokabel_liste_l_en", JSON.stringify({ id:"l_en", name:"Unit 2", sprache:"en", spalten: sp, naechste_id: 31,
    vokabeln: W.map(([e, d], i) => ({ id: i + 1, E1: { wert: e, falsch: [] }, D1: { wert: d, falsch: [] } })) }));
  localStorage.setItem("vokabel_listen_index", JSON.stringify([{ id:"l_en", name:"Unit 2", sprache:"en" }]));
  const k = { listenIds:["l_en"], bereichTyp:"alle", quizBereichTyp:"alle", quizAusgewaehlt:["D1","E1"], quizFrageTyp:"D1", quizAntwortTypenGeordnet:["E1"], quizInfoTypenSession:[], quizSpalteModus:{ E1:"karte" }, quizZeigeInfo:{} };
  localStorage.setItem("vokabel_slots", JSON.stringify({ verlauf:[], ordner:[], gespeichert:[{ id:"q1", name:"Unit 2 Quiz", timestamp: 1, konfiguration: k, sessionFortschritt: null, platz:{z:0,s:0} }] }));
  localStorage.setItem("vokabel_letzter_slot", JSON.stringify("listen:l_en"));
}, W, OBERFL);
await page.reload(); await sleep(900);
const blick = n => page.evaluate(n => ({ n, kopf: document.querySelector("[data-slot-kopf-name]")?.textContent.trim(), schulKopf: !!document.querySelector("[data-schul-kopf]"),
  stufe: document.querySelector("[data-bereich-leiste]")?.dataset.bereichLeiste, feld: !!document.querySelector("[data-schul-ordner-name]"), uebersicht: !!document.querySelector("[data-schul-uebersicht]"),
  anzahl: document.querySelector("[data-kopf-anzahl], .kopf-anzahl")?.textContent.trim(), plan: !!document.querySelector("[data-plan], [data-schul-plan]"),
  aufgabeKnopf: [...document.querySelectorAll("button")].filter(b => /Aufgegeben|Schulaufgabe/.test(b.textContent)).map(b => b.textContent.trim()) }), n);
await page.evaluate(() => document.querySelector('[data-bereich="schule"]')?.click()); await sleep(900);
let b = await blick("schule");
ok(!b.kopf && b.feld && b.stufe === "schule", `${OBERFL}: Schule ohne Schulordner – oben keine Liste, nur das Feld (${JSON.stringify(b)})`);
await page.evaluate(() => document.querySelector('[data-bereich="quiz"]')?.click()); await sleep(900);
b = await blick("quiz");
ok(b.kopf === "Unit 2" && !b.feld, `${OBERFL}: im Quiz-Bereich bleibt die Liste geladen (${b.kopf})`);
await page.evaluate(() => document.querySelector('[data-bereich="schule"]')?.click()); await sleep(600);
await page.type("[data-schul-ordner-name]", "Englisch 6"); await page.click("[data-schul-ordner-anlegen]"); await sleep(900);
b = await blick("angelegt");
ok(b.schulKopf && /Englisch 6/.test(b.kopf) && !b.feld, `${OBERFL}: angelegt – Kopf zeigt den Schulordner (${b.kopf})`);
}
ok(!fehlerSeite.length, `keine Seitenfehler (${fehlerSeite.length})`);
console.log(fehler ? `\n${fehler} FEHLER` : "\nALLES OK");
await browser.close();
process.exit(fehler ? 1 : 0);
