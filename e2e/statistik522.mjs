import puppeteer from "puppeteer-core";
import { menueShim } from "./hilfen.mjs";

// 522: Statistik-Tab mit der Rubrik „🎓 Schule“ wie im Quiz-Tab – Schulordner nicht bei den Quiz, Übersicht ohne „＋ Neuer Schulordner“,
// im Schulordner der Tagesplan nur zum Ansehen (ohne Los, ohne Tag-Fenster) und die Zeitleiste; eine Aufgabe laden → zugeklappt „Schule“.
const URL = process.env.APP_URL || "http://localhost:4199/vokabel-app/";
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--no-first-run"] });
const page = await browser.newPage();
await page.setViewport({ width: 390, height: 900 });
await page.evaluateOnNewDocument(menueShim);
page.on("pageerror", e => console.log("PAGEERROR", e.message));
let fehler = 0;
const ok = (cond, msg) => { if (!cond) fehler++; console.log(cond ? "OK  " : "FAIL", msg); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const slots = () => page.evaluate(() => JSON.parse(localStorage.getItem("vokabel_slots") || "null"));
const da = sel => page.evaluate(s => !!document.querySelector(s), sel);
const text = sel => page.evaluate(s => document.querySelector(s)?.textContent.trim() ?? null, sel);
const rubrik = () => page.evaluate(() => document.querySelector("[data-auswahl-umschalter]")?.dataset.auswahlUmschalter);
const zu = async art => {
  for (let i = 0; i < 5 && await rubrik() !== art; i++) {
    await page.evaluate(a => (document.querySelector(`[data-auswahl-stufe="${a}"]`) || document.querySelector("[data-auswahl-umschalter]"))?.click(), art); await sleep(300);
  }
};
const menue = async (sel, aktion) => {
  await page.evaluate(s => { const el = document.querySelector(s); el.scrollIntoView({ block: "center" }); const r = el.getBoundingClientRect();
    el.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: r.x + 10, clientY: r.y + 10 })); }, sel);
  await sleep(350);
  const gibt = await page.evaluate(async a => { const b = window.__aktion(a); if (!b) return false; await b.click(); return true; }, aktion);
  await sleep(500);
  return gibt;
};
const heute = new Date(), zwei = n => String(n).padStart(2, "0");
const iso = d => `${d.getFullYear()}-${zwei(d.getMonth() + 1)}-${zwei(d.getDate())}`;
const inTagen = n => iso(new Date(Date.now() + n * 864e5));

await page.goto(URL);
await page.evaluate((h, t3) => {
  localStorage.clear();
  localStorage.setItem("vokabel_stufen_v1", "1");
  const sp = Object.fromEntries(["E1","E2","E3","D1","D2","i1","i2"].map(t => [t, { name: {E1:"Englisch",D1:"Deutsch"}[t] || "", aktiv: ["E1","D1"].includes(t) }]));
  const vok = (n, p) => Array.from({ length: n }, (_, i) => ({ id: i + 1, E1: { wert: `${p}word${i + 1}`, falsch: [] }, D1: { wert: `${p}Wort${i + 1}`, falsch: [] } }));
  localStorage.setItem("vokabel_liste_l_a", JSON.stringify({ id:"l_a", name:"Unit 1", sprache:"en", spalten: sp, naechste_id: 13, vokabeln: vok(12, "a") }));
  localStorage.setItem("vokabel_listen_index", JSON.stringify([{ id:"l_a", name:"Unit 1", sprache:"en", platz:{z:0,s:0} }]));
  const k = n => ({ listenIds:["l_a"], vokabelAuswahl: Array.from({ length: n }, (_, i) => `l_a__${i + 1}`), bereichTyp:"bereich", quizBereichTyp:"bereich" });
  localStorage.setItem("vokabel_slots", JSON.stringify({ verlauf:[], ordner:[
    { id:"o1", name:"Englisch", platz:{z:0,s:0} },
    { id:"p1", name:"Schule", platz:{z:0,s:1} },
    { id:"s1", name:"Eng 6a", ordner:"p1", platz:{z:0,s:0}, schule:{ seit: 1 } },
    { id:"s2", name:"Franz 6", platz:{z:1,s:0}, schule:{ seit: 1 } },
  ], gespeichert:[
    { id:"g1", name:"Mein Quiz", timestamp:1, konfiguration:k(5), sessionFortschritt:null, ordner:"o1", platz:{z:0,s:0} },
    { id:"a1", name:"Aufgabe", timestamp:1, konfiguration:k(4), sessionFortschritt:null, ordner:"s1", platz:{z:0,s:0}, schule:{ art:"aufgabe", datum:h } },
    { id:"t1", name:"Ex", timestamp:1, konfiguration:k(4), sessionFortschritt:null, ordner:"s1", platz:{z:0,s:1}, schule:{ art:"ex", termin:t3, aufgaben:["a1"], schwerpunkt:"seit", auffrischen:3, generalprobe:true } },
  ] }));
  localStorage.setItem("vokabel_einstellungen", JSON.stringify({ gelerntSchwelle: 3, sprache: "alle" }));
}, iso(heute), inTagen(3));
await page.reload(); await sleep(900);
await page.evaluate(() => { const k = document.querySelector("[data-slot-kopf]"); if (k && k.dataset.slotKopf !== "offen") document.querySelector("[data-slot-kopf-name]")?.click(); }); await sleep(300);
await zu("quiz");

