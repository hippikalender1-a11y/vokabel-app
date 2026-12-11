import puppeteer from "puppeteer-core";
import { menueShim } from "./hilfen.mjs";

// 473: Nebula – Zwischenkarte „Wiederholung“ mit runder Plakette (Kreispfeile) in der Rolle „Warnung“, Text in „Beschriftung“,
// Knöpfe mit Symbolen Start/Abbrechen, Kopfzeile während der Wiederholung mit Nebula-Symbol. Klassisch: wie bisher (gestrichelt, ohne Nebula-Symbole).
const URL = "http://localhost:4199/vokabel-app/";
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--no-first-run"] });
const page = await browser.newPage();
await page.evaluateOnNewDocument(menueShim);
await page.setViewport({ width: 390, height: 844 });
page.on("pageerror", e => console.log("PAGEERROR", e.message));
let fehler = 0;
const ok = (cond, msg) => { if (!cond) fehler++; console.log(cond ? "OK  " : "FAIL", msg); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const SHOT = process.argv[2];

const bisZwischenkarte = async neb => {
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
  await page.evaluate(() => document.querySelector('[data-liste-id="l_a"]')?.click()); await sleep(500);
  await page.evaluate(() => { if (document.querySelector("[data-slot-kopf]")?.dataset.slotKopf === "offen") document.querySelector("[data-slot-kopf-name]")?.click(); }); await sleep(500);
  await page.evaluate(() => document.querySelector("[data-start-knopf]")?.click()); await sleep(800);
  let erste = true;
  for (let i = 0; i < 20 && !(await page.$(".wiederholung-karte")); i++) {
    const knopf = erste ? ".karte-btn-nein" : ".karte-btn-ja";
    if (await page.$(knopf)) { await page.evaluate(k => document.querySelector(k).click(), knopf); erste = false; await sleep(1400); }
    else { await page.evaluate(() => document.querySelector("[data-frei-klick]")?.click()); await sleep(400); }
  }
  return !!(await page.$(".wiederholung-karte"));
};
const farbe = (sel, prop) => page.evaluate((sel, prop) => { const e = document.querySelector(sel); return e ? getComputedStyle(e)[prop] : null; }, sel, prop);

await page.goto(URL);
ok(await bisZwischenkarte(true), "Nebula: Zwischenkarte „Wiederholung“ erscheint nach einer nicht gewussten Vokabel");
if (SHOT) await page.screenshot({ path: `${SHOT}/wdh_nebula.png` });
const n = await page.evaluate(() => ({
  plak: document.querySelector(".wiederholung-plakette svg.nsym")?.dataset.nsym,
  knoepfe: [...document.querySelectorAll(".wiederholung-karte ~ .btn svg.nsym")].map(s => s.dataset.nsym).join(","),
  texte: [...document.querySelectorAll(".wiederholung-karte ~ .btn")].map(b => b.textContent.trim()).join(" | "),
}));
ok(n.plak === "faellig", `Nebula: runde Plakette mit Kreispfeilen (${n.plak})`);
ok(n.knoepfe === "start,abbrechen" && n.texte === "Weiter zur Wiederholung | Wiederholung abbrechen", `Nebula: Knöpfe mit Symbolen, Text unverändert (${n.knoepfe} · ${n.texte})`);
const plakFarbe = await farbe(".wiederholung-plakette", "color");
ok(plakFarbe === "rgb(255, 160, 87)", `Nebula: Plakette in der Rolle „Warnung“ (${plakFarbe})`);
const textFarbe = await farbe(".wiederholung-text", "color");
ok(textFarbe === "rgb(143, 163, 217)", `Nebula: Erklärung in der Rolle „Beschriftung“ (${textFarbe})`);
const rahmen = await farbe(".wiederholung-karte", "borderTopStyle");
ok(rahmen === "solid", `Nebula: Karte mit durchgezogenem Rahmen (${rahmen})`);
await page.evaluate(() => [...document.querySelectorAll("button")].find(b => b.textContent.trim() === "Weiter zur Wiederholung")?.click()); await sleep(600);
const marke = await page.evaluate(() => document.querySelector(".wiederholung-marke svg.nsym")?.dataset.nsym);
ok(marke === "faellig", `Nebula: Kopfzeile „Wiederholung“ mit Nebula-Symbol (${marke})`);

ok(await bisZwischenkarte(false), "Klassisch: Zwischenkarte erscheint");
if (SHOT) await page.screenshot({ path: `${SHOT}/wdh_klassisch.png` });
const k = await page.evaluate(() => ({ nsym: document.querySelectorAll("svg.nsym").length, rahmen: getComputedStyle(document.querySelector(".wiederholung-karte")).borderTopStyle }));
ok(k.nsym === 0 && k.rahmen === "dashed", `Klassisch: gestrichelt, ohne Nebula-Symbole (${k.rahmen}, ${k.nsym})`);

await browser.close();
console.log(fehler ? `${fehler} FEHLER` : "ALLES OK");
process.exit(fehler ? 1 : 0);
