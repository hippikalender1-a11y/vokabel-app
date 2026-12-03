import puppeteer from "puppeteer-core";
import { slotLaden } from "./hilfen.mjs";
import { auswahlZu } from "./hilfen.mjs";
import { quizEinstellungen, bereichZu } from "./hilfen.mjs";

// Statistik: Lang-Druck auf eine Gruppe des Kreisdiagramms → Menü „Quiz mit n Vokabeln“ → Rückfrage → Quiz mit genau dieser Gruppe
const URL = "http://localhost:4199/vokabel-app/";
const browser = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe",
  headless: true, args: ["--no-first-run"],
});
const page = await browser.newPage();
await page.setViewport({ width: 390, height: 1000 });
page.on("pageerror", e => console.log("PAGEERROR", e.message));
let fehler = 0;
const ok = (cond, msg) => { if (!cond) fehler++; console.log(cond ? "OK  " : "FAIL", msg); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const clickText = async (sel, text, exact = false) => {
  const done = await page.evaluate((sel, text, exact) => {
    const el = [...document.querySelectorAll(sel)].find(e => exact ? e.textContent.trim() === text : e.textContent.trim().includes(text));
    if (el) el.click();
    return !!el;
  }, sel, text, exact);
  // Ende eines Durchlaufs: „Weiter →“ führt zur Quiz-Auswertung mit den Knöpfen
  if (!done && await page.$("[data-zur-auswertung]")) { await page.evaluate(() => document.querySelector("[data-zur-auswertung]").click()); await new Promise(r => setTimeout(r, 300)); return clickText(sel, text, exact); }
  if (!done && await bereichZu(page)) return clickText(sel, text, exact);   // offener Bereich blendet den Rest aus
  if (!done) throw new Error(`nicht gefunden: ${sel} "${text}"`);
  await sleep(300);
};
const menue = async sel => {
  await page.evaluate(sel => {
    const el = document.querySelector(sel); const r = el.getBoundingClientRect();
    el.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: r.x + 10, clientY: r.y + 10 }));
  }, sel);
  await sleep(250);
};
const aktionen = () => page.evaluate(() => [...document.querySelectorAll("[data-info-aktion]")].map(b => b.textContent.trim()));
const titel = () => page.evaluate(() => document.querySelector(".topbar-title")?.textContent.trim());
const frage = () => page.evaluate(() => document.querySelector(".quiz-frage-text")?.textContent.trim());
// alle Karten durchgehen: aufdecken, Gewusst; gefragte Wörter sammeln
const durchlaufen = async () => {
  const gefragt = [];
  for (let i = 0; i < 10; i++) {
    const f = await frage(); if (!f) break;
    gefragt.push(f);
    await page.evaluate(() => document.querySelector(".sektion").click()); await sleep(250);
    const weiter = await page.evaluate(() => { const b = document.querySelector(".karte-btn-ja"); b?.click(); return !!b; });
    if (!weiter) break;
    await sleep(1200);
  }
  return gefragt;
};

const weiterZurAuswertung = async () => { if (await page.$("[data-zur-auswertung]")) { await page.evaluate(() => document.querySelector("[data-zur-auswertung]").click()); await new Promise(r => setTimeout(r, 300)); } };
await page.goto(URL);
await page.evaluate(() => {
  localStorage.clear(); localStorage.setItem("vokabel_test_ohne_tagessperre", "1");
  const sp = Object.fromEntries(["E1","E2","E3","D1","D2","i1","i2"].map(t => [t, { name: {E1:"Französisch",D1:"Deutsch"}[t] || "", aktiv: ["E1","D1"].includes(t) }]));
  const f = s => ({ score: s, streak: 0, aufgedecktStreak: 0, letzteAbfrage: "2026-10-20T10:00:00.000Z" });
  const liste = (id, name, w) => ({ id, name, sprache:"fr", spalten: sp, naechste_id: w.length + 1,
    vokabeln: w.map(([e, d, sc], i) => ({ id:i+1, E1:{wert:e,falsch:[]}, D1:{wert:d,falsch:[]}, ...(sc === null ? {} : { fortschritt: f(sc) }) })) });
  const a = liste("l_a", "Verbes", [["aller","gehen",-5],["venir","kommen",-4],["partir","abfahren",4],["sortir","ausgehen",1]]);
  const b = liste("l_b", "Tiere", [["chat","Katze",-6],["chien","Hund",null]]);
  [a, b].forEach(l => localStorage.setItem("vokabel_liste_" + l.id, JSON.stringify(l)));
  localStorage.setItem("vokabel_listen_index", JSON.stringify([a, b].map(l => ({ id:l.id, name:l.name, sprache:"fr" }))));
});
await page.reload(); await sleep(500); await page.evaluate(() => { const u = document.querySelector('[data-auswahl-umschalter="listen"]'), n = document.querySelector("[data-slot-kopf-name]"); if (u && n && /Liste oder Quiz wählen/.test(n.textContent)) { u.click(); u.click(); } }); await sleep(300);   // 289: Start mit Listen-Auswahl → Quiz
await clickText(".tab", "Statistik"); await sleep(400);