// ── Quiz: keine Schulordner ──
const tab = async name => { await page.evaluate(n => [...document.querySelectorAll(".tab")].find(t => t.textContent.includes(n))?.click(), name); await sleep(600); };
const offen = () => page.evaluate(() => document.querySelector("[data-slot-kopf]")?.dataset.slotKopf === "offen");
const kopf = async soll => { if (await offen() !== soll) { await page.evaluate(() => document.querySelector("[data-slot-kopf-name]")?.click()); await sleep(500); } };
const aktuell = () => page.evaluate(() => document.querySelector("[data-auswahl-stufe][data-aktuell]")?.dataset.auswahlStufe || document.querySelector("[data-auswahl-umschalter]")?.dataset.auswahlUmschalter);

await tab("Statistik");
await kopf(true);
await zu("quiz");
// ── Umschalter und Quiz-Rubrik ──
const stufen = await page.evaluate(() => [...document.querySelectorAll("[data-auswahl-stufe]")].map(e => e.dataset.auswahlStufe).join());
ok(stufen === "quiz,listen,heute,schule", `Statistik: Quiz · Listen · Sammlungen · Schule (${stufen})`);
ok(await da('[data-ordner-id="o1"]') && await da('[data-ordner-id="p1"]') && !(await da('[data-ordner-id="s2"]')), "Quiz: Englisch und Schule-Ordner, nicht der Schulordner Franz 6");
await page.click('[data-ordner-id="p1"]'); await sleep(400);
ok(!(await da('[data-ordner-id="s1"]')), "auch tiefer kein Schulordner");
await page.evaluate(() => document.querySelector("[data-alle-sessions]")?.click()); await sleep(300);

// ── Schule: gleich ein Schulordner (524), nur ansehen ──
await zu("schule");
const kopfSchul = () => page.evaluate(() => document.querySelector("[data-schul-kopf]")?.dataset.schulKopf || null);
ok(await rubrik() === "schule" && !(await da("[data-schul-uebersicht]")) && await kopfSchul() === "s1", `Rubrik Schule: Eng 6a offen, Kopf mit Name (${await kopfSchul()})`);
const punkte = await page.evaluate(async () => { document.querySelector("[data-schul-kopf]")?.closest("button")?.click(); await new Promise(r => setTimeout(r, 350));
  return window.__aktionen().map(b => b.dataset.infoAktion); });
ok(punkte.join("|") === "✓ 🎓 Eng 6a|🎓 Franz 6", `535: Name antippen in der Statistik – nur wechseln (${punkte.join(" | ")})`);
await page.evaluate(async () => { await window.__aktion("🎓 Franz 6")?.click(); }); await sleep(500);
ok(await kopfSchul() === "s2", `gewechselt zu Franz 6 (${await kopfSchul()})`);
await page.evaluate(async () => { document.querySelector("[data-schul-kopf]")?.closest("button")?.click(); await new Promise(r => setTimeout(r, 350)); await window.__aktion("🎓 Eng 6a")?.click(); }); await sleep(500);
ok(await da("[data-plan-nur-ansehen]") && await da("[data-plan-tag]"), "Schulordner offen: Tagesplan mit Säulen");
ok(!(await da("[data-plan-weiter]")) && !(await da("[data-schul-aktionen]")), "ohne Los und ohne ＋ Aufgegeben / ＋ Schulaufgabe");
ok(!(await da("[data-ordner-navi]")), "523: keine Pfad-Zeile unter Schule");
await page.evaluate(() => document.querySelector("[data-schul-ansicht]")?.click()); await sleep(400);   // 548/549: Umschalter links im Kopf
ok(await da("[data-zeitleiste]") && await da('[data-slot-id="a1"]') && !(await da("[data-plan-tag]")), "Aufgabenliste: Zeitleiste mit der Aufgabe, ohne Säulen");

