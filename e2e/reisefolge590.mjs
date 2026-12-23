import puppeteer from "puppeteer-core";
import { menueShim } from "./hilfen.mjs";

// 590: gemischte Planeten – Folge der Antwortarten über den ganzen Tag: Tastatur nie zweimal hintereinander und höchstens 3-mal,
// keine Art öfter als 4-mal hintereinander. Spielt alle Planeten des Tages durch. Früher: 587 Tagesplan als Weltraum-Reise (Nebula, Einstellung „Tagesplan als Reise“) – Bild malen, Planeten je Abschnitt, Nachholen,
// Minispiel mit den Wiederholungen (+1/−1 Stufe), Sternbild und Auswertung am Tagesziel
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
const WDH = 4;
const W = Array.from({ length: 30 }, (_, i) => [`word${i + 1}`, `Wort${i + 1}`]);
const SHOT = process.env.SHOT, foto = async n => { if (SHOT) await page.screenshot({ path: `${SHOT}/${n}.png` }); };

await page.goto(URL);
await page.evaluate((W, heute) => {
  localStorage.clear();
  localStorage.setItem("vokabel_einstellungen", JSON.stringify({ sprache: "alle", gelerntSchwelle: 3, oberflaeche: "nebula", lernRegeln: { reise: true, reiseMix: true, arten: ["mc", "karte", "tippen"] } }));
  const sp = Object.fromEntries(["E1","E2","E3","D1","D2","i1","i2"].map(t => [t, { name: {E1:"Englisch",D1:"Deutsch"}[t] || "", aktiv: ["E1","D1"].includes(t) }]));
  localStorage.setItem("vokabel_liste_l_en", JSON.stringify({ id:"l_en", name:"Unit 2", sprache:"en", spalten: sp, naechste_id: 31,
    vokabeln: W.map(([e, d], i) => ({ id: i + 1, E1: { wert: e, falsch: [] }, D1: { wert: d, falsch: [] },
      ...(i >= 26 ? { fortschritt: { score: 3, letzteAbfrage: "2026-01-01T10:00:00.000Z", stufeSeit: "2026-01-01T10:00:00.000Z" } } : {}) })) }));   // 27–30: gelernt und fällig
  localStorage.setItem("vokabel_listen_index", JSON.stringify([{ id:"l_en", name:"Unit 2", sprache:"en" }]));
  const keys = W.map((_, i) => `l_en__${i + 1}`);
  const k = { listenIds:["l_en"], vokabelAuswahl: keys, bereichTyp:"bereich", quizBereichTyp:"bereich", quizAusgewaehlt:["D1","E1"], quizFrageTyp:"D1",
    quizAntwortTypenGeordnet:["E1"], quizInfoTypenSession:[], quizSpalteModus:{ E1:"karte" }, quizZeigeInfo:{} };
  localStorage.setItem("vokabel_slots", JSON.stringify({ verlauf:[], ordner:[{ id:"o1", name:"Englisch", platz:{z:0,s:0}, schule:{ seit: 1 }, plan: { menge: 16 } }],
    gespeichert:[{ id:"a1", name: "Unit 2", timestamp: 1, konfiguration: k, sessionFortschritt: null, ordner:"o1", platz:{z:0,s:0}, schule:{ art:"aufgabe", datum: heute } }] }));
}, W, HEUTE);
await page.reload(); await sleep(800);
await page.evaluate(() => [...document.querySelectorAll(".tab")].find(t => t.textContent.includes("Quiz"))?.click()); await sleep(300);
await page.evaluate(() => { const k = document.querySelector("[data-slot-kopf]"); if (k && k.dataset.slotKopf !== "offen") document.querySelector("[data-slot-kopf-name]")?.click(); }); await sleep(300);
await page.evaluate(() => document.querySelector('[data-auswahl-stufe="schule"]')?.click()); await sleep(400); await page.evaluate(() => document.querySelector('[data-schul-ordner="o1"]')?.click()); await sleep(600);