await menue('[data-kreis-gruppe="negativ"]');
let a = await aktionen();
console.log("     Menü:", a.join(" | "));
ok(a.includes("▶ Quiz mit 3 Vokabeln"), "Lang-Druck auf „Negativ“: Menü „Quiz mit 3 Vokabeln“");
await page.evaluate(() => document.querySelector('[data-info-aktion="▶ Quiz mit 3 Vokabeln"]').click()); await sleep(250);
const rf = await page.evaluate(() => document.querySelector("[data-gruppen-quiz]")?.innerText.replace(/\s+/g, " "));
console.log("     Rückfrage:", rf);
ok(/Quiz starten\?/.test(rf || "") && /3 Vokabeln aus „Vergessen“/.test(rf || ""), "Rückfrage erscheint");
await clickText("[data-gruppen-quiz] button", "Abbrechen", true);
ok(!/^\d+ \/ \d+$/.test(await titel() || "") && !(await page.$("[data-gruppen-quiz]")), "Abbrechen: kein Quiz, Statistik bleibt");

await menue('[data-legende="negativ"]');
await page.evaluate(() => document.querySelector('[data-info-aktion="▶ Quiz mit 3 Vokabeln"]').click()); await sleep(250);
await clickText("[data-gruppen-quiz] button", "Starten", true); await sleep(600);
ok(await titel() === "1 / 3", `Quiz läuft mit 3 Vokabeln (${await titel()})`);
const gefragt = await durchlaufen();
console.log("     gefragt:", gefragt.join(", "));
ok(gefragt.length === 3 && ["gehen","kommen","Katze"].every(w => gefragt.includes(w)), "genau die negativen Vokabeln aus beiden Listen");
ok(gefragt[0] === "Katze", "schlechteste zuerst (Katze −6)");

// Gelernt (Score 4 > Standard-Grenze 3) lässt sich trotzdem abfragen
await weiterZurAuswertung(); await page.click("[data-zurueck-statistik]"); await sleep(400);
// 294: wieder alle Vokabeln – Auswahl › lang drücken auf „Alle Quiz“ › „▦ Alle Listen“ (die Zeile „Vokabel-Auswahl“ gibt es nicht mehr)
await page.evaluate(() => { const k = document.querySelector("[data-slot-kopf]"); if (k && k.dataset.slotKopf !== "offen") document.querySelector("[data-slot-kopf-name]").click(); }); await sleep(400);
await page.evaluate(() => (u => { u?.click(); u?.click(); })(document.querySelector('[data-auswahl-umschalter="listen"]'))); await sleep(300);
await menue("[data-alle-sessions]");
await page.evaluate(() => document.querySelector('[data-info-aktion="▦ Alle Listen"]')?.click()); await sleep(500);
await menue('[data-kreis-gruppe="gelernt"]');
await page.evaluate(() => document.querySelector('[data-info-aktion="▶ Quiz mit 1 Vokabel"]').click()); await sleep(250);
await clickText("[data-gruppen-quiz] button", "Starten", true); await sleep(600);
ok(await titel() === "1 / 1" && await frage() === "abfahren", `Gelernt-Gruppe: Quiz mit „abfahren“ (${await titel()} ${await frage()})`);

// ── Gewählte Konfiguration mit Quiz: bleibt erhalten, Runde zählt nicht zum Quiz-Fortschritt ──
await page.evaluate(() => {
  const k = { listenIds:["l_a","l_b"], vokabelAuswahl:[], bereichTyp:"alle", quizAusgewaehlt:["D1","E1"], quizFrageTyp:"D1", quizAntwortTypenGeordnet:["E1"],
    quizInfoTypenSession:[], quizSpalteModus:{E1:"karte"}, quizZeigeInfo:{}, quizModus:"sequenziell", quizReihenfolge:"listennr" };
  localStorage.setItem("vokabel_slots", JSON.stringify({ verlauf:[], gespeichert:[{ id:"g_1", name:"Mein Paket", timestamp:1, konfiguration:k, sessionFortschritt:null, platz:{z:0,s:0} }] }));
  localStorage.removeItem("vokabel_letzter_slot"); localStorage.removeItem("vokabel_session_aktiv");
});
await page.reload(); await sleep(500); await page.evaluate(() => { const u = document.querySelector('[data-auswahl-umschalter="listen"]'), n = document.querySelector("[data-slot-kopf-name]"); if (u && n && /Liste oder Quiz wählen/.test(n.textContent)) { u.click(); u.click(); } }); await sleep(300);   // 289: Start mit Listen-Auswahl → Quiz
await clickText(".tab", "Quiz"); await quizEinstellungen(page);
await page.evaluate(() => { const k = document.querySelector("[data-slot-kopf]"); if (k.dataset.slotKopf !== "offen") k.querySelector("[data-slot-kopf-name]").click(); }); await sleep(300);
await clickText(".slot-chip", "Mein Paket"); await sleep(500); await slotLaden(page);
await clickText("[data-start-knopf]", "");
for (let i = 0; i < 2; i++) {
  await page.evaluate(() => document.querySelector(".sektion").click()); await sleep(250);
  await clickText(".karte-btn-nein", "Nicht gewusst"); await sleep(1200);   // 178: richtig hebt −1…−3 auf 0 – damit „Negativ“ gefüllt bleibt
}
await clickText(".topbar-back", "Pausieren"); await sleep(500);
if (/Zur Übersicht/.test(await page.evaluate(() => document.body.innerText))) await clickText("button", "Zur Übersicht");
await auswahlZu(page);   // 190: Quiz-Auswahl ist offen
await sleep(400);
const fortschritt = () => page.evaluate(() => document.querySelector('[data-anzahl="fortschritt"]')?.textContent.trim());
const vorher = await fortschritt();
console.log("     Quiz vorher:", vorher);

