import puppeteer from "puppeteer-core";
import { menueShim } from "./hilfen.mjs";
// 436: Statistik, Stufe „Heute“ – die Info-Sektion zeigt genau das Geladene: „Alles von heute“ bzw. „🚩 Markiert“
// (vorher immer die ganze Liste, weil die Listen in der Statistik als Set kamen)
let fehler = 0;
const ok = (cond, msg) => { if (!cond) fehler++; console.log(cond ? "OK  " : "FAIL", msg); };
const URL = "http://localhost:4199/vokabel-app/";
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--no-first-run"] });
const page = await browser.newPage();
await page.evaluateOnNewDocument(menueShim);
await page.setViewport({ width: 390, height: 844 });
page.on("pageerror", e => console.log("PAGEERROR", e.message));
const sleep = ms => new Promise(r => setTimeout(r, ms));
await page.goto(URL);
await page.evaluate(() => {
  localStorage.clear(); localStorage.setItem("vokabel_stufen_v1", "1");
  const heute = new Date().toISOString(), alt = "2026-01-01T10:00:00.000Z";
  const sp = Object.fromEntries(["E1","E2","E3","D1","D2","i1","i2"].map(t => [t, { name: {E1:"Fremd",D1:"Deutsch"}[t] || "", aktiv: ["E1","D1"].includes(t) }]));
  // 10 Vokabeln: 1-6 heute abgefragt, 7-8 markiert (alt abgefragt), 9-10 neu
  const v = Array.from({ length: 10 }, (_, i) => ({ id: i + 1, E1: { wert: `w${i+1}`, falsch: [] }, D1: { wert: `W${i+1}`, falsch: [] },
    ...(i < 6 ? { fortschritt: { score: 1, letzteAbfrage: heute } } : i < 8 ? { markiert: alt, fortschritt: { score: 1, letzteAbfrage: alt } } : {}) }));
  localStorage.setItem("vokabel_liste_l_a", JSON.stringify({ id: "l_a", name: "Alpha", sprache: "en", spalten: sp, naechste_id: 11, vokabeln: v }));
  localStorage.setItem("vokabel_listen_index", JSON.stringify([{ id: "l_a", name: "Alpha", sprache: "en", platz: { z: 0, s: 0 } }]));
});
await page.reload(); await sleep(900);
await page.evaluate(() => [...document.querySelectorAll(".tab")].find(t => t.textContent.includes("Statistik"))?.click()); await sleep(500);
await page.evaluate(() => { const k = document.querySelector("[data-slot-kopf]"); if (k && k.dataset.slotKopf !== "offen") document.querySelector("[data-slot-kopf-name]")?.click(); }); await sleep(400);
for (let i = 0; i < 3 && await page.evaluate(() => document.querySelector("[data-auswahl-umschalter]")?.dataset.auswahlUmschalter) !== "heute"; i++) {
  await page.evaluate(() => document.querySelector("[data-auswahl-umschalter]")?.click()); await sleep(300); }
const info = () => page.evaluate(() => ({ kopf: document.querySelector("[data-slot-kopf-name]")?.textContent.trim(), info: [...document.querySelectorAll(".slot-info")].map(x => (x.dataset.slotInfo || x.dataset.listeInfo) + ": " + x.innerText.replace(/\s+/g, " ").slice(0, 160)),
  st: document.querySelector("[data-st-anzahl]")?.textContent, listen: document.querySelector("[data-vorschau-listen]")?.textContent }));
await page.evaluate(() => document.querySelector("[data-heute-alle]")?.click() || [...document.querySelectorAll(".karte-zeile")].find(k => /Alles von heute/.test(k.textContent))?.click()); await sleep(900);
await page.evaluate(() => document.querySelector("[data-slot-info-pfeil]")?.click()); await sleep(400);
const h = await info();
ok(/📅 heute/.test(h.kopf) && /: 6 Vokabeln/.test(h.info[0]) && /Nr\. 1–6/.test(h.listen), `Alles von heute: Info zeigt die 6 heute abgefragten (${JSON.stringify(h)})`);
await page.evaluate(() => document.querySelector("[data-markiert-kachel]").click()); await sleep(900);
const m = await info();
ok(/🚩 markiert/.test(m.kopf) && /: 2 Vokabeln/.test(m.info[0]) && /Nr\. 7–8/.test(m.listen), `Markiert: Info passt sich an – die 2 markierten (${JSON.stringify(m)})`);
console.log(fehler ? `${fehler} FEHLER` : "ALLES OK");
await browser.close();
