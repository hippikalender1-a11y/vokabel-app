import puppeteer from "puppeteer-core";
import { menueShim } from "./hilfen.mjs";

// 469: Quiz-Tab in Nebula – Tabs als Pillen mit Symbolen, Bereichskopf eigene Rolle (statt Hauptfarbe),
// Symbole in Zu lernen / Fällige / Heute, Lern-Modus, Abfrage-Modus, Reihenfolge, Wie oft, Langzeit und Start (Play-Kreis);
// Fällig und Langzeit eine Farbe (474, Rolle „Langzeit / Fällig“), Beschriftung, ein Balken. Klassisch ohne diese Symbole.
const URL = "http://localhost:4199/vokabel-app/";
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--no-first-run"] });
const page = await browser.newPage();
await page.evaluateOnNewDocument(menueShim);
await page.setViewport({ width: 390, height: 844 });
page.on("pageerror", e => console.log("PAGEERROR", e.message));
let fehler = 0;
const ok = (cond, msg) => { if (!cond) fehler++; console.log(cond ? "OK  " : "FAIL", msg); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const klick = async sel => { await page.evaluate(s => document.querySelector(s)?.click(), sel); await sleep(350); };

const lade = async neb => {
  await page.evaluate(neb => {
    localStorage.clear();
    const sp = Object.fromEntries(["E1","E2","E3","D1","D2","i1","i2"].map(t => [t, { name: ({E1:"Englisch",D1:"Deutsch"})[t] || "", aktiv: ["E1","D1"].includes(t) }]));
    const h = s => new Date(Date.UTC(2026, 11, 1) - s * 1000).toISOString();
    const vok = [["the weather","das Wetter"],["brave","mutig"],["a journey","eine Reise"],["to whisper","flüstern"]].map(([e, d], i) => ({ id: i + 1, E1: { wert: e, falsch: [] }, D1: { wert: d, falsch: [] },
      ...(i === 0 ? { fortschritt: { score: 3, letzteAbfrage: h(86400 * 40) } } : {}) }));
    localStorage.setItem("vokabel_liste_l_a", JSON.stringify({ id: "l_a", name: "Unit 3", sprache: "en", spalten: sp, naechste_id: 5, vokabeln: vok }));
    localStorage.setItem("vokabel_listen_index", JSON.stringify([{ id: "l_a", name: "Unit 3", sprache: "en", platz: { z: 0, s: 0 } }]));
    localStorage.setItem("vokabel_slots", JSON.stringify({ verlauf: [], ordner: [], gespeichert: [] }));
    localStorage.setItem("vokabel_einstellungen", JSON.stringify({ gelerntSchwelle: 3, sprache: "alle", ...(neb ? { oberflaeche: "nebula" } : {}) }));
  }, neb);
  await page.reload(); await sleep(800);
  await page.evaluate(() => [...document.querySelectorAll(".tab")].find(x => x.textContent.includes("Quiz"))?.click()); await sleep(400);
  await page.evaluate(() => { if (document.querySelector("[data-slot-kopf]")?.dataset.slotKopf !== "offen") document.querySelector("[data-slot-kopf-name]")?.click(); }); await sleep(400);
  await klick('[data-liste-id="l_a"]'); await sleep(300);
  await page.evaluate(() => { if (document.querySelector("[data-slot-kopf]")?.dataset.slotKopf === "offen") document.querySelector("[data-slot-kopf-name]")?.click(); }); await sleep(500);
};
const sym = sel => page.evaluate(s => [...document.querySelectorAll(`${s} svg.nsym`)].map(x => x.dataset.nsym).join(","), sel);
const farbe = (sel, eig = "backgroundColor") => page.evaluate((s, e) => { const el = document.querySelector(s); return el ? getComputedStyle(el)[e] : null; }, sel, eig);

await page.goto(URL);

// ── Nebula ──
await lade(true);
if (process.argv[2]) await page.screenshot({ path: `${process.argv[2]}/quiztab.png` });
ok(await sym(".tabs") === "schule,quiz,aufgabenliste,vokabeln,statistik,einstellungen", `Nebula: Bereichsleiste mit Symbolen (582) (${await sym(".tabs")})`);
const abgeschnitten = await page.evaluate(() => [...document.querySelectorAll(".tab")].some(t => t.scrollWidth > t.clientWidth));
ok(!abgeschnitten, "Nebula: kein Tab-Text abgeschnitten (390 px)");
ok(await page.evaluate(() => document.querySelector("[data-slot-kopf]")?.dataset.slotKopf) === "gruen", "Nebula: Kopf zugeklappt mit Liste");
const kachelRand = () => page.evaluate(() => getComputedStyle(document.querySelector(".slot-kopf-kachel"), "::before").borderTopColor);   // 485: Rand auf der wachsenden Fläche
ok(await kachelRand() === "rgb(0, 230, 214)" && await farbe(".slot-kopf.gruen") === "rgba(0, 0, 0, 0)", `477: Listen-Kachel mit leuchtendem Rand, kein Band (${await kachelRand()})`);
ok(await sym('[data-schalter="grund"]') === "vokabeln" && await sym('[data-schalter="faellig"]') === "faellig" && await sym('[data-schalter="heute"]') === "heute",
  "Nebula: Zu lernen / Fällige / Heute mit Symbol");
const fae = await page.evaluate(() => document.querySelector('[data-schalter="faellig"]')?.classList.contains("an"));
const erwartet = await page.evaluate(() => { const d = document.createElement("div"); d.style.borderTop = "1px solid color-mix(in srgb,var(--langzeit) 70%,transparent)"; document.querySelector(".app").appendChild(d); const f = getComputedStyle(d).borderTopColor; d.remove(); return f; });
ok(fae && await farbe('[data-schalter="faellig"]', "borderTopColor") === erwartet, `Nebula: Fällige an = Rolle Langzeit / Fällig (474: eine Farbe; 483: Rand aus der Rolle) (${await farbe('[data-schalter="faellig"]', "borderTopColor")})`);
ok(!(await page.$("[data-stufe]")) && await sym("[data-abfragemodus]") === "richtung" && await sym("[data-reihenfolge]") === "reihenfolge" && await sym("[data-abfrageziel]") === "lernziel",
  "Nebula: Abfrage-Modus, Reihenfolge, Wie oft mit Symbol (488: kein Lern-Modus mehr)");
ok(await sym("[data-langzeit]") === "langzeit", "Nebula: Langzeit mit Symbol");
ok(await farbe("[data-langzeit] svg.nsym", "color") === "rgb(140, 92, 255)", `Nebula: Langzeit-Symbol in der Rolle Langzeit (${await farbe("[data-langzeit] svg.nsym", "color")})`);
ok((await sym("[data-start-knopf]")).split(",")[0] === "start", "Nebula: Start mit Play-Symbol");
ok(!/[◇◆]/.test(await page.$eval("[data-start-knopf]", b => b.textContent)) && /faellig/.test(await sym("[data-start-teil]")), `492: Starttext mit Symbolen statt Rauten (${await sym("[data-start-teil]")})`);
ok(await farbe(".quiz-zeile:not(.schalter-zeile) .quiz-zeile-label", "color") === "rgb(227, 233, 255)", `477: Zeilen-Beschriftung in der Rolle Text (${await farbe(".quiz-zeile:not(.schalter-zeile) .quiz-zeile-label", "color")})`);
await klick("[data-reihenfolge]");
ok(await sym("[data-reihenfolge]") === "" && /Bestätigen/.test(await page.evaluate(() => document.querySelector("[data-reihenfolge]").textContent)), "Nebula: aufgeklappt – „Bestätigen“ ohne Symbol");
await klick("[data-reihenfolge]");
ok(await sym("[data-reihenfolge]") === "reihenfolge", "Nebula: zugeklappt – Symbol wieder da");

// ── Klassisch ──
await lade(false);
ok(await page.evaluate(() => document.querySelectorAll("svg.nsym").length) === 0, "Klassisch: keine Nebula-Symbole im Quiz-Tab");
ok(await farbe(".slot-kopf.gruen") === "rgb(45, 106, 79)", `Klassisch: Bereichskopf weiter in der Hauptfarbe (${await farbe(".slot-kopf.gruen")})`);
ok(await page.evaluate(() => document.querySelector("[data-start-knopf] b")?.textContent.startsWith("Übersetzung")), "Klassisch: Start-Text unverändert");

await browser.close();
console.log(fehler ? `${fehler} FEHLER` : "ALLES OK");
process.exit(fehler ? 1 : 0);
