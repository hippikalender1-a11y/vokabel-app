import puppeteer from "puppeteer-core";
import { menueShim } from "./hilfen.mjs";

// 461: Statistik – der Umschalter Quiz · Listen · Heute in der Info-Zeile zeigt bei geschlossener Auswahl, woher das
// Gezeigte stammt, und öffnet beim Antippen die Auswahl dort; die Info zählt wie die Statistik (Balken-Filter)
const URL = "http://localhost:4199/vokabel-app/";
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--no-first-run"] });
const page = await browser.newPage();
await page.evaluateOnNewDocument(menueShim);
await page.setViewport({ width: 390, height: 844 });
page.on("pageerror", e => console.log("PAGEERROR", e.message));
let fehler = 0;
const ok = (cond, msg) => { if (!cond) fehler++; console.log(cond ? "OK  " : "FAIL", msg); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const tab = async n => { await page.evaluate(n => [...document.querySelectorAll(".tab")].find(t => t.textContent.includes(n))?.click(), n); await sleep(500); };
const klick = async sel => { await page.evaluate(s => document.querySelector(s)?.click(), sel); await sleep(450); };

await page.goto(URL);
await page.evaluate(() => {
  localStorage.clear();
  const sp = Object.fromEntries(["E1","E2","E3","D1","D2","i1","i2"].map(t => [t, { name: "", aktiv: ["E1","D1"].includes(t) }]));
  const jetzt = Date.now(), h = s => new Date(jetzt - s * 1000).toISOString();
  const liste = (id, name, n, extra) => { localStorage.setItem(`vokabel_liste_${id}`, JSON.stringify({ id, name, sprache: "en", spalten: sp, naechste_id: n + 1,
    vokabeln: Array.from({ length: n }, (_, i) => ({ id: i + 1, E1: { wert: `${name}${i}`, falsch: [] }, D1: { wert: `${name.toUpperCase()}${i}`, falsch: [] }, ...(extra(i) || {}) })) }));
    return { id, name, sprache: "en" }; };
  const a = liste("l_alpha", "Alpha", 10, i => i < 3 ? { fortschritt: { score: 1, letzteAbfrage: h(60) } } : null);
  const b = liste("l_beta", "Beta", 8, () => null);
  localStorage.setItem("vokabel_listen_index", JSON.stringify([{ ...a, platz: { z: 0, s: 0 } }, { ...b, platz: { z: 1, s: 0 } }]));
  localStorage.setItem("vokabel_slots", JSON.stringify({ verlauf: [], ordner: [], gespeichert: [] }));
  localStorage.setItem("vokabel_einstellungen", JSON.stringify({ gelerntSchwelle: 3, sprache: "alle" }));
});
await page.reload(); await sleep(900);

// Alpha (ganze Liste) über „Listen“ laden
await tab("Quiz");
await page.evaluate(() => { if (document.querySelector("[data-slot-kopf]")?.dataset.slotKopf !== "offen") document.querySelector("[data-slot-kopf-name]")?.click(); }); await sleep(400);
for (let i = 0; i < 3 && await page.evaluate(() => document.querySelector("[data-auswahl-umschalter]")?.dataset.auswahlUmschalter) !== "listen"; i++) { await klick("[data-auswahl-umschalter]"); }
await klick('[data-liste-id="l_alpha"]'); await sleep(800);
await page.evaluate(() => { if (document.querySelector("[data-slot-kopf]")?.dataset.slotKopf === "offen") document.querySelector("[data-slot-kopf-name]").click(); }); await sleep(400);

await tab("Statistik");
await page.evaluate(() => { const i = document.querySelector("[data-slot-info]"); if (i?.dataset.slotInfoZu !== undefined) i.click(); }); await sleep(300);
const stand = () => page.evaluate(() => { const i = document.querySelector("[data-slot-info]");
  return { offen: document.querySelector("[data-slot-kopf]")?.dataset.slotKopf === "offen", stufe: document.querySelector("[data-auswahl-umschalter]")?.dataset.auswahlUmschalter,
    statistik: !!document.querySelector("[data-st-lernstand]"), n: i?.querySelector("[data-vorschau-zahlen]")?.dataset.vorschauZahlen,
    text: i?.querySelector("[data-vorschau-zahlen] b")?.textContent, listen: i?.querySelector("[data-vorschau-listen]")?.textContent,
    gruppen: i?.querySelector("[data-vorschau-gruppen]")?.textContent.replace(/\s+/g, " ").trim(), kopfN: document.querySelector("[data-st-anzahl]")?.textContent,
    kacheln: document.querySelectorAll("[data-liste-id]").length }; });

let s = await stand();
ok(!s.offen && s.statistik && s.kopfN === "10", `zu: Statistik sichtbar, 10 Vokabeln (${s.kopfN})`);
// Balken-Filter: die eingeblendete Anzahl folgt
await klick('[data-st-balken="nie"]');
ok((await stand()).kopfN === "3", "Neu aus: 3 eingeblendet");
await klick('[data-st-balken="arbeit"]');
ok((await stand()).kopfN === "0", "auch Gewusst aus: 0 eingeblendet");
await klick('[data-st-kachel="gesamt"]');
ok((await stand()).kopfN === "10", "alles eingeblendet: wieder 10");
// Kopf antippen öffnet die Auswahl bei den Listen (Alpha kam von dort), die Wörter wechseln direkt
await klick("[data-slot-kopf-name]"); s = await stand();
ok(s.offen && s.stufe === "listen" && s.kacheln === 2 && !s.statistik, `Kopf antippen: Auswahl offen bei den Listen, Statistik verdeckt (${s.stufe}, ${s.kacheln} Kacheln)`);
await klick('[data-auswahl-stufe="quiz"]'); s = await stand();
ok(s.offen && s.stufe === "quiz", `„Quiz“ antippen: Auswahl bleibt offen bei Quiz (${s.stufe})`);
await klick('[data-auswahl-stufe="heute"]'); s = await stand();
ok(s.offen && s.stufe === "heute", `„Sammlungen“ antippen (${s.stufe})`);
await klick("[data-slot-kopf-name]"); s = await stand();
ok(!s.offen && s.statistik, "wieder zu: Statistik");

await browser.close();
console.log(fehler ? `\n${fehler} FEHLER` : "\nALLES OK");
process.exit(fehler ? 1 : 0);
