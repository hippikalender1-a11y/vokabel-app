import puppeteer from "puppeteer-core";
import { slotLaden } from "./hilfen.mjs";
// 500: Nebula – Überschrift der Antwortart in der Abfrage (bei gemischten Arten und bei Satz-Arten); bei Satz-Arten keine eigene Frage-Karte,
// die Frage steht klein oben in der Antwort-Karte. 501: Nebula – „Übersetzung“ als Zusatzfeld am Satz-Knopf. Klassisch unverändert.
const URL = "http://localhost:4199/vokabel-app/";
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--no-first-run", "--mute-audio"] });
const page = await browser.newPage();
await page.setViewport({ width: 390, height: 844, hasTouch: true, isMobile: true });
page.on("pageerror", e => console.log("PAGEERROR", e.message));
let fehler = 0;
const ok = (cond, msg) => { if (!cond) fehler++; console.log(cond ? "OK  " : "FAIL", msg); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const W = { "Spielfeld; Platz": "pitch", "Schnee": "snow", "bedecken": "cover" };
const SAETZE = [{ s: "The *pitch* was covered in snow.", u: "Das Spielfeld war mit Schnee bedeckt." }, { s: "We walked through the *snow*.", u: "Wir liefen durch den Schnee." }, { s: "Clouds *cover* the sky.", u: "Wolken bedecken den Himmel." }];
const lade = async (OBER, ARTEN, start = true) => {
  await page.goto(URL);
  await page.evaluate((W, OBER, ARTEN) => {
    localStorage.clear();
    localStorage.setItem("vokabel_einstellungen", JSON.stringify({ modus: "einfach", gelerntSchwelle: 3, sprache: "alle", oberflaeche: OBER }));
    const sp = Object.fromEntries(["E1","E2","E3","D1","D2","i1","i2"].map(t => [t, { name: {E1:"Englisch",D1:"Deutsch"}[t] || "", aktiv: ["E1","D1"].includes(t) }]));
    localStorage.setItem("vokabel_liste_l_en", JSON.stringify({ id:"l_en", name:"Mix", sprache:"en", spalten: sp, naechste_id: 4,
      vokabeln: Object.entries(W).map(([d, e], i) => ({ id: i + 1, E1: { wert: e, falsch: [] }, D1: { wert: d, falsch: [] } })) }));
    localStorage.setItem("vokabel_listen_index", JSON.stringify([{ id:"l_en", name:"Mix", sprache:"en", platz:{z:0,s:0} }]));
    const k = { listenIds:["l_en"], vokabelAuswahl:[], bereichTyp:"alle", quizAusgewaehlt:["D1","E1"], quizFrageTyp:"D1", quizAntwortTypenGeordnet:["E1"],
      quizInfoTypenSession:[], quizSpalteModus:{E1:ARTEN.length === 1 ? ARTEN[0] : ARTEN}, quizZeigeInfo:{}, quizModus:"sequenziell", quizReihenfolge:"listennr" };
    localStorage.setItem("vokabel_slots", JSON.stringify({ verlauf:[], gespeichert:[{ id:"g", name:"Mix", timestamp:1, konfiguration:k, sessionFortschritt:null, platz:{z:0,s:0} }] }));
  }, W, OBER, ARTEN);
  await page.evaluate(async S => {
    const db = await new Promise((res, rej) => { const r = indexedDB.open("vokabel_saetze", 1); r.onupgradeneeded = () => r.result.createObjectStore("saetze"); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    await new Promise(res => { const tx = db.transaction("saetze", "readwrite"), st = tx.objectStore("saetze"); S.forEach((x, i) => st.put([x], `l_en__${i + 1}`)); tx.oncomplete = res; });
    db.close(); }, SAETZE);
  await page.reload(); await sleep(800);
  await page.evaluate(() => [...document.querySelectorAll(".tab")].find(t => t.textContent.includes("Quiz")).click()); await sleep(400);
  await page.evaluate(() => { if (document.querySelector("[data-slot-kopf]")?.dataset.slotKopf !== "offen") document.querySelector("[data-slot-kopf-name]")?.click(); }); await sleep(900);
  await page.evaluate(() => document.querySelector('[data-auswahl-stufe="quiz"], [data-auswahl-umschalter-teil="quiz"]')?.click()); await sleep(400);
  await page.evaluate(() => [...document.querySelectorAll(".slot-chip, [data-slot-id]")].find(c => c.textContent.includes("Mix"))?.click()); await sleep(800);
  await slotLaden(page).catch(() => {}); await sleep(800);
  await page.evaluate(() => { if (document.querySelector("[data-slot-kopf]")?.dataset.slotKopf === "offen") document.querySelector("[data-slot-kopf-name]")?.click(); }); await sleep(900);
  if (start) { await page.evaluate(() => document.querySelector("[data-start-knopf]")?.click()); await sleep(900); }
};
const kopf = () => page.evaluate(() => { const k = document.querySelector("[data-abfrage-art]"); return k ? `${k.dataset.abfrageArt}|${k.querySelector(".abfrage-art-titel").textContent}|${k.querySelector(".abfrage-art-erkl").textContent}` : null; });

// ── 500 Nebula: Satz finden ──
await lade("nebula", ["satzfinden"]);
ok(/^satzfinden\|Satz finden\|Tippe im Satz/.test(await kopf() || ""), `Satz finden: Überschrift mit Erklärung (${await kopf()})`);
ok(!(await page.$("[data-karte-frage]")), "Satz-Art: keine eigene Frage-Karte (kein Fähnchen, kein Lautsprecher der Frage)");
const sf = await page.evaluate(() => { const f = document.querySelector("[data-karte-antwort] [data-satz-frage]"); return f ? `${f.querySelector("small").textContent}|${f.querySelector(".satz-frage-wort").textContent}` : null; });
ok(sf === "Deutsch|Spielfeld; Platz", `Frage klein oben in der Antwort-Karte (${sf})`);
await page.evaluate(() => document.querySelector('[data-satz-wort][data-satz-ziel]')?.click()); await sleep(600);
const nachRichtig = await page.evaluate(() => JSON.parse(localStorage.getItem("vokabel_liste_l_en")).vokabeln[0].fortschritt?.score ?? null);
ok(nachRichtig === 1, `richtiges Wort angetippt: zählt als richtig (Score ${nachRichtig})`);
// ── 500 Nebula: gemischt (MC + Tastatur) ──
await lade("nebula", ["mc", "tippen"]);
const k2 = await kopf();
ok(/^(mc\|Multiple Choice|tippen\|Tastatur)\|/.test(k2 || ""), `gemischte Arten: Überschrift der aktuellen Art (${k2})`);
ok(!!(await page.$("[data-karte-frage]")), "keine Satz-Art: Frage-Karte bleibt");
// ── 500 Nebula: eine Art, keine Satz-Art ──
await lade("nebula", ["mc"]);
ok(await kopf() === null, "nur eine Art (MC): keine Überschrift");
// ── 500 Klassisch ──
await lade("klassisch", ["satzfinden"]);
ok(await kopf() === null && !!(await page.$("[data-karte-frage]")), "Klassisch: keine Überschrift, Frage-Karte wie bisher");

// ── 501: Übersetzungs-Schalter ──
await lade("nebula", ["satzfinden", "lueckensatz"], false);
await page.evaluate(() => document.querySelector("[data-abfragemodus]")?.click()); await sleep(500);
const paar = await page.evaluate(() => [...document.querySelectorAll("[data-modus-paar]")].map(p => `${p.dataset.modusPaar}:${p.querySelector("[data-satz-ueb]")?.dataset.an}`).join(","));
ok(paar === "lueckensatz:an", `Nebula: Zusatzfeld nur am Lückensatz-Knopf (585), Standard an (${paar})`);
ok(!(await page.$("[data-satz-ueb-schalter]")), "Nebula: keine eigene Zeile „Übersetzung zeigen“ mehr");
ok(await page.evaluate(() => !!document.querySelector('[data-satz-ueb="lueckensatz"] svg.nsym') && /DE/.test(document.querySelector('[data-satz-ueb="lueckensatz"]').textContent)), "Zusatzfeld: Symbol und „DE“");
const lang = await page.evaluate(() => document.querySelector('[data-satz-ueb="lueckensatz"]').getAttribute("data-info") || "");
ok(/deutschen Satz/.test(lang) && /an/.test(lang), `Erklärung beim langen Drücken (${lang.slice(0, 60)}…)`);
await page.click('[data-satz-ueb="lueckensatz"]'); await sleep(300);
ok(await page.evaluate(() => document.querySelector('[data-satz-ueb="lueckensatz"]').dataset.an === "aus" && JSON.parse(localStorage.getItem("vokabel_einstellungen")).satzUebLuecke === false), "antippen schaltet die Übersetzung aus (gespeichert)");
ok(await page.evaluate(() => [...document.querySelectorAll("[data-modus-knopf].aktiv")].map(b => b.dataset.modusKnopf.split(":")[1]).join(",")) === "satzfinden,lueckensatz", "die Auswahl der Arten bleibt dabei unverändert");
await lade("klassisch", ["satzfinden"], false);
await page.evaluate(() => document.querySelector("[data-abfragemodus]")?.click()); await sleep(500);
ok(!(await page.$("[data-satz-ueb-schalter]")) && !(await page.$("[data-modus-paar]")), "Klassisch: nur Satz finden – keine Zeile „Übersetzung zeigen“ (585)");
await lade("klassisch", ["satzfinden", "lueckensatz"], false);
await page.evaluate(() => document.querySelector("[data-abfragemodus]")?.click()); await sleep(500);
ok(await page.evaluate(() => [...document.querySelectorAll("[data-satz-ueb-schalter] [data-satz-ueb]")].map(b => b.dataset.satzUeb).join(",")) === "lueckensatz" && !(await page.$("[data-modus-paar]")), "Klassisch: Zeile „Übersetzung zeigen“ nur mit Lückensatz");

await browser.close();
console.log(fehler ? `\n${fehler} FEHLER` : "\nALLES OK");
process.exit(fehler ? 1 : 0);
