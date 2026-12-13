import puppeteer from "puppeteer-core";
import { menueShim } from "./hilfen.mjs";

// 490: Statistik-Tab in Nebula wie der Quiz-Tab – ein Kasten (Kopf + Art-Kacheln Übersetzung · Diktat · Akzente), Breitenwechsel,
// Auswahl-Zeile im Kasten, Inhalt wechselt erst nach dem Knopf; Sortierung und Vokabelliste als Feld-Knöpfe; Kopf bleibt beim Scrollen oben.
// Klassisch: alles wie bisher (Knopf „Übersetzung ⇄“, Sortier-Chips).
const URL = "http://localhost:4199/vokabel-app/";
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--no-first-run"] });
const page = await browser.newPage();
await page.evaluateOnNewDocument(menueShim);
page.on("pageerror", e => console.log("PAGEERROR", e.message));
let fehler = 0;
const ok = (cond, msg) => { if (!cond) fehler++; console.log(cond ? "OK  " : "FAIL", msg); };
const sleep = ms => new Promise(r => setTimeout(r, ms));

const lade = async neb => {
  await page.setViewport({ width: 390, height: 844 });
  await page.evaluate(neb => {
    localStorage.clear();
    const sp = Object.fromEntries(["E1","E2","E3","D1","D2","i1","i2"].map(t => [t, { name: ({E1:"Englisch",D1:"Deutsch"})[t] || "", aktiv: ["E1","D1"].includes(t) }]));
    const mk = (id, name, n) => { const vok = Array.from({ length: n }, (_, i) => ({ id: i + 1, E1: { wert: "word " + i, falsch: [] }, D1: { wert: "Wort " + i, falsch: [] }, ...(i % 3 ? { fortschritt: { score: i % 5 } } : {}) }));
      localStorage.setItem("vokabel_liste_" + id, JSON.stringify({ id, name, sprache: "en", spalten: sp, naechste_id: n + 1, vokabeln: vok })); };
    mk("l_u3", "Englisch Unit 3", 40); mk("l_u4", "Englisch Unit 4", 32);
    localStorage.setItem("vokabel_listen_index", JSON.stringify([{ id: "l_u3", name: "Englisch Unit 3", sprache: "en", platz: { z: 0, s: 0 } }, { id: "l_u4", name: "Englisch Unit 4", sprache: "en", platz: { z: 0, s: 1 } }]));
    localStorage.setItem("vokabel_slots", JSON.stringify({ verlauf: [], ordner: [], gespeichert: [] }));
    localStorage.setItem("vokabel_einstellungen", JSON.stringify({ gelerntSchwelle: 3, sprache: "alle", ...(neb ? { oberflaeche: "nebula" } : {}) }));
  }, neb);
  await page.reload(); await sleep(800);
  await page.evaluate(() => [...document.querySelectorAll(".tab")].find(x => x.textContent.includes("Statistik"))?.click()); await sleep(500);
  await page.evaluate(() => { if (document.querySelector("[data-slot-kopf]")?.dataset.slotKopf !== "offen") document.querySelector("[data-slot-kopf-name]")?.click(); }); await sleep(600);
  await page.evaluate(() => document.querySelector('[data-auswahl-stufe="listen"]')?.click()); await sleep(400);
  await page.evaluate(() => document.querySelector('[data-liste-id="l_u3"]')?.click()); await sleep(600);
  await page.evaluate(() => { if (document.querySelector("[data-slot-kopf]")?.dataset.slotKopf === "offen") document.querySelector("[data-slot-kopf-name]")?.click(); }); await sleep(1000);
};
const ansicht = () => page.evaluate(() => document.querySelector("[data-statistik-kasten]")?.dataset.quizAnsicht);
const zieh = () => page.evaluate(() => document.querySelector("[data-slot-kopf-name]").click());

