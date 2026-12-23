import puppeteer from "puppeteer-core";
import { menueShim } from "./hilfen.mjs";

// 589: Reise mit gemischten Antwortarten – Planeten nur nach Menge (art „mix“), auf einem Planeten wechseln Karte und MC von Frage zu Frage;
// Planeten haben eigene Farbtöne. Früher: 587 Tagesplan als Weltraum-Reise (Nebula, Einstellung „Tagesplan als Reise“) – Bild malen, Planeten je Abschnitt, Nachholen,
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
  localStorage.setItem("vokabel_einstellungen", JSON.stringify({ sprache: "alle", gelerntSchwelle: 3, oberflaeche: "nebula", lernRegeln: { reise: true, reiseMix: true, arten: ["mc", "karte"] } }));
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
ok(!!(await warteAuf(() => page.evaluate(() => window.__reiseBuehne?.zustand().phase === "warten"), 24000)), "Rakete fliegt zum ersten Planeten");
const g = await page.evaluate(() => JSON.parse(localStorage.getItem("vokabel_reise587")));
const A = g.abschnitte.map(a => a.keys.length), TAG = A.reduce((a, b) => a + b, 0);
ok(g.abschnitte.length >= 2 && g.abschnitte.every(a => a.art === "mix") && Math.max(...A) - Math.min(...A) <= 1, `Abschnitte gemischt, nur nach Menge (${g.abschnitte.map(a => a.art + a.keys.length)})`);
await page.evaluate(() => window.__reiseBuehne.antippen());
const arten = [];
for (let n = 0; n < 30; n++) {
  const art = await warteAuf(() => page.evaluate(() => document.querySelector("[data-mc-knopf]") ? "mc" : document.querySelector("[data-karte-verdeckt]") ? "karte" : null), n ? 3000 : 12000);
  if (!art) break;
  arten.push(art);
  if (art === "mc") await page.evaluate(() => { const f = document.querySelector(".quiz-frage-box")?.textContent || "", n = (f.match(/Wort(\d+)/) || [])[1];
    const ks = [...document.querySelectorAll("[data-mc-knopf]")]; (ks.find(k => k.textContent.trim().startsWith(`word${n}`) && !k.textContent.trim().slice(`word${n}`.length).match(/^\d/)) || ks[0]).click(); });
  else { await page.evaluate(() => document.querySelector(".sektion").click()); await sleep(250);
    await page.evaluate(() => [...document.querySelectorAll(".karte-btn-ja")].find(b => b.textContent.includes("Gewusst"))?.click()); }
  await sleep(1300);
  await page.evaluate(() => [...document.querySelectorAll("button")].find(b => /^Weiter/.test(b.textContent.trim()))?.click());
  if (await page.$("[data-zur-auswertung]")) { await page.evaluate(() => document.querySelector("[data-zur-auswertung]").click()); await sleep(400); }
  if (await page.$("[data-reise]")) break;
}
ok(arten.length >= A[0] && arten.includes("mc") && arten.includes("karte"), `erster Planet: Karte und MC wechseln sich ab (${arten.join(",")})`);
ok(!!(await warteAuf(() => page.$("[data-reise]"), 15000)), "nach dem Planeten zurück in der Reise");
ok(!fehlerSeite.length, `keine Seitenfehler (${fehlerSeite.length})`);
console.log(fehler ? `\n${fehler} FEHLER` : "\nalles OK");
await browser.close();
process.exit(fehler ? 1 : 0);
