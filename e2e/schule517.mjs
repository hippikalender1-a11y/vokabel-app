import puppeteer from "puppeteer-core";
import { menueShim } from "./hilfen.mjs";

// 517: Rubrik „🎓 Schule“ neben Quiz · Listen · Sammlungen (nur im Quiz-Tab): Schulordner stehen nur dort (flach, mit Pfad,
// Aufgaben und nächster Schulaufgabe), nicht mehr bei den Quiz; ein Schulordner öffnet sich darin mit Plan und Zeitleiste.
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
ok(await rubrik() === "quiz", `Rubrik Quiz (${await rubrik()})`);
ok(await page.evaluate(() => [...document.querySelectorAll("[data-auswahl-stufe]")].map(e => e.dataset.auswahlStufe).join()) === "quiz,listen,heute,schule" || !(await da("[data-auswahl-stufe]")),
  "Umschalter: Quiz · Listen · Sammlungen · Schule");
ok(await da('[data-ordner-id="o1"]') && await da('[data-ordner-id="p1"]') && !(await da('[data-ordner-id="s2"]')), "Quiz zeigt Englisch und Schule-Ordner, nicht den Schulordner Franz 6");
await page.click('[data-ordner-id="p1"]'); await sleep(400);
ok(!(await da('[data-ordner-id="s1"]')), "auch tiefer kein Schulordner (Eng 6a in „Schule“)");
await page.evaluate(() => document.querySelector("[data-alle-sessions]")?.click()); await sleep(300);

// ── Schule: Übersicht ──
await zu("schule");
ok(await rubrik() === "schule" && await da("[data-schul-uebersicht]"), "Rubrik Schule: Übersicht der Schulordner");
const liste = await page.evaluate(() => [...document.querySelectorAll("[data-schul-ordner]")].map(b => [b.dataset.schulOrdner, b.textContent]));
ok(liste.map(x => x[0]).join() === "s1,s2", `beide Schulordner flach (${liste.map(x => x[0]).join()})`);
ok(/1 Aufgabe/.test(liste[0]?.[1]) && /Ex /.test(liste[0]?.[1]) && /Schule/.test(liste[0]?.[1]), `Eng 6a: Aufgaben, nächste Ex, Pfad (${liste[0]?.[1]})`);
await page.click('[data-schul-ordner="s1"]'); await sleep(500);
ok(await da("[data-schul-aktionen]") && await da("[data-zeitleiste]"), "Schulordner offen: Plan-Knöpfe und Zeitleiste");
const pfad = await page.evaluate(() => [...document.querySelectorAll("[data-ordner-navi] [data-ordner-pfad] button")].map(b => b.textContent.trim()));
ok(pfad.join(" | ") === "← 🎓 Schule | 🎓 Eng 6a", `Pfad ab dem Schulordner (${pfad.join(" | ")})`);
await page.click("[data-alle-schule]"); await sleep(400);
ok(await da("[data-schul-uebersicht]"), "„← 🎓 Schule“ führt zur Übersicht");

// ── neuer Schulordner ──
await page.click("[data-schul-ordner-neu]"); await sleep(200);
ok(await page.evaluate(() => document.querySelector("[data-schul-ordner-anlegen]")?.disabled) === true, "＋ ohne Namen gesperrt");
await page.type("[data-schul-ordner-name]", "Latein 6"); await page.click("[data-schul-ordner-anlegen]"); await sleep(500);
const neu = (await slots()).ordner.find(o => o.name === "Latein 6");
ok(neu?.schule && !neu.ordner && await da("[data-schul-aktionen]") && /Latein 6/.test(await text("[data-ordner-navi]") || ""), "Latein 6 angelegt und geöffnet");

// ── zurück zu Quiz ──
await zu("quiz");
ok(await rubrik() === "quiz" && !(await da("[data-schul-aktionen]")) && await da('[data-ordner-id="o1"]') && !(await da(`[data-ordner-id="${neu?.id}"]`)), "Quiz: oberste Ebene ohne Schulordner");

// ── Ordner zum Schulordner machen → unter Schule ──
ok(await menue('[data-ordner-id="o1"]', "🎓 Schulordner"), "Menü „🎓 Schulordner“");
ok(await rubrik() === "schule" && await da("[data-schul-aktionen]") && /Englisch/.test(await text("[data-ordner-navi]") || ""), `Englisch jetzt unter Schule geöffnet (${await rubrik()})`);
await page.evaluate(() => [...document.querySelectorAll("[data-ordner-navi] button")].find(b => b.textContent.includes("Englisch"))
  ?.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: 50, clientY: 50 }))); await sleep(350);
await page.evaluate(async () => { const b = window.__aktion("🎓 Kein Schulordner mehr"); if (b) await b.click(); }); await sleep(500);
ok(await rubrik() === "quiz" && !(await da("[data-schul-aktionen]")), `„Kein Schulordner mehr“: wieder unter Quiz (${await rubrik()})`);

// ── Statistik: 522 – auch dort Schule (eigener Test statistik522) ──
await page.evaluate(() => [...document.querySelectorAll(".tab")].find(t => t.textContent.includes("Statistik"))?.click()); await sleep(600);
const stat = await page.evaluate(() => [...document.querySelectorAll("[data-auswahl-stufe]")].map(e => e.dataset.auswahlStufe).join());
ok(stat.includes("schule"), `Statistik mit Schule (${stat || "–"})`);

await browser.close();
console.log(fehler ? `${fehler} FEHLER` : "ALLES OK");
process.exit(fehler ? 1 : 0);
