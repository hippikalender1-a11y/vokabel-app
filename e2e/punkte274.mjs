import puppeteer from "puppeteer-core";
import { menueShim, zuListen } from "./hilfen.mjs";

// 274: Auswahl-Tafel mit Schalter-Raster (Multiquiz breit, Negative · Gelernt / Heute · Fällige; darunter Farbe · Ablage · Von–Bis),
// Kopf zählt ohne Doppelungen, Schalter gelten fürs geladene Quiz; Quiz-Tab: eigene Schalter-Zeile Vokabeln · Negative · Gelernte · Heute · Fällige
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
await page.reload(); await sleep(800); await page.evaluate(() => { const u = document.querySelector('[data-auswahl-umschalter="listen"]'), n = document.querySelector("[data-slot-kopf-name]"); if (u && n && /Liste oder Quiz wählen/.test(n.textContent)) { u.click(); u.click(); } }); await sleep(300);   // 289: Start mit Listen-Auswahl → Quiz
await page.evaluate(() => [...document.querySelectorAll(".tab")].find(t => t.textContent.includes("Quiz"))?.click()); await sleep(300);
const ladeQuiz = async () => {
  await page.evaluate(() => { const k = document.querySelector("[data-slot-kopf]"); if (k && k.dataset.slotKopf !== "offen") document.querySelector("[data-slot-kopf-name]").click(); { const u = document.querySelector('[data-auswahl-umschalter="listen"]'), n = document.querySelector("[data-slot-kopf-name]"); if (u && n && /Liste oder Quiz wählen/.test(n.textContent)) { u.click(); u.click(); } } }); await sleep(400);
  await page.evaluate(() => { const b = document.querySelector("[data-auswahl-umschalter]"); if (b && b.dataset.auswahlUmschalter !== "quiz") { const zwei = b.dataset.auswahlUmschalter === "listen"; b.click(); if (zwei) b.click(); } }); await sleep(300);
  await page.evaluate(() => document.querySelector('[data-slot-id="sA"]').click()); await sleep(900);
};
await page.evaluate(() => { const k = document.querySelector("[data-slot-kopf]"); if (k && k.dataset.slotKopf !== "offen") document.querySelector("[data-slot-kopf-name]").click(); { const u = document.querySelector('[data-auswahl-umschalter="listen"]'), n = document.querySelector("[data-slot-kopf-name]"); if (u && n && /Liste oder Quiz wählen/.test(n.textContent)) { u.click(); u.click(); } } }); await sleep(400);
await page.evaluate(() => { const b = document.querySelector("[data-auswahl-umschalter]"); if (b && b.dataset.auswahlUmschalter !== "quiz") { const zwei = b.dataset.auswahlUmschalter === "listen"; b.click(); if (zwei) b.click(); } }); await sleep(300);
const menue = async (sel, dx = 10) => { await page.evaluate((sel, dx) => { const el = document.querySelector(sel); const r = el.getBoundingClientRect();
  el.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: r.x + dx, clientY: r.y + 10 })); }, sel, dx); await sleep(400); };
const filterAuf = async () => {};   // 351: keine Filter in der Auswahl
const tafel = async () => { await filterAuf(); return tafelRoh(); };
const tafelRoh = () => page.evaluate(() => ({ raster: [...document.querySelectorAll("[data-schalter-raster] button")].map(b => `${b.dataset.schalter}:${b.dataset.rasterText || __txt(b)}:${b.dataset.an}${b.hasAttribute("data-gesperrt") ? ":x" : ""}`),
  rest: [...document.querySelectorAll("[data-info-menue] > div:not([data-schalter-raster]) button")].map(b => b.dataset.infoAktion || "🎨"),
  breit: document.querySelector('[data-schalter-raster] [data-schalter="grund"]')?.style.gridColumn, kopf: __txt(document.querySelector("[data-wahl-anzahl]")) }));
// ── Auswahl A + B (310: Auswahl · Fällige · Heute; Fällige der Auswahl ganz, keine außerhalb: A und B sind alle englischen) ──
await menue('[data-slot-id="sA"]'); await menue('[data-slot-id="sB"]');
let t = await tafel();
console.log("     ", JSON.stringify(t));
ok(t.rest.join("|") === "🗂 Ablage ›|↔ Von–Bis" && await page.$("[data-panel-kopf] [data-info-farbe]")   // 395: 🎨 oben am Rand
  , `darunter Farbe · Ablage · Von–Bis (${t.rest.join("|")})`);
ok(t.kopf === "2 ausgewählt · 10 Vokabeln + ◇ 5", `Kopf: 10 Vokabeln + ◇ 5, nichts doppelt (${t.kopf})`);
ok(t.raster.length === 0, "351: keine Filter in der Auswahl");
// Kopf antippen → Multiquiz geladen; 351: die Filter-Zeile ist immer offen
await page.evaluate(() => document.querySelector("[data-wahl-fertig]").click()); await sleep(900);
await page.evaluate(() => { const k = document.querySelector("[data-slot-kopf]"); if (k && k.dataset.slotKopf === "offen") document.querySelector("[data-slot-kopf-name]").click(); }); await sleep(400);
const q = () => page.evaluate(() => ({ s: [...document.querySelectorAll("[data-schalter-zeile] [data-schalter]")].map(b => `${b.dataset.schalter}:${__txt(b).trim()}:${b.dataset.filterStufe}${b.hasAttribute("data-gesperrt") ? ":x" : ""}`).join("|"),
  titel: __txt(document.querySelector("[data-start-titel]")), nurF: document.querySelector("[data-nur-faellige]")?.dataset.nurFaellige || null }));
