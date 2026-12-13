import puppeteer from "puppeteer-core";
import { slotLaden, auswahlZu, paketGroesse } from "./hilfen.mjs";
import { stufeAuf, stufeZu, stufeWaehlen, stufeFenster } from "./hilfen.mjs";

// Lernen: Stufe Lernen → Leicht → Schwer; „Lernen starten“ zeigt Wort (vorgelesen), nach der Pause die Übersetzung + Info,
// dann die nächste Vokabel; antippen überspringt, Pause / zurück / vor / beenden; kein Score, kein Quiz-Fortschritt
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
await page.evaluateOnNewDocument(() => {
  const stimmen = [{ name: "Amelie", lang: "fr-FR", default: true, localService: true }, { name: "Anna", lang: "de-DE", default: false, localService: true }];
  window.__gesprochen = [];
  window.SpeechSynthesisUtterance = class { constructor(t) { this.text = t; this.lang = ""; this.voice = null; } };
  Object.defineProperty(window, "speechSynthesis", { value: {
    getVoices: () => stimmen, cancel() {}, addEventListener() {}, speaking: false,
    speak(u) { window.__gesprochen.push({ text: u.text, lang: u.lang }); },
  } });
});
const stand = () => page.evaluate(() => ({
  stand: document.querySelector("[data-lernen-stand]")?.textContent.trim(),
  phase: document.querySelector("[data-lernen-karte]")?.dataset.lernenPhase,
  wort: document.querySelector("[data-lernen-wort] .lernen-wort")?.textContent.trim(),
  uebersetzung: document.querySelector('[data-lernen-teil="uebersetzung"][data-sichtbar] .lernen-wort')?.textContent.trim() || null,
  info: document.querySelector('[data-lernen-teil="info"][data-sichtbar] [data-lernen-info]')?.textContent.trim() || null,
  wortOben: Math.round(document.querySelector("[data-lernen-wort]")?.getBoundingClientRect().top ?? -1),
}));
// wartet, bis die Bedingung gilt; gibt die verstrichene Zeit in ms zurück (oder -1)
const warteAuf = async (fn, max = 6000) => { const t0 = Date.now(); while (Date.now() - t0 < max) { if (await fn()) return Date.now() - t0; await sleep(50); } return -1; };
// 488: Stufe Leicht/Schwer steht in Einstellungen › Lernen (gespeichert in den Einstellungen); Lernen startet der runde Knopf links vom Start
const stufe = () => page.evaluate(() => JSON.parse(localStorage.getItem("vokabel_einstellungen")).modus || "schwer");
const langDruck = async sel => {
  await page.evaluate(sel => { const el = document.querySelector(sel); const r = el.getBoundingClientRect(); el.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: r.x + 10, clientY: r.y + 10 })); }, sel);
  await sleep(250);
};

