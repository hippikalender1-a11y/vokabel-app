import puppeteer from "puppeteer-core";
import { menueShim } from "./hilfen.mjs";

// 477: Quiz-Tab in Nebula näher am Entwurf – Titel links mit „Trainer“ in der Hauptfarbe, Tabs in einer Leiste, Listen-Kachel mit Buch
// und Trennstrich, große Kacheln Zu lernen / Fällige / Heute mit Beschriftung in der Kachel, dunkle Auswahlknöpfe mit Pfeil (nichts abgeschnitten),
// Start mit Trennstrich, Wellen im Hintergrund; unter 380 px ohne Pfeile. Klassisch: Titel mittig ohne Akzent, keine Wellen.
const URL = "http://localhost:4199/vokabel-app/";
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--no-first-run"] });
const page = await browser.newPage();
await page.evaluateOnNewDocument(menueShim);
page.on("pageerror", e => console.log("PAGEERROR", e.message));
let fehler = 0;
const ok = (cond, msg) => { if (!cond) fehler++; console.log(cond ? "OK  " : "FAIL", msg); };
const sleep = ms => new Promise(r => setTimeout(r, ms));

const lade = async (neb, breite) => {
  await page.setViewport({ width: breite, height: 844 });
  await page.evaluate(neb => {
    localStorage.clear();
    const sp = Object.fromEntries(["E1","E2","E3","D1","D2","i1","i2"].map(t => [t, { name: ({E1:"Englisch",D1:"Deutsch"})[t] || "", aktiv: ["E1","D1"].includes(t) }]));
    const vok = Array.from({ length: 25 }, (_, i) => ({ id: i + 1, E1: { wert: "word" + i, falsch: [] }, D1: { wert: "Wort" + i, falsch: [] },
      ...(i < 6 ? { fortschritt: { score: 3, letzteAbfrage: new Date(Date.now() - 86400e3 * 40).toISOString() } } : {}) }));
    localStorage.setItem("vokabel_liste_l_a", JSON.stringify({ id: "l_a", name: "Eng 6 (2) (576 - 600)", sprache: "en", spalten: sp, naechste_id: 26, vokabeln: vok }));
    localStorage.setItem("vokabel_listen_index", JSON.stringify([{ id: "l_a", name: "Eng 6 (2) (576 - 600)", sprache: "en", platz: { z: 0, s: 0 } }]));
    localStorage.setItem("vokabel_slots", JSON.stringify({ verlauf: [], ordner: [], gespeichert: [] }));
    localStorage.setItem("vokabel_einstellungen", JSON.stringify({ gelerntSchwelle: 3, sprache: "alle", ...(neb ? { oberflaeche: "nebula" } : {}) }));
  }, neb);
  await page.reload(); await sleep(800);
  await page.evaluate(() => [...document.querySelectorAll(".tab")].find(x => x.textContent.includes("Quiz"))?.click()); await sleep(400);
  await page.evaluate(() => { if (document.querySelector("[data-slot-kopf]")?.dataset.slotKopf !== "offen") document.querySelector("[data-slot-kopf-name]")?.click(); }); await sleep(400);
  await page.evaluate(() => document.querySelector('[data-liste-id="l_a"]')?.click()); await sleep(300);
  await page.evaluate(() => { if (document.querySelector("[data-slot-kopf]")?.dataset.slotKopf === "offen") document.querySelector("[data-slot-kopf-name]")?.click(); }); await sleep(900);
};
const stil = (sel, eig, pseudo = null) => page.evaluate((s, e, p) => { const el = document.querySelector(s); return el ? getComputedStyle(el, p)[e] : null; }, sel, eig, pseudo);

