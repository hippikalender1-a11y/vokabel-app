import puppeteer from "puppeteer-core";
import { menueShim } from "./hilfen.mjs";

// 385: Umschalter in drei Stufen – Quiz → 📋 Listen → 📅 Heute → Quiz. „Heute“: nur Listen mit heute abgefragten Vokabeln
// (Übersetzung, Diktat oder Akzente), vorne „Alles von heute“; antippen lädt nur die heute abgefragten (Quiz: „Heute“ an)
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
const tab = async name => { await page.evaluate(n => [...document.querySelectorAll(".tab")].find(t => t.textContent.includes(n))?.click(), name); await sleep(400); };
const umschalter = () => page.evaluate(() => document.querySelector("[data-auswahl-umschalter]")?.dataset.auswahlUmschalter || null);
const kopfOffen = () => page.evaluate(() => document.querySelector("[data-slot-kopf]")?.dataset.slotKopf === "offen");
const auswahlAuf = async () => { if (!(await kopfOffen())) { await page.evaluate(() => document.querySelector("[data-slot-kopf-name]")?.click()); await sleep(400); } };
const zuStufe = async ziel => { for (let i = 0; i < 3 && (await umschalter()) !== ziel; i++) { await page.evaluate(() => document.querySelector("[data-auswahl-umschalter]")?.click()); await sleep(300); } };
const kacheln = () => page.evaluate(() => [...document.querySelectorAll("[data-liste-id]")].map(e => `${e.dataset.listeId}:${e.dataset.heuteAnzahl ?? "-"}`).join(","));

await page.goto(URL);
await page.evaluate(() => {
  localStorage.clear();   // mit Tagessperre: ohne „Heute“ wären die heute abgefragten gesperrt
  const sp = Object.fromEntries(["E1","E2","E3","D1","D2","i1","i2"].map(t => [t, { name: {E1:"Englisch",D1:"Deutsch"}[t] || "", aktiv: ["E1","D1"].includes(t) }]));
  const jetzt = Date.now(), gestern = new Date(jetzt - 30 * 3600000).toISOString();
  const liste = (id, name, n, extra) => { localStorage.setItem(`vokabel_liste_${id}`, JSON.stringify({ id, name, sprache: "en", spalten: sp, naechste_id: n + 1,
    vokabeln: Array.from({ length: n }, (_, i) => ({ id: i + 1, E1: { wert: `${name}${i}`, falsch: [] }, D1: { wert: `${name.toUpperCase()}${i}`, falsch: [] }, ...(extra(i) || {}) })) }));
    return { id, name, sprache: "en" }; };
  // Alpha: 3 heute (Übersetzung), 1 gestern; Beta: 1 heute nur im Diktat (zuletzt geübt → vorne); Gamma: nichts heute
  const a = liste("l_alpha", "Alpha", 10, i => i < 3 ? { fortschritt: { score: 1, letzteAbfrage: new Date(jetzt - 2000).toISOString() } }
    : i === 3 ? { fortschritt: { score: 1, letzteAbfrage: gestern } } : null);
  const b = liste("l_beta", "Beta", 8, i => i === 0 ? { diktatFortschritt: { score: 1, letzteAbfrage: new Date(jetzt).toISOString() } } : null);
  const g = liste("l_gamma", "Gamma", 5, () => null);
  localStorage.setItem("vokabel_listen_index", JSON.stringify([{ ...a, platz:{z:0,s:0} }, { ...b, platz:{z:1,s:0} }, { ...g, platz:{z:2,s:0} }]));
  const k = ids => ({ listenIds: ids, vokabelAuswahl: [], bereichTyp:"alle", quizBereichTyp:"alle", quizAusgewaehlt:["D1","E1"], quizFrageTyp:"D1", quizAntwortTypenGeordnet:["E1"],
    quizInfoTypenSession:[], quizSpalteModus:{E1:"karte"}, quizZeigeInfo:{}, quizModus:"sequenziell", quizReihenfolge:"listennr" });
  localStorage.setItem("vokabel_slots", JSON.stringify({ verlauf:[], ordner:[], gespeichert: [{ id:"sG", name:"Gamma-Quiz", timestamp:1, konfiguration:k(["l_gamma"]), platz:{z:0,s:0} }] }));
  localStorage.setItem("vokabel_einstellungen", JSON.stringify({ gelerntSchwelle: 3, sprache: "alle" }));
});
await page.reload(); await sleep(900);

// ── Quiz-Tab: drei Stufen im Kreis ──
await tab("Quiz");
await auswahlAuf();
await zuStufe("quiz");
ok(await umschalter() === "quiz", "Start bei den Quiz");
await page.evaluate(() => document.querySelector("[data-auswahl-umschalter]").click()); await sleep(300);
ok(await umschalter() === "listen", `1× antippen: Listen (${await umschalter()})`);
await page.evaluate(() => document.querySelector("[data-auswahl-umschalter]").click()); await sleep(300);
const st = await page.evaluate(() => { const u = document.querySelector("[data-auswahl-umschalter]");
  return { art: u?.dataset.auswahlUmschalter, text: u?.querySelector("[data-aktuell]")?.textContent.trim(), titel: document.querySelector("[data-heute-titel]")?.textContent.trim(), filterInZeile: !!document.querySelector("[data-ordner-navi] [data-heute-alle]") && !!document.querySelector(".listen-raster [data-heute-filter] [data-heute-filter-gruppe]")
    && (() => { const a = document.querySelector("[data-ordner-navi]")?.getBoundingClientRect(), b = document.querySelector(".listen-raster [data-heute-filter]")?.getBoundingClientRect(); return a && b && a.bottom <= b.top + 1; })(),
    alle: document.querySelector("[data-heute-alle]")?.dataset.heuteAlle, alleText: document.querySelector("[data-heute-alle]")?.textContent,
    zieh: [...document.querySelectorAll("[data-liste-id]")].some(e => e.hasAttribute("data-kachel-zieh")), pfad: !!document.querySelector("[data-alle-listen]") }; });