await page.goto(URL);
await page.evaluate(() => {
  localStorage.clear();
  const sp = Object.fromEntries(["E1","E2","E3","D1","D2","i1","i2"].map(t => [t, { name: {E1:"Französisch",D1:"Deutsch",i1:"Hinweis"}[t] || "", aktiv: ["E1","D1","i1"].includes(t) }]));
  const w = [["aller","gehen","unregelmäßig"],["venir","kommen",""],["voir","sehen",""],["faire","machen",""],["dire","sagen",""],["prendre","nehmen",""],["mettre","legen",""]];
  localStorage.setItem("vokabel_liste_l_fr", JSON.stringify({ id:"l_fr", name:"Verbes", sprache:"fr", spalten: sp, naechste_id: 8,
    vokabeln: w.map(([e, d, h], i) => ({ id: i + 1, E1: { wert: e, falsch: [] }, D1: { wert: d, falsch: [] }, ...(h ? { i1: { wert: h } } : {}) })) }));
  localStorage.setItem("vokabel_listen_index", JSON.stringify([{ id:"l_fr", name:"Verbes", sprache:"fr" }]));
  const k = { listenIds:["l_fr"], vokabelAuswahl:[], bereichTyp:"alle", quizAusgewaehlt:["D1","E1"], quizFrageTyp:"D1", quizAntwortTypenGeordnet:["E1"],
    quizInfoTypenSession:[], quizSpalteModus:{E1:"karte"}, quizZeigeInfo:{i1:true}, quizModus:"sequenziell", quizReihenfolge:"listennr" };
  localStorage.setItem("vokabel_slots", JSON.stringify({ verlauf:[], gespeichert:[{ id:"g_1", name:"Verben", timestamp:1, konfiguration:k, sessionFortschritt:null, platz:{z:0,s:0} }] }));
  localStorage.setItem("vokabel_einstellungen", JSON.stringify({ wiederholTage:[3650,3650,3650,3650], modus:"schwer", gelerntSchwelle:6, sprache:"alle", lernen: { halte: 1 } }));
});
await page.reload(); await sleep(500); await page.evaluate(() => { const u = document.querySelector('[data-auswahl-umschalter="listen"]'), n = document.querySelector("[data-slot-kopf-name]"); if (u && n && /Liste oder Quiz wählen/.test(n.textContent)) { u.click(); u.click(); } }); await sleep(300);   // 289: Start mit Listen-Auswahl → Quiz
await page.evaluate(() => [...document.querySelectorAll(".tab")].find(t => t.textContent.includes("Quiz")).click()); await sleep(300);
await page.evaluate(() => { const k = document.querySelector("[data-slot-kopf]"); if (k.dataset.slotKopf !== "offen") document.querySelector("[data-slot-kopf-name]").click(); { const u = document.querySelector('[data-auswahl-umschalter="listen"]'), n = document.querySelector("[data-slot-kopf-name]"); if (u && n && /Liste oder Quiz wählen/.test(n.textContent)) { u.click(); u.click(); } } }); await sleep(300);
await page.evaluate(() => [...document.querySelectorAll(".slot-chip")].find(c => c.textContent.includes("Verben")).click()); await sleep(600); await slotLaden(page);
await paketGroesse(page, 5); await sleep(300);

// Stufe: Schwer → Leicht → Schwer (Einstellungen › Lernen); im Quiz-Tab kein Lern-Modus mehr
ok(await stufe() === "schwer", "Start: Schwer");
ok(!(await page.$("[data-stufe]")) && await page.$("[data-abfragemodus]") && await page.$("[data-reihenfolge]"), "Quiz-Tab: Zeile nur noch Abfrageart und Reihenfolge");
await stufeAuf(page);
ok(await page.evaluate(() => [...document.querySelectorAll("[data-stufe-wahl]")].map(b => b.textContent.trim()).join("|")) === "Leicht|Schwer"
  && /Bestätigen/.test(await page.evaluate(() => document.querySelector('[data-einst-unter="stufe"]').textContent)), "Einstellungen › Lernen: Stufe aufgeklappt – Leicht | Schwer, Knopf „Bestätigen“");
ok(await page.$("[data-stufe-lernen]") && await page.$("[data-stufe-regeln]"), "daneben Regeln und Lernen (Ablauf)");
await stufeZu(page);
await stufeWaehlen(page, "einfach");
ok(await stufe() === "einfach", "gewählt: Leicht");
await stufeWaehlen(page, "schwer");
ok(await stufe() === "schwer", "gewählt: Schwer");
const lk = await page.evaluate(() => { const b = document.querySelector("[data-lernen-knopf]"), s = document.querySelector("[data-start-knopf]"); if (!b || !s) return null;
  const r = b.getBoundingClientRect(); return { art: b.dataset.lernenStart, n: b.dataset.lernenAnzahl, rund: Math.abs(r.width - r.height) <= 1, links: r.right <= s.getBoundingClientRect().left }; });
ok(lk && lk.art === "neu" && lk.n === "7" && lk.rund && lk.links, `runder Lernen-Knopf links vom Start, 7 Vokabeln (${JSON.stringify(lk)})`);
const start = await page.evaluate(() => document.querySelector("[data-start-knopf]")?.textContent.trim());
ok(!/Lernen/.test(start), `Start-Knopf bleibt der Quiz-Start (${start})`);

