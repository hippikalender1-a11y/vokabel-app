import puppeteer from "puppeteer-core";
import { menueShim, zuListen, paketGroesse } from "./hilfen.mjs";

// 300/301: Anzahl rechts im Kopf (antippen: Filter-Zeile auf/zu, lang: Bereich), Filter-Zeile unter dem Kopf, Start-Knopf über die ganze Breite, Fortschritt im Balken, Zurücksetzen lang auf die Überschrift
// (Grundlage: Aufbau aus punkte274)
const URL = "http://localhost:4199/vokabel-app/";
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--no-first-run"] });
const page = await browser.newPage();
await page.evaluateOnNewDocument(menueShim);
await page.setViewport({ width: 390, height: 844, hasTouch: true, isMobile: true });
page.on("pageerror", e => console.log("PAGEERROR", e.message));
await page.evaluateOnNewDocument(() => { window.SpeechSynthesisUtterance = class { constructor(t) { this.text = t; } };
  const s = window.speechSynthesis; s.getVoices = () => []; s.speak = () => {}; s.cancel = () => {}; });
let fehler = 0;
const ok = (cond, msg) => { if (!cond) fehler++; console.log(cond ? "OK  " : "FAIL", msg); };
const sleep = ms => new Promise(r => setTimeout(r, ms));

const alt = "2026-01-01T10:00:00.000Z";
await page.goto(URL);
await page.evaluate(alt => {
  localStorage.clear();
  localStorage.setItem("vokabel_stufen_v1", "1");
  const sp = Object.fromEntries(["E1","E2","E3","D1","D2","i1","i2"].map(t => [t, { name: {E1:"Fremd",D1:"Deutsch"}[t] || "", aktiv: ["E1","D1"].includes(t) }]));
  const f = s => ({ score: s, streak: 0, aufgedecktStreak: 0, letzteAbfrage: alt, stufeSeit: alt });
  const liste = (id, name, sprache, w) => localStorage.setItem(`vokabel_liste_${id}`, JSON.stringify({ id, name, sprache, spalten: sp, naechste_id: w.length + 1,
    vokabeln: w.map(([e, d, sc], i) => ({ id: i + 1, E1: { wert: e, falsch: [] }, D1: { wert: d, falsch: [] }, ...(sc === undefined ? {} : { fortschritt: f(sc) }) })) }));
  // Unit 1 (Quiz): 8 neue, 2 fällige, 1 negative; Unit 2 (en): 3 fällige; Unité (fr): 2 fällige (andere Sprache)
  liste("l_a", "Unit 1", "en", [...Array.from({ length: 8 }, (_, i) => [`a${i}`, `A-Neu${i}`]), ["af1", "A-Fällig1", 3], ["af2", "A-Fällig2", 3], ["an", "A-Negativ", -2]]);
  liste("l_b", "Unit 2", "en", [["b1", "B-Fällig1", 3], ["b2", "B-Fällig2", 3], ["b3", "B-Fällig3", 4], ["bn", "B-Negativ", -2]]);
  liste("l_c", "Unité", "fr", [["c1", "C-Fällig1", 3], ["c2", "C-Fällig2", 3]]);
  localStorage.setItem("vokabel_listen_index", JSON.stringify([{ id:"l_a", name:"Unit 1", sprache:"en", platz:{z:0,s:0} }, { id:"l_b", name:"Unit 2", sprache:"en", platz:{z:1,s:0} },
    { id:"l_c", name:"Unité", sprache:"fr", platz:{z:2,s:0} }]));
  const k = { listenIds:["l_a"], vokabelAuswahl: [], bereichTyp:"alle", quizBereichTyp:"alle", quizAusgewaehlt:["D1","E1"], quizFrageTyp:"D1", quizAntwortTypenGeordnet:["E1"],
    quizInfoTypenSession:[], quizSpalteModus:{E1:"karte"}, quizZeigeInfo:{}, quizModus:"sequenziell", quizReihenfolge:"listennr" };
  localStorage.setItem("vokabel_slots", JSON.stringify({ verlauf:[], ordner:[], gespeichert: [{ id:"sA", name:"Teil A", timestamp:1, konfiguration:k, sessionFortschritt:null, platz:{z:0,s:0} }, { id:"sB", name:"Teil B", timestamp:2, konfiguration:{ ...k, listenIds:["l_b"] }, sessionFortschritt:null, platz:{z:0,s:1} }] }));
}, alt);
await page.reload(); await sleep(800);
await page.evaluate(() => [...document.querySelectorAll(".tab")].find(t => t.textContent.includes("Quiz"))?.click()); await sleep(300);
const ladeQuiz = async () => {
  await page.evaluate(() => { const k = document.querySelector("[data-slot-kopf]"); if (k && k.dataset.slotKopf !== "offen") document.querySelector("[data-slot-kopf-name]").click(); }); await sleep(400);
  await page.evaluate(() => { const b = document.querySelector("[data-auswahl-umschalter]"); if (b && b.dataset.auswahlUmschalter !== "quiz") { const zwei = b.dataset.auswahlUmschalter === "listen"; b.click(); if (zwei) b.click(); } }); await sleep(300);
  await page.evaluate(() => document.querySelector('[data-slot-id="sA"]').click()); await sleep(900);
};
const menue = async (sel, dx = 10) => { await page.evaluate((sel, dx) => { const el = document.querySelector(sel); const r = el.getBoundingClientRect();
  el.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: r.x + dx, clientY: r.y + 10 })); }, sel, dx); await sleep(400); };
