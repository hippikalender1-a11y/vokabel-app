import puppeteer from "puppeteer-core";
import { menueShim } from "./hilfen.mjs";

// 387: Filter der Stufe „Heute“ – Negativ · Auf einem guten Weg · Gelernt (schlechtester heutiger Stand); Zahlen, Laden, gespeichert
const URL = "http://localhost:4199/vokabel-app/";
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--no-first-run"] });
const page = await browser.newPage();
await page.evaluateOnNewDocument(menueShim);
await page.setViewport({ width: 390, height: 844 });
page.on("pageerror", e => console.log("PAGEERROR", e.message));
await page.evaluateOnNewDocument(() => { window.SpeechSynthesisUtterance = class { constructor(t) { this.text = t; } };
  const s = window.speechSynthesis; s.getVoices = () => []; s.speak = () => {}; s.cancel = () => {}; });
let fehler = 0;
const ok = (cond, msg) => { if (!cond) fehler++; console.log(cond ? "OK  " : "FAIL", msg); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const tab = async name => { await page.evaluate(n => [...document.querySelectorAll(".tab")].find(t => t.textContent.includes(n))?.click(), name); await sleep(400); };
const umschalter = () => page.evaluate(() => document.querySelector("[data-auswahl-umschalter]")?.dataset.auswahlUmschalter || null);
const kopfOffen = () => page.evaluate(() => document.querySelector("[data-slot-kopf]")?.dataset.slotKopf === "offen");
const auswahlAuf = async () => { if (!(await kopfOffen())) { await page.evaluate(() => document.querySelector("[data-slot-kopf-name]")?.click()); await sleep(400); } };
const zuStufe = async ziel => { for (let i = 0; i < 3 && (await umschalter()) !== ziel; i++) { await page.evaluate(() => document.querySelector("[data-auswahl-umschalter]")?.click()); await sleep(300); } };
const kacheln = () => page.evaluate(() => [...document.querySelectorAll("[data-liste-id]")].map(e => `${e.dataset.listeId}:${e.dataset.heuteAnzahl ?? "-"}`).join(","));

const setup = () => page.evaluate(() => {
  localStorage.clear();
  const sp = Object.fromEntries(["E1","E2","E3","D1","D2","i1","i2"].map(t => [t, { name: {E1:"Englisch",D1:"Deutsch"}[t] || "", aktiv: ["E1","D1"].includes(t) }]));
  const jetzt = Date.now(), h = s => new Date(jetzt - s * 1000).toISOString();
  const liste = (id, name, n, extra) => { localStorage.setItem(`vokabel_liste_${id}`, JSON.stringify({ id, name, sprache: "en", spalten: sp, naechste_id: n + 1,
    vokabeln: Array.from({ length: n }, (_, i) => ({ id: i + 1, E1: { wert: `${name}${i}`, falsch: [] }, D1: { wert: `${name.toUpperCase()}${i}`, falsch: [] }, ...(extra(i) || {}) })) }));
    return { id, name, sprache: "en" }; };
  // Alpha: -1 (negativ), 1 (guter Weg), 3 (gelernt), 3 + Diktat -1 (negativ); Beta: Diktat -2 (negativ)
  const a = liste("l_alpha", "Alpha", 10, i => [{ fortschritt: { score: -1, letzteAbfrage: h(9) } }, { fortschritt: { score: 1, letzteAbfrage: h(8) } },
    { fortschritt: { score: 3, letzteAbfrage: h(7) } }, { fortschritt: { score: 3, letzteAbfrage: h(6) }, diktatFortschritt: { score: -1, letzteAbfrage: h(6) } }][i] || null);
  const b = liste("l_beta", "Beta", 8, i => i === 0 ? { diktatFortschritt: { score: -2, letzteAbfrage: h(1) } } : null);
  localStorage.setItem("vokabel_listen_index", JSON.stringify([{ ...a, platz:{z:0,s:0} }, { ...b, platz:{z:1,s:0} }]));
  localStorage.setItem("vokabel_slots", JSON.stringify({ verlauf:[], ordner:[], gespeichert: [] }));
  localStorage.setItem("vokabel_einstellungen", JSON.stringify({ gelerntSchwelle: 3, sprache: "alle" }));
});
const filter = () => page.evaluate(() => [...document.querySelectorAll("[data-heute-filter-gruppe]")].map(b => `${b.dataset.heuteFilterGruppe}:${b.dataset.an}:${b.querySelector("[data-heute-filter-zahl]").textContent}`).join(","));
const alle = () => page.evaluate(() => document.querySelector("[data-heute-alle]")?.dataset.heuteAlle);
const tippe = async g => { await page.evaluate(g => document.querySelector(`[data-heute-filter-gruppe="${g}"]`).click(), g); await sleep(300); };

await page.goto(URL); await setup(); await page.reload(); await sleep(900);
await tab("Quiz"); await auswahlAuf(); await zuStufe("heute");
ok(await filter() === "negativ:an:3,arbeit:an:1,gelernt:an:1", `drei Filter, alle an, Zahlen nach schlechtestem Stand (${await filter()})`);
ok(await alle() === "5" && await kacheln() === "l_beta:1,l_alpha:4", `ohne Filter: 5, Beta 1, Alpha 4 (${await alle()} · ${await kacheln()})`);
await tippe("negativ");
ok(await filter() === "negativ:aus:3,arbeit:an:1,gelernt:an:1" && await alle() === "2" && await kacheln() === "l_alpha:2", `Negativ aus: 2, nur Alpha (${await filter()} · ${await alle()} · ${await kacheln()})`);
await tippe("gelernt");
ok(await alle() === "1" && await kacheln() === "l_alpha:1", `nur „Auf einem guten Weg“: 1 (${await alle()} · ${await kacheln()})`);
await tippe("arbeit");
ok(await filter() === "negativ:aus:3,arbeit:an:1,gelernt:aus:1", `die letzte Gruppe bleibt an (${await filter()})`);
await page.evaluate(() => document.querySelector('[data-liste-id="l_alpha"]').click()); await sleep(1500);
await page.evaluate(() => document.querySelector("[data-slot-kopf-name]").click()); await sleep(600);
ok(await page.evaluate(() => document.querySelector("[data-start-knopf][data-start-rest]")?.dataset.startAnzahl) === "1", `Quiz lädt nur die eine aus dem Filter (${await page.evaluate(() => document.querySelector("[data-start-knopf][data-start-rest]")?.dataset.startAnzahl)})`);

// 388: Filter ändern, während die Liste aus „Heute“ geladen ist → sofort neu geladen, die Auswahl bleibt offen
await auswahlAuf(); await tippe("gelernt"); await sleep(800);
ok(await kopfOffen(), "Filter ändern lässt die Auswahl offen");
await page.evaluate(() => document.querySelector("[data-slot-kopf-name]").click()); await sleep(600);
ok(await page.evaluate(() => document.querySelector("[data-start-knopf][data-start-rest]")?.dataset.startAnzahl) === "2", `388: Gelernt dazu → Quiz sofort mit 2 (${await page.evaluate(() => document.querySelector("[data-start-knopf][data-start-rest]")?.dataset.startAnzahl)})`);
await auswahlAuf(); await tippe("gelernt"); await sleep(800);
await page.evaluate(() => document.querySelector("[data-slot-kopf-name]").click()); await sleep(600);
ok(await page.evaluate(() => document.querySelector("[data-start-knopf][data-start-rest]")?.dataset.startAnzahl) === "1", "388: Gelernt wieder aus → 1");
// 389: die Info zählt das Geladene (eingeklappt: „· n Vokabeln“ statt „% gelernt“)
await auswahlAuf(); await sleep(400);
const infoZahl = () => page.evaluate(() => { const i = document.querySelector("[data-slot-info]"); return i?.querySelector("[data-info-zu-anzahl]")?.dataset.infoZuAnzahl ?? i?.querySelector("[data-vorschau-zahlen]")?.dataset.vorschauZahlen; });
ok(await infoZahl() === "1", `389: Info zeigt 1 Vokabel (${await infoZahl()})`);
await page.evaluate(() => document.querySelector("[data-slot-info]")?.click()); await sleep(400);
ok(await infoZahl() === "1", `389: auch umgeklappt 1 (${await infoZahl()})`);
const zuZeile = await page.evaluate(() => [...document.querySelectorAll("[data-slot-info] [data-info-zu-anzahl]")].map(e => e.textContent.trim()).join());
ok(zuZeile === "" || zuZeile === "· 1 Vokabel", `389: eingeklappt „· 1 Vokabel“ statt „% gelernt“ (${zuZeile || "aufgeklappt"})`);

// ── gespeichert: nach dem Neuladen gleich; dann nur Negative in der Statistik ──
await page.reload(); await sleep(900);
await tab("Statistik"); await auswahlAuf(); await zuStufe("heute");
ok(await filter() === "negativ:aus:3,arbeit:an:1,gelernt:aus:1", `Filter nach dem Neuladen gleich (${await filter()})`);
await tippe("negativ"); await tippe("arbeit");
ok(await filter() === "negativ:an:3,arbeit:aus:1,gelernt:aus:1" && await alle() === "3" && await kacheln() === "l_beta:1,l_alpha:2", `nur Negative: 3 – Diktat zählt mit (${await filter()} · ${await kacheln()})`);
await page.evaluate(() => document.querySelector("[data-heute-alle]").click()); await sleep(800);
await page.evaluate(() => document.querySelector("[data-slot-kopf-name]").click()); await sleep(800);
ok(await page.evaluate(() => document.querySelector("[data-st-anzahl]")?.textContent.trim()) === "3", `Statistik zeigt die 3 Negativen (${await page.evaluate(() => document.querySelector("[data-st-anzahl]")?.textContent)})`);
await auswahlAuf();
await tippe("arbeit"); await tippe("gelernt");
ok(await alle() === "5", `alle wieder an: 5 (${await alle()})`);

// 390: Quiz – Liste antippen: die Listen-Info zählt sofort nur die heute abgefragten (ohne Filter-Umweg)
await tab("Quiz"); await auswahlAuf(); await zuStufe("heute");
await page.evaluate(() => document.querySelector('[data-liste-id="l_alpha"]').click()); await sleep(1500);
const lInfo = () => page.evaluate(() => { const i = document.querySelector("[data-liste-info], [data-slot-info]"); return i?.querySelector("[data-info-zu-anzahl]")?.dataset.infoZuAnzahl ?? i?.querySelector("[data-liste-info-zahlen], [data-vorschau-zahlen]")?.getAttribute("data-liste-info-zahlen") ?? i?.querySelector("[data-vorschau-zahlen]")?.dataset.vorschauZahlen; });
ok(await lInfo() === "4", `390: Info nach dem Antippen: 4 heute abgefragte von Alpha (${await lInfo()})`);
await page.evaluate(() => document.querySelector("[data-heute-alle]").click()); await sleep(1500);
ok(await lInfo() === "5", `390: „Alles von heute“ → Info 5 (${await lInfo()})`);

console.log(fehler ? `\n${fehler} FEHLER` : "\nALLES OK");
await browser.close();
process.exit(fehler ? 1 : 0);