// Lernen einstellen (Einstellungen › Lernen › Ablauf)
await stufeFenster(page, "lernen");
ok(await page.$("[data-lernen-einst]") && await page.$('[data-lernen-zuerst="fremd"].aktiv') && await page.$('[data-lernen-vorlesen1="true"].aktiv'), "Fenster „Lernen einstellen“: zuerst Fremdsprache, Wort vorlesen");
await page.evaluate(() => document.querySelector("[data-lernen-einst]").closest(".overlay").click()); await sleep(200);

// Lernen starten
await page.click("[data-lernen-knopf]"); await sleep(250);
let z = await stand();
console.log("     Start:", JSON.stringify(z));
ok(z.stand === "1 / 7" && z.phase === "0" && z.wort === "aller" && z.uebersetzung === null, "erst nur das Wort (aller), noch keine Übersetzung");
const oben0 = z.wortOben;
ok(await page.$('[data-lernen-einst-knopf="zu"]') && !(await page.$("[data-lernen-pause-regler]")), "Vorlesen & Pausen: zunächst eingeklappt");
const platz = await page.evaluate(() => ({ ue: !!document.querySelector('[data-lernen-teil="uebersetzung"]'), info: !!document.querySelector('[data-lernen-teil="info"]') }));
ok(platz.ue && platz.info, "Platz für Übersetzung und Zusatzinfo schon reserviert (unsichtbar)");
const g = await page.evaluate(() => window.__gesprochen);
ok(g.some(x => x.text === "aller" && x.lang.startsWith("fr")), "Wort wird französisch vorgelesen");
// Wort vorgelesen → 1 s Ruhe → Übersetzung
let ms = await warteAuf(async () => (await stand()).phase === "1");
z = await stand();
console.log("     Übersetzung nach", ms, "ms");
ok(z.uebersetzung === "gehen" && z.info === null && ms > 900 && ms < 2200, `nach Vorlesen + 1 s: Übersetzung, noch ohne Zusatzinfo (${ms} ms)`);
ok(!(await page.evaluate(() => window.__gesprochen)).some(x => x.text === "gehen"), "Übersetzung nicht vorgelesen (Standard)");
// Übersetzung: Lesezeit + 1 s → Zusatzinfo
ms = await warteAuf(async () => (await stand()).phase === "2");
z = await stand();
console.log("     Zusatzinfo nach", ms, "ms");
ok(/unregelmäßig/.test(z.info || "") && ms > 1300 && ms < 2600, `danach versetzt die Zusatzinfo (${ms} ms)`);
ok(z.wortOben === oben0, `nichts verrutscht: Wort bleibt an seiner Stelle (${oben0} → ${z.wortOben})`);
const infoAufbau = await page.evaluate(() => { const i = document.querySelector("[data-lernen-info]"); return { linie: !!i.querySelector(".lernen-trenner"), titelEigeneZeile: getComputedStyle(i.querySelector(".lernen-label")).display === "block" }; });
ok(infoAufbau.linie && infoAufbau.titelEigeneZeile, "Zusatzinfo: dünne Linie, Titel in eigener Zeile");
// Zusatzinfo: Lesezeit + Pause (1 s) → nächste Vokabel
ms = await warteAuf(async () => (await stand()).stand === "2 / 7");
z = await stand();
console.log("     nächste Vokabel nach", ms, "ms");
ok(z.phase === "0" && z.wort === "venir" && ms > 1800, `dann Lesezeit + Pause → nächste Vokabel (${ms} ms)`);
// antippen überspringt die Pause
await page.click("[data-lernen-karte]"); await sleep(150);
z = await stand();
ok(z.phase === "1" && z.uebersetzung === "kommen", "antippen: Übersetzung sofort");
await page.click("[data-lernen-karte]"); await sleep(150);
ok((await stand()).stand === "3 / 7", "nochmal antippen: nächste Vokabel");
// Pause
await page.click("[data-lernen-pause]"); await sleep(2500);
z = await stand();
ok(z.stand === "3 / 7" && z.phase === "0" && await page.$('[data-lernen-pause="an"]'), "Pause: bleibt stehen");
await page.click("[data-lernen-pause]"); await sleep(150);
await page.click("[data-lernen-vor]"); await sleep(150);
ok((await stand()).stand === "4 / 7", "⏭ vor: nächste Vokabel");
await page.click("[data-lernen-zurueck]"); await sleep(150);
ok((await stand()).stand === "3 / 7" && (await stand()).phase === "0", "⏮ zurück: vorige Vokabel");
// Einstellungen aufklappen
await page.click("[data-lernen-einst-knopf]"); await sleep(150);
const regler = await page.evaluate(() => [...document.querySelectorAll("[data-lernen-pause-regler]")].map(r => `${r.dataset.lernenPauseRegler}=${r.value}`).join(","));
ok(regler === "pauseWort=1,pauseUeb=1,pauseInfo=1", `aufgeklappt: drei Pausen-Regler Wort/Übersetzung/Info (${regler}; Info aus früherer Einstellung 1 s)`);
// Zusatzinfo aus: nach der Übersetzung direkt die nächste Vokabel
await page.click('[data-lernen-info-schalter="aus"]'); await sleep(150);
await page.click("[data-lernen-zurueck]"); await sleep(150);
await page.click("[data-lernen-zurueck]"); await sleep(150);
await page.click("[data-lernen-zurueck]"); await sleep(150);
ok((await stand()).wort === "aller", "zurück zu „aller“");
await page.click("[data-lernen-pause]"); await sleep(100);
await page.click("[data-lernen-karte]"); await sleep(150);
await page.click("[data-lernen-karte]"); await sleep(150);
z = await stand();
ok(z.stand === "2 / 7" && z.info === null, `Zusatzinfo aus: nach der Übersetzung gleich die nächste Vokabel (${z.stand})`);
await page.click('[data-lernen-info-schalter="an"]'); await sleep(150);
// Vorlesen: Übersetzung und Info einschalten
const schalter = () => page.evaluate(() => [...document.querySelectorAll("[data-lernen-vorlesen-schalter]")].map(b => `${b.textContent.trim()}:${b.classList.contains("aktiv") ? 1 : 0}`).join(","));
ok(await schalter() === "Wort:1,Übersetzung:0,Info:0", `Vorlesen-Schalter: Wort an, Übersetzung/Info aus (${await schalter()})`);
await page.click('[data-lernen-vorlesen-schalter="vorlesen2"]'); await sleep(100);
await page.click('[data-lernen-vorlesen-schalter="vorlesen3"]'); await sleep(100);
await page.click("[data-lernen-zurueck]"); await sleep(150);
await page.click("[data-lernen-pause]"); await sleep(100);   // laufen lassen: „aller“ mit Übersetzung und Info
await page.evaluate(() => { window.__gesprochen = []; });
await warteAuf(async () => (await stand()).phase === "2", 8000);
await sleep(500);
const gespr = await page.evaluate(() => window.__gesprochen);
console.log("     gesprochen:", JSON.stringify(gespr));
ok(gespr.some(x => x.text === "gehen" && x.lang.startsWith("de")) && gespr.some(x => x.text === "unregelmäßig" && x.lang.startsWith("fr")), "Übersetzung (deutsch) und Info (Fremdsprache) werden vorgelesen");
await page.click("[data-lernen-pause]"); await sleep(100);
await page.click('[data-lernen-vorlesen-schalter="vorlesen2"]'); await sleep(100);
await page.click('[data-lernen-vorlesen-schalter="vorlesen3"]'); await sleep(100);
await page.click("[data-lernen-pause]"); await sleep(100);

