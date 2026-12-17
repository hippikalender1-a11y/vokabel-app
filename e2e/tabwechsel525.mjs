import puppeteer from "puppeteer-core";
import { menueShim } from "./hilfen.mjs";

// 525: offene Schule bleibt beim Wechsel zwischen Quiz- und Statistik-Tab offen (derselbe Schulordner, Tagesplan); andere Rubriken klappen wie bisher zu.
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
const kopfSchul = () => page.evaluate(() => document.querySelector("[data-schul-kopf]")?.dataset.schulKopf || null);

// ── normales Quiz in beiden Tabs geladen (wie bei „Eng 5“) ──
await kopf(true); await zu("quiz");
await page.evaluate(() => document.querySelector('[data-ordner-id="o1"]')?.click()); await sleep(400); await page.click('[data-slot-id="g1"]'); await sleep(800);
await tab("Quiz"); await kopf(true); await zu("quiz");
await page.evaluate(() => document.querySelector('[data-ordner-id="o1"]')?.click()); await sleep(400); await page.click('[data-slot-id="g1"]'); await sleep(800);

// ── Quiz-Tab: Schule offen → Statistik: Schule offen mit Tagesplan ──
await kopf(true); await zu("schule");
ok(await offen() && await kopfSchul() === "s1" && await da("[data-plan-weiter]"), `Quiz-Tab: Schule offen, Eng 6a mit Los (${await kopfSchul()})`);
await tab("Statistik");
ok(await offen(), "Statistik: Auswahl bleibt offen");
ok(await rubrik() === "schule" && await kopfSchul() === "s1", `Statistik: Schule, Kopf Eng 6a (${await rubrik()}, ${await kopfSchul()})`);
ok(await da("[data-plan-nur-ansehen]") && await da("[data-plan-tag]"), "Statistik: Tagesplan mit Säulen (nur ansehen)");

// ── anderer Schulordner in der Statistik → zurück im Quiz-Tab derselbe, offen ──
await page.evaluate(async () => { document.querySelector("[data-schul-kopf]")?.closest("button")?.click(); await new Promise(r => setTimeout(r, 350)); await window.__aktion("🎓 Franz 6")?.click(); }); await sleep(500);
await kopf(true);
ok(await kopfSchul() === "s2", `Statistik: zu Franz 6 gewechselt (${await kopfSchul()})`);
await tab("Quiz");
ok(await offen() && await rubrik() === "schule" && await kopfSchul() === "s2" && await da("[data-schul-ansicht]") && !(await da("[data-plan-nur-ansehen]")), `Quiz-Tab: offen bei Franz 6 (Schulordner zum Bearbeiten) (${await kopfSchul()})`);

// ── andere Tabs und andere Rubriken: wie bisher zu ──
await tab("Einstellungen"); await tab("Quiz");
ok(await offen() && await kopfSchul() === "s2", `über Einstellungen: Quiz-Tab öffnet im Schulordner wie bisher (506) (${await kopfSchul()})`);
await kopf(true); await zu("quiz");
await tab("Statistik");
ok(!(await offen()), "Rubrik Quiz: Wechsel in die Statistik klappt zu wie bisher");

await browser.close();
console.log(fehler ? `${fehler} FEHLER` : "ALLES OK");
process.exit(fehler ? 1 : 0);
