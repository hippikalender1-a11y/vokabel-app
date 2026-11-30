import puppeteer from "puppeteer-core";
import { slotLaden } from "./hilfen.mjs";
import { quizEinstellungen, bereichZu } from "./hilfen.mjs";

// Abfragearten getrennt: Ü|D|A-Umschalter im Quiz-Tab, je Art eigene Einstellungen (bleiben beim Umschalten
// erhalten und werden mit der Konfiguration gespeichert); Akzente nur noch als eigene Art (kein Mischen)
const URL = "http://localhost:4199/vokabel-app/";
const browser = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe",
  headless: true, args: ["--no-first-run"],
});
const page = await browser.newPage();
await page.setViewport({ width: 390, height: 900 });
page.on("pageerror", e => console.log("PAGEERROR", e.message));
let fehler = 0;
const ok = (cond, msg) => { if (!cond) fehler++; console.log(cond ? "OK  " : "FAIL", msg); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const clickText = async (sel, text, exact = false) => {
  const done = await page.evaluate((sel, text, exact) => {
    const el = [...document.querySelectorAll(sel)].find(e => exact ? e.textContent.trim() === text : e.textContent.trim().includes(text));
    if (el) el.click();
    return !!el;
  }, sel, text, exact);
  // Ende eines Durchlaufs: „Weiter →“ führt zur Quiz-Auswertung mit den Knöpfen
  if (!done && await page.$("[data-zur-auswertung]")) { await page.evaluate(() => document.querySelector("[data-zur-auswertung]").click()); await new Promise(r => setTimeout(r, 300)); return clickText(sel, text, exact); }
  if (!done && await bereichZu(page)) return clickText(sel, text, exact);   // offener Bereich blendet den Rest aus
  if (!done) throw new Error(`nicht gefunden: ${sel} "${text}"`);
  await sleep(300);
};
const art = () => page.evaluate(() => document.querySelector("[data-quiz-art].aktiv")?.dataset.quizArt);
const modusName = () => page.evaluate(() => document.querySelector("[data-abfragemodus]")?.textContent.trim());
const reihenfolge = () => page.evaluate(() => document.querySelector("[data-reihenfolge]")?.textContent.trim());
const waehleArt = async a => { await artWaehlen(a); await sleep(300); };
const gespeichert = () => page.evaluate(() => JSON.parse(localStorage.getItem("vokabel_slots") || "{}").gespeichert || []);

// Ü|D|A sitzt in der zugeklappten Kopfzeile des Quiz-Auswahl
const artWaehlen = async a => {
  await page.evaluate(() => { const k = document.querySelector("[data-slot-kopf]"); if (k?.dataset.slotKopf === "offen") k.querySelector("button.zeile-rechts")?.click(); });
  await new Promise(r => setTimeout(r, 300));
  await bereichZu(page);   // Ü|D|A sitzt im Start-Bereich – nur sichtbar, wenn kein Bereich offen ist
  await page.evaluate(a => document.querySelector(`[data-quiz-art="${a}"]`)?.click(), a);
};
await page.goto(URL);
await page.evaluate(() => {
  localStorage.clear(); localStorage.setItem("vokabel_test_alte_ansicht", "1");
  const sp = Object.fromEntries(["E1","E2","E3","D1","D2","i1","i2"].map(t => [t, { name: {E1:"Französisch",E2:"Plural",D1:"Deutsch"}[t] || "", aktiv: ["E1","E2","D1"].includes(t) }]));
  const w = [["élève","élèves","Schüler"],["cœur","cœurs","Herz"],["chat","chats","Katze"]];
  localStorage.setItem("vokabel_liste_l_fr", JSON.stringify({ id:"l_fr", name:"Nomen", sprache:"fr", spalten: sp, naechste_id: 4,
    vokabeln: w.map(([a, b, d], i) => ({ id: i + 1, E1: { wert: a, falsch: [] }, E2: { wert: b, falsch: [] }, D1: { wert: d, falsch: [] } })) }));
  localStorage.setItem("vokabel_listen_index", JSON.stringify([{ id:"l_fr", name:"Nomen", sprache:"fr" }]));
  // alte Konfiguration mit gemischten Antworten (E1 Akzente + E2 Karte) → Übersetzung, ohne Akzente
  const k = { listenIds:["l_fr"], vokabelAuswahl:[], bereichTyp:"alle", quizAusgewaehlt:["D1","E1","E2"], quizFrageTyp:"D1",
    quizAntwortTypenGeordnet:["E1","E2"], quizInfoTypenSession:[], quizSpalteModus:{E1:"akzent", E2:"karte"}, quizZeigeInfo:{}, quizModus:"sequenziell", quizReihenfolge:"listennr" };
  localStorage.setItem("vokabel_slots", JSON.stringify({ verlauf:[], gespeichert:[{ id:"g_1", name:"Alt gemischt", timestamp:1, konfiguration:k, sessionFortschritt:null, platz:{z:0,s:0} }] }));
});
await page.reload(); await sleep(500); await page.evaluate(() => { const u = document.querySelector('[data-auswahl-umschalter="listen"]'), n = document.querySelector("[data-slot-kopf-name]"); if (u && n && /Liste oder Quiz wählen/.test(n.textContent)) { u.click(); u.click(); } }); await sleep(300);   // 289: Start mit Listen-Auswahl → Quiz
await clickText(".tab", "Quiz"); await quizEinstellungen(page);
await page.evaluate(() => { const k = document.querySelector("[data-slot-kopf]"); if (k.dataset.slotKopf !== "offen") k.querySelector("[data-slot-kopf-name]").click(); }); await sleep(300);
await clickText(".slot-chip", "Alt gemischt"); await sleep(500); await slotLaden(page);

// 163: ok(await page.evaluate(() => [...document.querySelectorAll("[data-start-arten] [data-quiz-art]")].map(b => b.querySelector("svg text")?.textContent.trim()).join("|")) === "Ü|D|A", "Umschalter Ü | D | A im Quiz-Tab (Start-Sektion)");
if (process.env.SHOT) { await page.evaluate(() => { const b = document.querySelector("[data-slot-kopf-name]"); b.textContent = "Unregelmäßige Verben Kapitel 3 – Wiederholung (21 - 40)"; }); await page.screenshot({ path: "lang_shot.png", clip: { x: 0, y: 0, width: 390, height: 160 } }); }
ok(await art() === "uebersetzung", "alte gemischte Konfiguration lädt als Übersetzung");
console.log("     Modus Ü:", await modusName());
ok(!/Akzente/.test(await modusName()), "Übersetzung ohne Akzente-Modus (gemischte Akzent-Spalte → Karte)");

// Ü: Reihenfolge ändern
await page.click("[data-reihenfolge]"); await sleep(300);
await clickText(".toggle-opt", "Schlechteste zuerst", true); await sleep(700);   // Wahl antippen schließt (352: Standard ist Zufällig, geladen Listenplatz)
ok(await reihenfolge() === "Schlechteste zuerst", `Übersetzung: Reihenfolge auf Schlechteste zuerst gestellt (${await reihenfolge()})`);

// D: eigene Einstellungen (Standard), Diktat-Konfiguration
await waehleArt("diktat");
console.log("     Modus D:", await modusName());
ok(await art() === "diktat" && await modusName() === "Diktat", "D: Diktat");
ok(await reihenfolge() === "Zufällig", `D: eigene Reihenfolge (Standard Zufällig, ist ${await reihenfolge()})`);
if (!(await page.evaluate(() => /Diktat-Spalte/.test(document.body.innerText)))) await page.click("[data-abfragemodus]");
await sleep(300);
ok(await page.evaluate(() => /Diktat-Spalte/.test(document.body.innerText) && ![...document.querySelectorAll(".toggle-opt")].some(b => b.textContent.trim() === "Frage – Antwort")), "D: Diktat-Konfiguration, kein Frage–Antwort-Schalter");

// A: nur Fremdsprachen-Spalten als Antwort, Modus fest Akzente
await waehleArt("akzente");
console.log("     Modus A:", await modusName());
ok(await art() === "akzente" && /Akzente/.test(await modusName()), "A: Akzente");
const rollen = await page.evaluate(() => [...document.querySelectorAll(".spalten-rolle-btn")].map(b => b.textContent.trim()));
console.log("     Rollen A:", rollen.join(" | "));
ok(await page.evaluate(() => [...document.querySelectorAll(".spalten-modus-btn")].every(b => b.textContent.trim() === "Akzente")), "A: Antwort-Modus nur Akzente");

// zurück zu Ü: Schlechteste zuerst noch da
await waehleArt("uebersetzung");
ok(await reihenfolge() === "Schlechteste zuerst", "zurück zu Ü: eigene Einstellung (Schlechteste zuerst) erhalten");

// speichern: alle drei Arten in der Konfiguration
await waehleArt("diktat");
await page.evaluate(() => { const el = document.querySelector("[data-slot-kopf-name]"); const r = el.getBoundingClientRect(); el.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: r.x + 10, clientY: r.y + 10 })); }); await new Promise(r => setTimeout(r, 250)); await page.evaluate(() => document.querySelector('[data-info-aktion="💾 Speichern"]').click()); await new Promise(r => setTimeout(r, 300));
await page.evaluate(() => { const i = document.querySelector(".modal input"); if (i) { i.value = ""; } });
await page.type(".modal input", "Drei Arten");
await page.evaluate(() => [...document.querySelectorAll(".modal .btn-primary")].pop()?.click()); await sleep(400);
const neu = (await gespeichert()).find(x => x.name.includes("Drei Arten"));
console.log("     gespeichert:", neu?.name, neu?.konfiguration?.art, Object.keys(neu?.konfiguration?.arten || {}).join(","));
ok(neu && neu.konfiguration.art === "diktat" && neu.konfiguration.arten.uebersetzung?.quizReihenfolge === "schlechteste"
  && neu.konfiguration.arten.diktat?.quizModus === "diktat" && neu.konfiguration.arten.akzente?.quizSpalteModus?.E1 === "akzent", "gespeichert: Art + Einstellungen aller drei Arten");