// Regler „Pause Info“
const setzeRegler = async (k, v) => { await page.evaluate((k, v) => { const r = document.querySelector(`[data-lernen-pause-regler="${k}"]`); const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set; set.call(r, v); r.dispatchEvent(new Event("input", { bubbles: true })); }, k, v); await sleep(150); };
await setzeRegler("pauseInfo", "4.5");
const halte = await page.evaluate(() => ({ text: document.querySelector('[data-lernen-pause-wert="pauseInfo"]')?.textContent.trim(), gespeichert: JSON.parse(localStorage.getItem("vokabel_einstellungen")).lernen?.pauseInfo }));
ok(halte.text === "4,5 s" && halte.gespeichert === 4.5, `Regler „Pause Info“: 4,5 s, gespeichert (${JSON.stringify(halte)})`);
// Regler ganz rechts: „Tippen“ – wartet nach dem Wort, bis man antippt
await setzeRegler("pauseWort", "10");
ok(await page.evaluate(() => document.querySelector('[data-lernen-pause-wert="pauseWort"]')?.textContent.trim()) === "Tippen", "Regler ganz rechts zeigt „Tippen“");
await page.click("[data-lernen-zurueck]"); await sleep(2500);
z = await stand();
ok(z.phase === "0" && await page.$("[data-lernen-tippen]"), `„Tippen“: bleibt nach dem Wort stehen, Hinweis „Antippen zum Weitermachen“ (Phase ${z.phase})`);
await page.click("[data-lernen-karte]"); await sleep(150);
ok((await stand()).phase === "1", "antippen: weiter zur Übersetzung");
await setzeRegler("pauseWort", "1");
await page.click("[data-lernen-pause]"); await sleep(100);