// ── Aufgabe laden → Statistik, zugeklappt „Schule“ ──
await page.click('[data-slot-id="a1"]'); await sleep(800);
await kopf(false);
ok(await da("[data-st-lernstand]") && await page.evaluate(() => document.querySelector("[data-st-anzahl]")?.textContent) === "4", `Statistik der Aufgabe: 4 Vokabeln (${await page.evaluate(() => document.querySelector("[data-st-anzahl]")?.textContent)})`);
ok(await aktuell() === "schule", `zugeklappt: hervorgehoben „Schule“ (${await aktuell()})`);
await page.evaluate(() => document.querySelector('[data-auswahl-stufe="schule"]')?.click()); await sleep(600);
ok(await offen() && await rubrik() === "schule" && await da("[data-zeitleiste]"), "„Schule“ antippen: Auswahl offen im Schulordner der Aufgabe (Aufgabenliste bleibt)");
await page.evaluate(() => document.querySelector("[data-schul-ansicht]")?.click()); await sleep(400);
ok(await da("[data-plan-nur-ansehen]") && !(await da("[data-zeitleiste]")), "Umschalter zurück: Tagesansicht");
// 536: Säulen antippen → Auswertung des ganzen Schulordners
await page.evaluate(() => document.querySelector("[data-plan-heute] button[data-plan-tag]")?.click()); await sleep(900);
const schulSt = await page.evaluate(() => ({ n: document.querySelector("[data-st-anzahl]")?.textContent, fenster: !!document.querySelector("[data-plan-fenster]"),
  name: [...document.querySelectorAll("[data-slot-kopf] *")].some(e => e.textContent.includes("🎓 Eng 6a")) }));
ok(schulSt.n && +schulSt.n >= 4 && !schulSt.fenster && schulSt.name, `536: Säule antippen – Statistik des ganzen Schulordners (${JSON.stringify(schulSt)})`);
await page.evaluate(() => document.querySelector('[data-auswahl-stufe="schule"]')?.click()); await sleep(600);
if (!(await offen())) { await kopf(true); }

// ── zurück zu Quiz, dann Quiz-Tab: dort wieder mit Los ──
await zu("quiz");
ok(await rubrik() === "quiz" && !(await da("[data-plan-nur-ansehen]")) && await da('[data-ordner-id="o1"]'), "Statistik: zurück bei den Quiz");
await zu("schule");
await tab("Quiz"); await kopf(true);
ok(await rubrik() === "schule" && await da("[data-plan-weiter]") && !(await da("[data-plan-nur-ansehen]")), "Quiz-Tab: Schulordner mit Los wie bisher");

// ── 523: Statistik zeigt ein gewöhnliches Quiz; im Quiz-Tab Schule gewählt → in der Statistik auch Schule ──
await tab("Statistik"); await kopf(true); await zu("quiz");
await page.click('[data-ordner-id="o1"]'); await sleep(400); await page.click('[data-slot-id="g1"]'); await sleep(800); await kopf(false);
ok(await aktuell() === "quiz", `Statistik mit „Mein Quiz“: hervorgehoben Quiz (${await aktuell()})`);
await tab("Quiz"); await kopf(true); await zu("schule");
await tab("Statistik");
ok(await aktuell() === "schule", `523: Quiz-Tab bei Schule → Statistik zeigt Schule gewählt (${await aktuell()})`);
ok(await offen() && await da("[data-plan-nur-ansehen]") && await kopfSchul() === "s1", `525: gleich offen im selben Schulordner mit Tagesplan (${await kopfSchul()})`);

await browser.close();
console.log(fehler ? `${fehler} FEHLER` : "ALLES OK");
process.exit(fehler ? 1 : 0);
