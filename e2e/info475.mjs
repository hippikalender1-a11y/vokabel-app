import puppeteer from "puppeteer-core";
import { menueShim } from "./hilfen.mjs";

// 475: Info-Seite in Nebula – Kopf mit Zurück-Pfeil und Info-Symbol, Schließen als Symbol, Übersicht mit den Tab-Symbolen,
// Tipp mit Info-Symbol statt 💡, Kästen mit Kachel-Rundung und Rand, Überschriften in Beschriftung. Klassisch: ‹ Info, 💡 wie bisher.
const URL = "http://localhost:4199/vokabel-app/";
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--no-first-run"] });
const page = await browser.newPage();
await page.evaluateOnNewDocument(menueShim);
await page.setViewport({ width: 390, height: 844 });
page.on("pageerror", e => console.log("PAGEERROR", e.message));
let fehler = 0;
const ok = (cond, msg) => { if (!cond) fehler++; console.log(cond ? "OK  " : "FAIL", msg); };
const sleep = ms => new Promise(r => setTimeout(r, ms));

const oeffne = async neb => {
  await page.evaluate(neb => { localStorage.clear(); localStorage.setItem("vokabel_einstellungen", JSON.stringify({ sprache: "alle", ...(neb ? { oberflaeche: "nebula" } : {}) })); }, neb);
  await page.reload(); await sleep(800);
  await page.evaluate(() => [...document.querySelectorAll(".tab")].find(x => x.textContent.includes("Einstellungen"))?.click()); await sleep(400);
  await page.evaluate(() => document.querySelector('[data-einst-kopf="app"]')?.click()); await sleep(400);
  await page.evaluate(() => document.querySelector("[data-info-oeffnen]")?.click()); await sleep(600);
};
const modus = async m => { await page.evaluate(m => [...document.querySelectorAll(".info-kopf .typ-btn")].find(b => b.textContent.trim() === m)?.click(), m); await sleep(400); };
const sym = sel => page.evaluate(s => [...document.querySelectorAll(`${s} svg.nsym`)].map(x => x.dataset.nsym).join(","), sel);

await page.goto(URL);
await oeffne(true);
ok(await sym('[data-einst-kopf="info"]') === "klappe,info", `Nebula: Kopf mit Zurück-Pfeil und Info-Symbol (${await sym('[data-einst-kopf="info"]')})`);
ok(await sym(".info-kasten") === "quiz,statistik,einstellungen", `Nebula: Übersicht mit den Tab-Symbolen (${await sym(".info-kasten")})`);
const rand = await page.evaluate(() => { const k = getComputedStyle(document.querySelector(".info-kasten")); return `${k.borderTopStyle} ${k.borderTopLeftRadius}`; });
ok(rand === "solid 14px", `Nebula: Kasten mit Rand und Kachel-Rundung (${rand})`);
await modus("Konzept");
const lab = await page.evaluate(() => getComputedStyle(document.querySelector(".info-kontext .sektion-label")).color);
ok(lab === "rgb(143, 163, 217)", `Nebula: Überschriften in der Rolle Beschriftung (${lab})`);
ok(await sym(".info-kopf .btn-icon") === "abbrechen", "Nebula: Schließen als Symbol");
await modus("Anleitung");
const tipp = await page.evaluate(() => ({ s: document.querySelector(".info-tipp svg.nsym")?.dataset.nsym, t: document.querySelector(".info-tipp").textContent }));
ok(tipp.s === "info" && !tipp.t.includes("💡"), `Nebula: Tipp mit Info-Symbol statt 💡 (${tipp.s})`);
await page.evaluate(() => document.querySelector(".info-kopf .btn-icon")?.click()); await sleep(400);
ok(await page.evaluate(() => [...document.querySelectorAll(".info-kopf .typ-btn.aktiv")].map(b => b.textContent.trim()).join()) === "Übersicht", "Nebula: Schließen führt zur Übersicht");

await oeffne(false);
const k = await page.evaluate(() => ({ kopf: document.querySelector('[data-einst-kopf="info"]').textContent.trim(), n: document.querySelectorAll("svg.nsym").length }));
await modus("Anleitung");
const kt = await page.evaluate(() => document.querySelector(".info-tipp").textContent.trim().slice(0, 2));
ok(k.kopf === "‹ Info" && k.n === 0 && kt.startsWith("💡"), `Klassisch: „‹ Info“, 💡, keine Nebula-Symbole (${k.kopf}, ${k.n}, ${kt})`);

await browser.close();
console.log(fehler ? `${fehler} FEHLER` : "ALLES OK");
process.exit(fehler ? 1 : 0);