// Paket 1 zu Ende tippen
const tippeBisEnde = async () => { for (let i = 0; i < 12 && !(await page.$("[data-lernen-fertig]")); i++) { await page.click("[data-lernen-karte]"); await sleep(120); } };
await tippeBisEnde();
let ende = await page.evaluate(() => ({ titel: document.querySelector("[data-lernen-fertig] .quiz-frage-text")?.textContent.trim(), paket: document.querySelector("[data-lernen-paket]")?.textContent.trim(),
  quiz: document.querySelector("[data-lernen-quiz]")?.textContent.trim(), weiter: document.querySelector("[data-lernen-weiter]")?.textContent.trim(), nochmal: !!document.querySelector("[data-lernen-nochmal]") }));
console.log("     Paket-Ende:", JSON.stringify(ende));
ok(ende.titel === "5 Vokabeln angesehen" && ende.paket === "Paket 1 von 2", "Ende Paket 1: „5 Vokabeln angesehen“, Paket 1 von 2");
ok(ende.quiz === "Quiz mit diesen 5 Vokabeln" && ende.weiter === "Weiter lernen: nächste 2" && ende.nochmal, "Knöpfe: Quiz mit diesen 5, Weiter lernen: nächste 2, 🔄 nochmals ansehen");
const daten = await page.evaluate(() => ({ scores: JSON.parse(localStorage.getItem("vokabel_liste_l_fr")).vokabeln.filter(v => v.fortschritt).length,
  session: localStorage.getItem("vokabel_session_aktiv") }));
ok(daten.scores === 0 && !daten.session, `Lernen: kein Score, kein Quiz-Fortschritt (${JSON.stringify(daten)})`);

