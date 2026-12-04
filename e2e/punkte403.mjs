import puppeteer from "puppeteer-core";
import { menueShim, zuListen } from "./hilfen.mjs";

// 403: Vokabel im Quiz markieren (Fähnchen 🚩 auf der Karte, noch einmal antippen hebt auf) – gesammelt in der Stufe „Heute“
// als Kachel „🚩 Markiert“ (aller Listen, auch gelernte); antippen lädt genau die markierten, lang drücken: alle aufheben
const URL = "http://localhost:4199/vokabel-app/";
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--no-first-run"] });
const page = await browser.newPage();
await page.evaluateOnNewDocument(menueShim);
await page.setViewport({ width: 390, height: 844 });
page.on("pageerror", e => console.log("PAGEERROR", e.message));
await page.evaluateOnNewDocument(() => { window.SpeechSynthesisUtterance = class { constructor(t) { this.text = t; } };
  const s = window.speechSynthesis; s.getVoices = () => []; s.speak = () => {}; s.cancel = () => {}; });
let fehler = 0;
const ok = (cond, msg) => { if (!cond) fehler++; console.log(cond ? "OK  " : "FAIL", msg); };
const sleep = ms => new Promise(r => setTimeout(r, ms));

const alt = "2026-01-01T10:00:00.000Z";
await page.goto(URL);
await page.evaluate(alt => {
  localStorage.clear(); localStorage.setItem("vokabel_stufen_v1", "1");
  const sp = Object.fromEntries(["E1","E2","E3","D1","D2","i1","i2"].map(t => [t, { name: {E1:"Fremd",D1:"Deutsch"}[t] || "", aktiv: ["E1","D1"].includes(t) }]));
  const liste = (id, name, n, extra) => ({ id, name, sprache: "en", spalten: sp, naechste_id: n + 1,
    vokabeln: Array.from({ length: n }, (_, i) => ({ id: i + 1, E1: { wert: `${name}${i + 1}`, falsch: [] }, D1: { wert: `${name.toUpperCase()}${i + 1}`, falsch: [] }, ...(extra(i + 1) || {}) })) });
  // Alpha 4: Nr. 4 gelernt (Score 3) und schon markiert; Beta 3: Nr. 2 markiert
  localStorage.setItem("vokabel_liste_l_a", JSON.stringify(liste("l_a", "Alpha", 4, i => i === 4 ? { markiert: alt, fortschritt: { score: 3, letzteAbfrage: alt, stufeSeit: new Date().toISOString() } } : null)));
  localStorage.setItem("vokabel_liste_l_b", JSON.stringify(liste("l_b", "Beta", 3, i => i === 2 ? { markiert: alt } : null)));
  localStorage.setItem("vokabel_listen_index", JSON.stringify([{ id: "l_a", name: "Alpha", sprache: "en", platz: { z: 0, s: 0 } }, { id: "l_b", name: "Beta", sprache: "en", platz: { z: 1, s: 0 } }]));
}, alt);
await page.reload(); await sleep(900);
await zuListen(page);
await page.evaluate(() => document.querySelector('[data-liste-id="l_a"]').click()); await sleep(900);
const kopfZu = async () => { await page.evaluate(() => { const k = document.querySelector("[data-slot-kopf]"); if (k && k.dataset.slotKopf === "offen") document.querySelector("[data-slot-kopf-name]").click(); }); await sleep(400); };
await kopfZu();

// ── Quiz: Fähnchen auf der Karte ──
const raus = async () => { for (let i = 0; i < 4 && await page.evaluate(() => !!document.querySelector(".topbar-back")); i++) {
  await page.evaluate(() => { const z = document.querySelector("[data-zur-uebersicht]") || [...document.querySelectorAll("button")].find(b => b.textContent.trim() === "Zur Übersicht"); if (z) { z.click(); return; }
    const t = [...document.querySelectorAll(".topbar-back")].find(x => !x.hasAttribute("data-quiz-fortsetzen")); t?.click(); }); await sleep(700); } };
await page.evaluate(() => document.querySelector("[data-start-knopf]").click()); await sleep(800);
const fahne = () => page.evaluate(() => ({ f: document.querySelector("[data-karte-frage] [data-markieren]")?.dataset.markieren, frage: document.querySelector("[data-karte-frage] .quiz-frage-text")?.textContent.trim() }));
const gespeichert = () => page.evaluate(() => JSON.parse(localStorage.getItem("vokabel_liste_l_a")).vokabeln.filter(v => v.markiert).map(v => v.id).join());
let f = await fahne();
ok(f.f === "aus", `Karte zeigt das Fähnchen, nicht markiert (${JSON.stringify(f)})`);
const ersteFrage = f.frage;
await page.evaluate(() => document.querySelector("[data-karte-frage] [data-markieren]").click()); await sleep(300);
f = await fahne();
ok(f.f === "an" && f.frage === ersteFrage, `antippen: markiert, die Karte bleibt (${JSON.stringify(f)})`);
const nr = ersteFrage.replace("ALPHA", "");
ok(await gespeichert() === [nr, "4"].sort().join(), `in der Liste gespeichert (${await gespeichert()})`);
await page.evaluate(() => document.querySelector("[data-karte-frage] [data-markieren]").click()); await sleep(300);
ok((await fahne()).f === "aus" && await gespeichert() === "4", `noch einmal: aufgehoben (${await gespeichert()})`);
await page.evaluate(() => document.querySelector("[data-karte-frage] [data-markieren]").click()); await sleep(300);
// beantworten → nächste Karte ist nicht markiert
await page.evaluate(() => document.querySelector(".sektion[style*='pointer']")?.click()); await sleep(150);
await page.evaluate(() => [...document.querySelectorAll(".karte-btn-ja")].find(b => /Gewusst/.test(b.textContent))?.click()); await sleep(1300);
f = await fahne();
ok(f.f === "aus" && f.frage !== ersteFrage, `nächste Karte: nicht markiert (${JSON.stringify(f)})`);
await raus();

