import puppeteer from "puppeteer-core";
import { menueShim } from "./hilfen.mjs";

// 472: Nebula – Ergebnis nach dem Durchlauf mit runden Plaketten (richtig/falsch) statt ✓/✗, Fortschrittsbalken in den
// Rollen „Balken: leer/gefüllt“, Langzeit-Säulen der Quiz-Auswertung in der Rolle Langzeit. Klassisch: ✓/✗ wie bisher.
const URL = "http://localhost:4199/vokabel-app/";
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--no-first-run"] });
const page = await browser.newPage();
await page.evaluateOnNewDocument(menueShim);
await page.setViewport({ width: 390, height: 844 });
page.on("pageerror", e => console.log("PAGEERROR", e.message));
let fehler = 0;
const ok = (cond, msg) => { if (!cond) fehler++; console.log(cond ? "OK  " : "FAIL", msg); };
const sleep = ms => new Promise(r => setTimeout(r, ms));

const durchlauf = async neb => {
  await page.evaluate(neb => {
    localStorage.clear();
    const sp = Object.fromEntries(["E1","E2","E3","D1","D2","i1","i2"].map(t => [t, { name: ({E1:"Englisch",D1:"Deutsch"})[t] || "", aktiv: ["E1","D1"].includes(t) }]));
    const vok = [["the weather","das Wetter"],["brave","mutig"],["a journey","eine Reise"]].map(([e, d], i) => ({ id: i + 1, E1: { wert: e, falsch: [] }, D1: { wert: d, falsch: [] }, fortschritt: { score: 2, letzteAbfrage: new Date(Date.now() - 86400e3 * 3).toISOString() } }));
    localStorage.setItem("vokabel_liste_l_a", JSON.stringify({ id: "l_a", name: "Unit 3", sprache: "en", spalten: sp, naechste_id: 4, vokabeln: vok }));
    localStorage.setItem("vokabel_listen_index", JSON.stringify([{ id: "l_a", name: "Unit 3", sprache: "en", platz: { z: 0, s: 0 } }]));
    localStorage.setItem("vokabel_slots", JSON.stringify({ verlauf: [], ordner: [], gespeichert: [] }));
    localStorage.setItem("vokabel_einstellungen", JSON.stringify({ gelerntSchwelle: 3, sprache: "alle", ...(neb ? { oberflaeche: "nebula" } : {}) }));
  }, neb);
  await page.reload(); await sleep(800);
  await page.evaluate(() => { if (document.querySelector("[data-slot-kopf]")?.dataset.slotKopf !== "offen") document.querySelector("[data-slot-kopf-name]")?.click(); }); await sleep(400);
  await page.evaluate(() => document.querySelector('[data-liste-id="l_a"]')?.click()); await sleep(500);
  await page.evaluate(() => { if (document.querySelector("[data-slot-kopf]")?.dataset.slotKopf === "offen") document.querySelector("[data-slot-kopf-name]")?.click(); }); await sleep(500);
  await page.evaluate(() => document.querySelector("[data-start-knopf]")?.click()); await sleep(800);
  for (let i = 0; i < 20 && !(await page.$("[data-ergebnis-zahlen]")); i++) {
    if (await page.$(".karte-btn-ja")) { await page.evaluate(() => document.querySelector(".karte-btn-ja").click()); await sleep(700); }
    else { await page.evaluate(() => document.querySelector("[data-frei-klick]")?.click()); await sleep(400); }
  }
};

await page.goto(URL);
await durchlauf(true);
const neb = await page.evaluate(() => ({ sym: [...document.querySelectorAll("[data-ergebnis-zahlen] svg.nsym")].map(s => s.dataset.nsym).join(","),
  text: document.querySelector(".ergebnis-richtig")?.textContent, voll: getComputedStyle(document.querySelector(".ende-balken-fuellung")).backgroundColor,
  leer: getComputedStyle(document.querySelector(".ende-balken")).backgroundColor }));
ok(neb.sym === "richtig,falsch" && !/✓/.test(neb.text), `Nebula: Ergebnis mit Plaketten richtig/falsch (${neb.sym})`);
ok(neb.voll === "rgb(0, 230, 214)" && neb.leer === "rgb(30, 48, 102)", `Nebula: Fortschrittsbalken in den Balken-Rollen (${neb.voll} / ${neb.leer})`);
await page.evaluate(() => [...document.querySelectorAll("button")].find(b => /^Weiter →$/.test(b.textContent.trim()))?.click()); await sleep(2600);
const lz = await page.evaluate(() => { const t = document.querySelector("[data-ausw-langzeit-balken] .st-teil"); return t ? getComputedStyle(t).backgroundColor : null; });
ok(lz === "rgb(0, 230, 214)", `491: Nebula – Langzeit-Säule der Auswertung in der Rolle Gelernt (${lz})`);

await durchlauf(false);
const kla = await page.evaluate(() => ({ text: document.querySelector(".ergebnis-richtig")?.textContent, n: document.querySelectorAll("svg.nsym").length }));
ok(/^✓/.test(kla.text) && kla.n === 0, `Klassisch: ✓/✗ wie bisher (${kla.text})`);

await browser.close();
console.log(fehler ? `${fehler} FEHLER` : "ALLES OK");
process.exit(fehler ? 1 : 0);
