import puppeteer from "puppeteer-core";
import { menueShim } from "./hilfen.mjs";

// 652: Nach „Daten aus echter App kopieren“ (die echte App kennt „Tagesplan als Reise“ nicht) muss die Startrampe erreichbar bleiben, auch aus einem
// Zustand mit klassischer Oberfläche oder abgeschalteter Reise (Knopf „Zur Rakete“). Nur Testversion; in der normalen App nur: Reise bleibt Vorgabe aus.
// URL=http://localhost:4388/vokabel-app-test/ node --import ./e2e/stumm.mjs e2e/startrampe652.mjs
const URL = process.env.URL || "http://localhost:4199/vokabel-app/", SHOT = process.env.SHOT;
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--no-first-run"] }), page = await browser.newPage();
await page.setViewport({ width: 390, height: 780, hasTouch: true, isMobile: true }); await page.evaluateOnNewDocument(menueShim); page.on("dialog", d => d.accept()); const seite = []; page.on("pageerror", e => { seite.push(e.message); console.log("PAGEERROR", e.message); });
let fehler = 0; const ok = (c, m) => { if (!c) fehler++; console.log(c ? "OK  " : "FAIL", m); }, sleep = ms => new Promise(r => setTimeout(r, ms)), warteAuf = async (f, ms = 8000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { try { const v = await f(); if (v) return v; } catch { /* Seite lädt gerade */ } await sleep(80); } return null; }, klick = s => page.evaluate(s => { const e = document.querySelector(s); e?.click(); return !!e; }, s), foto = n => SHOT && page.screenshot({ path: `${SHOT}/${n}.png` });
await page.goto(URL); await sleep(700); const TEST = !!(await page.$("[data-testleiste]"));
// Daten wie in der echten App, geschrieben an der Testversion vorbei (direkt unter „vokabel_…“): Lernmodus an, von der Reise weiß sie nichts
const echte = einst => page.evaluate((einst, TEST) => {
  const f = document.createElement("iframe"); document.body.appendChild(f); const roh = f.contentWindow.Storage?.prototype.setItem || Storage.prototype.setItem, set = (k, v) => roh.call(localStorage, k, JSON.stringify(v));
  const sp = Object.fromEntries(["E1","E2","E3","D1","D2","i1","i2"].map(t => [t, { name: { E1: "Englisch", D1: "Deutsch" }[t] || "", aktiv: ["E1", "D1"].includes(t) }])), n = 30, keys = Array.from({ length: n }, (_, i) => `l_en__${i + 1}`);
  set("vokabel_einstellungen", einst); set("vokabel_liste_l_en", { id: "l_en", name: "Unit 1", sprache: "en", spalten: sp, naechste_id: 99, vokabeln: keys.map((_, i) => ({ id: i + 1, E1: { wert: "word" + i, falsch: [] }, D1: { wert: "Wort" + i, falsch: [] } })) }); set("vokabel_listen_index", [{ id: "l_en", name: "Unit 1", sprache: "en" }]);
  set("vokabel_slots", { verlauf: [], ordner: [{ id: "o1", name: "Englisch", schule: { seit: 1 }, plan: { menge: 10 } }], gespeichert: [{ id: "a1", name: "Unit 1", timestamp: 1, konfiguration: { listenIds: ["l_en"], vokabelAuswahl: keys, bereichTyp: "bereich", quizBereichTyp: "bereich", quizAusgewaehlt: ["D1", "E1"], quizFrageTyp: "D1", quizAntwortTypenGeordnet: ["E1"], quizSpalteModus: { E1: "karte" } }, ordner: "o1", platz: { z: 0, s: 0 }, schule: { art: "aufgabe", datum: "2026-12-20" } }] }); f.remove();
}, einst, TEST);
const schule = async () => { await page.evaluate(() => { const e = [...document.querySelectorAll("[data-bereich],[data-auswahl-stufe]")].find(x => [x.dataset.bereich, x.dataset.auswahlStufe].includes("schule")); e?.click(); }); await sleep(600); await klick('[data-schul-ordner="o1"]'); await sleep(900); };
const lage = () => page.evaluate(() => document.querySelector("[data-rampe]") ? "Startrampe" : document.querySelector(".plan-karte") ? "Karte" : "anders");
const ECHT = { sprache: "alle", gelerntSchwelle: 3, oberflaeche: "nebula", lernRegeln: { an: true, arten: null, pruefform: "karte" } };
await page.evaluate(() => localStorage.clear()); await echte(ECHT); 
if (!TEST) { await page.reload(); await sleep(900); await schule(); ok((await lage()) === "Startrampe", "691 normale App: die Reise ist von Anfang an an"); }
else {
  await klick("[data-testleiste]"); await sleep(200); await klick("[data-testdaten=\"kopieren\"]"); await sleep(1800); ok(await page.evaluate(() => (JSON.parse(localStorage.getItem("vokabel_slots"))?.ordner || []).length === 1), "Daten der echten App kopiert"); await schule(); await foto("652_kopiert"); ok((await lage()) === "Startrampe", `nach dem Kopieren: ${await lage()}`);
  // eigene Reise-Einstellungen überstehen das Kopieren
  await page.evaluate(() => { const e = JSON.parse(localStorage.getItem("vokabel_einstellungen")); localStorage.setItem("vokabel_einstellungen", JSON.stringify({ ...e, lernRegeln: { ...e.lernRegeln, reise: true, reiseSpiele: 10, reiseBahn: "leicht" } })); }); await page.reload(); await sleep(900); await echte({ ...ECHT, oberflaeche: "klassisch" }); await klick("[data-testleiste]"); await sleep(200); await klick("[data-testdaten=\"kopieren\"]"); await sleep(1800);
  ok(await page.evaluate(() => { const e = JSON.parse(localStorage.getItem("vokabel_einstellungen")); return e.oberflaeche === "nebula" && e.lernRegeln.reiseSpiele === 10 && e.lernRegeln.reiseBahn === "leicht"; }), "Oberfläche und Reise-Einstellungen bleiben beim Kopieren erhalten");
  // aus jedem Zustand: TEST-Schild › Zur Rakete
  for (const [was, a] of [["klassische Oberfläche", { oberflaeche: "klassisch" }], ["Reise aus", { lernRegeln: { an: true, reise: false } }], ["Startbildschirm Karte", { lernRegeln: { an: true, reise: true, reiseRampe: false } }]]) { await page.evaluate(a => { const e = JSON.parse(localStorage.getItem("vokabel_einstellungen")); localStorage.setItem("vokabel_einstellungen", JSON.stringify({ ...e, ...a })); }, { oberflaeche: "nebula", ...a }); await page.reload(); await sleep(900); await klick("[data-testleiste]"); await sleep(200); if (a.oberflaeche) await foto("652_schild"); await klick("[data-zur-rakete]"); ok(!!(await warteAuf(async () => (await lage()) === "Startrampe")), `${was}: „Zur Rakete“ führt zur Startrampe`); }
  await klick("[data-rampe-buch]"); await sleep(500); await foto("652_aufgaben"); ok((await lage()) === "anders" && await klick("[data-schul-rampe]"), "Aufgabenliste geöffnet, ‹ ist da"); await sleep(500); ok((await lage()) === "Startrampe", "‹ führt zurück zur Startrampe");
}
ok(!seite.length, `keine Seitenfehler ${seite.join(" | ")}`); console.log(fehler ? `\n${fehler} FEHLER` : "\nalles OK"); await browser.close(); process.exit(fehler ? 1 : 0);
