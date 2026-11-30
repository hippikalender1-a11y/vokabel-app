import puppeteer from "puppeteer-core";
import { slotLaden, listeWaehlen, bereichOeffnen, bereichBestaetigen } from "./hilfen.mjs";
import { quizEinstellungen, neueEineSession, listenZu, bereichZu } from "./hilfen.mjs";

const URL = "http://localhost:4199/vokabel-app/";
const browser = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe",
  headless: true, args: ["--no-first-run"],
});
const page = await browser.newPage();
await page.setViewport({ width: 820, height: 1200 });
page.on("pageerror", e => console.log("PAGEERROR", e.message));
let fehler = 0;
const ok = (cond, msg) => { if (!cond) fehler++; console.log(cond ? "OK  " : "FAIL", msg); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const clickText = async (sel, text, exact = false) => {
  const done = await page.evaluate((sel, text, exact) => {
    const el = [...document.querySelectorAll(sel)].find(e => exact ? e.textContent.trim() === text : e.textContent.trim().includes(text));
    if (el) el.click();
    return !!el;
  }, sel, text, exact);
  // Ende eines Durchlaufs: „Weiter →“ führt zur Quiz-Auswertung mit den Knöpfen
  if (!done && await page.$("[data-zur-auswertung]")) { await page.evaluate(() => document.querySelector("[data-zur-auswertung]").click()); await new Promise(r => setTimeout(r, 300)); return clickText(sel, text, exact); }
  if (!done && await bereichZu(page)) return clickText(sel, text, exact);   // offener Bereich blendet den Rest aus
  if (!done) throw new Error(`nicht gefunden: ${sel} "${text}"`);
  await sleep(300);
};
const zustand = () => page.evaluate(() => {
  const t = document.body.innerText;
  return {
    start: document.querySelector("[data-start-knopf]")?.dataset.startAnzahl || "(kein Start)",
    kopfChip: [...document.querySelectorAll(".toggle-opt.aktiv")].map(b => b.textContent.trim())[0],
    reihenfolge: document.querySelector("[data-reihenfolge]")?.textContent.trim(),
    gewaehlt: [...document.querySelectorAll(".quiz-setup-check .checkbox.checked")].length,
  };
});

await page.goto(URL);
await page.evaluate(() => {
  localStorage.clear();
  const sp = Object.fromEntries(["E1","E2","E3","D1","D2","i1","i2"].map(t => [t, { name: {E1:"Französisch",D1:"Deutsch"}[t] || "", aktiv: ["E1","D1"].includes(t) }]));
  const l = { id:"l_fr", name:"Verbes", sprache:"fr", spalten: sp, naechste_id:4, vokabeln: [
    { id:1, E1:{wert:"aller",falsch:[]}, D1:{wert:"gehen",falsch:[]} },
    { id:2, E1:{wert:"venir",falsch:[]}, D1:{wert:"kommen",falsch:[]} },
    { id:3, E1:{wert:"voir",falsch:[]},  D1:{wert:"sehen",falsch:[]} } ] };
  localStorage.setItem("vokabel_liste_l_fr", JSON.stringify(l));
  localStorage.setItem("vokabel_listen_index", JSON.stringify([{ id:"l_fr", name:l.name, sprache:"fr" }]));
});
await page.reload(); await sleep(500); await page.evaluate(() => { const u = document.querySelector('[data-auswahl-umschalter="listen"]'), n = document.querySelector("[data-slot-kopf-name]"); if (u && n && /Liste oder Quiz wählen/.test(n.textContent)) { u.click(); u.click(); } }); await sleep(300);   // 289: Start mit Listen-Auswahl → Quiz
await clickText(".tab", "Quiz"); await quizEinstellungen(page);
await listeWaehlen(page, "Verbes");
await listenZu(page);   // Listen-Auswahl zu → Quiz-Optionen sichtbar
// Bereich: 2 Vokabeln, Reihenfolge Listenplatz (352: Standard Zufällig), speichern
await bereichOeffnen(page);   // 298: statt „Alle | Bereich“
await page.evaluate(() => [...document.querySelectorAll(".vok-nr")].slice(0, 2).forEach(z => z.parentElement.click()));
await sleep(300);
await bereichBestaetigen(page);   // Liste zu → Quiz-Optionen wieder sichtbar
await page.click("[data-reihenfolge]"); await sleep(300);
await clickText(".toggle-opt", "Listenplatz", true);
await bereichZu(page);   // Reihenfolge zu → Start wieder sichtbar
await page.evaluate(() => { const el = document.querySelector("[data-slot-kopf-name]"); const r = el.getBoundingClientRect(); el.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: r.x + 10, clientY: r.y + 10 })); }); await new Promise(r => setTimeout(r, 250)); await page.evaluate(() => document.querySelector('[data-info-aktion="💾 Als Quiz speichern"]').click()); await new Promise(r => setTimeout(r, 300));
await page.evaluate(() => [...document.querySelectorAll(".modal .btn-primary")].pop()?.click());
await sleep(400);
let z = await zustand();
console.log("     Preset aktiv:", JSON.stringify(z));
ok(z.start === "2" && z.reihenfolge === "Listenplatz", "Preset: 2 Vokabeln, Listenplatz");

