import puppeteer from "puppeteer-core";
import { slotLaden, menueShim, listenKopfMenue } from "./hilfen.mjs";
import { zuListen, bereichZu } from "./hilfen.mjs";

// Liste in mehrere Quiz aufteilen: Lang-Druck → „In mehrere Quiz aufteilen“ → Quiz-Tab mit gelbem Kasten
// (Name, Gruppengröße, Bereich, Rest, Vorschau) → „n Quiz anlegen“ → gespeicherte Konfigurationen „Name (21 - 40)“
const URL = "http://localhost:4199/vokabel-app/";
const browser = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe",
  headless: true, args: ["--no-first-run"],
});
const page = await browser.newPage();
await page.evaluateOnNewDocument(menueShim);
await page.setViewport({ width: 390, height: 900 });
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
const setzeFeld = async (sel, wert) => {
  await page.click(sel, { clickCount: 3 }); await page.keyboard.press("Backspace");
  await page.type(sel, String(wert)); await sleep(200);
};
const vorschau = () => page.evaluate(() => [...document.querySelectorAll("[data-aufteilen-vorschau] > span")].map(s => s.textContent.trim()));
const gespeichert = () => page.evaluate(() => JSON.parse(localStorage.getItem("vokabel_slots") || "{}").gespeichert || []);
const anlegenText = () => page.evaluate(() => document.querySelector("[data-erstellen-weiter]")?.textContent.trim());   // 514: „Weiter“ → Ort und Name
const fensterVorschau = () => page.evaluate(() => [...document.querySelectorAll("[data-erstellen-vorschau] > span")].map(s => s.textContent.trim()));

await page.goto(URL);
await page.evaluate(() => {
  localStorage.clear();
  const sp = Object.fromEntries(["E1","E2","E3","D1","D2","i1","i2"].map(t => [t, { name: {E1:"Französisch",D1:"Deutsch"}[t] || "", aktiv: ["E1","D1"].includes(t) }]));
  const voks = Array.from({ length: 87 }, (_, i) => ({ id: i + 1, E1: { wert: "mot" + (i + 1), falsch: [] }, D1: { wert: "Wort" + (i + 1), falsch: [] } }));
  localStorage.setItem("vokabel_liste_l_fr", JSON.stringify({ id: "l_fr", name: "Verbes", sprache: "fr", spalten: sp, naechste_id: 88, vokabeln: voks }));
  localStorage.setItem("vokabel_listen_index", JSON.stringify([{ id: "l_fr", name: "Verbes", sprache: "fr" }]));
});
await page.reload(); await sleep(500); await page.evaluate(() => { const u = document.querySelector('[data-auswahl-umschalter="listen"]'), n = document.querySelector("[data-slot-kopf-name]"); if (u && n && /Liste oder Quiz wählen/.test(n.textContent)) { u.click(); u.click(); } }); await sleep(300);   // 289: Start mit Listen-Auswahl → Quiz
await zuListen(page);
await listenKopfMenue(page, await page.evaluate(() => document.querySelector("[data-liste-id]").dataset.listeId));   // 323: Inhalt › im Kopf der geöffneten Liste
ok(await page.evaluate(() => !!__aktion('＋ Quiz erstellen') && !__aktion('▦ In mehrere Quiz aufteilen')), "Lang-Druck-Menü: „＋ Quiz erstellen“ (514: statt „In mehrere Quiz aufteilen“)");
await page.evaluate(() => __aktion('＋ Quiz erstellen').click()); await sleep(500);
await page.click('[data-neue-session-art="mehrere"]'); await sleep(600);   // 514: „＋ Quiz erstellen“ → aufteilen

ok(await page.evaluate(() => document.querySelector(".tab.aktiv")?.textContent.trim()) === "Listen" && await page.$("[data-aufteilen]"), "gelber Aufteilen-Kasten (582: im Bereich Listen, von dem er kommt)");
let v = await vorschau();
console.log("     Vorschau 20:", v.join(" | "));
ok(v.length === 5 && v[0] === "(1 - 20)" && v[4] === "(81 - 87)", "Standard 20: (1 - 20) … (81 - 87) – der Name kommt am Ende (514)");
ok(await anlegenText() === "▦ Weiter · 5 Quiz", `Knopf „Weiter · 5 Quiz“ statt Quiz starten (${await anlegenText()})`);
ok(!(await page.evaluate(() => [...document.querySelectorAll("button")].some(b => /Quiz starten/.test(b.textContent)))), "kein „Quiz starten“ während des Aufteilens");

// Rest anhängen
await page.click('[data-aufteilen-rest="anhaengen"]'); await sleep(200);
v = await vorschau();
ok(v.length === 4 && v[3] === "(61 - 87)", `Rest an letzte anhängen: ${v[3]}`);
await page.click('[data-aufteilen-rest="eigen"]'); await sleep(200);

// Größen 75/100 und eigene Zahl
for (const n of [75, 100]) ok(await page.$(`[data-aufteilen-groesse="${n}"]`), `Schnellwahl ${n} vorhanden`);
await setzeFeld("[data-aufteilen-eigene]", 30);
v = await vorschau();
ok(v.length === 3 && v[1] === "(31 - 60)", `eigene Größe 30: ${v.join(" | ")}`);

