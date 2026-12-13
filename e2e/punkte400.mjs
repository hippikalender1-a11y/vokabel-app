import puppeteer from "puppeteer-core";
import { menueShim, zuListen } from "./hilfen.mjs";

// 400/404: Quiz-Einstellungen – „Zu lernen“ lang drücken klappt darunter die Teile auf (wie Lern-Modus, der Rest ist ausgeblendet):
// Neu · Auf einem guten Weg · Negativ in einer Zeile;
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
  return b && { n: __txt(b.querySelector(".zeile1") || b).trim(), filter: b.querySelector("[data-lern-filter-text]")?.textContent || null, stufe: b.dataset.filterStufe, label: __txt(b.parentElement.querySelector(".quiz-zeile-label")), teilweise: b.hasAttribute("data-lern-teilweise"),
    titel: __txt(document.querySelector("[data-start-titel]")) }; });
const lang = async () => { await page.evaluate(() => { const b = document.querySelector('[data-schalter-zeile] [data-schalter="grund"]'); const r = b.getBoundingClientRect();
  b.click(); }); await sleep(400); };   // 405: antippen (nicht mehr lang drücken)
const teile = () => page.evaluate(() => [...document.querySelectorAll("[data-lern-teile] [data-lern-teil]")].map(b => `${b.dataset.lernTeil}:${b.textContent.trim()}:${b.dataset.an}`));
const tippTeil = async g => { await page.evaluate(g => document.querySelector(`[data-lern-teile] [data-lern-teil="${g}"]`).click(), g); await sleep(300); };
const sicht = () => page.evaluate(() => { const t = [...document.querySelectorAll("[data-lern-teile] [data-lern-teil]")].map(b => Math.round(b.getBoundingClientRect().top));
  return { zeile1: !!document.querySelector("[data-abfragemodus]"), start: !!document.querySelector("[data-start-knopf]"), eineZeile: t.length === 3 && new Set(t).size === 1,
    knopf: __txt(document.querySelector('[data-schalter-zeile] [data-schalter="grund"]')).trim(), panel: !!document.querySelector("[data-info-panel]") }; });

const hoehen = () => page.evaluate(() => [...document.querySelectorAll("[data-schalter-zeile] .quiz-zeile-knopf")].map(b => Math.round(b.getBoundingClientRect().height)).join(","));
const hoeheVorher = await hoehen();
let g = await grund();
ok(g && g.n === "9" && g.label === "Zu lernen" && g.stufe === "alle" && !g.teilweise && !g.filter, `„Zu lernen“ 9 (4 neue + 2 negative + 3 auf dem Weg) (${JSON.stringify(g)})`);
await lang();
let t = await teile();
ok(t.join("|") === "nie:Neu 4:an|negativ:Vergessen 2:an|arbeit:Gewusst 3:an", `Antippen: die drei Teile klappen darunter auf (${t.join("|")})`);
let v = await sicht();
ok(v.eineZeile && !v.zeile1 && !v.start && !v.panel && v.knopf === "Bestätigen", `in einer Zeile, der Rest ausgeblendet, kein Panel, Knopf „Bestätigen“ (${JSON.stringify(v)})`);
const hell = await page.evaluate(() => { const t = document.createElement("div"); t.style.background = "var(--bestaetigen)"; document.body.appendChild(t);
  const soll = getComputedStyle(t).backgroundColor; t.remove(); return { soll, ist: getComputedStyle(document.querySelector('[data-schalter-zeile] [data-schalter="grund"]')).backgroundColor }; });
ok(hell.ist === hell.soll, `407: „Bestätigen“ hervorgehoben in der Bestätigen-Farbe (${JSON.stringify(hell)})`);
await tippTeil("nie");
t = await teile();
ok(t.join("|") === "nie:Neu 4:aus|negativ:Vergessen 2:an|arbeit:Gewusst 3:an", `Neu aus – bleibt aufgeklappt (${t.join("|")})`);
await tippTeil("arbeit");
const farben = await page.evaluate(() => [...document.querySelectorAll("[data-lern-teile] [data-lern-teil]")].map(b => { const c = getComputedStyle(b); return `${b.dataset.an}:${c.backgroundColor}:${c.color}`; }));
ok(farben[2].split(":")[1] !== farben[1].split(":")[1] && farben[2].split(":")[2] !== farben[1].split(":")[2],   /* 416: Neu · Vergessen (an) · Gewusst (aus) */ `an gefüllt mit heller Schrift, aus hell mit dunkler (${farben.join(" | ")})`);
await page.evaluate(() => document.querySelector('[data-schalter-zeile] [data-schalter="grund"]').click()); await sleep(300);
v = await sicht();
ok(v.zeile1 && v.start && !(await teile()).length, `Bestätigen klappt zu, der Rest ist wieder da (${JSON.stringify(v)})`);
// 405: alle Teile aus = „Zu lernen“ aus; ein Teil an = wieder an (nur dieser)
await lang(); await tippTeil("negativ");
ok((await grund()).stufe === "aus", `letzter Teil aus → „Zu lernen“ aus (${JSON.stringify(await grund())})`);
await tippTeil("negativ");
t = await teile();
ok(t.join("|") === "nie:Neu 4:aus|negativ:Vergessen 2:an|arbeit:Gewusst 3:aus" && (await grund()).stufe === "alle", `ein Teil an → wieder an (${t.join("|")})`);
await page.evaluate(() => document.querySelector('[data-schalter-zeile] [data-schalter="grund"]').click()); await sleep(300);
g = await grund();
ok(g.n === "2" && g.teilweise && g.filter === "Vergessen" && /^0\/2 Vokabeln/.test(g.titel), `nur Negativ: Zahl und Quiz 2, 424: „Vergessen“ klein auf dem Knopf (${JSON.stringify(g)})`);
ok(await page.evaluate(() => JSON.parse(localStorage.getItem("vokabel_lern_filter")).join()) === "negativ", "Filter gespeichert");
const hoeheNachher = await hoehen();
ok(new Set(hoeheVorher.split(",")).size === 1 && hoeheNachher === hoeheVorher, `426: Knöpfe der Zeile gleich hoch, mit Filter-Text unverändert (${hoeheVorher} → ${hoeheNachher})`);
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
