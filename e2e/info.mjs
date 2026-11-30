import puppeteer from "puppeteer-core";
import { quizEinstellungen, listenZu, listeWaehlen } from "./hilfen.mjs";

const URL = "http://localhost:4199/vokabel-app/";
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--no-first-run"] });
const page = await browser.newPage();
await page.setViewport({ width: 820, height: 1100, hasTouch: true });
page.on("pageerror", e => console.log("PAGEERROR", e.message));
let fehler = 0;
const ok = (cond, msg) => { if (!cond) fehler++; console.log(cond ? "OK  " : "FAIL", msg); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const tafel = () => page.evaluate(() => {
  const t = document.querySelector('[data-info-blase]');
  if (!t) return null;
  const r = t.parentElement.getBoundingClientRect();
  return { text: t.firstElementChild.textContent, oben: r.top < innerHeight / 2, top: r.top, bottom: r.bottom, left: r.left, right: r.right, h: innerHeight };
});
const mitte = sel => page.evaluate(sel => { const r = (typeof sel === "string" ? document.querySelector(sel) : null)?.getBoundingClientRect(); return r ? { x: r.x + r.width / 2, y: r.y + r.height / 2 } : null; }, sel);
const knopfMitte = text => page.evaluate(t => { const b = [...document.querySelectorAll("button")].find(x => x.textContent.trim() === t); const r = b?.getBoundingClientRect(); return r ? { x: r.x + r.width / 2, y: r.y + r.height / 2 } : null; }, text);
const cdp = await page.createCDPSession();
const langDruecken = async (p) => {
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: p.x, y: p.y }] });
  await sleep(700);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await sleep(500);
};

await page.goto(URL);
await page.evaluate(() => {
  localStorage.clear();
  const sp = Object.fromEntries(["E1","E2","E3","D1","D2","i1","i2"].map(t => [t, { name: {E1:"Französisch",D1:"Deutsch"}[t] || "", aktiv: ["E1","D1"].includes(t) }]));
  const l = { id:"l_fr", name:"Verbes", sprache:"fr", spalten: sp, naechste_id:4, vokabeln: [
    { id:1, E1:{wert:"aller",falsch:[]}, D1:{wert:"gehen",falsch:[]} }, { id:2, E1:{wert:"venir",falsch:[]}, D1:{wert:"kommen",falsch:[]} },
    { id:3, E1:{wert:"voir",falsch:[]}, D1:{wert:"sehen",falsch:[]} } ] };
  localStorage.setItem("vokabel_liste_l_fr", JSON.stringify(l));
  localStorage.setItem("vokabel_listen_index", JSON.stringify([{ id:"l_fr", name:l.name, sprache:"fr" }]));
  // nur die Erklärung selbst prüfen (ohne „🎨 Farbe ändern“ darunter – eigener Test: farbrollen)
  localStorage.setItem("vokabel_einstellungen", JSON.stringify({ wiederholTage:[3650,3650,3650,3650], farbeImMenue: false }));
});
await page.reload(); await sleep(500); await page.evaluate(() => { const u = document.querySelector('[data-auswahl-umschalter="listen"]'), n = document.querySelector("[data-slot-kopf-name]"); if (u && n && /Liste oder Quiz wählen/.test(n.textContent)) { u.click(); u.click(); } }); await sleep(300);   // 289: Start mit Listen-Auswahl → Quiz
await page.evaluate(() => [...document.querySelectorAll(".tab")].find(t => t.textContent === "Quiz").click()); await sleep(200); await quizEinstellungen(page);
await listeWaehlen(page, "Verbes"); await sleep(300);
await listenZu(page);   // Listen-Auswahl zu → Quiz-Optionen sichtbar