// neu laden: Konfiguration öffnet in Diktat, Ü behält Zufällig
await page.reload(); await sleep(500); await page.evaluate(() => { const u = document.querySelector('[data-auswahl-umschalter="listen"]'), n = document.querySelector("[data-slot-kopf-name]"); if (u && n && /Liste oder Quiz wählen/.test(n.textContent)) { u.click(); u.click(); } }); await sleep(300);   // 289: Start mit Listen-Auswahl → Quiz
await clickText(".tab", "Quiz"); await quizEinstellungen(page);
await page.evaluate(() => { const k = document.querySelector("[data-slot-kopf]"); if (k.dataset.slotKopf !== "offen") k.querySelector("[data-slot-kopf-name]").click(); }); await sleep(300);
await clickText(".slot-chip", "Drei Arten"); await sleep(500); await slotLaden(page);
ok(await art() === "diktat", "geladen: zuletzt gewählte Art (Diktat)");
await waehleArt("uebersetzung");
ok(await reihenfolge() === "Schlechteste zuerst", "geladen → Ü: Schlechteste zuerst gespeichert");

// Kachel: Balken = Lernfortschritt Übersetzung; Kreise Ü/D/A in der Kopfzeile, antippen wechselt die Art
const kreise = attr => page.evaluate(attr => [...document.querySelectorAll(`[data-start-arten] [${attr}]`)].map(k => `${k.getAttribute(attr)}:${k.dataset.pct}`).join(","), attr);
const balken = name => page.evaluate(n => [...document.querySelectorAll(".raster-chip")].find(c => c.querySelector(".raster-name")?.textContent.trim() === n)?.querySelector("[data-kachel-balken]")?.dataset.kachelBalken, name);
await page.evaluate(() => { const l = JSON.parse(localStorage.getItem("vokabel_liste_l_fr")); l.vokabeln[0].fortschritt = { score: 3 }; l.vokabeln[1].akzentFortschritt = { score: 3 }; localStorage.setItem("vokabel_liste_l_fr", JSON.stringify(l)); });
await page.reload(); await sleep(500); await page.evaluate(() => { const u = document.querySelector('[data-auswahl-umschalter="listen"]'), n = document.querySelector("[data-slot-kopf-name]"); if (u && n && /Liste oder Quiz wählen/.test(n.textContent)) { u.click(); u.click(); } }); await sleep(300);   // 289: Start mit Listen-Auswahl → Quiz
await clickText(".tab", "Quiz"); await quizEinstellungen(page);
await page.evaluate(() => { const k = document.querySelector("[data-slot-kopf]"); if (k.dataset.slotKopf !== "offen") k.querySelector("[data-slot-kopf-name]").click(); }); await sleep(300);
const bk = await balken("Alt gemischt");
console.log("     Kachel-Balken:", bk);
ok(bk === "33" && !(await page.$(".raster-chip [data-mini-kreis]")), "Kachel: Balken Übersetzung 33 %, keine Kreise mehr");
await clickText(".slot-chip", "Alt gemischt"); await sleep(500); await slotLaden(page);
const kr = await kreise("data-quiz-art");
console.log("     Kreise:", kr);
ok(kr === "uebersetzung:33,diktat:0,akzente:50", "Kreise: Ü 33 %, D 0 %, A 50 % (nur Wörter mit Akzent)");
await sleep(400);
ok(!(await page.$("[data-slot-kopf] [data-quiz-art]")), "zugeklappte Kopfzeile ohne Kreise");
await bereichZu(page); await page.evaluate(() => document.querySelector('[data-start-arten] [data-quiz-art="diktat"]')?.click()); await sleep(400);
// 163: ok(await art() === "diktat" && await page.evaluate(() => document.querySelector("[data-slot-kopf-name]")?.textContent.trim()) === "Alt gemischt", "Kreis D antippen: „Alt gemischt“ in Diktat");
// 163: ok(await page.evaluate(() => { const b = document.querySelector('[data-start-arten] [data-quiz-art="diktat"]'); return b.classList.contains("aktiv") && b.getBoundingClientRect().height > 90 && /Diktat · 0 %/.test(b.textContent); }), "gewählte Art groß, mit Name und Prozent („Diktat · 0 %“)");
// Statistik: Kreis A zeigt die Akzente-Statistik
await clickText(".tab", "Statistik"); await sleep(300);
await page.evaluate(() => { const k = document.querySelector("[data-slot-kopf]"); if (k && k.dataset.slotKopf !== "offen") k.querySelector("[data-slot-kopf-name]")?.click(); }); await sleep(300);
await clickText(".slot-chip", "Alt gemischt"); await sleep(500); await slotLaden(page);
await sleep(400);
ok(!(await page.$("[data-slot-kopf] [data-statistik-art]")), "Statistik: zugeklappte Kopfzeile ohne Kreise");
for (let i = 0; i < 3 && (await page.evaluate(() => document.querySelector("[data-kreismitte] [data-st-art-name]")?.textContent.replace("⇄", "").trim())) !== "Akzente"; i++) { await page.click("[data-kreismitte]"); await sleep(300); }
ok(await page.evaluate(() => document.querySelector("[data-kreismitte] [data-st-art-name]")?.textContent.replace("⇄", "").trim()) === "Akzente", "Statistik: Wechsel über die Mitte des Kreisdiagramms zu Akzente");
await clickText(".tab", "Quiz"); await quizEinstellungen(page);
await page.evaluate(() => { const k = document.querySelector("[data-slot-kopf]"); if (k.dataset.slotKopf !== "offen") k.querySelector("[data-slot-kopf-name]").click(); }); await sleep(300);
await clickText(".slot-chip", "Drei Arten"); await sleep(500); await slotLaden(page);

// Quiz in A: Akzent-Abfrage
await waehleArt("akzente");
if (process.env.SHOT) { await page.evaluate(() => window.scrollTo(0, 0)); await page.screenshot({ path: "arten_shot.png" }); }
await clickText("[data-start-knopf]", "");
ok(await page.evaluate(() => !!document.querySelector("[data-akzent-kachel], .akzent-kachel, .akzent-kacheln")) || await page.evaluate(() => /Akzente/.test(document.querySelector(".quiz-fortschritt")?.textContent || "")), "A: Quiz fragt Akzente ab");

await browser.close();
console.log(fehler ? `\n${fehler} FEHLER` : "\nALLES OK");
process.exit(fehler ? 1 : 0);