// ── Heute: Kachel „🚩 Markiert“ ──
await page.evaluate(() => [...document.querySelectorAll(".tab")].find(t => t.textContent.includes("Quiz"))?.click()); await sleep(400);
await page.evaluate(() => { const k = document.querySelector("[data-slot-kopf]"); if (k && k.dataset.slotKopf !== "offen") document.querySelector("[data-slot-kopf-name]").click(); }); await sleep(400);
for (let i = 0; i < 3 && await page.evaluate(() => document.querySelector("[data-auswahl-umschalter]")?.dataset.auswahlUmschalter) !== "heute"; i++) {
  await page.evaluate(() => document.querySelector("[data-auswahl-umschalter]")?.click()); await sleep(300); }
const kachel = () => page.evaluate(() => { const k = document.querySelector("[data-markiert-kachel]"); return k && { n: k.dataset.markiertKachel, text: k.textContent }; });
let k = await kachel();
ok(k && k.n === "3" && /🚩 Markiert/.test(k.text) && /3 Vokabeln · 2 Listen/.test(k.text), `Heute: „🚩 Markiert“ 3 Vokabeln aus 2 Listen (${JSON.stringify(k)})`);
await page.evaluate(() => document.querySelector("[data-markiert-kachel]").click()); await sleep(900);
await kopfZu();
const titel = await page.evaluate(() => __txt(document.querySelector("[data-start-titel]")));
ok(/^0\/3 Vokabeln/.test(titel), `antippen lädt genau die 3 markierten, auch die gelernte (${titel})`);
const kopf = await page.evaluate(() => document.querySelector("[data-kopf-heute]")?.textContent.trim() || "");
ok(kopf === "🚩 markiert", `Vermerk „🚩 markiert“ statt „📅 heute“ im Kopf (434) (${kopf})`);
await page.evaluate(() => document.querySelector("[data-start-knopf]").click()); await sleep(800);
const gefragt = [];
for (let i = 0; i < 5; i++) {
  const fr = await page.evaluate(() => document.querySelector("[data-karte-frage] .quiz-frage-text")?.textContent.trim());
  if (!fr) break; gefragt.push(fr);
  await page.evaluate(() => document.querySelector(".sektion[style*='pointer']")?.click()); await sleep(150);
  await page.evaluate(() => [...document.querySelectorAll(".karte-btn-ja")].find(b => /Gewusst/.test(b.textContent))?.click()); await sleep(1300);
}
ok(gefragt.sort().join() === [ersteFrage, "ALPHA4", "BETA2"].sort().join(), `Quiz fragt die markierten (${gefragt.join(", ")})`);
await raus();

// ── lang drücken: alle Markierungen aufheben ──
await page.evaluate(() => { const k = document.querySelector("[data-slot-kopf]"); if (k && k.dataset.slotKopf !== "offen") document.querySelector("[data-slot-kopf-name]").click(); }); await sleep(400);
for (let i = 0; i < 3 && await page.evaluate(() => document.querySelector("[data-auswahl-umschalter]")?.dataset.auswahlUmschalter) !== "heute"; i++) {
  await page.evaluate(() => document.querySelector("[data-auswahl-umschalter]")?.click()); await sleep(300); }
await page.evaluate(() => { const b = document.querySelector("[data-markiert-kachel]"); const r = b.getBoundingClientRect();
  b.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: r.x + 5, clientY: r.y + 5 })); }); await sleep(400);
const aufheben = await page.evaluate(() => { const b = [...document.querySelectorAll("[data-info-panel] button")].find(x => /Alle Markierungen aufheben/.test(x.textContent)); b?.click(); return !!b; });
await sleep(400);
k = await kachel();
ok(aufheben && k.n === "0" && /Noch nichts markiert/.test(k.text), `lang drücken › „Alle Markierungen aufheben“ (${JSON.stringify(k)})`);
ok(await page.evaluate(() => ["l_a", "l_b"].every(id => !JSON.parse(localStorage.getItem("vokabel_liste_" + id)).vokabeln.some(v => v.markiert))), "aus allen Listen entfernt");

await browser.close();
console.log(fehler ? `\n${fehler} FEHLER` : "\nALLES OK");
process.exit(fehler ? 1 : 0);