ok(st.art === "heute" && st.text === "Sammlungen" && !st.titel && st.filterInZeile && !st.pfad, `2× antippen: „📅 Heute“, 575: oben in der Pfad-Zeile die Sammlungen, darunter die Filter (${JSON.stringify(st)})`);
ok(await kacheln() === "l_beta:1,l_alpha:3", `nur Listen mit heute abgefragten, zuletzt geübte vorne; Diktat zählt mit (${await kacheln()})`);
ok(st.alle === "4" && /Alles von heute/.test(st.alleText) && /Alles von heute 4$/.test(st.alleText.trim()), `447: „Alles von heute 4“ als Filter-Knopf (${st.alleText})`);
ok(!st.zieh, "Heute: Kacheln lassen sich nicht verschieben");

// ── antippen: nur die heute abgefragten der Liste laden, die Auswahl bleibt offen ──
await page.evaluate(() => document.querySelector('[data-liste-id="l_alpha"]').click()); await sleep(1500);
const nachTipp = await page.evaluate(() => ({ offen: document.querySelector("[data-slot-kopf]")?.dataset.slotKopf, name: document.querySelector("[data-slot-kopf-name]")?.textContent.trim(),
  gewaehlt: document.querySelector('[data-liste-id="l_alpha"]')?.classList.contains("kachel-gewaehlt"), um: document.querySelector("[data-auswahl-umschalter]")?.dataset.auswahlUmschalter }));
ok(nachTipp.offen === "offen" && nachTipp.um === "heute" && nachTipp.gewaehlt && /Alpha/.test(nachTipp.name) && !/laden/.test(nachTipp.name), `Alpha geladen, Auswahl bleibt in „Heute“ offen (${JSON.stringify(nachTipp)})`);
ok(await page.evaluate(() => document.querySelector("[data-slot-kopf-name] [data-kopf-heute]")?.dataset.kopfHeute) === "heute", "386: Kopf in der Auswahl – Vermerk „📅 heute“");
await page.evaluate(() => document.querySelector("[data-slot-kopf-name]").click()); await sleep(600);
ok(await page.evaluate(() => document.querySelector("[data-slot-kopf-name] [data-kopf-heute]")?.textContent) === "📅 heute" && /Alpha/.test(await page.evaluate(() => document.querySelector("[data-slot-kopf-name]")?.textContent)), "386: Kopf zu – „Alpha 📅 heute“");
const start = await page.evaluate(() => ({ n: document.querySelector("[data-start-knopf][data-start-rest]")?.dataset.startAnzahl,
  heute: document.querySelector('[data-schalter="heute"]')?.dataset.an ?? document.querySelector('[data-schalter="heute"]')?.className }));
ok(start.n === "3", `Quiz: genau die 3 heute abgefragten von Alpha, trotz Tagessperre (${JSON.stringify(start)})`);
await page.evaluate(() => document.querySelector("[data-start-knopf][data-start-rest]")?.click()); await sleep(800);
ok(await page.evaluate(() => document.querySelector("[data-kopf-zaehler]")?.textContent.trim()) === "1 / 3", "Abfrage läuft mit 3 Vokabeln");
await page.evaluate(() => [...document.querySelectorAll("button")].find(b => b.textContent.trim() === "Pausieren")?.click()); await sleep(600);

// ── Statistik: dieselbe Stufe; „Alles von heute“ zeigt alle 4 ──
await tab("Statistik");
await auswahlAuf();
await zuStufe("heute");
ok(await umschalter() === "heute", "Statistik: Stufe „Heute“");
await page.evaluate(() => document.querySelector("[data-heute-alle]").click()); await sleep(800);
ok(await page.evaluate(() => [...document.querySelectorAll("[data-liste-id]")].filter(e => e.classList.contains("kachel-gewaehlt")).length) === 2, "„Alles von heute“ wählt beide Listen");
await page.evaluate(() => document.querySelector("[data-slot-kopf-name]").click()); await sleep(800);
ok(await page.evaluate(() => document.querySelector("[data-slot-kopf-name] [data-kopf-heute]")?.dataset.kopfHeute) === "heute", "386: Statistik-Kopf mit Vermerk „📅 heute“");
ok(await page.evaluate(() => document.querySelector("[data-st-anzahl]")?.textContent.trim()) === "4", `Statistik zeigt die 4 heute abgefragten (${await page.evaluate(() => document.querySelector("[data-st-anzahl]")?.textContent)})`);

// ── weiter im Kreis: Heute → Quiz ──
await auswahlAuf();
ok(await umschalter() === "heute", `aus „Heute“ geladen → die Auswahl geht wieder bei „Heute“ auf (${await umschalter()})`);
await page.evaluate(() => document.querySelector("[data-auswahl-umschalter]").click()); await sleep(300);
ok(await umschalter() === "quiz", `3× antippen: wieder bei den Quiz (${await umschalter()})`);

console.log(fehler ? `\n${fehler} FEHLER` : "\nALLES OK");
await browser.close();
process.exit(fehler ? 1 : 0);