// Bereich 20–60, Größe 10, eigener Name
await page.click('[data-aufteilen-groesse="10"]'); await sleep(200);
await setzeFeld("[data-aufteilen-von]", 21);
await setzeFeld("[data-aufteilen-bis]", 60);
v = await vorschau();
ok(v.length === 4 && v[0] === "(21 - 30)" && v[3] === "(51 - 60)", "Bereich 21–60 in Zehnern");

// Einstellung wählen (Reihenfolge Zufällig), dann Weiter → Ort und Name (eigener Name + Nummern), Speichern
await page.click("[data-reihenfolge]"); await sleep(300);
await clickText(".toggle-opt", "Zufällig", true);
await page.evaluate(() => document.querySelector("[data-erstellen-weiter]").click()); await sleep(500);
ok(await page.evaluate(() => document.querySelector("[data-erstellen-name]")?.value) === "Verbes", "Fenster Ort und Name: Grundname „Verbes“ vorbelegt");
await setzeFeld("[data-erstellen-name]", "Verben Teil 2");
v = await fensterVorschau();
console.log("     Vorschau:", v.join(" | "));
ok(v.length === 4 && v[0] === "Verben Teil 2 (21 - 30)" && v[3] === "Verben Teil 2 (51 - 60)", "eigener Name + Nummern");
await page.evaluate(() => document.querySelector("[data-erstellen-ok]").click()); await sleep(500);
let g = await gespeichert();
console.log("     angelegt:", g.map(x => `${x.name}@${x.platz.z}|${x.platz.s}`).join(", "));
ok(g.length === 4 && g.map(x => x.name).join(",") === "Verben Teil 2 (21 - 30),Verben Teil 2 (31 - 40),Verben Teil 2 (41 - 50),Verben Teil 2 (51 - 60)", "4 gespeicherte Konfigurationen angelegt");
const k = g[1].konfiguration;
ok(k.listenIds.join() === "l_fr" && k.bereichTyp === "bereich" && k.vokabelAuswahl.length === 10 && k.vokabelAuswahl[0] === "l_fr__31" && k.vokabelAuswahl[9] === "l_fr__40", "zweite Gruppe: Vokabeln Nr. 31–40");
ok(k.quizReihenfolge === "zufall", `Einstellungen übernommen (Reihenfolge ${k.quizReihenfolge})`);
ok(g.every((x, i) => x.platz.z === i && x.platz.s === 0), "zusammen im Raster, untereinander in der ersten Spalte");
ok(!(await page.$("[data-aufteilen]")), "Kasten nach dem Anlegen weg");

// Laden einer Gruppe: Quiz mit genau diesen 10
await clickText(".slot-chip", "Verben Teil 2 (31 - 40)"); await sleep(500); await slotLaden(page);
await clickText("[data-start-knopf]", "");
ok(await page.evaluate(() => document.querySelector(".topbar-title")?.textContent.trim()) === "1 / 10", "geladene Gruppe: Quiz mit 10 Vokabeln");
await clickText(".topbar-back", "Pausieren"); await sleep(400);
if (await page.evaluate(() => /Zur Übersicht/.test(document.body.innerText))) await clickText("button", "Zur Übersicht");

// erneut aufteilen: vorhandene Namen werden übersprungen
await zuListen(page);
await listenKopfMenue(page, await page.evaluate(() => document.querySelector("[data-liste-id]").dataset.listeId));   // 323: Inhalt › im Kopf der geöffneten Liste
await page.evaluate(() => __aktion('＋ Quiz erstellen').click()); await sleep(500);
await page.click('[data-neue-session-art="mehrere"]'); await sleep(600);   // 514: „＋ Quiz erstellen“ → aufteilen
await page.click('[data-aufteilen-groesse="10"]'); await sleep(200);
await setzeFeld("[data-aufteilen-bis]", 70);
await page.evaluate(() => document.querySelector("[data-erstellen-weiter]").click()); await sleep(500);
await setzeFeld("[data-erstellen-name]", "Verben Teil 2");
const neuN = await page.evaluate(() => document.querySelector("[data-erstellen-ok]")?.dataset.neuAnzahl);
const durch = await page.evaluate(() => document.querySelectorAll("[data-erstellen-vorschau] [data-vorhanden]").length);
ok(neuN === "3" && durch >= 1, `vorhandene übersprungen: ${neuN} neu (1-10, 11-20, 61-70), vorhandene durchgestrichen (${durch})`);
await page.click("[data-erstellen-abbrechen]"); await sleep(300);   // Zurück zu Vokabeln und Einstellungen
ok(await page.$("[data-aufteilen]"), "Zurück: wieder im Aufteilen-Kasten");
await page.click("[data-aufteilen-abbrechen]"); await sleep(300);
ok(!(await page.$("[data-aufteilen]")) && (await gespeichert()).length === 4, "Abbrechen: nichts angelegt");

await browser.close();
console.log(fehler ? `\n${fehler} FEHLER` : "\nALLES OK");
process.exit(fehler ? 1 : 0);