// 1) Langes Drücken (oben) → Tafel unten, bleibt nach dem Loslassen
const bereich = await page.evaluate(() => { const b = document.querySelector("[data-reihenfolge]"); const r = b?.getBoundingClientRect(); return r ? { x: r.x + r.width / 2, y: r.y + r.height / 2 } : null; });   // 298: statt „Bereich“ (Zeile gibt es nicht mehr) die Reihenfolge
await langDruecken(bereich);
let t = await tafel();
console.log("     Tafel:", JSON.stringify(t));
// 114: Tafel weg vom Finger – Finger unten → Tafel oben am Rand, sonst unten am Rand; der Finger liegt nicht unter der Tafel
const amFinger = (t, p) => t && !(p.y >= t.top && p.y <= t.bottom) && (p.y > t.h / 2 ? Math.abs(t.top - 12) < 3 : Math.abs(t.bottom - (t.h - 12)) < 3);
ok(t && /Reihenfolge|Schlechteste|Zufällig/.test(t.text) && amFinger(t, bereich), "Lang drücken: Sprechblase weg vom Finger (andere Bildschirmhälfte), bleibt nach dem Loslassen");
const bereichAktiv = await page.evaluate(() => [...document.querySelectorAll(".toggle-opt")].some(b => b.textContent.trim() === "Zufällig" && b.offsetParent));
ok(!bereichAktiv, "Lang drücken führt die Aktion nicht aus");
{ const p = await page.evaluate(() => { const r = document.querySelector(".topbar-title").getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
  await page.mouse.click(p.x, p.y); await sleep(300); }   // 274: freie Stelle (bei 400/600 liegt jetzt die Schalter-Zeile)
ok(!(await tafel()), "Antippen irgendwo schließt die Tafel");

// 2) Info-Modus
await page.evaluate(() => document.querySelector(".info-schalter").click()); await sleep(300);
ok(await page.evaluate(() => document.body.classList.contains("info-modus")), "ⓘ schaltet den Info-Modus ein");
const markiert = await page.evaluate(() => getComputedStyle(document.querySelector("[data-info]")).outlineStyle);
ok(markiert === "dashed", "Erklärbare Elemente sind gestrichelt markiert");
await page.evaluate(() => document.querySelector("[data-reihenfolge]").click()); await sleep(300);
t = await tafel();
ok(t && !(await page.evaluate(() => [...document.querySelectorAll(".toggle-opt")].some(b => b.textContent.trim() === "Zufällig" && b.offsetParent))), "Info-Modus: Antippen erklärt statt auszuführen");
await page.evaluate(() => document.querySelector("[data-abfragemodus]")?.click()); await sleep(300);
const t2 = await tafel();
ok(t2 && t2.text !== t.text, "Info-Modus: anderes Element antippen zeigt dessen Erklärung");
await page.screenshot({ path: "info_modus.png" });
ok(!(await page.evaluate(() => [...document.querySelectorAll("button")].some(x => /Info-Modus beenden/.test(x.textContent)))), "371: kein eigener „Info-Modus beenden“-Knopf");
await page.evaluate(() => document.querySelector(".info-schalter").click()); await sleep(300);
ok(!(await page.evaluate(() => document.body.classList.contains("info-modus"))) && !(await tafel()), "ⓘ oben: Modus aus, Tafel weg");
await page.evaluate(() => document.querySelector("[data-reihenfolge]").click()); await sleep(300);
ok(await page.evaluate(() => [...document.querySelectorAll(".toggle-opt")].some(b => b.textContent.trim() === "Zufällig" && b.offsetParent)), "Danach funktionieren Knöpfe wieder normal (Reihenfolge öffnet sich)");

// 3) Im Quiz (bisher keine Erklärung möglich): Lang drücken unten → Tafel OBEN
await page.evaluate(() => document.querySelector("[data-reihenfolge]")?.click()); await sleep(300);   // Reihenfolge wieder zu
await page.evaluate(() => document.querySelector("[data-start-knopf]").click()); await sleep(500);
await page.evaluate(() => document.querySelector(".sektion[style*='pointer']")?.click()); await sleep(300);
const gewusst = await page.evaluate(() => { const b = [...document.querySelectorAll(".karte-btn")].find(x => /Gewusst/.test(x.textContent) && !/Nicht/.test(x.textContent)); const r = b.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
const g2 = await page.evaluate(() => { const b = [...document.querySelectorAll(".karte-btn")].find(x => /Gewusst/.test(x.textContent) && !/Nicht/.test(x.textContent)); const r = b.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, h: innerHeight }; });
await langDruecken(g2);
t = await tafel();
console.log("     Quiz-Tafel:", JSON.stringify(t), "Knopf y", Math.round(g2.y), "von", g2.h);
ok(t && /richtig/i.test(t.text) && amFinger(t, g2), "Im Quiz: Erklärung erscheint weg vom Finger");

await browser.close();
console.log(fehler ? `\n${fehler} FEHLER` : "\nALLES OK");
process.exit(fehler ? 1 : 0);
