import puppeteer from "puppeteer-core";
import { slotLaden, paketGroesse } from "./hilfen.mjs";
import { artenMehrfach } from "./hilfen.mjs";

// 499: Antwortarten – nach einem langen Druck (Mehrfach-Auswahl) schaltet jedes einfache Antippen eine Art dazu bzw. weg;
// „Bestätigen“ beendet die Mehrfach-Auswahl, danach heißt antippen wieder „nur diese Art“
const URL = "http://localhost:4199/vokabel-app/";
const browser = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe",
  headless: true, args: ["--no-first-run"],
});
const page = await browser.newPage();
await page.setViewport({ width: 390, height: 900 });
page.on("pageerror", e => console.log("PAGEERROR", e.message));
let fehler = 0;
const ok = (cond, msg) => { if (!cond) fehler++; console.log(cond ? "OK  " : "FAIL", msg); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const W = { "Schüler": "élève", "Kaffee": "café", "Sommer": "été", "Katze": "chat", "Hund": "chien", "Buch": "livre" };
const MIT_AKZENT = ["Schüler", "Kaffee", "Sommer"];

await page.goto(URL);
await page.evaluate(W => {
  localStorage.clear();
  localStorage.setItem("vokabel_einstellungen", JSON.stringify({ wiederholTage:[3650,3650,3650,3650], modus: "einfach", gelerntSchwelle: 6, sprache: "alle" }));
  const sp = Object.fromEntries(["E1","E2","E3","D1","D2","i1","i2"].map(t => [t, { name: {E1:"Französisch",D1:"Deutsch"}[t] || "", aktiv: ["E1","D1"].includes(t) }]));
  localStorage.setItem("vokabel_liste_l_fr", JSON.stringify({ id:"l_fr", name:"Mix", sprache:"fr", spalten: sp, naechste_id: 7,
    vokabeln: Object.entries(W).map(([d, e], i) => ({ id: i + 1, E1: { wert: e, falsch: [] }, D1: { wert: d, falsch: [] } })) }));
  localStorage.setItem("vokabel_listen_index", JSON.stringify([{ id:"l_fr", name:"Mix", sprache:"fr" }]));
  const k = { listenIds:["l_fr"], vokabelAuswahl:[], bereichTyp:"alle", quizAusgewaehlt:["D1","E1"], quizFrageTyp:"D1", quizAntwortTypenGeordnet:["E1"],
    quizInfoTypenSession:[], quizSpalteModus:{E1:"karte"}, quizZeigeInfo:{}, quizModus:"sequenziell", quizReihenfolge:"listennr" };
  localStorage.setItem("vokabel_slots", JSON.stringify({ verlauf:[], gespeichert:[{ id:"g", name:"Mix", timestamp:1, konfiguration:k, sessionFortschritt:null, platz:{z:0,s:0} }] }));
}, W);
await page.reload(); await sleep(500); await page.evaluate(() => { const u = document.querySelector('[data-auswahl-umschalter="listen"]'), n = document.querySelector("[data-slot-kopf-name]"); if (u && n && /Liste oder Quiz wählen/.test(n.textContent)) { u.click(); u.click(); } }); await sleep(300);   // 289: Start mit Listen-Auswahl → Quiz
await page.evaluate(() => [...document.querySelectorAll(".tab")].find(t => t.textContent.includes("Quiz")).click()); await sleep(300);
await page.evaluate(() => { const k = document.querySelector("[data-slot-kopf]"); if (k.dataset.slotKopf !== "offen") document.querySelector("[data-slot-kopf-name]").click(); { const u = document.querySelector('[data-auswahl-umschalter="listen"]'), n = document.querySelector("[data-slot-kopf-name]"); if (u && n && /Liste oder Quiz wählen/.test(n.textContent)) { u.click(); u.click(); } } }); await sleep(300);
await page.evaluate(() => [...document.querySelectorAll(".slot-chip")].find(c => c.textContent.includes("Mix")).click()); await sleep(700); await slotLaden(page);

const aktiv = () => page.evaluate(() => [...document.querySelectorAll("[data-modus-knopf].aktiv")].map(b => b.dataset.modusKnopf.split(":")[1]).join(","));
const mehrfach = () => page.evaluate(() => !!document.querySelector("[data-modus-gruppen][data-mehrfach]"));
const tippe = async m => { await page.click(`[data-modus-knopf="E1:${m}"]`); await sleep(150); };
await page.click("[data-abfragemodus]"); await sleep(300);
ok(await aktiv() === "karte" && !(await mehrfach()), `Start: nur Karte, keine Mehrfach-Auswahl (${await aktiv()})`);
await tippe("mc");
ok(await aktiv() === "mc" && !(await mehrfach()), `antippen ohne Mehrfach-Auswahl: nur diese Art (${await aktiv()})`);
await artenMehrfach(page, "E1:tippen");
ok(await mehrfach() && await aktiv() === "mc,tippen", `lang drücken: Mehrfach-Auswahl an, Art dazu (${await aktiv()})`);
await tippe("puzzle");
ok(await aktiv() === "mc,tippen,puzzle", `danach genügt antippen: Art dazu (${await aktiv()})`);
await tippe("mc");
ok(await aktiv() === "tippen,puzzle", `antippen: Art weg (${await aktiv()})`);
await tippe("tippen"); await tippe("puzzle");
ok(await aktiv() === "puzzle", `letzte Art bleibt an (${await aktiv()})`);
await tippe("karte");
const knopf = await page.evaluate(() => document.querySelector("[data-abfragemodus]").innerText.replace(/\s+/g, " ").trim());
ok(/2 Arten/.test(knopf), `Zeilen-Knopf zeigt die Anzahl (${knopf})`);
await page.click("[data-abfragemodus]"); await sleep(400);
await page.click("[data-abfragemodus]"); await sleep(400);
ok(!(await mehrfach()) && await aktiv() === "karte,puzzle", `Bestätigen: Mehrfach-Auswahl beendet, Auswahl bleibt (${await aktiv()})`);
await tippe("mc");
ok(await aktiv() === "mc", `danach antippen wieder: nur diese Art (${await aktiv()})`);

await browser.close();
console.log(fehler ? `\n${fehler} FEHLER` : "\nALLES OK");
process.exit(fehler ? 1 : 0);
