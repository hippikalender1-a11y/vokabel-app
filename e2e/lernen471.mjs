import puppeteer from "puppeteer-core";
import { menueShim, listeKachelOeffnen, stufeWaehlen } from "./hilfen.mjs";

// 471: Nebula – Listen-Kopf wie die aktuelle Liste (Rolle „Aktuelle Liste“ statt Bestätigen-Farbe), Lernen mit
// Symbolen Pausieren/Start und Klapp-Pfeil, Fenster mit Rundung. Klassisch: ⏸/▶ und ▾ wie bisher.
const URL = "http://localhost:4199/vokabel-app/";
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--no-first-run"] });
const page = await browser.newPage();
await page.evaluateOnNewDocument(menueShim);
await page.setViewport({ width: 390, height: 844 });
page.on("pageerror", e => console.log("PAGEERROR", e.message));
let fehler = 0;
const ok = (cond, msg) => { if (!cond) fehler++; console.log(cond ? "OK  " : "FAIL", msg); };
const sleep = ms => new Promise(r => setTimeout(r, ms));

const lade = async neb => {
  await page.evaluate(neb => {
    localStorage.clear();
    const sp = Object.fromEntries(["E1","E2","E3","D1","D2","i1","i2"].map(t => [t, { name: ({E1:"Englisch",D1:"Deutsch"})[t] || "", aktiv: ["E1","D1"].includes(t) }]));
    const vok = [["the weather","das Wetter"],["brave","mutig"],["a journey","eine Reise"]].map(([e, d], i) => ({ id: i + 1, E1: { wert: e, falsch: [] }, D1: { wert: d, falsch: [] } }));
    localStorage.setItem("vokabel_liste_l_a", JSON.stringify({ id: "l_a", name: "Unit 3", sprache: "en", spalten: sp, naechste_id: 4, vokabeln: vok }));
    localStorage.setItem("vokabel_listen_index", JSON.stringify([{ id: "l_a", name: "Unit 3", sprache: "en", platz: { z: 0, s: 0 } }]));
    localStorage.setItem("vokabel_slots", JSON.stringify({ verlauf: [], ordner: [], gespeichert: [] }));
    localStorage.setItem("vokabel_einstellungen", JSON.stringify({ gelerntSchwelle: 3, sprache: "alle", ...(neb ? { oberflaeche: "nebula" } : {}) }));
  }, neb);
  await page.reload(); await sleep(800);
  await page.evaluate(() => { if (document.querySelector("[data-slot-kopf]")?.dataset.slotKopf !== "offen") document.querySelector("[data-slot-kopf-name]")?.click(); }); await sleep(400);
};
const lernenStarten = async () => {
  await page.evaluate(() => document.querySelector('[data-liste-id="l_a"]')?.click()); await sleep(500);
  await page.evaluate(() => { if (document.querySelector("[data-slot-kopf]")?.dataset.slotKopf === "offen") document.querySelector("[data-slot-kopf-name]")?.click(); }); await sleep(500);
  await stufeWaehlen(page, "lernen"); await sleep(300);
  await page.evaluate(() => document.querySelector("[data-start-knopf]")?.click()); await sleep(1200);
};

await page.goto(URL);

// ── Nebula ──
await lade(true);
await listeKachelOeffnen(page, "l_a"); await sleep(300);
const kopf = await page.evaluate(() => { const k = document.querySelector("[data-liste-kopf-name]"); return k && getComputedStyle(k).backgroundColor; });
ok(kopf === "rgb(18, 48, 90)", `Nebula: Listen-Kopf in der Rolle Aktuelle Liste statt Bestätigen-Farbe (${kopf})`);
await lade(true);
await lernenStarten();
ok(await page.evaluate(() => document.querySelector("[data-lernen-pause] svg.nsym")?.dataset.nsym) === "pausieren", "Nebula: Lernen – Anhalten mit Symbol Pausieren");
await page.evaluate(() => document.querySelector("[data-lernen-pause]").click()); await sleep(300);
ok(await page.evaluate(() => document.querySelector("[data-lernen-pause] svg.nsym")?.dataset.nsym) === "start", "Nebula: angehalten – Weiter mit Symbol Start");
ok(await page.evaluate(() => document.querySelector(".lernen-pausiert svg.nsym")?.dataset.nsym) === "pausieren", "Nebula: Pausen-Zeichen auf der Karte als Symbol");
const k0 = await page.evaluate(() => document.querySelector("[data-lernen-einst-knopf] svg.nsym")?.classList.contains("offen"));
await page.evaluate(() => document.querySelector("[data-lernen-einst-knopf]").click()); await sleep(300);
const k1 = await page.evaluate(() => document.querySelector("[data-lernen-einst-knopf] svg.nsym")?.classList.contains("offen"));
ok(k0 === false && k1 === true, "Nebula: Vorlesen & Pausen – Klapp-Pfeil dreht sich");

// ── Klassisch ──
await lade(false);
await listeKachelOeffnen(page, "l_a"); await sleep(300);
const kKopf = await page.evaluate(() => getComputedStyle(document.querySelector("[data-liste-kopf-name]")).backgroundColor);
ok(kKopf !== "rgb(18, 48, 90)", `Klassisch: Listen-Kopf wie bisher (${kKopf})`);
await lade(false);
await lernenStarten();
ok(await page.evaluate(() => document.querySelector("[data-lernen-pause]")?.textContent) === "⏸", "Klassisch: ⏸ wie bisher");
ok(await page.evaluate(() => /▾/.test(document.querySelector("[data-lernen-einst-knopf]")?.textContent)), "Klassisch: ▾ wie bisher");

await browser.close();
console.log(fehler ? `${fehler} FEHLER` : "ALLES OK");
process.exit(fehler ? 1 : 0);