const filterAuf = async () => { if (await page.$('[data-kopf-anzahl][data-schalter-klapp="zu"]')) { await page.click("[data-kopf-anzahl]"); await new Promise(r => setTimeout(r, 300)); } };   // 305
const tafel = async () => { await filterAuf(); return tafelRoh(); };
const tafelRoh = () => page.evaluate(() => ({ raster: [...document.querySelectorAll("[data-schalter-raster] button")].map(b => `${b.dataset.schalter}:${b.dataset.rasterText || __txt(b)}`),
  kopf: __txt(document.querySelector("[data-wahl-anzahl]")) }));
const kopf = () => page.evaluate(() => ({ text: __txt(document.querySelector("[data-slot-kopf-name]")), art: document.querySelector("[data-slot-kopf-name]")?.dataset.kopfArt || "",
  start: document.querySelector("[data-start-knopf]")?.dataset.startAnzahl }));
const langVokabeln = () => page.evaluate(() => { const b = document.querySelector('[data-kopf-anzahl]'), r = b.getBoundingClientRect();
  b.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: r.x + 10, clientY: r.y + 10 })); });
const zeilen = async nr => { for (const i of nr) { await page.evaluate(i => document.querySelectorAll(".vok-zeile")[i - 1].click(), i); await sleep(150); } };
const offeneAuswahl = () => page.evaluate(() => { const k = document.querySelector("[data-slot-kopf]"); if (k && k.dataset.slotKopf !== "offen") document.querySelector("[data-slot-kopf-name]").click(); });
const zuAuswahl = () => page.evaluate(() => { const k = document.querySelector("[data-slot-kopf]"); if (k && k.dataset.slotKopf === "offen") document.querySelector("[data-slot-kopf-name]").click(); });
const lang = sel => page.evaluate(sel => { const b = document.querySelector(sel), r = b.getBoundingClientRect();
  b.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: r.x + 10, clientY: r.y + 10 })); }, sel);

