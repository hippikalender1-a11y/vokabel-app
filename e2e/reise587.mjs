import puppeteer from "puppeteer-core";
import { menueShim } from "./hilfen.mjs";

// 587: Tagesplan als Weltraum-Reise (Nebula, Einstellung „Tagesplan als Reise“)
const URL = process.env.URL || "http://localhost:4199/vokabel-app/";
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--no-first-run"] });
const page = await browser.newPage();
await page.setViewport({ width: 390, height: 844 });
await page.evaluateOnNewDocument(menueShim);
const fehlerSeite = []; page.on("pageerror", e => { fehlerSeite.push(e.message); console.log("PAGEERROR", e.message); });
let fehler = 0;
const ok = (cond, msg) => { if (!cond) fehler++; console.log(cond ? "OK  " : "FAIL", msg); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const zwei = n => String(n).padStart(2, "0");
const HEUTE = (d => `${d.getFullYear()}-${zwei(d.getMonth() + 1)}-${zwei(d.getDate())}`)(new Date());
const W = Array.from({ length: 30 }, (_, i) => [`word${i + 1}`, `Wort${i + 1}`]);
const SHOT = process.env.SHOT, foto = async n => { if (SHOT) await page.screenshot({ path: `${SHOT}/${n}.png` }); };

await page.goto(URL);
await page.evaluate((W, heute) => {
  localStorage.clear();
  localStorage.setItem("vokabel_einstellungen", JSON.stringify({ sprache: "alle", gelerntSchwelle: 3, oberflaeche: "nebula", lernRegeln: { reise: true, arten: ["karte"] } }));
  const sp = Object.fromEntries(["E1","E2","E3","D1","D2","i1","i2"].map(t => [t, { name: {E1:"Englisch",D1:"Deutsch"}[t] || "", aktiv: ["E1","D1"].includes(t) }]));
  localStorage.setItem("vokabel_liste_l_en", JSON.stringify({ id:"l_en", name:"Unit 2", sprache:"en", spalten: sp, naechste_id: 31,
    vokabeln: W.map(([e, d], i) => ({ id: i + 1, E1: { wert: e, falsch: [] }, D1: { wert: d, falsch: [] } })) }));
  localStorage.setItem("vokabel_listen_index", JSON.stringify([{ id:"l_en", name:"Unit 2", sprache:"en" }]));
  const keys = W.map((_, i) => `l_en__${i + 1}`);
  const k = { listenIds:["l_en"], vokabelAuswahl: keys, bereichTyp:"bereich", quizBereichTyp:"bereich", quizAusgewaehlt:["D1","E1"], quizFrageTyp:"D1",
    quizAntwortTypenGeordnet:["E1"], quizInfoTypenSession:[], quizSpalteModus:{ E1:"karte" }, quizZeigeInfo:{} };
  localStorage.setItem("vokabel_slots", JSON.stringify({ verlauf:[], ordner:[{ id:"o1", name:"Englisch", platz:{z:0,s:0}, schule:{ seit: 1 }, plan: { menge: 16 } }],
    gespeichert:[{ id:"a1", name: "Unit 2", timestamp: 1, konfiguration: k, sessionFortschritt: null, ordner:"o1", platz:{z:0,s:0}, schule:{ art:"aufgabe", datum: heute } }] }));
}, W, HEUTE);
await page.reload(); await sleep(600);
await page.evaluate(() => [...document.querySelectorAll(".tab")].find(t => t.textContent.includes("Quiz"))?.click()); await sleep(300);
await page.evaluate(() => { const k = document.querySelector("[data-slot-kopf]"); if (k && k.dataset.slotKopf !== "offen") document.querySelector("[data-slot-kopf-name]")?.click(); }); await sleep(300);
await page.evaluate(() => document.querySelector('[data-auswahl-stufe="schule"]')?.click()); await sleep(400); await page.evaluate(() => document.querySelector('[data-schul-ordner="o1"]')?.click()); await sleep(600);

const reise = () => page.evaluate(() => { const r = document.querySelector("[data-reise]"); return r ? { idx: +r.dataset.reiseIdx, n: +r.dataset.reiseAbschnitte, stand: r.querySelector("[data-reise-stand]")?.dataset.reiseStand, ziel: !!r.querySelector("[data-reise-ziel]"),
  zahlen: [...r.querySelectorAll(".reise-ziel-zahlen div")].map(d => d.textContent.replace(/\s+/g, " ").trim()), phase: window.__reiseBuehne?.zustand().phase } : null; });
const gespeichert = () => page.evaluate(() => JSON.parse(localStorage.getItem("vokabel_reise587") || "null"));
const warteAuf = async (f, ms = 8000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const v = await f(); if (v) return v; await sleep(100); } return null; };
// Karten beantworten: die ersten `falschN` nicht gewusst, den Rest gewusst
const karten = async falschN => { let n = 0;
  for (let i = 0; i < 20; i++) {
    if (!(await warteAuf(() => page.$("[data-karte-verdeckt]"), 2500))) break;
    await page.evaluate(() => document.querySelector(".sektion").click()); await sleep(250);
    await page.evaluate(gut => [...document.querySelectorAll(gut ? ".karte-btn-ja" : ".karte-btn-nein, button")].find(b => gut ? b.textContent.includes("Gewusst") : /Nicht gewusst/.test(b.textContent))?.click(), n >= falschN); n++; await sleep(900);
  }
  if (await page.$("[data-zur-auswertung]")) { await page.evaluate(() => document.querySelector("[data-zur-auswertung]").click()); await sleep(400); }
  return n; };