await clickText(".tab", "Statistik"); await sleep(400);
const menueLabel = await page.evaluate(() => {
  const el = document.querySelector('[data-kreis-gruppe="negativ"]'); const r = el.getBoundingClientRect();
  el.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: r.x + 10, clientY: r.y + 10 }));
  return null;
});
await sleep(250);
await page.evaluate(() => document.querySelector("[data-info-aktion]").click()); await sleep(250);
const rf2 = await page.evaluate(() => document.querySelector("[data-gruppen-quiz]")?.innerText.replace(/\s+/g, " "));
console.log("     Rückfrage:", rf2);
ok(/Einmalige Runde/.test(rf2 || "") && /Mein Paket/.test(rf2 || ""), "Rückfrage: einmalige Runde, „Mein Paket“ bleibt");
await clickText("[data-gruppen-quiz] button", "Starten", true); await sleep(600);
ok(/^1 \/ \d+$/.test(await titel() || ""), `Gruppen-Quiz läuft (${await titel()})`);
await durchlaufen();
await clickText("button", "Zur Übersicht"); await sleep(500);
await auswahlZu(page);   // 190: Quiz-Auswahl ist offen
const kopf = await page.evaluate(() => { const k = document.querySelector("[data-slot-kopf]"); return k?.dataset.slotKopf + " " + k?.querySelector("[data-slot-kopf-name]")?.textContent.trim(); });
console.log("     Quiz danach:", kopf, "| Quiz:", await fortschritt());
ok(kopf === "gruen Mein Paket", "Konfiguration „Mein Paket“ bleibt gewählt");
ok(vorher && await fortschritt() === vorher, `Quiz-Fortschritt unverändert (${vorher})`);

// ── Nach der Runde zurück in genau die Statistik, aus der man kam ──
await clickText(".tab", "Statistik"); await sleep(400);
const legendeAus = () => page.evaluate(() => [...document.querySelectorAll("[data-legende]")].filter(b => b.style.textDecoration.includes("line-through")).map(b => b.dataset.legende).join(","));
const vorStat = await page.evaluate(() => document.querySelector("[data-slot-kopf]").dataset.slotKopf + " " + document.querySelector("[data-slot-kopf-name]").textContent.trim());
await page.click('[data-legende="arbeit"]'); await sleep(300);   // Filter setzen: „In Arbeit“ ausblenden
const vorAus = await legendeAus();
await menue('[data-kreis-gruppe="negativ"]');
await page.evaluate(() => document.querySelector("[data-info-aktion]").click()); await sleep(250);
await clickText("[data-gruppen-quiz] button", "Starten", true); await sleep(600);
await durchlaufen();
ok(await page.$("[data-zur-auswertung]") && !(await page.$("[data-zurueck-statistik]")), "Ende der Runde: nur „Weiter →“");
await weiterZurAuswertung();
ok(await page.$("[data-session-auswertung]") && await page.$("[data-zurueck-statistik]"), "Auswertung: Balken und Knopf „Zurück zur Statistik“");
await page.click("[data-zurueck-statistik]"); await sleep(500);
const nachStat = await page.evaluate(() => ({ tab: document.querySelector(".tab.aktiv")?.textContent.trim(),
  kopf: document.querySelector("[data-slot-kopf]").dataset.slotKopf + " " + document.querySelector("[data-slot-kopf-name]").textContent.trim() }));
console.log("     zurück:", JSON.stringify(nachStat), "| ausgeblendet:", await legendeAus());
ok(nachStat.tab === "Statistik" && nachStat.kopf === vorStat, `zurück in der Statistik mit „${vorStat}“`);
ok(vorAus === "arbeit" && await legendeAus() === vorAus, "Filter (In Arbeit ausgeblendet) unverändert");

await browser.close();
console.log(fehler ? `\n${fehler} FEHLER` : "\nALLES OK");
process.exit(fehler ? 1 : 0);
