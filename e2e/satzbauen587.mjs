import puppeteer from "puppeteer-core";
import { menueShim } from "./hilfen.mjs";

// 587 Nachtrag: Satz bauen mit mehrteiliger Lösung („a/b/c“) – ein richtiger Satz zählt als ganze Lösung (vorher blieb die Abfrage hängen).
// Läuft über die Reise mit Satz bauen als einziger Antwortart. Früher: 587 Tagesplan als Weltraum-Reise (Nebula, Einstellung „Tagesplan als Reise“) – Bild malen, Planeten je Abschnitt, Nachholen,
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
  localStorage.setItem("vokabel_einstellungen", JSON.stringify({ sprache: "alle", gelerntSchwelle: 3, oberflaeche: "nebula", lernRegeln: { reise: true, arten: ["satzbauen"] } }));
  const sp = Object.fromEntries(["E1","E2","E3","D1","D2","i1","i2"].map(t => [t, { name: {E1:"Englisch",D1:"Deutsch"}[t] || "", aktiv: ["E1","D1"].includes(t) }]));
  localStorage.setItem("vokabel_liste_l_en", JSON.stringify({ id:"l_en", name:"Unit 2", sprache:"en", spalten: sp, naechste_id: 31,
    vokabeln: W.map(([e, d], i) => ({ id: i + 1, E1: { wert: `${e}/catch/fever`, falsch: [] }, D1: { wert: d, falsch: [] },
      ...(i >= 26 ? { fortschritt: { score: 3, letzteAbfrage: "2026-01-01T10:00:00.000Z", stufeSeit: "2026-01-01T10:00:00.000Z" } } : {}) })) }));   // 27–30: gelernt und fällig
  localStorage.setItem("vokabel_listen_index", JSON.stringify([{ id:"l_en", name:"Unit 2", sprache:"en" }]));
  const keys = W.map((_, i) => `l_en__${i + 1}`);
  const k = { listenIds:["l_en"], vokabelAuswahl: keys, bereichTyp:"bereich", quizBereichTyp:"bereich", quizAusgewaehlt:["D1","E1"], quizFrageTyp:"D1",
    quizAntwortTypenGeordnet:["E1"], quizInfoTypenSession:[], quizSpalteModus:{ E1:"karte" }, quizZeigeInfo:{} };
  localStorage.setItem("vokabel_slots", JSON.stringify({ verlauf:[], ordner:[{ id:"o1", name:"Englisch", platz:{z:0,s:0}, schule:{ seit: 1 }, plan: { menge: 16 } }],
    gespeichert:[{ id:"a1", name: "Unit 2", timestamp: 1, konfiguration: k, sessionFortschritt: null, ordner:"o1", platz:{z:0,s:0}, schule:{ art:"aufgabe", datum: heute } }] }));
}, W, HEUTE);
await page.evaluate(async W => {
  const db = await new Promise((res, rej) => { const r = indexedDB.open("vokabel_saetze", 1); r.onupgradeneeded = () => r.result.createObjectStore("saetze"); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  await new Promise(res => { const tx = db.transaction("saetze", "readwrite"), st = tx.objectStore("saetze");
    W.forEach(([e], i) => st.put([{ s: `The baby caught *${e}* today.`, u: "Das Baby bekam es heute." }], `l_en__${i + 1}`)); tx.oncomplete = res; });
  db.close(); }, W);
await page.reload(); await sleep(800);
await page.evaluate(() => [...document.querySelectorAll(".tab")].find(t => t.textContent.includes("Quiz"))?.click()); await sleep(300);
await page.evaluate(() => { const k = document.querySelector("[data-slot-kopf]"); if (k && k.dataset.slotKopf !== "offen") document.querySelector("[data-slot-kopf-name]")?.click(); }); await sleep(300);
await page.evaluate(() => document.querySelector('[data-auswahl-stufe="schule"]')?.click()); await sleep(400); await page.evaluate(() => document.querySelector('[data-schul-ordner="o1"]')?.click()); await sleep(600);

const warteAuf = async (f, ms = 8000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const v = await f(); if (v) return v; await sleep(100); } return null; };
await page.evaluate(() => document.querySelector("[data-plan-weiter]")?.click());
ok(!!(await warteAuf(() => page.$("[data-reise-ueberraschung]"), 12000)), "Reise startet mit der Malfläche");
await page.evaluate(() => document.querySelector("[data-reise-ueberraschung]").click());
ok(!!(await warteAuf(() => page.evaluate(() => window.__reiseBuehne?.zustand().phase === "warten"), 24000)), "Überraschung: Rakete fliegt zum ersten Planeten");
const arten = await page.evaluate(() => JSON.parse(localStorage.getItem("vokabel_reise587")).abschnitte.filter(a => !a.keys.every(k => +k.split("__")[1] > 26)).map(a => a.art));   // 697: die Wiederholungen haben hier alle dieselbe Teil-Lösung, also keine falschen Antworten für den Flug – sie stehen auf einem eigenen Planeten
ok(arten.length && arten.every(a => a === "satzbauen"), `Abschnitte: Satz bauen (${arten})`);
await page.evaluate(() => window.__reiseBuehne.antippen());
ok(!!(await warteAuf(() => page.$("[data-satzbauen]"), 5000)), "Planet antippen: Satz bauen");
let weiter = 0;
for (let n = 0; n < 3; n++) {
  if (!(await warteAuf(() => page.$("[data-satzbauen]"), 3000))) break;
  const zaehler = await page.evaluate(() => document.querySelector("[data-kopf-zaehler]")?.textContent);
  for (const w of ["The", "baby", "caught", null, "today."]) {
    await page.evaluate(w => { const ks = [...document.querySelectorAll("[data-satz-kachel]:not([disabled])")];
      const k = w ? ks.find(b => b.textContent === w) : ks.find(b => /^word/.test(b.textContent)); k?.click(); }, w); await sleep(150);
  }
  await warteAuf(() => page.$(".quiz-antwort-box.richtig"), 5000);   // 713: erst lädt der Zug das letzte Wort ein
  const nachher = await page.evaluate(() => ({ satz: !!document.querySelector("[data-satzbauen]"), zaehler: document.querySelector("[data-kopf-zaehler]")?.textContent, weiter: !!document.querySelector(".quiz-antwort-box.richtig") }));
  if (nachher.weiter || nachher.zaehler !== zaehler) weiter++;
  await page.evaluate(() => (document.querySelector(".karte-btn-ja, [data-weiter-knopf]") || [...document.querySelectorAll("button")].find(b => /^Weiter/.test(b.textContent.trim())))?.click());
  await warteAuf(async () => { await page.evaluate(z => { if (document.querySelector("[data-kopf-zaehler]")?.textContent === z) document.querySelector(".spiel-fuss .app-ende")?.click(); }, zaehler); return (await page.evaluate(() => document.querySelector("[data-kopf-zaehler]")?.textContent)) !== zaehler; }, 9000); await sleep(700);
}
ok(weiter === 3, `drei Sätze mit Lösung „…/catch/fever“: jeder richtige Satz gilt als ganze Lösung, die Abfrage geht weiter (${weiter}/3)`);
ok(!fehlerSeite.length, `keine Seitenfehler (${fehlerSeite.length})`);
console.log(fehler ? `\n${fehler} FEHLER` : "\nalles OK");
await browser.close();
process.exit(fehler ? 1 : 0);
