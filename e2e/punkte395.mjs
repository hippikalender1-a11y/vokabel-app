import puppeteer from "puppeteer-core";
import { zuListen, menueShim, kurzHalten } from "./hilfen.mjs";

// 395: Kontextmenü als Panel von unten – ‹ zurück / 🎨 / ✕ am Rand, Knöpfe im festen Raster (2 gleich breite Spalten),
// Gleichartiges in einer Zeile (In Ordner · Aus dem Ordner, Umbenennen · Duplizieren), Löschen zuletzt mit im Raster (396)
const URL = "http://localhost:4199/vokabel-app/";
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--no-first-run"] });
const page = await browser.newPage();
await page.evaluateOnNewDocument(menueShim);
await page.setViewport({ width: 390, height: 844 });
page.on("pageerror", e => console.log("PAGEERROR", e.message));
let fehler = 0;
const ok = (cond, msg) => { if (!cond) fehler++; console.log(cond ? "OK  " : "FAIL", msg); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const kontext = async sel => { await page.evaluate(sel => { const el = document.querySelector(sel); el.scrollIntoView({ block: "center" }); const r = el.getBoundingClientRect();
  el.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: r.x + 10, clientY: r.y + 10 })); }, sel); await sleep(500); };
// Knöpfe des Panels: Name → { oben, links, breite } (gerundet)
const lage = () => page.evaluate(() => Object.fromEntries([...document.querySelectorAll("[data-info-panel] [data-info-menue] button")].map(b => {
  const r = b.getBoundingClientRect(); return [b.dataset.infoAktion, { o: Math.round(r.top), l: Math.round(r.left), b: Math.round(r.width) }]; })));

await page.goto(URL);
await page.evaluate(() => {
  localStorage.clear(); localStorage.setItem("vokabel_stufen_v1", "1");
  const sp = Object.fromEntries(["E1","E2","E3","D1","D2","i1","i2"].map(t => [t, { name: {E1:"Englisch",D1:"Deutsch"}[t] || "", aktiv: ["E1","D1"].includes(t) }]));
  const liste = (id, name) => ({ id, name, sprache:"en", spalten: sp, naechste_id: 3, vokabeln: [1, 2].map(i => ({ id: i, E1: { wert: id + "w" + i, falsch: [] }, D1: { wert: "Wort" + i, falsch: [] } })) });
  const ids = [1, 2, 3, 4].map(i => "l_" + i);
  ids.forEach((id, i) => localStorage.setItem("vokabel_liste_" + id, JSON.stringify(liste(id, "Unit " + (i + 1)))));
  localStorage.setItem("vokabel_listen_index", JSON.stringify(ids.map((id, i) => ({ id, name: "Unit " + (i + 1), sprache: "en", ordner: "o1", platz: { z: i, s: 0 } }))));
  localStorage.setItem("vokabel_listen_ordner", JSON.stringify([{ id: "o1", name: "Eng 6", platz: { z: 0, s: 0 } }]));
});
await page.reload(); await sleep(900);
await zuListen(page);
await page.evaluate(() => [...document.querySelectorAll(".ordner-kachel")][0]?.click()); await sleep(500);

// ── eine Liste: Panel unten über die ganze Breite, ✕ und 🎨 oben am Rand ──
await kontext('[data-liste-id="l_2"]');
let p = await page.evaluate(() => { const el = document.querySelector("[data-info-panel]"), r = el?.getBoundingClientRect();
  return el && { unten: Math.round(window.innerHeight - r.bottom), breite: Math.round(r.width), zu: !!el.querySelector("[data-panel-kopf] [data-info-schliessen]"), farbe: !!el.querySelector("[data-panel-kopf] [data-info-farbe]") }; });
ok(p && p.unten === 0 && p.breite === 390 && p.zu && p.farbe, `Panel unten, ganze Breite, ✕ und 🎨 am Rand (${JSON.stringify(p)})`);
const l1 = await lage();
const lb = l1["📂 Liste bearbeiten"];
ok(lb?.b > 300 && !l1["📂 Liste öffnen"] && lb.o === Math.max(...Object.values(l1).map(v => v.o)) && l1["↔ Von–Bis"]?.o < lb.o,
  `397: „Liste bearbeiten“ ganz unten über die ganze Zeile, darüber Von–Bis · Ablage (${JSON.stringify(l1)})`);