// Neu
await page.evaluate(() => window.scrollTo(0, 0));
if (!(await page.evaluate(() => /📌 Gespeichert/i.test(document.body.innerText)))) { await page.click("[data-slot-kopf-name]"); await sleep(300); }   // 216: Kopf heißt wie die Liste
await neueEineSession(page);
await sleep(400);
z = await zustand();
console.log("     Nach Neu:", JSON.stringify(z));
// 298: „Neues Quiz aus Listen › Ein Quiz“ öffnet die Auswahl mit den Listen (das Geladene bleibt, bis eine Liste gewählt wird)
ok(await page.evaluate(() => document.querySelector("[data-auswahl-umschalter]")?.dataset.auswahlUmschalter === "listen" && !!document.querySelector('[data-liste-id="l_fr"]')), "298: Neu – die Auswahl zeigt die Listen");

await listeWaehlen(page, "Verbes");
await listenZu(page);   // Listen-Auswahl zu → Quiz-Optionen sichtbar
z = await zustand();
ok(z.start === "3", `Liste neu gewählt: alle 3 Vokabeln (${z.start})`);
ok(z.reihenfolge === "Zufällig", `Neu: Reihenfolge zurück auf den Standard Zufällig (${z.reihenfolge})`);

// Statistik: Preset laden, dann Neu
await clickText(".tab", "Statistik");
await sleep(300);
const offen = await page.evaluate(() => /📌 Gespeichert/i.test(document.body.innerText));
if (!offen) await page.evaluate(() => document.querySelector(".toggle-opt.aktiv")?.click());
await sleep(300);
await page.evaluate(() => (u => { u?.click(); u?.click(); })(document.querySelector('[data-auswahl-umschalter="listen"]'))); await sleep(300);   // 298: Liste geladen → Auswahl zeigt Listen; zu den Quiz
await page.evaluate(() => [...document.querySelectorAll(".slot-chip")].find(c => c.textContent.includes("Verbes"))?.click()); await slotLaden(page);   // 216: Preset heißt wie die Liste
await sleep(600)   // Auswahl klappt kurz verzögert zu;
let t = await page.evaluate(() => document.body.innerText);
ok(await page.evaluate(() => document.querySelector('[data-st-anzahl]')?.textContent) === "2", "Statistik: Preset zeigt 2 Vokabeln");   // 269: Gesamtübersicht
// nach dem Laden ist der Bereich zu → wieder öffnen
await page.evaluate(() => document.querySelector("[data-slot-kopf-name]")?.click());
await sleep(300);
await page.evaluate(() => (u => { u?.click(); u?.click(); })(document.querySelector('[data-auswahl-umschalter="listen"]'))); await sleep(300);   // 298: Liste geladen → Auswahl zeigt Listen; zu den Quiz
await page.evaluate(() => { const el = document.querySelector("[data-alle-sessions]"); const r = el.getBoundingClientRect(); el.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: r.x + 5, clientY: r.y + 5 })); }); await sleep(250);
await page.evaluate(() => [...document.querySelectorAll("[data-info-aktion]")].find(b => b.dataset.infoAktion.startsWith("▦ Alle Listen"))?.click()); await sleep(300);   // Statistik: „▦ Alle Listen“ (früher „Neu“-Chip)
await sleep(300);
t = await page.evaluate(() => document.body.innerText);
ok(await page.evaluate(() => document.querySelector('[data-st-anzahl]')?.textContent) === "3", "Statistik Neu: wieder alle 3 Vokabeln");   // 269: Gesamtübersicht

await browser.close();
console.log(fehler ? `\n${fehler} FEHLER` : "\nALLES OK");
process.exit(fehler ? 1 : 0);