await page.goto(URL);
for (const breite of [390, 360]) {
  await lade(true, breite);
  const ab = await page.evaluate(() => [...document.querySelectorAll(".quiz-zeile-knopf, .start-knopf b, .topbar-title, .tab")]
    .filter(e => e.scrollWidth > e.clientWidth + 1).map(e => e.textContent.trim().slice(0, 20)));
  ok(ab.length === 0, `Nebula ${breite} px: nichts abgeschnitten (${ab.join(" | ") || "–"})`);
}
await lade(true, 390);
ok(await page.evaluate(() => document.querySelector(".topbar-title .titel-akzent")?.textContent) === "Trainer" && await stil(".topbar-title", "textAlign") === "left",
  "Nebula: Titel links, „Trainer“ hervorgehoben");
ok(await stil(".titel-akzent", "color") === "rgb(0, 230, 214)", "Nebula: „Trainer“ in der Hauptfarbe");
ok(await stil(".tabs", "borderTopStyle") === "solid" && parseFloat(await stil(".tabs", "borderTopLeftRadius")) > 100, "Nebula: Tabs in einer runden Leiste");
ok(await page.evaluate(() => document.querySelector(".slot-kopf-kachel svg.kopf-symbol")?.dataset.nsym) === "vokabeln", "Nebula: Listen-Kachel mit Buch");
ok(await page.evaluate(() => document.querySelector(".slot-kopf-anzahl svg.kopf-pfeil")?.dataset.nsym) === "klappe", "Nebula: „Alle“ mit Pfeil");
ok(await stil(".slot-kopf.gruen .slot-kopf-anzahl", "borderLeftStyle") === "solid", "Nebula: Trennstrich vor der Anzahl");
const kach = await page.evaluate(() => [...document.querySelectorAll(".schalter-zeile[data-schalter-zeile] .quiz-zeile-zelle")].map(z => {
  const k = z.querySelector(".quiz-zeile-knopf").getBoundingClientRect(), l = z.querySelector(".quiz-zeile-label").getBoundingClientRect();
  return { h: Math.round(k.height), drin: l.top >= k.top && l.bottom <= k.bottom };
}));
ok(kach.length === 3 && kach.every(k => k.h >= 44 && k.h <= 56 && k.drin), `Nebula: drei Filterfelder (483: klein), Beschriftung im Feld (${JSON.stringify(kach)})`);
ok(await stil("[data-reihenfolge]", "content", "::after") === '""' && await stil("[data-reihenfolge]", "width", "::after") === "11px", "Nebula: Auswahlknopf mit Pfeil rechts");   // 488: Lern-Modus entfällt
ok(await stil("[data-start-knopf]", "content", "::before") === '""', "Nebula: Start mit Trennstrich");
ok(await stil("body", "content", "::before") === '""' && await stil("body", "content", "::after") === '""', "Nebula: Wellen im Hintergrund");
const anim = `${await stil("body", "animationName", "::before")}/${await stil("body", "animationName", "::after")}`, deck = await stil("body", "opacity", "::before");
ok(anim === "welleLaufOben, welleAtmen/welleLaufUnten, welleAtmen" && parseFloat(deck) <= 0.5, `478/479: Wellen laufen und atmen, abgeschwächt (${anim}, Deckkraft ${deck})`);
const lage1 = await stil("body", "maskPosition", "::after"); await sleep(1500); const lage2 = await stil("body", "maskPosition", "::after");
ok(lage1 !== lage2, `479: Wellen laufen durchs Bild (${lage1} → ${lage2})`);
await page.evaluate(() => document.querySelector("[data-reihenfolge]")?.click()); await sleep(400);
ok(await stil("[data-reihenfolge]", "content", "::after") === "none" || await stil("[data-reihenfolge]", "content", "::after") === "normal", "Nebula: aufgeklappt („Bestätigen“) ohne Pfeil");

await lade(false, 390);
ok(await page.evaluate(() => !document.querySelector(".titel-akzent") && !document.querySelector(".kopf-symbol, .kopf-pfeil")) && await stil(".topbar-title", "textAlign") === "left" /* 583 */
  && await stil("body", "content", "::before") !== '""', "Klassisch: Titel links (583), ohne Buch, Pfeil und Wellen");

await browser.close();
console.log(fehler ? `${fehler} FEHLER` : "ALLES OK");
process.exit(fehler ? 1 : 0);
