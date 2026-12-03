import puppeteer from "puppeteer-core";
import { zuListen, listeWaehlen } from "./hilfen.mjs";

// 413: geänderte Vokabelauswahl – der Knopf „n V Auswahl“ im Kopf hat beim Lang-Druck „💾 Als Quiz speichern“
// (gespeichertes Quiz: „💾 Überspeichern“ / „💾 Als neues Quiz speichern“); bei „Alle“ kein Menü
const URL = "http://localhost:4199/vokabel-app/";
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--no-first-run"] });
const page = await browser.newPage();
await page.setViewport({ width: 390, height: 844 });
page.on("pageerror", e => console.log("PAGEERROR", e.message));
let fehler = 0;
const ok = (cond, msg) => { if (!cond) fehler++; console.log(cond ? "OK  " : "FAIL", msg); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const kontext = async sel => { await page.evaluate(s => { const el = document.querySelector(s); const r = el.getBoundingClientRect();
  el.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: r.x + 10, clientY: r.y + 10 })); }, sel); await sleep(400); };
const panel = () => page.evaluate(() => [...document.querySelectorAll("[data-info-panel] [data-info-aktion]")].map(b => b.dataset.infoAktion));
const panelZu = async () => { await page.evaluate(() => document.querySelector("[data-info-schliessen]")?.click()); await sleep(300); };
const anzahl = () => page.evaluate(() => { const b = document.querySelector("[data-kopf-anzahl]"); return b ? `${b.dataset.kopfAnzahl}|${b.dataset.kopfBereich}` : null; });
const bereich = async n => {   // die ersten n Vokabeln wählen
  await page.evaluate(() => document.querySelector("[data-kopf-anzahl]").click()); await sleep(900);
  await page.evaluate(n => [...document.querySelectorAll(".vok-zeile")].slice(0, n).forEach(e => e.click()), n); await sleep(400);
  await page.evaluate(() => document.querySelector("[data-vok-bestaetigen]").click()); await sleep(1000);
};

await page.goto(URL);
await page.evaluate(() => {
  localStorage.clear();
  localStorage.setItem("vokabel_stufen_v1", "1");
  const sp = Object.fromEntries(["E1","E2","E3","D1","D2","i1","i2"].map(t => [t, { name: {E1:"Englisch",D1:"Deutsch"}[t] || "", aktiv: ["E1","D1"].includes(t) }]));
  const liste = { id: "l_a", name: "Unit 1", sprache:"en", spalten: sp, naechste_id: 7, vokabeln: [1, 2, 3, 4, 5, 6].map(i => ({ id: i, E1: { wert: "w" + i, falsch: [] }, D1: { wert: "W" + i, falsch: [] } })) };
  localStorage.setItem("vokabel_liste_l_a", JSON.stringify(liste));
  localStorage.setItem("vokabel_listen_index", JSON.stringify([{ id:"l_a", name:"Unit 1", sprache:"en", platz:{z:0,s:0} }]));
  localStorage.setItem("vokabel_slots", JSON.stringify({ verlauf: [], ordner: [], gespeichert: [] }));
});
await page.reload(); await sleep(900);
await page.evaluate(() => { const u = document.querySelector('[data-auswahl-umschalter="listen"]'), n = document.querySelector("[data-slot-kopf-name]"); if (u && n && /Liste oder Quiz wählen/.test(n.textContent)) { u.click(); u.click(); } }); await sleep(300);
await zuListen(page);
await listeWaehlen(page, "Unit 1");
ok(await anzahl() === "6|Alle", `Liste geladen, „6 V Alle“ (${await anzahl()})`);
await kontext("[data-kopf-anzahl]");
ok(!(await panel()).length, "413: bei „Alle“ kein Speichern im Lang-Druck");
await panelZu();

// ── Liste mit geänderter Auswahl ──
await bereich(2);
ok(await anzahl() === "2|Auswahl", `Auswahl 2 Vokabeln (${await anzahl()})`);
await kontext("[data-kopf-anzahl]");
let m = await panel();
ok(m.join("|") === "💾 Als Quiz speichern", `413: Lang-Druck auf „2 V Auswahl“ – „💾 Als Quiz speichern“ (${m.join(" | ")})`);
await page.evaluate(() => document.querySelector('[data-info-aktion="💾 Als Quiz speichern"]').click()); await sleep(700);
const fenster = await page.evaluate(() => ({ da: !!document.querySelector("[data-erstellen-dialog]"), name: document.querySelector("[data-erstellen-name]")?.value }));
ok(fenster.da && fenster.name === "Unit 1 · Nr. 1–2", `413: Fenster „Als Quiz speichern“ wie aus dem Namen-Menü (${JSON.stringify(fenster)})`);
await page.evaluate(() => document.querySelector("[data-erstellen-ok]").click()); await sleep(700);
const gesp = await page.evaluate(() => JSON.parse(localStorage.getItem("vokabel_slots")).gespeichert.map(x => `${x.name}:${x.konfiguration?.vokabelAuswahl?.length}`));
ok(gesp.join() === "Unit 1 · Nr. 1–2:2", `413: Quiz angelegt (${gesp.join()})`);

// ── gespeichertes Quiz mit geänderter Auswahl ──
ok(await anzahl() === "2|Alle", `gespeichertes Quiz geladen: „2 V Alle“ (${await anzahl()})`);
await bereich(1);
ok(await anzahl() === "1|Auswahl", `Auswahl geändert (${await anzahl()})`);
await kontext("[data-kopf-anzahl]");
m = await panel();
ok(m.some(x => /^💾 Überspeichern/.test(x)) && m.includes("💾 Als neues Quiz speichern") && !m.includes("↺ Verwerfen"), `413: gespeichertes Quiz – Überspeichern / Als neues Quiz speichern (${m.join(" | ")})`);
await panelZu();

console.log(fehler ? `${fehler} FEHLER` : "ALLES OK");
await browser.close();
