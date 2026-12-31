import puppeteer from "puppeteer-core";
import { menueShim } from "./hilfen.mjs";
// 693: Lückensatz mit mehrteiliger Lösung („*give up*“) stürzte ab (weißer Bildschirm); dazu: schnelle Antworten nach einer falschen MC-Wahl
const URL = process.env.URL || "http://localhost:4199/vokabel-app/";
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--no-first-run"] });
const sleep = ms => new Promise(r => setTimeout(r, ms)); let fehler = 0; const ok = (c, m) => { if (!c) fehler++; console.log(c ? "OK  " : "FAIL", m); };
const page = await browser.newPage(); await page.setViewport({ width: 390, height: 844, hasTouch: true, isMobile: true }); await page.evaluateOnNewDocument(menueShim);
for (const art of ["lueckensatz", "satzbauen", "satzfinden"]) {
  await page.goto(URL); await page.evaluate(async art => { localStorage.clear();
    const sp = Object.fromEntries(["E1","E2","E3","D1","D2","i1","i2"].map(t => [t, { name: { E1: "Englisch", D1: "Deutsch" }[t] || "", aktiv: ["E1","D1"].includes(t) }]));
    const W = [["give up", "aufgeben"], ["look after", "sich kümmern um"], ["get up", "aufstehen"], ["find out", "herausfinden"]];
    localStorage.setItem("vokabel_liste_l1", JSON.stringify({ id: "l1", name: "Unit 1", sprache: "en", spalten: sp, naechste_id: 5, vokabeln: W.map(([e, d], i) => ({ id: i + 1, E1: { wert: e, falsch: [] }, D1: { wert: d, falsch: [] } })) }));
    localStorage.setItem("vokabel_listen_index", JSON.stringify([{ id: "l1", name: "Unit 1", sprache: "en" }]));
    const k = { listenIds: ["l1"], vokabelAuswahl: W.map((_, i) => `l1__${i + 1}`), bereichTyp: "bereich", quizBereichTyp: "bereich", quizAusgewaehlt: ["D1","E1"], quizFrageTyp: "D1", quizAntwortTypenGeordnet: ["E1"], quizInfoTypenSession: [], quizSpalteModus: { E1: art }, quizZeigeInfo: {} };
    localStorage.setItem("vokabel_slots", JSON.stringify({ verlauf: [], ordner: [], gespeichert: [{ id: "s1", name: "Q", timestamp: 1, konfiguration: k, sessionFortschritt: null, platz: { z: 0, s: 0 } }] })); localStorage.setItem("vokabel_letzter_slot", JSON.stringify("s1"));
    localStorage.setItem("vokabel_einstellungen", JSON.stringify({ sprache: "alle", gelerntSchwelle: 3, oberflaeche: "nebula", lernRegeln: { an: false } }));
    const db = await new Promise((res, rej) => { const r = indexedDB.open("vokabel_saetze", 1); r.onupgradeneeded = () => r.result.createObjectStore("saetze"); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    await new Promise(res => { const tx = db.transaction("saetze", "readwrite"), st = tx.objectStore("saetze"); W.forEach(([e], i) => st.put([{ s: `We never *${e}*, my friend.`, u: "Übersetzung" }], `l1__${i + 1}`)); tx.oncomplete = res; }); db.close(); }, art);
  await page.reload(); await sleep(1500); await page.evaluate(() => document.querySelector("[data-start-knopf]")?.click()); await sleep(1200);
  const s = await page.evaluate(() => ({ weg: !!document.querySelector("[data-absturz]") || !document.getElementById("root").innerText.trim(), luecke: document.querySelector("[data-lueckensatz-text]")?.innerText.replace(/\s+/g, " ").trim(), kacheln: [...document.querySelectorAll("[data-satz-kachel]")].map(b => b.innerText), ziele: [...document.querySelectorAll("[data-satz-ziel]")].map(b => b.innerText) }));
  ok(!s.weg, `${art}: kein Absturz bei mehrteiliger Lösung`);
  if (art === "lueckensatz") { ok(/^We never\b.*, my friend\.$/.test(s.luecke || "") && !/give|look|find|get/.test(s.luecke), `eine einzige Lücke im Satz (${s.luecke})`);
    const frage = await page.evaluate(() => document.body.innerText), sol = [["give up", "aufgeben"], ["look after", "sich kümmern um"], ["get up", "aufstehen"], ["find out", "herausfinden"]].find(([, d]) => frage.includes(d))?.[0];
    // 713: mehrere fehlende Wörter = Kacheln zum Antippen statt Tippen
    const n0 = await page.evaluate(() => [...document.querySelectorAll("[data-luecken-kachel]")].map(x => x.textContent)); ok(sol.split(" ").every(w => n0.includes(w)) && n0.length > sol.split(" ").length, `Kacheln statt Tastatur (${n0.join(" · ")})`);
    for (const w of sol.split(" ")) { await page.evaluate(w => [...document.querySelectorAll("[data-luecken-kachel]")].find(x => x.textContent === w)?.click(), w); await sleep(150); } await sleep(500);
    const n = await page.evaluate(() => ({ text: (document.querySelector("[data-satz-loesung]") || (document.querySelector("[data-korrektur=richtig]") && document.querySelector("[data-karte-frage]")) || document.querySelector(".korr [data-lueckensatz-text]"))?.innerText.replace(/\s+/g, " ").trim(), weg: !!document.querySelector("[data-absturz]"), zaehler: document.querySelector("[data-kopf-zaehler]")?.innerText })); ok(!n.weg && (n.text?.includes(sol) || /^2/.test(n.zaehler || "")), `„${sol}“ eingetippt: richtig (${n.text || n.zaehler})`); }
  if (art === "satzfinden") ok(s.ziele.length === 1 && / /.test(s.ziele[0]) && await page.evaluate(() => [...document.querySelectorAll("[data-satz-wort]")].filter(b => /\S \S/.test(b.innerText)).length > 1), `696: Satz finden – beide Teile gemeinsam unterstrichen, und nicht nur sie (${s.ziele})`);
  if (art === "satzbauen") ok(s.kacheln.length === 6, `Satz bauen: jedes Wort eine Kachel (${s.kacheln.join(" | ")})`);
}
await browser.close(); console.log(fehler ? `\n${fehler} FEHLER` : "\nalles OK"); process.exit(fehler ? 1 : 0);
