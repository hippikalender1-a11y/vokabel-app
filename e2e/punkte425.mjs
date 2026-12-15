import puppeteer from "puppeteer-core";
import { zuListen } from "./hilfen.mjs";

// 425: Panel einer Liste in der Listenauswahl – „＋ Quiz erstellen“ (ein Quiz aus dieser Liste, wie „Neues Quiz aus Listen › Ein Quiz“)
// breit über „▦ In mehrere Quiz aufteilen“; führt zu Name und Ordner, Speichern legt das Quiz an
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

await kontext('[data-liste-id="l_a"]');
const m = await panel();
const iQ = m.indexOf("＋ Quiz erstellen#haupt"), iA = m.indexOf("▦ In mehrere Quiz aufteilen#haupt"), iL = m.indexOf("📂 Liste bearbeiten#haupt");
ok(iQ >= 0 && iA === iQ + 1 && iL === iA + 1 && iL === m.length - 1, `„＋ Quiz erstellen“ breit über „▦ In mehrere Quiz aufteilen“ (${m.join(" | ")})`);
const masse = await page.evaluate(() => { const q = document.querySelector('[data-info-aktion="＋ Quiz erstellen"]'), a = document.querySelector('[data-info-aktion="▦ In mehrere Quiz aufteilen"]');
  return [getComputedStyle(q).backgroundColor === getComputedStyle(a).backgroundColor, Math.round(q.getBoundingClientRect().width) === Math.round(a.getBoundingClientRect().width), q.scrollWidth <= q.clientWidth]; });
ok(masse.every(Boolean), `gleich gefüllt, gleich breit, Text passt (${masse})`);
ok(!m.some(x => /Ablage/.test(x) && /Quiz erstellen/.test(x)), "nicht in der Ablage");
await page.screenshot({ path: "C:/Users/hippi/AppData/Local/Temp/claude/101b0bca4f3d8814/57afe393-a83e-4b79-8b28-63f5555a1167/scratchpad/p425.png" });

await page.evaluate(() => document.querySelector('[data-info-aktion="＋ Quiz erstellen"]').click()); await sleep(700);
ok(await page.evaluate(() => document.querySelector("[data-neu-listen]")?.textContent) === "Unit 1", "514: „Quiz erstellen“ für Unit 1 – Ein Quiz / aufteilen");
await page.click('[data-neue-session-art="eine"]'); await sleep(700);
await page.click('[data-erstellen-weiter="eins"]'); await sleep(500);
const name = await page.evaluate(() => document.querySelector(".modal input")?.value);
ok(!!(await page.$("[data-erstellen-ok]")) && /Unit 1/.test(name || ""), `Fenster „Als Quiz speichern“ mit Namen (${name})`);
await page.evaluate(() => document.querySelector("[data-erstellen-ok]").click()); await sleep(900);
const d = await slots();
const q = d?.gespeichert || [];
ok(q.length === 1 && JSON.stringify(q[0].konfiguration?.listenIds) === '["l_a"]', `ein Quiz aus Unit 1 gespeichert (${q.map(x => `${x.name}:${x.konfiguration?.listenIds}`).join(",")})`);

// in der Statistik gibt es den Punkt nicht
console.log(fehler ? `${fehler} FEHLER` : "ALLES OK");
await browser.close();