await page.evaluate(() => document.querySelector("[data-plan-weiter]")?.click());
let r = await warteAuf(reise, 4000);
ok(r && r.n === 2 && r.idx === 0, `Weiter ▶ startet die Reise mit 2 Abschnitten (${JSON.stringify(r)})`);
const g0 = await gespeichert();
ok(g0?.abschnitte?.map(a => a.keys.length).join() === "8,8" && g0.abschnitte.every(a => a.art === "karte"), `Abschnitte 8+8, Art Karte (${g0?.abschnitte?.map(a => a.art + a.keys.length)})`);
await sleep(1500); await foto("reise_1_anflug");
ok(!!(await warteAuf(async () => (await reise())?.phase === "warten", 5000)), "Rakete erreicht den ersten Planeten und wartet");
await sleep(3500); await foto("reise_2_wartet");
await page.evaluate(() => window.__reiseBuehne.antippen());
ok(!!(await warteAuf(() => page.$("[data-karte-verdeckt]"), 4000)), "Planet antippen: Abfrage des Abschnitts startet (Karte)");
await foto("reise_3_abfrage");
const n1 = await karten(2);
r = await warteAuf(reise, 4000);
const g1 = await gespeichert();
ok(n1 === 8 && r?.idx === 1, `nach 8 Karten zurück in der Reise, nächster Abschnitt (${n1}, ${JSON.stringify(r)})`);
ok(g1?.abschnitte?.[1]?.keys.length === 10 && Object.values(g1.versuche).length === 2, `2 Falsche kommen im nächsten Abschnitt wieder (${g1?.abschnitte?.[1]?.keys.length}, ${JSON.stringify(g1?.versuche)})`);
await sleep(700); await foto("reise_4_rueck");
ok(!!(await warteAuf(async () => (await reise())?.phase === "warten", 6000)), "Abflug und Anflug zum zweiten Planeten");
await page.evaluate(() => window.__reiseBuehne.antippen());
ok(!!(await warteAuf(() => page.$("[data-karte-verdeckt]"), 4000)), "zweiter Abschnitt startet");
const n2 = await karten(0);
r = await warteAuf(async () => { const x = await reise(); return x?.ziel ? x : null; }, 8000);
ok(n2 === 10 && r?.ziel, `alle beantwortet: Flug zum Tagesziel, Auswertung (${n2}, ${JSON.stringify(r)})`);
ok(r && r.zahlen.join("|") === "16Wörter|14auf Anhieb|2nachgeholt", `Auswertung: 16 Wörter, 14 auf Anhieb, 2 nachgeholt (${r?.zahlen.join("|")})`);
await foto("reise_5_ziel");
await page.evaluate(() => document.querySelector("[data-reise-fertig]").click()); await sleep(800);
ok(!(await reise()) && !!(await page.$("[data-plan-heute]")), "Fertig: zurück im Schulordner");
ok((await gespeichert())?.fertig === true, "Reise als fertig gespeichert");
ok(!fehlerSeite.length, `keine Seitenfehler (${fehlerSeite.length})`);
console.log(fehler ? `\n${fehler} FEHLER` : "\nalles OK");
await browser.close();
process.exit(fehler ? 1 : 0);