await page.goto(URL);
await lade(true);
console.log("  — Nebula");
ok(await ansicht() === "einstellungen", "Start: Statistik-Ansicht im Kasten");
const arten = await page.evaluate(() => [...document.querySelectorAll("[data-statistik-kasten] > [data-schalter-zeile] [data-statistik-art]")].map(b => `${b.dataset.statistikArt}:${b.dataset.an}:${b.hasAttribute("data-gesperrt") ? "x" : "-"}`));
ok(arten.join() === "uebersetzung:an:-,diktat:aus:-,akzente:aus:x", `Art-Kacheln unter dem Kopf im Kasten (${arten.join(" ")})`);
ok(await page.evaluate(() => /%/.test(document.querySelector('[data-statistik-art="uebersetzung"]').textContent)), "Kachel zeigt den Anteil gelernt in %");
ok(await page.evaluate(() => !document.querySelector("[data-kreismitte]")), "kein Knopf „Übersetzung ⇄“ mehr im Balken-Kasten");
ok(await page.evaluate(() => !!document.querySelector("[data-statistik-vollbild-knopf]")), "Vollbild-Knopf bleibt");
ok(await page.evaluate(() => { const k = document.querySelector(".slot-kopf-kachel"); return getComputedStyle(k, "::before").content !== "none" && Math.abs(parseFloat(getComputedStyle(k, "::before").left) + 1.5) < 0.6; }), "Kopf schmal im Kasten (wie im Quiz)");
// Art wechseln
await page.evaluate(() => document.querySelector('[data-statistik-art="diktat"]').click()); await sleep(400);
ok(await page.evaluate(() => document.querySelector('[data-statistik-art="diktat"]').dataset.an === "an" && document.querySelector('[data-statistik-art="uebersetzung"]').dataset.an === "aus"), "Diktat antippen: Diktat an, Übersetzung aus");
await page.evaluate(() => document.querySelector('[data-statistik-art="akzente"]').click()); await sleep(400);
ok(await page.evaluate(() => document.querySelector('[data-statistik-art="diktat"]').dataset.an === "an"), "gesperrte Kachel (keine Akzente) ändert nichts");
await page.evaluate(() => document.querySelector('[data-statistik-art="uebersetzung"]').click()); await sleep(400);
// Sortierung als Feld-Knopf
ok(await page.evaluate(() => !!document.querySelector("[data-statistik-zeile] [data-statistik-sort-knopf]") && !!document.querySelector("[data-statistik-zeile] [data-statistik-liste-kopf]")), "Sortierung | Vokabelliste als Feld-Knöpfe in einer Zeile");
ok(await page.evaluate(() => /Score ↑/.test(document.querySelector("[data-statistik-sort-knopf]").textContent)), "Sortierung zeigt „Score ↑“");
await page.evaluate(() => document.querySelector("[data-statistik-sort-knopf]").click()); await sleep(300);
ok(await page.evaluate(() => !!document.querySelector("[data-statistik-sort-wahl]") && document.querySelector("[data-statistik-sort-knopf]").classList.contains("offen")), "antippen: Auswahl klappt auf, Knopf wird „Bestätigen“");
await page.evaluate(() => document.querySelector('[data-statistik-sort="alpha"]').click()); await sleep(700);
ok(await page.evaluate(() => !document.querySelector("[data-statistik-sort-wahl]") && /A→Z ↑/.test(document.querySelector("[data-statistik-sort-knopf]").textContent)), "A→Z wählen: übernommen, klappt von selbst zu");
await page.evaluate(() => document.querySelector("[data-statistik-sort-knopf]").click()); await sleep(300);
await page.evaluate(() => document.querySelector('[data-statistik-sort="alpha"]').click()); await sleep(700);
ok(await page.evaluate(() => /A→Z ↓/.test(document.querySelector("[data-statistik-sort-knopf]").textContent)), "dieselbe Sortierung noch einmal: Richtung umgekehrt");
// Vokabelliste auf, scrollen: Kopf bleibt oben
const zu0 = await page.evaluate(() => document.querySelector("[data-statistik-liste-kopf]").dataset.statistikListeKopf);
if (zu0 === "zu") { await page.evaluate(() => document.querySelector("[data-statistik-liste-kopf]").click()); await sleep(300); }
ok(await page.evaluate(() => document.querySelectorAll("[data-statistik-vok]").length) === 40, "Vokabelliste offen: 40 Zeilen");
await page.evaluate(() => window.scrollTo(0, 600)); await sleep(500);
const oben0 = await page.evaluate(() => document.querySelector("[data-slot-kopf]").getBoundingClientRect().top);
await page.evaluate(() => window.scrollTo(0, 1200)); await sleep(500);
const oben1 = await page.evaluate(() => document.querySelector("[data-slot-kopf]").getBoundingClientRect().top);
ok(Math.abs(oben1 - oben0) < 2, `Kopf bleibt beim Scrollen oben (${Math.round(oben0)} → ${Math.round(oben1)})`);
ok(await page.evaluate(() => document.querySelector("[data-slot-kopf]").dataset.filterEingefahren) === "ja", "Art-Kacheln gleiten unter den Kopf, der Kasten schließt unten");
await page.evaluate(() => window.scrollTo(0, 0)); await sleep(400);
// Kopf-Wechsel: erst die Breite, dann die Ansicht
await zieh(); await sleep(60);
const frueh = await page.evaluate(() => ({ a: document.querySelector("[data-statistik-kasten]").dataset.quizAnsicht, b: document.querySelector("[data-statistik-kasten]").dataset.kopfBreit }));
ok(frueh.a === "einstellungen" && frueh.b === "ja", `Kopf antippen: Knopf wird schon breit, Ansicht noch die alte (${frueh.a}/${frueh.b})`);
await sleep(900);
ok(await ansicht() === "auswahl", "danach die Auswahl");
ok(await page.evaluate(() => !!document.querySelector("[data-statistik-kasten] > .slot-info .info-umschalter") && !document.querySelector("[data-statistik-arten]") && !document.querySelector("[data-statistik-balken]")), "Auswahl: Quiz · Listen · Sammlungen im Kasten, keine Statistik darunter");
ok(await page.evaluate(() => Math.abs(parseFloat(getComputedStyle(document.querySelector(".slot-kopf-kachel"), "::before").left) + 14.5) < 0.6), "Auswahl: Kopf breit über den Kasten hinaus");
await zieh(); await sleep(900);
ok(await ansicht() === "einstellungen" && await page.evaluate(() => !!document.querySelector("[data-statistik-balken]")), "zurück: Statistik");

await lade(false);
console.log("  — Klassisch");
ok(await page.evaluate(() => !document.querySelector("[data-statistik-kasten]") && !document.querySelector("[data-statistik-arten]")), "Klassisch: kein Kasten, keine Art-Kacheln");
ok(await page.evaluate(() => !!document.querySelector("[data-kreismitte]") && !document.querySelector("[data-statistik-sort-knopf]")), "Klassisch: Knopf „Übersetzung ⇄“ und Sortier-Chips wie bisher");

await page.evaluate(() => localStorage.clear());
await browser.close();
console.log(fehler ? `\n${fehler} FEHLER` : "\nALLES OK");
process.exit(fehler ? 1 : 0);