// 431 (Test): Statistik-Filter werden beim Wechsel ins Quiz übernommen – nur wenn in der Statistik geändert
await ladeQuiz();
await zuAuswahl(); await sleep(300);
const schalter = async () => { await filterAuf(); return page.evaluate(() => Object.fromEntries([...document.querySelectorAll("button[data-schalter]")].map(b => [b.dataset.schalter, `${b.dataset.an}:${b.dataset.filterStufe || ""}`]))); };
const lernFilter = () => page.evaluate(() => JSON.parse(localStorage.getItem("vokabel_lern_filter") || '["nie","negativ","arbeit"]').sort().join(","));
const zuTab = async t => { await page.evaluate(t => [...document.querySelectorAll(".tab")].find(x => x.textContent.includes(t))?.click(), t); await sleep(700); };
const balken = async g => { await page.evaluate(g => document.querySelector(`[data-st-balken="${g}"]`).click(), g); await sleep(250); };
await schalter(); await sleep(300);
const s0 = await schalter();
ok(/^an:/.test(s0.grund || "") && s0.faellig === "an:faellig", `Ausgang: Zu lernen an, Fällige (${JSON.stringify(s0)} · ${await lernFilter()})`);

// in der Statistik nichts geändert → Quiz bleibt
await zuTab("Statistik"); await zuTab("Quiz");
const s1 = await schalter();
ok(JSON.stringify(s1) === JSON.stringify(s0) && await lernFilter() === "arbeit,negativ,nie", `ohne Änderung in der Statistik: Quiz-Filter unverändert (${JSON.stringify(s1)})`);

// nur Negative + Gelernte in der Statistik → Zu lernen = nur Negativ, Gelernte an
await zuTab("Statistik");
await balken("nie"); await balken("arbeit");
await zuTab("Quiz");
const s2 = await schalter();
ok(await lernFilter() === "negativ" && /^an:/.test(s2.grund) && s2.faellig === "an:gelernt", `Negative + Gelernte → Zu lernen nur Negativ, „Gelernte“ (${JSON.stringify(s2)} · ${await lernFilter()})`);

// im Quiz umgestellt, Statistik nur angesehen → bleibt wie im Quiz
await page.evaluate(() => document.querySelector('button[data-schalter="grund"]').click()); await sleep(300);
const s3 = await schalter();
await zuTab("Statistik"); await zuTab("Quiz");
ok(JSON.stringify(await schalter()) === JSON.stringify(s3), `Statistik nur angesehen: Quiz-Einstellung bleibt (${JSON.stringify(s3)})`);

// Gelernt aus, nur Neu an → Zu lernen = Neu, Gelernte aus
await zuTab("Statistik");
await balken("negativ"); await balken("gelernt"); await balken("nie");
await zuTab("Quiz");
const s4 = await schalter();
ok(await lernFilter() === "nie" && /^an:/.test(s4.grund) && s4.faellig !== "an:gelernt", `nur Neu → Zu lernen nur Neu, nicht „Gelernte“ (${JSON.stringify(s4)} · ${await lernFilter()})`);

// alles aus außer Gelernt → Zu lernen aus
await zuTab("Statistik");
await balken("nie"); await balken("gelernt");
await zuTab("Quiz");
const s5 = await schalter();
ok(/^aus:/.test(s5.grund) && s5.faellig === "an:gelernt", `nur Gelernte → Zu lernen aus, „Gelernte“ (${JSON.stringify(s5)})`);

// Feedback: andere Liste bzw. anderes Quiz laden → Filter zurückgesetzt
await offeneAuswahl(); await sleep(400);
await page.evaluate(() => { const b = document.querySelector("[data-auswahl-umschalter]"); if (b && b.dataset.auswahlUmschalter !== "quiz") { const zwei = b.dataset.auswahlUmschalter === "listen"; b.click(); if (zwei) b.click(); } }); await sleep(300);
await page.evaluate(() => document.querySelector('[data-slot-id="sB"]').click()); await sleep(900);
await zuAuswahl(); await sleep(300);
await schalter(); await sleep(300);
const s6 = await schalter();
ok(/^an:/.test(s6.grund) && s6.faellig === "an:faellig" && await lernFilter() === "arbeit,negativ,nie", `anderes Quiz geladen: Zu lernen mit allen Teilen, Fällige, nicht „Gelernte“ (${JSON.stringify(s6)} · ${await lernFilter()})`);

console.log(fehler ? `${fehler} FEHLER` : "ALLES OK");
await browser.close();
