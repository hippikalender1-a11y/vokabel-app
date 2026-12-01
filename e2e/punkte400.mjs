import puppeteer from "puppeteer-core";
import { menueShim, zuListen } from "./hilfen.mjs";

// 400: Quiz-Einstellungen – „Zu lernen“ lang drücken: Teile Neu · Negativ · Auf einem guten Weg (wie die Filter im Heute-Tab),
// antippen schaltet ein/aus (einer bleibt an), Zahl und Quiz folgen; „Zu lernen“ antippen nur noch an/aus (keine Stufe „Schon geübt“)
const URL = "http://localhost:4199/vokabel-app/";
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--no-first-run"] });
const page = await browser.newPage();
await page.evaluateOnNewDocument(menueShim);
await page.setViewport({ width: 390, height: 844 });
page.on("pageerror", e => console.log("PAGEERROR", e.message));
let fehler = 0;
const ok = (cond, msg) => { if (!cond) fehler++; console.log(cond ? "OK  " : "FAIL", msg); };
const sleep = ms => new Promise(r => setTimeout(r, ms));

const alt = "2026-01-01T10:00:00.000Z";
await page.goto(URL);
await page.evaluate(alt => {
  localStorage.clear(); localStorage.setItem("vokabel_stufen_v1", "1");
  const sp = Object.fromEntries(["E1","E2","E3","D1","D2","i1","i2"].map(t => [t, { name: {E1:"Fremd",D1:"Deutsch"}[t] || "", aktiv: ["E1","D1"].includes(t) }]));
  const f = s => ({ score: s, streak: 0, aufgedecktStreak: 0, letzteAbfrage: alt, stufeSeit: alt });
  // 4 neue, 2 negative, 3 auf einem guten Weg (Score 1)
  const w = [...[1, 2, 3, 4].map(i => [`n${i}`, `Neu${i}`]), ["g1", "Neg1", -2], ["g2", "Neg2", -1], ...[1, 2, 3].map(i => [`w${i}`, `Weg${i}`, 1])];
  localStorage.setItem("vokabel_liste_l_a", JSON.stringify({ id: "l_a", name: "Unit 1", sprache: "en", spalten: sp, naechste_id: w.length + 1,
    vokabeln: w.map(([e, d, sc], i) => ({ id: i + 1, E1: { wert: e, falsch: [] }, D1: { wert: d, falsch: [] }, ...(sc === undefined ? {} : { fortschritt: f(sc) }) })) }));
  localStorage.setItem("vokabel_listen_index", JSON.stringify([{ id: "l_a", name: "Unit 1", sprache: "en", platz: { z: 0, s: 0 } }]));
}, alt);
await page.reload(); await sleep(900);
await zuListen(page);
await page.evaluate(() => document.querySelector('[data-liste-id="l_a"]').click()); await sleep(900);
await page.evaluate(() => { const k = document.querySelector("[data-slot-kopf]"); if (k && k.dataset.slotKopf === "offen") document.querySelector("[data-slot-kopf-name]").click(); }); await sleep(400);

const grund = () => page.evaluate(() => { const b = document.querySelector('[data-schalter-zeile] [data-schalter="grund"]');
  return b && { n: __txt(b).trim(), stufe: b.dataset.filterStufe, label: __txt(b.parentElement.querySelector(".quiz-zeile-label")), teilweise: b.hasAttribute("data-lern-teilweise"),
    titel: __txt(document.querySelector("[data-start-titel]")) }; });
const lang = async () => { await page.evaluate(() => { const b = document.querySelector('[data-schalter-zeile] [data-schalter="grund"]'); const r = b.getBoundingClientRect();
  b.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: r.x + 5, clientY: r.y + 5 })); }); await sleep(400); };
const teile = () => page.evaluate(() => [...document.querySelectorAll("[data-info-panel] [data-schalter^='lern-']")].map(b => `${b.dataset.schalter.slice(5)}:${b.dataset.infoAktion}:${b.dataset.an}`));
const tippTeil = async g => { await page.evaluate(g => document.querySelector(`[data-info-panel] [data-schalter="lern-${g}"]`).click(), g); await sleep(300); };

let g = await grund();
ok(g && g.n === "9" && g.label === "Zu lernen" && g.stufe === "alle" && !g.teilweise, `„Zu lernen“ 9 (4 neue + 2 negative + 3 auf dem Weg) (${JSON.stringify(g)})`);
await lang();
let t = await teile();
ok(t.join("|") === "nie:Neu 4:an|negativ:Negativ 2:an|arbeit:Auf einem guten Weg 3:an", `Lang-Druck: Panel mit den drei Teilen (${t.join("|")})`);
await tippTeil("nie");
t = await teile();
ok(t.join("|") === "nie:Neu 4:aus|negativ:Negativ 2:an|arbeit:Auf einem guten Weg 3:an|alle:Alle Teile:aus", `Neu aus – Panel bleibt offen, „Alle Teile“ dazu (${t.join("|")})`);
g = await grund();
ok(g.n === "5" && g.teilweise && /^0\/5 Vokabeln/.test(g.titel), `Zahl und Quiz: 5 (${JSON.stringify(g)})`);
await tippTeil("arbeit");
g = await grund();
ok(g.n === "2" && /^0\/2 Vokabeln/.test(g.titel), `nur Negativ: 2 (${JSON.stringify(g)})`);
await tippTeil("negativ");
t = await teile();
ok(t.includes("negativ:Negativ 2:an"), `der letzte Teil bleibt an (${t.join("|")})`);
await page.evaluate(() => document.querySelector("[data-info-schliessen]").click()); await sleep(300);
ok(await page.evaluate(() => JSON.parse(localStorage.getItem("vokabel_lern_filter")).join()) === "negativ", "Filter gespeichert");
// antippen: nur an/aus
await page.evaluate(() => document.querySelector('[data-schalter-zeile] [data-schalter="grund"]').click()); await sleep(300);
g = await grund();
ok(g.stufe === "aus", `antippen: aus (${JSON.stringify(g)})`);
await page.evaluate(() => document.querySelector('[data-schalter-zeile] [data-schalter="grund"]').click()); await sleep(300);
g = await grund();
ok(g.stufe === "alle" && g.n === "2", `antippen: wieder an, Teile bleiben (${JSON.stringify(g)})`);
// starten: nur die Negativen
await page.evaluate(() => document.querySelector("[data-start-knopf]").click()); await sleep(800);
const gefragt = [];
for (let i = 0; i < 6; i++) {
  const f = await page.evaluate(() => document.querySelector("[data-karte-frage] .quiz-frage-text")?.textContent.trim());
  if (!f) break; gefragt.push(f);
  await page.evaluate(() => document.querySelector(".sektion[style*='pointer']")?.click()); await sleep(150);
  await page.evaluate(() => [...document.querySelectorAll(".karte-btn-ja")].find(b => /Gewusst/.test(b.textContent))?.click()); await sleep(1300);
}
ok(gefragt.length === 2 && gefragt.every(f => /^Neg/.test(f)), `Quiz fragt nur die 2 Negativen (${gefragt.join(", ")})`);

await browser.close();
console.log(fehler ? `\n${fehler} FEHLER` : "\nALLES OK");
process.exit(fehler ? 1 : 0);