ok(!!(await page.$("[data-schalter-zeile]")) && !(await page.$("[data-schalter-klapp]")), "351: Filter-Zeile offen, ohne Auf-/Zuklappen");
ok((await q()).s === "grund:10:alle|faellig:+ 5:faellig|heute:0:aus:x", `Filter: Auswahl 10 (8 neue + 2 negative) · Fällige 5 · Heute gesperrt (${(await q()).s})`);
// 400: „Zu lernen“ lang drücken → Teile; „Neu“ aus → nur die schon abgefragten (statt der alten Stufe „Schon geübt“)
await page.evaluate(() => document.querySelector('[data-schalter-zeile] [data-schalter="grund"]').click()); await sleep(400);   // 405: antippen klappt die Teile auf
await page.evaluate(() => document.querySelector('[data-lern-teile] [data-lern-teil="nie"]').click()); await sleep(300);
await page.evaluate(() => document.querySelector('[data-schalter-zeile] [data-schalter="grund"]').click()); await sleep(300);
let z = await q();
ok(await page.evaluate(() => { const b = document.querySelector('[data-schalter-zeile] [data-schalter="heute"]'); return b.hasAttribute("data-gesperrt") && getComputedStyle(b).opacity === "1"; }), "279: gesperrt, nicht ausgegraut");
{ const r = await page.evaluate(async () => { const b = document.querySelector('[data-schalter-zeile] [data-schalter="heute"]'); b.click();
    const sofort = b.classList.contains("leuchten"); await new Promise(r => setTimeout(r, 600)); return { sofort, danach: b.classList.contains("leuchten"), an: b.dataset.an }; });
  ok(r.sofort && !r.danach && r.an === "aus", `283: gesperrter Schalter leuchtet kurz, bleibt aus (${JSON.stringify(r)})`); }
console.log("     ", JSON.stringify(z));
ok(z.s === "grund:2Vergessen · Gewusst:alle|faellig:+ 5:faellig|heute:0:aus:x", `400/424: „Zu lernen“ ohne Neu: 2, darunter „Vergessen · Gewusst“ (${z.s})`);
ok(z.titel === "0/7 Vokabeln", `440: Titel – Gesamtzahl der 2 Negativen + 5 Fälligen (${z.titel})`);
// 405: alle Teile aus → „Zu lernen“ aus: nur Fällige übrig → „Nur Fällige“
await page.evaluate(() => document.querySelector('[data-schalter-zeile] [data-schalter="grund"]').click()); await sleep(400);   // 405: antippen klappt die Teile auf
await page.evaluate(() => document.querySelector('[data-lern-teile] [data-lern-teil="negativ"]').click()); await sleep(300);
await page.evaluate(() => document.querySelector('[data-lern-teile] [data-lern-teil="arbeit"]').click()); await sleep(300);
await page.evaluate(() => document.querySelector('[data-schalter-zeile] [data-schalter="grund"]').click()); await sleep(300);
z = await q();
ok(/^grund:10:aus/.test(z.s) && z.titel === "0/5 Vokabeln" && !z.nurF, `310/440: Auswahl aus – das Quiz besteht aus den 5 Fälligen (${JSON.stringify(z)})`);
// 405: ein Teil an → wieder an (nur Negativ); starten → die 2 Negativen + 5 Fällige
await page.evaluate(() => document.querySelector('[data-schalter-zeile] [data-schalter="grund"]').click()); await sleep(400);   // 405: antippen klappt die Teile auf
await page.evaluate(() => document.querySelector('[data-lern-teile] [data-lern-teil="negativ"]').click()); await sleep(300);
await page.evaluate(() => document.querySelector('[data-schalter-zeile] [data-schalter="grund"]').click()); await sleep(300);
ok(/^grund:2Vergessen:alle/.test((await q()).s), `400: wieder an, weiter ohne Neu (${(await q()).s})`);
await page.evaluate(() => document.querySelector("[data-start-knopf]").click()); await sleep(800);
const gefragt = [];
for (let i = 0; i < 10; i++) {
  const f = await page.evaluate(() => document.querySelector("[data-karte-frage] .quiz-frage-text")?.textContent.trim());
  if (!f) break; gefragt.push(f);
  await page.evaluate(() => document.querySelector(".sektion[style*='pointer']")?.click()); await sleep(150);
  await page.evaluate(() => [...document.querySelectorAll(".karte-btn-ja")].find(b => /Gewusst/.test(b.textContent))?.click()); await sleep(1300);
}
console.log("      gefragt:", gefragt.join(", "));
ok(gefragt.length === 7 && gefragt.filter(f => /Negativ/.test(f)).length === 2 && gefragt.filter(f => /Fällig/.test(f)).length === 5 && !gefragt.some(f => /Neu/.test(f)),
  "Abfrage: die 2 Negativen + 5 Fällige, keine nie abgefragten");

console.log(`\n${fehler ? fehler + " FEHLER" : "ALLES OK"}`);
await browser.close();
process.exit(fehler ? 1 : 0);