const warteAuf = async (f, ms = 8000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const v = await f(); if (v) return v; await sleep(100); } return null; };
await page.evaluate(() => document.querySelector("[data-plan-weiter]")?.click());
ok(!!(await warteAuf(() => page.$("[data-reise-ueberraschung]"), 12000)), "Reise startet mit der Malfläche");
await page.evaluate(() => document.querySelector("[data-reise-ueberraschung]").click());
const g = await page.evaluate(() => JSON.parse(localStorage.getItem("vokabel_reise587")));
const N = g.abschnitte.length, TAG = new Set(g.abschnitte.flatMap(a => a.keys)).size;
const arten = [];
for (let p = 0; p < N + 2; p++) {
  if (!(await warteAuf(() => page.evaluate(() => window.__reiseBuehne?.zustand().phase === "warten"), 25000))) break;
  await page.evaluate(() => window.__reiseBuehne.antippen());
  for (let n = 0; n < 40; n++) {
    const art = await warteAuf(() => page.evaluate(() => document.querySelector("[data-mc-knopf]") ? "mc" : document.querySelector("[data-karte-verdeckt]") ? "karte"
      : document.querySelector("input.inp:not([data-luecke-eingabe]):not([data-lueckensatz-eingabe])") ? "tippen" : null), 7000);
    if (!art) break;
    arten.push(art);
    const nr = await page.evaluate(() => ((document.querySelector(".quiz-frage-box")?.textContent || "").match(/Wort(\d+)/) || [])[1]);
    if (art === "mc") await page.evaluate(nr => { const ks = [...document.querySelectorAll("[data-mc-knopf]")]; (ks.find(k => k.textContent.trim() === `word${nr}`) || ks[0]).click(); }, nr);
    else if (art === "tippen") { await page.type("input.inp", `word${nr}`); await page.keyboard.press("Enter"); }
    else { await page.evaluate(() => document.querySelector(".sektion").click()); await sleep(250);
      await page.evaluate(() => [...document.querySelectorAll(".karte-btn-ja")].find(b => b.textContent.includes("Gewusst"))?.click()); }
    await sleep(1300);
    await page.evaluate(() => [...document.querySelectorAll("button")].find(b => /^Weiter/.test(b.textContent.trim()))?.click());
    if (await page.$("[data-zur-auswertung]")) { await page.evaluate(() => document.querySelector("[data-zur-auswertung]").click()); await sleep(400); }
    if (await page.$("[data-reise]")) break;
  }
  const idx = await page.evaluate(() => JSON.parse(localStorage.getItem("vokabel_reise587")).idx);
  if (idx >= N) break;
}
console.log("Folge:", arten.join(","));
const tippen = arten.filter(a => a === "tippen").length;
let lauf = 1, maxLauf = 1; for (let i = 1; i < arten.length; i++) { lauf = arten[i] === arten[i - 1] ? lauf + 1 : 1; maxLauf = Math.max(maxLauf, lauf); }
ok(arten.length >= TAG, `alle ${N} Planeten durchgespielt (${arten.length} Fragen, ${TAG} Wörter)`);
ok(tippen <= 3, `Tastatur höchstens 3-mal am Tag (${tippen})`);
ok(!arten.some((a, i) => a === "tippen" && arten[i + 1] === "tippen"), "Tastatur nie zweimal hintereinander");
ok(maxLauf <= 4, `keine Art öfter als 4-mal hintereinander (längste Folge ${maxLauf})`);
const buch = await page.evaluate(() => JSON.parse(localStorage.getItem("vokabel_reise590_buch") || "null"));
ok((buch?.tag?.tippen || 0) === tippen && buch.grenze === 3, `Tagesbuch zählt mit (${JSON.stringify(buch?.tag)}, Grenze ${buch?.grenze})`);
ok(!fehlerSeite.length, `keine Seitenfehler (${fehlerSeite.length})`);
console.log(fehler ? `\n${fehler} FEHLER` : "\nalles OK");
await browser.close();
process.exit(fehler ? 1 : 0);
