import puppeteer from "puppeteer-core";
import { statArt, statArtWaehle } from "./hilfen.mjs";

// Statistik „Akzente“ ohne Wörter mit Akzent: bleibt in der Statistik, Hinweis statt Kreis, Mitte „Akzente ⇄“ schaltet weiter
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
const kachel = () => page.evaluate(() => { const k = document.querySelector('[data-statistik-art="akzente"]'); return { zu: k?.hasAttribute("data-gesperrt"), text: k?.textContent.trim() }; });

await page.goto(URL);
await page.evaluate(() => {
  localStorage.clear();
  const sp = Object.fromEntries(["E1","E2","E3","D1","D2","i1","i2"].map(t => [t, { name: {E1:"Englisch",D1:"Deutsch"}[t] || "", aktiv: ["E1","D1"].includes(t) }]));
  const l = { id:"l_en", name:"English", sprache:"en", spalten: sp, naechste_id:3, vokabeln: [
    { id:1, E1:{wert:"house",falsch:[]}, D1:{wert:"Haus",falsch:[]} },
    { id:2, E1:{wert:"tree",falsch:[]},  D1:{wert:"Baum",falsch:[]} } ] };
  localStorage.setItem("vokabel_liste_l_en", JSON.stringify(l));
  localStorage.setItem("vokabel_listen_index", JSON.stringify([{ id:"l_en", name:l.name, sprache:"en" }]));
});
await page.reload(); await sleep(500); await page.evaluate(() => { const u = document.querySelector('[data-auswahl-umschalter="listen"]'), n = document.querySelector("[data-slot-kopf-name]"); if (u && n && /Liste oder Quiz wählen/.test(n.textContent)) { u.click(); u.click(); } }); await sleep(300);   // 289: Start mit Listen-Auswahl → Quiz
await page.evaluate(() => [...document.querySelectorAll(".tab")].find(t => t.textContent === "Statistik").click()); await sleep(400);

// Standard: Akzente für Englisch aus → die Kachel „Akzente“ ist gesperrt
ok((await kachel()).zu, `Englisch ohne Akzente (Standard): Kachel gesperrt (${JSON.stringify(await kachel())})`);
// Akzente für Englisch einschalten: ohne ein Wort mit Akzent bleibt die Kachel gesperrt
await page.evaluate(() => { const e = JSON.parse(localStorage.getItem("vokabel_einstellungen") || "{}"); localStorage.setItem("vokabel_einstellungen", JSON.stringify({ wiederholTage:[3650,3650,3650,3650], gelerntSchwelle: 3, ...e, akzenteSprachen: { en: true } })); });
await page.reload(); await sleep(500); await page.evaluate(() => { const u = document.querySelector('[data-auswahl-umschalter="listen"]'), n = document.querySelector("[data-slot-kopf-name]"); if (u && n && /Liste oder Quiz wählen/.test(n.textContent)) { u.click(); u.click(); } }); await sleep(300);   // 289: Start mit Listen-Auswahl → Quiz
await page.evaluate(() => [...document.querySelectorAll(".tab")].find(t => t.textContent === "Statistik").click()); await sleep(400);

ok(await statArt(page) === "Übersetzung", "Start: Übersetzung");
ok((await kachel()).zu, "Akzente an, aber kein Wort mit Akzent: Kachel bleibt gesperrt");
await statArtWaehle(page, "akzente");
ok(await statArt(page) === "Übersetzung" && !!(await page.$("[data-st-balken]")), "gesperrte Kachel antippen ändert nichts");
await statArtWaehle(page, "diktat");
ok(await statArt(page) === "Diktat", "Diktat ist wählbar");

await browser.close();
console.log(fehler ? `\n${fehler} FEHLER` : "\nALLES OK");
process.exit(fehler ? 1 : 0);
