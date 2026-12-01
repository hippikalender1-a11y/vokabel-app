import puppeteer from "puppeteer-core";
import { zuListen, menueShim, kurzHalten } from "./hilfen.mjs";

// 399: Antippen einer Kachel wählt/lädt nur – das Panel (Auswahl-Tafel) öffnet sich erst per Lang-Druck;
// Lang-Druck auf die schon (per Tipp) ausgewählte Kachel nimmt sie nicht heraus, sondern öffnet das Panel
const URL = "http://localhost:4199/vokabel-app/";
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--no-first-run"] });
const page = await browser.newPage();
await page.evaluateOnNewDocument(menueShim);
await page.setViewport({ width: 390, height: 844 });
page.on("pageerror", e => console.log("PAGEERROR", e.message));
let fehler = 0;
const ok = (cond, msg) => { if (!cond) fehler++; console.log(cond ? "OK  " : "FAIL", msg); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const stand = () => page.evaluate(() => ({ panel: !!document.querySelector("[data-info-panel]"), wahl: document.querySelectorAll("[data-wahl-nr]").length }));
const tippe = async sel => { await page.evaluate(sel => { const el = document.querySelector(sel); el.scrollIntoView({ block: "center" }); el.click(); }, sel); await sleep(600); };

await page.goto(URL);
await page.evaluate(() => {
  localStorage.clear(); localStorage.setItem("vokabel_stufen_v1", "1");
  const sp = Object.fromEntries(["E1","E2","E3","D1","D2","i1","i2"].map(t => [t, { name: {E1:"Englisch",D1:"Deutsch"}[t] || "", aktiv: ["E1","D1"].includes(t) }]));
  const liste = (id, name) => ({ id, name, sprache:"en", spalten: sp, naechste_id: 3, vokabeln: [1, 2].map(i => ({ id: i, E1: { wert: id + "w" + i, falsch: [] }, D1: { wert: "Wort" + i, falsch: [] } })) });
  const ids = [1, 2, 3].map(i => "l_" + i);
  ids.forEach((id, i) => localStorage.setItem("vokabel_liste_" + id, JSON.stringify(liste(id, "Unit " + (i + 1)))));
  localStorage.setItem("vokabel_listen_index", JSON.stringify(ids.map((id, i) => ({ id, name: "Unit " + (i + 1), sprache: "en", platz: { z: i, s: 0 } }))));
});
await page.reload(); await sleep(900);
await zuListen(page);

await tippe('[data-liste-id="l_1"]');
let s = await stand();
ok(!s.panel && s.wahl === 1, `Tipp: Kachel ausgewählt, kein Panel (${JSON.stringify(s)})`);
await tippe('[data-liste-id="l_2"]');
s = await stand();
ok(!s.panel && s.wahl === 1, `Tipp auf eine andere: nur diese ausgewählt, kein Panel (${JSON.stringify(s)})`);
await kurzHalten(page, '[data-liste-id="l_2"]');
s = await stand();
ok(s.panel && s.wahl === 1, `Lang-Druck auf die angetippte: Panel auf, bleibt ausgewählt (${JSON.stringify(s)})`);
await kurzHalten(page, '[data-liste-id="l_3"]');
s = await stand();
ok(s.panel && s.wahl === 2, `bei offenem Panel nimmt ein Lang-Druck weitere dazu (${JSON.stringify(s)})`);
await page.click("[data-info-schliessen]"); await sleep(400);
s = await stand();
ok(!s.panel && s.wahl === 0, `✕ schließt und beendet die Auswahl (${JSON.stringify(s)})`);
await tippe('[data-liste-id="l_1"]');
await kurzHalten(page, '[data-liste-id="l_3"]');
s = await stand();
ok(s.panel && s.wahl === 2, `Tipp, dann Lang-Druck auf eine andere: beide ausgewählt, Panel auf (${JSON.stringify(s)})`);

await browser.close();
console.log(fehler ? `\n${fehler} FEHLER` : "\nALLES OK");
process.exit(fehler ? 1 : 0);
