import puppeteer from "puppeteer-core";

// Einstellungen: Listen (mit Sicherung), Lernen (Schwelle + Akzente), Raster, App (Aktualisieren, Farbschema, Info);
// anfangs alle zu, immer nur einer offen; Info über App, „‹ Info“ zurück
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
const offen = () => page.evaluate(() => [...document.querySelectorAll('[data-einst-kopf][data-offen="ja"]')].map(b => b.dataset.einstKopf).join(","));
const kopf = async key => { await page.click(`[data-einst-kopf="${key}"]`); await sleep(300); };

await page.goto(URL);
await page.evaluate(() => localStorage.clear());
await page.reload(); await sleep(500); await page.evaluate(() => { const u = document.querySelector('[data-auswahl-umschalter="listen"]'), n = document.querySelector("[data-slot-kopf-name]"); if (u && n && /Liste oder Quiz wählen/.test(n.textContent)) { u.click(); u.click(); } }); await sleep(300);   // 289: Start mit Listen-Auswahl → Quiz
await page.evaluate(() => [...document.querySelectorAll(".tab")].find(t => t.textContent.includes("Einstellungen")).click()); await sleep(300);

const koepfe = await page.evaluate(() => [...document.querySelectorAll("[data-einst-kopf]")].map(b => b.dataset.einstKopf).join(","));
ok(koepfe === "sicherung,lernen,stimmen,farben,app", `Kopfzeilen: Sicherung, Lernen, Stimmen, Farben, App – Listen entfällt (225) (${koepfe})`);
ok(await offen() === "" && !(await page.$("[data-farbschema]")) && !(await page.$("[data-alles-sichern]")), "anfangs alle zugeklappt");

// 225: Sicherung: Knopfzeile Sicherung · Erinnerung, keine Listen mehr
await kopf("sicherung");
ok(await offen() === "sicherung" && !(await page.$("[data-alle-listen]")) && !(await page.$(".listen-raster")) && await page.$('[data-einst-unter="sicherung"]') && await page.$('[data-einst-unter="erinnerung"]'), "Sicherung: Knopfzeile Sicherung · Erinnerung, ohne Listen (225)");
// Lernen: Gelernt-Schwelle und Akzente
await kopf("lernen");
ok(await offen() === "lernen" && await page.$('[data-einst-unter="akzente"]') && !(await page.$('[data-einst-unter="sicherung"]')), "Lernen mit Knopf „Akzente“; Sicherung zu (nur einer offen)");
// Farben: eigener Bereich mit Tabs
await kopf("farben");
ok(await offen() === "farben" && await page.$("[data-farb-tabs]") && !(await page.$("[data-farbschema]")), "Farben: Knopfzeile, nichts offen");
// App: Aktualisieren, Info, Speicher (ohne Farbschemata)
await kopf("app");
ok(await offen() === "app" && !(await page.$("[data-farbschema]")) && await page.$("[data-info-oeffnen]") && await page.$('[data-einst-unter="version"]'), "App: Version, Info");
await kopf("app");
ok(await offen() === "", "erneut antippen: zugeklappt");

// Info: über App öffnen, „‹ Info“ führt zurück zu App
await kopf("app");
await page.click("[data-info-oeffnen]"); await sleep(300);
ok(await offen() === "info" && await page.evaluate(() => [...document.querySelectorAll(".typ-btn")].some(b => b.textContent.trim() === "Anleitung")), "Info: Übersicht / Konzept / Anleitung");
ok(await page.evaluate(() => /Vokabel-Trainer/.test(document.body.innerText)), "Info zeigt die Übersicht");
await kopf("info");
ok(await offen() === "app" && await page.$("[data-info-oeffnen]"), "„‹ Info“: zurück zu App");

// 174: beim Wechsel in den Einstellungen-Tab ist alles zugeklappt
await kopf("lernen");
await page.evaluate(() => [...document.querySelectorAll(".tab")].find(t => t.textContent.includes("Quiz")).click()); await sleep(300);
await page.evaluate(() => [...document.querySelectorAll(".tab")].find(t => t.textContent.includes("Einstellungen")).click()); await sleep(300);
ok(!(await offen()), `174: nach Tab-Wechsel alles zugeklappt (${await offen()})`);
ok(await page.evaluate(() => [...document.querySelectorAll("[data-bereich]")].map(t => t.textContent).join(",")) === "Statistik,Einstellungen,Schule,Quiz,Sammlungen,Listen", "582/583: Statistik, Einstellungen oben; Schule, Quiz, Sammlungen, Listen in der Leiste");

await browser.close();
console.log(fehler ? `\n${fehler} FEHLER` : "\nALLES OK");
process.exit(fehler ? 1 : 0);
