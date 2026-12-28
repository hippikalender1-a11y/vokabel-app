import puppeteer from "puppeteer-core";
import { menueShim } from "./hilfen.mjs";

// 518: Tagesplan – Ziel der neuen Wörter fest ab dem Tag der Aufgabe (+ 7 Lerntage, nicht jeden Tag neu ab heute);
// Wunschmenge „Wörter pro Tag“ im Tag-Fenster: Säulen höchstens so hoch, Knopf „9/Tag“ in der Heute-Karte (529: ohne „bis …“), „Aus“;
// mit Schulaufgabe gewinnt der Termin (Tage über der Menge sind markiert).
const URL = process.env.URL || "http://localhost:4199/vokabel-app/";
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--no-first-run"] });
const page = await browser.newPage();
await page.setViewport({ width: 390, height: 900 });
await page.evaluateOnNewDocument(menueShim);
page.on("pageerror", e => console.log("PAGEERROR", e.message));
let fehler = 0;
const ok = (cond, msg) => { if (!cond) fehler++; console.log(cond ? "OK  " : "FAIL", msg); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const zwei = n => String(n).padStart(2, "0");
const iso = d => `${d.getFullYear()}-${zwei(d.getMonth() + 1)}-${zwei(d.getDate())}`;
const tagPlus = n => { const d = new Date(); d.setDate(d.getDate() + n); return iso(d); };
const HEUTE = tagPlus(0);
const W = Array.from({ length: 30 }, (_, i) => [`word${i + 1}`, `Wort${i + 1}`]);

const lade = async (neb, { datum, termin = null, menge = null, tag = null }) => {
  await page.goto(URL);
  await page.evaluate((W, datum, neb, termin, menge, tag) => {
    localStorage.clear();
    localStorage.setItem("vokabel_einstellungen", JSON.stringify({ sprache: "alle", gelerntSchwelle: 3, ...(neb ? { oberflaeche: "nebula" } : {}) }));
    const sp = Object.fromEntries(["E1","E2","E3","D1","D2","i1","i2"].map(t => [t, { name: {E1:"Englisch",D1:"Deutsch"}[t] || "", aktiv: ["E1","D1"].includes(t) }]));
    localStorage.setItem("vokabel_liste_l_en", JSON.stringify({ id:"l_en", name:"Unit 2", sprache:"en", spalten: sp, naechste_id: 31,
      vokabeln: W.map(([e, d], i) => ({ id: i + 1, E1: { wert: e, falsch: [] }, D1: { wert: d, falsch: [] } })) }));
    localStorage.setItem("vokabel_listen_index", JSON.stringify([{ id:"l_en", name:"Unit 2", sprache:"en" }]));
    const keys = W.map((_, i) => `l_en__${i + 1}`);
    const k = { listenIds:["l_en"], vokabelAuswahl: keys, bereichTyp:"bereich", quizBereichTyp:"bereich", quizAusgewaehlt:["D1","E1"], quizFrageTyp:"D1",
      quizAntwortTypenGeordnet:["E1"], quizInfoTypenSession:[], quizSpalteModus:{ E1:"karte" }, quizZeigeInfo:{} };
    const g = [{ id:"a1", name: "Unit 2", timestamp: 1, konfiguration: k, sessionFortschritt: null, ordner:"o1", platz:{z:0,s:0}, schule:{ art:"aufgabe", datum } }];
    if (termin) g.push({ id: "t1", name: "Ex", timestamp: 2, konfiguration: { ...k }, sessionFortschritt: null, ordner: "o1", platz: { z: 1, s: 0 },
      schule: { art: "ex", termin, auffrischen: 2, generalprobe: false, schwerpunkt: "seit", aufgaben: ["a1"] } });
    localStorage.setItem("vokabel_slots", JSON.stringify({ verlauf:[], gespeichert: g,
      ordner:[{ id:"o1", name:"Englisch", platz:{z:0,s:0}, schule:{ seit: 1 }, plan: { ...(menge ? { menge } : {}), ...(tag ? { tag } : {}) } }] }));
  }, W, datum, neb, termin, menge, tag);
  await page.reload(); await sleep(600);
  await page.evaluate(() => [...document.querySelectorAll(".tab")].find(t => t.textContent.includes("Quiz"))?.click()); await sleep(300);
  await page.evaluate(() => { const k = document.querySelector("[data-slot-kopf]"); if (k && k.dataset.slotKopf !== "offen") document.querySelector("[data-slot-kopf-name]")?.click(); }); await sleep(300);
  await page.evaluate(() => document.querySelector('[data-auswahl-stufe="schule"]')?.click()); await sleep(400);
  await page.evaluate(() => document.querySelector('[data-schul-ordner="o1"]')?.click()); await sleep(500);
};
const karte = () => page.evaluate(h => {
  const k = document.querySelector("[data-plan-heute]"), m = k?.querySelector("[data-plan-menge]");
  const tage = [...(k?.querySelectorAll("button[data-plan-tag]") || [])];
  return k && { menge: m?.dataset.planMenge || null, bis: m?.dataset.planNeuBis || null, text: m?.textContent.trim() || null,
    neuHeute: +(tage.find(t => t.dataset.planTag === h)?.dataset.planNeu ?? -1), gesamt: tage.map(t => +t.dataset.planGesamt), ueber: tage.filter(t => t.dataset.planUeber != null).length,
    deckel: k?.querySelectorAll("[data-plan-deckel]").length || 0, braucht: m?.querySelector("[data-plan-braucht]")?.dataset.planBraucht || null };
}, HEUTE);
const ordnerPlan = () => page.evaluate(() => JSON.parse(localStorage.getItem("vokabel_slots")).ordner.find(o => o.id === "o1").plan || {});

for (const neb of [false, true]) {
  const wo = neb ? "Nebula" : "Klassisch";
  // ── Ziel fest: Aufgabe von vorgestern, 30 neue Wörter → Ziel = vorgestern + 7 Lerntage = in 4 Tagen → 5 Lerntage → 6 am Tag ──
  await lade(neb, { datum: tagPlus(-2) });
  let k = await karte();
  ok(k && k.neuHeute === 6 && !k.menge, `${wo}: Ziel fest ab dem Tag der Aufgabe – heute 6 neue statt 5 (${JSON.stringify(k)})`);

  // ── Wunschmenge im Tag-Fenster ──
  await page.click(`[data-plan-heute] [data-plan-tag="${HEUTE}"]`); await sleep(400);
  ok(await page.evaluate(() => !!document.querySelector("[data-plan-menge-feld]") && document.querySelector("[data-plan-menge-wert]")?.dataset.planMengeWert === "0"),
    `${wo}: Tag-Fenster hat „Wörter pro Tag“, aus`);
  await page.click('[data-plan-menge-schritt="+1"]'); await sleep(200);
  const start = await page.evaluate(() => +document.querySelector("[data-plan-menge-wert]").dataset.planMengeWert);
  for (let i = start; i < 9; i++) { await page.click('[data-plan-menge-schritt="+1"]'); await sleep(120); }
  for (let i = start; i > 9; i--) { await page.click('[data-plan-menge-schritt="-1"]'); await sleep(120); }
  const vorschau = await page.evaluate(() => [...document.querySelectorAll("[data-plan-heute] button[data-plan-tag]")].map(t => +t.dataset.planGesamt));
  ok(await page.evaluate(() => document.querySelector("[data-plan-menge-wert]").dataset.planMengeWert) === "9" && vorschau.every(n => n <= 9),
    `${wo}: Wunschmenge 9 – Vorschau höchstens 9 (${vorschau.join(",")}, Start ${start})`);
  ok(await page.evaluate(() => document.querySelector("[data-plan-menge-wert]").value === "9" && ["numeric", "none"].includes(document.querySelector("[data-plan-menge-wert]").inputMode) && document.querySelector("[data-plan-menge-feld] .schul-feld-name").textContent === "Wörter pro Tag"),
    `${wo}: 539 – Feld „Wörter pro Tag“ zeigt nur die Zahl, Zahlentastatur`);
  await page.click("[data-plan-menge-wert]", { clickCount: 3 }); await page.keyboard.type("12"); await sleep(250);
  ok(await page.evaluate(() => document.querySelector("[data-plan-menge-wert]").dataset.planMengeWert) === "12", `${wo}: 539 – Zahl direkt eingeben (12)`);
  await page.click("[data-plan-menge-wert]", { clickCount: 3 }); await page.keyboard.type("9"); await sleep(250);
  // 697: Anteil neuer Wörter
  for (let i = 0; i < 2; i++) { await page.click('[data-plan-anteil-schritt="+1"]'); await sleep(120); } ok(await page.evaluate(() => document.querySelector("[data-plan-neu-anteil]").dataset.planNeuAnteil === "20" && /20 %/.test(document.querySelector("[data-plan-neu-anteil]").textContent)), `${wo}: 697 – „Davon neue“ 20 %`); if (process.env.SHOT) await page.screenshot({ path: `${process.env.SHOT}/plan_${wo}.png` });
  await page.click("[data-plan-uebernehmen]"); await sleep(500); ok((await ordnerPlan()).neuAnteil === 20, `${wo}: 697 – gespeichert`);
  await page.click(`[data-plan-heute] [data-plan-tag="${HEUTE}"]`); await sleep(400); for (let i = 0; i < 2; i++) { await page.click('[data-plan-anteil-schritt="-1"]'); await sleep(120); }
  await page.click("[data-plan-uebernehmen]"); await sleep(500); ok(!("neuAnteil" in await ordnerPlan()), `${wo}: 697 – wieder Auto`);
  k = await karte();
  ok((await ordnerPlan()).menge === 9 && k.menge === "9" && k.text.trim() === "9/Tag", `${wo}: 529 – Heute-Karte zeigt nur „${k.text}“ (ohne „bis …“)`);
  ok(k.deckel >= 5, `${wo}: 526 – Linie „höchstens 9“ in den Säulen (${k.deckel})`);
  ok(k.gesamt.every(n => n <= 9) && k.gesamt.slice(0, 5).every(n => n === 9),
    `${wo}: 529/550 – Lerntage mit 9, ohne Anlauf; steht weniger an, bleibt es weniger (${k.gesamt.join(",")})`);
  // Knopf öffnet das Fenster von heute, „Aus“ → wieder 7 Lerntage
  await page.click("[data-plan-heute] [data-plan-menge]"); await sleep(400);
  ok(await page.evaluate(h => document.querySelector("[data-plan-fenster]")?.dataset.planFenster === h, HEUTE), `${wo}: Knopf öffnet den heutigen Tag`);
  await page.click("[data-plan-menge-aus]"); await sleep(200);
  await page.click("[data-plan-uebernehmen]"); await sleep(500);
  k = await karte();
  ok(!(await ordnerPlan()).menge && !k.menge && k.neuHeute === 6, `${wo}: Aus – kein Knopf, wieder 6 neue (${JSON.stringify(k)})`);

  // ── 519: heute schon begonnen (Tagesaufgabe festgehalten) – die Vorschau zieht beim Ändern sofort mit ──
  const sechs = Array.from({ length: 6 }, (_, i) => `l_en__${i + 1}`);
  await lade(neb, { datum: tagPlus(-2), tag: { datum: HEUTE, keys: sechs, neu: sechs } });
  await page.click(`[data-plan-heute] [data-plan-tag="${HEUTE}"]`); await sleep(400);
  const vorHeute = () => page.evaluate(h => { const t = document.querySelector(`[data-plan-heute] button[data-plan-tag="${h}"]`); return { neu: +t.dataset.planNeu, gesamt: +t.dataset.planGesamt }; }, HEUTE);
  ok((await vorHeute()).neu === 6, `${wo}: 519 – Vorschau zeigt die festgehaltenen 6`);
  ok(!(await page.evaluate(() => !!document.querySelector("[data-plan-neu-schritt]"))), `${wo}: 526 – keine eigene Zahl „Neue Wörter“ mehr im Tag-Fenster`);
  await page.click('[data-plan-menge-schritt="+1"]'); await sleep(150);
  for (let i = 0; i < 10; i++) { await page.click('[data-plan-menge-schritt="-1"]'); await sleep(80); }
  const v = await vorHeute();
  ok(v.gesamt <= 3 && await page.evaluate(() => document.querySelector("[data-plan-menge-wert]").dataset.planMengeWert) === "1"
    || v.gesamt <= +(await page.evaluate(() => document.querySelector("[data-plan-menge-wert]").dataset.planMengeWert)),
    `${wo}: 519 – Wunschmenge kleiner: heutige Säule zieht gleich mit (${JSON.stringify(v)})`);
  await page.click("[data-plan-abbrechen]"); await sleep(300);
  ok((await karte()).neuHeute === 6, `${wo}: 519 – Abbrechen: heute bleibt bei 6`);

  // ── mit Schulaufgabe gewinnt der Termin: Menge 3 reicht nicht ──
  await lade(neb, { datum: HEUTE, termin: tagPlus(8), menge: 3 });
  k = await karte();
  ok(k.ueber > 0 && k.gesamt.some(n => n > 3), `${wo}: Termin gewinnt – ${k.ueber} Tage über der Höchstmenge markiert (${k.gesamt.join(",")})`);
  ok(+k.braucht > 3 && /braucht/.test(k.text), `${wo}: 526 – Knopf zeigt „${k.text}“`);
}

await browser.close();
console.log(fehler ? `${fehler} FEHLER` : "ALLES OK");
process.exit(fehler ? 1 : 0);
