import puppeteer from "puppeteer-core";
import { zuListen } from "./hilfen.mjs";

// 428: Listenauswahl, Liste angetippt – lang drücken auf die Anzahl rechts im Kopf bietet „💾 Als Quiz speichern“ (wie in den Quiz-Einstellungen),
// antippen wählt weiterhin den Bereich
const URL = "http://localhost:4199/vokabel-app/";
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--no-first-run"] });
const page = await browser.newPage();
await page.setViewport({ width: 360, height: 800 });
page.on("pageerror", e => console.log("PAGEERROR", e.message));
let fehler = 0;
const ok = (cond, msg) => { if (!cond) fehler++; console.log(cond ? "OK  " : "FAIL", msg); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const kontext = async sel => { await page.evaluate(s => { const el = document.querySelector(s); el.scrollIntoView({ block: "center" }); const r = el.getBoundingClientRect();
  el.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: r.x + 10, clientY: r.y + 10 })); }, sel); await sleep(400); };
const panel = () => page.evaluate(() => [...document.querySelectorAll("[data-info-panel] [data-info-aktion]")].map(b => `${b.dataset.infoAktion}${b.classList.contains("haupt") ? "#haupt" : ""}`));
const slots = () => page.evaluate(() => JSON.parse(localStorage.getItem("vokabel_slots") || "null"));

await page.goto(URL);
await page.evaluate(() => {
  localStorage.clear();
  localStorage.setItem("vokabel_stufen_v1", "1");
  const sp = Object.fromEntries(["E1","E2","E3","D1","D2","i1","i2"].map(t => [t, { name: {E1:"Englisch",D1:"Deutsch"}[t] || "", aktiv: ["E1","D1"].includes(t) }]));
  const vok = n => Array.from({ length: n }, (_, i) => ({ id: i + 1, E1: { wert: `word${i + 1}`, falsch: [] }, D1: { wert: `Wort${i + 1}`, falsch: [] } }));
  localStorage.setItem("vokabel_liste_l_a", JSON.stringify({ id:"l_a", name:"Unit 1", sprache:"en", spalten: sp, naechste_id: 41, vokabeln: vok(40) }));
  localStorage.setItem("vokabel_liste_l_b", JSON.stringify({ id:"l_b", name:"Unit 2", sprache:"en", spalten: sp, naechste_id: 11, vokabeln: vok(10) }));
  localStorage.setItem("vokabel_listen_index", JSON.stringify([{ id:"l_a", name:"Unit 1", sprache:"en", platz:{z:0,s:0} }, { id:"l_b", name:"Unit 2", sprache:"en", platz:{z:0,s:1} }]));
});
await page.reload(); await sleep(900);
await page.evaluate(() => { const u = document.querySelector('[data-auswahl-umschalter="listen"]'), n = document.querySelector("[data-slot-kopf-name]"); if (u && n && /Liste oder Quiz wählen/.test(n.textContent)) { u.click(); u.click(); } }); await sleep(300);
await zuListen(page);

await page.evaluate(() => document.querySelector('[data-liste-id="l_a"]').click()); await sleep(500);
ok(/Unit 1/.test(await page.evaluate(() => document.querySelector("[data-slot-kopf-name]")?.textContent || "")) && !!(await page.$("[data-kopf-anzahl]")), "Liste angetippt: Kopf mit Anzahl");
await kontext("[data-kopf-anzahl]");
const m = await panel();
ok(m.includes("💾 Als Quiz speichern"), `lang drücken auf die Anzahl: „💾 Als Quiz speichern“ (${m.join(" | ")})`);
ok(!(await page.$("[data-quiz-liste-aufgeklappt], [data-vok-auswahl]")) && !/🎯/.test(await page.evaluate(() => document.querySelector("[data-slot-kopf-name]")?.textContent || "")), "lang drücken wählt keinen Bereich mehr");
await page.evaluate(() => document.querySelector('[data-info-aktion="💾 Als Quiz speichern"]').click()); await sleep(700);
const name = await page.evaluate(() => document.querySelector(".modal input")?.value);
ok(!!(await page.$("[data-erstellen-ok]")) && /Unit 1/.test(name || ""), `Fenster „Als Quiz speichern“ (${name})`);
await page.evaluate(() => document.querySelector("[data-erstellen-ok]").click()); await sleep(900);
const q = (await slots())?.gespeichert || [];
ok(q.length === 1 && JSON.stringify(q[0].konfiguration?.listenIds) === '["l_a"]', `Quiz aus Unit 1 gespeichert (${q.map(x => x.name).join(",")})`);

// antippen der Anzahl (Liste angetippt): Bereich wählen
await page.evaluate(() => { const k = document.querySelector("[data-slot-kopf]"); if (k && k.dataset.slotKopf !== "offen") document.querySelector("[data-slot-kopf-name]").click(); }); await sleep(500);
await page.evaluate(() => { const u = document.querySelector("[data-auswahl-umschalter]"); if (u && u.dataset.auswahlUmschalter === "quiz") u.click(); }); await sleep(400);
await page.evaluate(() => document.querySelector('[data-liste-id="l_b"]').click()); await sleep(500);
await page.evaluate(() => document.querySelector("[data-kopf-anzahl]").click()); await sleep(700);
ok(/🎯/.test(await page.evaluate(() => document.querySelector("[data-slot-kopf-name]")?.textContent || "")), `antippen: Bereich wählen (${await page.evaluate(() => document.querySelector("[data-slot-kopf-name]")?.textContent)})`);

console.log(fehler ? `${fehler} FEHLER` : "ALLES OK");
await browser.close();