// Ablage: Paare in einer Zeile, gleich breit, Löschen zuletzt im Raster, Knöpfe niedrig (396)
await page.evaluate(() => document.querySelector('[data-info-aktion="🗂 Ablage ›"]').click()); await sleep(400);
const l2 = await lage();
const titel = await page.evaluate(() => document.querySelector("[data-panel-titel]")?.textContent);
ok(await page.$('[data-panel-kopf] [data-info-zurueck]') && /Ablage/.test(titel || ""), `Gruppe: „‹ zurück“ am Rand, Titel „Ablage“ (${titel})`);
ok(l2["📁 In Ordner…"] && l2["↑ Aus dem Ordner"] && l2["📁 In Ordner…"].o === l2["↑ Aus dem Ordner"].o && l2["✎ Umbenennen"].o === l2["⧉ Duplizieren"].o,
  `In Ordner · Aus dem Ordner bzw. Umbenennen · Duplizieren je in einer Zeile (${JSON.stringify([l2["📁 In Ordner…"], l2["↑ Aus dem Ordner"]])})`);
const breiten = new Set(Object.entries(l2).filter(([k]) => k !== "‹ zurück").map(([, v]) => v.b));
ok(breiten.size === 1, `alle Knöpfe gleich breit (${[...breiten].join(",")})`);
const g = await page.evaluate(() => { const r = document.querySelector("[data-panel-raster]"), k = [...r.querySelectorAll("button")];
  return { extra: !!document.querySelector("[data-panel-gefahr]"), letzter: k[k.length - 1]?.dataset.infoAktion, rot: k[k.length - 1]?.classList.contains("gefahr"),
    hoehe: Math.round(k.find(b => b.dataset.infoAktion === "✎ Umbenennen").getBoundingClientRect().height), hoehen: k.map(b => b.dataset.infoAktion + ":" + Math.round(b.getBoundingClientRect().height)).join(" ") }; });
ok(!g.extra && g.letzter === "🗑 Löschen" && g.rot, `Löschen zuletzt mit im Raster, rot (${JSON.stringify(g)})`);
ok(g.hoehe <= 38, `einzeilige Knöpfe niedrig (${g.hoehen})`);
// Antippen im Panel neben die Knöpfe: bleibt offen; ✕ schließt
await page.evaluate(() => { const el = document.querySelector("[data-panel-kopf]"); const r = el.getBoundingClientRect();
  document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2).click(); }); await sleep(300);
ok(await page.$("[data-info-panel]"), "Antippen neben die Knöpfe lässt das Panel offen");
await page.click("[data-info-schliessen]"); await sleep(300);
ok(!(await page.$("[data-info-panel]")), "✕ schließt das Panel");

// ── Auswahl-Tafel: auch als Panel; ✕ beendet die Auswahl ──
await kurzHalten(page, '[data-liste-id="l_1"]'); await kurzHalten(page, '[data-liste-id="l_3"]');
p = await page.evaluate(() => ({ panel: !!document.querySelector("[data-info-panel][data-auswahl-tafel]"), wahl: document.querySelectorAll("[data-wahl-nr]").length }));
ok(p.panel && p.wahl === 2, `Auswahl-Tafel als Panel (${JSON.stringify(p)})`);
await page.click("[data-info-schliessen]"); await sleep(400);
p = await page.evaluate(() => ({ panel: !!document.querySelector("[data-info-panel]"), wahl: document.querySelectorAll("[data-wahl-nr]").length }));
ok(!p.panel && p.wahl === 0, `✕ beendet die Auswahl (${JSON.stringify(p)})`);

// ── Erklärung (Lang-Druck): im Panel – Text oben, nur 🎨 und ✕ am Rand, keine Knöpfe ──
await page.evaluate(() => { const b = document.querySelector("[data-alle-listen]") || document.querySelector("[data-ordner-zurueck]"); const el = document.querySelector('[data-bereich="statistik"]'); const r = el.getBoundingClientRect();
  el.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: r.x + 10, clientY: r.y + 10 })); }); await sleep(400);
p = await page.evaluate(() => ({ blase: !!document.querySelector("[data-info-panel] [data-info-blase]"), knoepfe: document.querySelectorAll("[data-info-menue] button").length }));
ok(p.blase && p.knoepfe === 0, `Erklärung im Panel, ohne Knöpfe (${JSON.stringify(p)})`);

await browser.close();
console.log(fehler ? `\n${fehler} FEHLER` : "\nALLES OK");
process.exit(fehler ? 1 : 0);