// Quiz mit diesen 5 (eingestellte Stufe: Schwer) – „aller“ einmal nicht gewusst
const lernQuiz = async (falsch = []) => {
  await page.click("[data-lernen-quiz]"); await sleep(400);
  const gefragt = [];
  for (let k = 0; k < 20 && !(await page.$("[data-weiter-lernen]")); k++) {
    if (await page.$("[data-zur-auswertung]")) { await page.click("[data-zur-auswertung]"); await sleep(300); continue; }
    const t = await page.evaluate(() => document.body.innerText);
    if (t.includes("Weiter zur Wiederholung")) { await page.evaluate(() => [...document.querySelectorAll("button")].find(b => b.textContent.includes("Weiter zur Wiederholung")).click()); await sleep(300); continue; }
    const f = await page.evaluate(() => document.querySelector(".quiz-frage-text")?.textContent.trim());
    if (!f) { await sleep(200); continue; }
    gefragt.push(f);
    await page.evaluate(() => document.querySelector(".sektion[style*='pointer']")?.click()); await sleep(200);
    const nein = falsch.includes(f) && gefragt.filter(x => x === f).length === 1;
    await page.evaluate(nein => [...document.querySelectorAll(".karte-btn")].find(b => nein ? /Nicht gewusst/.test(b.textContent) : /Gewusst/.test(b.textContent) && !/Nicht/.test(b.textContent))?.click(), nein);
    await sleep(1300);
  }
  return gefragt;
};
const gefragt1 = await lernQuiz(["gehen"]);
console.log("     Quiz fragte:", gefragt1.join(", "));
ok(["gehen","kommen","sehen","machen","sagen"].every(w => gefragt1.includes(w)) && !gefragt1.includes("nehmen"), "Quiz fragt genau die 5 gelernten Vokabeln ab");
ok(!(await page.evaluate(() => [...document.querySelectorAll("button")].some(b => /Statistik/.test(b.textContent)))), "Ende des Quiz: kein Statistik-Knopf");
const sc = await page.evaluate(() => Object.fromEntries(JSON.parse(localStorage.getItem("vokabel_liste_l_fr")).vokabeln.map(v => [v.D1.wert, v.fortschritt?.score ?? null])));
console.log("     Scores:", JSON.stringify(sc));
ok(sc.gehen === 0 && sc.kommen === 1 && sc.nehmen === null, "nicht gewusst: kein Abzug (0) trotz Stufe Schwer, gewusst: +1");
ok(!(await page.evaluate(() => localStorage.getItem("vokabel_session_aktiv"))), "Quiz-Fortschritt bleibt unberührt");
await page.click("[data-weiter-lernen]"); await sleep(300);
z = await stand();
ok(z.stand === "6 / 7" && z.phase === "0" && z.wort === "prendre", `„Weiter lernen“: nächstes Paket (${z.stand} ${z.wort})`);

// Paket 2: letztes Paket, Quiz einmal möglich
await page.click("[data-lernen-pause]"); await sleep(100);
await tippeBisEnde();
ende = await page.evaluate(() => ({ titel: document.querySelector("[data-lernen-fertig] .quiz-frage-text")?.textContent.trim(), weiter: !!document.querySelector("[data-lernen-weiter]"), quiz: !!document.querySelector("[data-lernen-quiz]") }));
ok(ende.titel === "Alle 7 Vokabeln angesehen" && !ende.weiter && ende.quiz, "letztes Paket: „Alle 7 Vokabeln angesehen“, Quiz möglich, kein Weiter");
await lernQuiz();
await page.click("[data-weiter-lernen]"); await sleep(300);
ok(await page.$("[data-lernen-fertig]") && !(await page.$("[data-lernen-quiz]")), "nach dem Quiz: kein zweites Quiz für dieses Paket");
await page.click("[data-lernen-nochmal]"); await sleep(200);
ok((await stand()).stand === "6 / 7" && (await stand()).phase === "0", "🔄: Paket nochmals von vorn");
await page.click("[data-lernen-pause]"); await sleep(100);
await tippeBisEnde();
ok(await page.$("[data-lernen-fertig]") && !(await page.$("[data-lernen-quiz]")), "nach nochmals Ansehen: weiterhin kein zweites Quiz");
await page.click("[data-lernen-beenden]"); await sleep(300);
ok(await page.evaluate(() => document.querySelector("[data-slot-kopf]")?.dataset.slotKopf === "offen") && !(await page.$("[data-lernen-karte]")), "Beenden: zurück im Quiz-Tab, Quiz-Auswahl offen (190)");
await auswahlZu(page);
ok(await page.$("[data-abfragemodus]"), "Quiz-Auswahl zu: Einstellungen da");

// Zuerst Deutsch
await stufeFenster(page, "lernen");
await page.click('[data-lernen-zuerst="deutsch"]'); await sleep(200);
await page.evaluate(() => document.querySelector("[data-lernen-einst]").closest(".overlay").click()); await sleep(200);
await page.click("[data-lernen-knopf]"); await sleep(250);
z = await stand();
ok(z.wort === "gehen", `Zuerst Deutsch: erst „gehen“ (${z.wort})`);
await page.click("[data-lernen-karte]"); await sleep(150);
ok((await stand()).uebersetzung === "aller", "dann „aller“");
await page.click("[data-lernen-beenden]"); await sleep(300);

await browser.close();
console.log(fehler ? `\n${fehler} FEHLER` : "\nALLES OK");
process.exit(fehler ? 1 : 0);
