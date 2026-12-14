import puppeteer from "puppeteer-core";
import { einstUnter } from "./hilfen.mjs";

// 503: Testversion (npm run build:test, Vorschau auf Port 4198) – eigener Speicher, Zeitreise, Daten kopieren.
// Kern: Die echten Daten (Schlüssel „vokabel_…“ und die Satz-Datenbank) auf derselben Domain bleiben unverändert.
const BASIS = "http://localhost:4198/vokabel-app-test/";
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--no-first-run"] });
const page = await browser.newPage();
await page.setViewport({ width: 390, height: 900 });
page.on("pageerror", e => console.log("PAGEERROR", e.message));
page.on("dialog", d => (d.message().includes("Zurück auf heute") ? d.dismiss() : d.accept()));
let fehler = 0;
const ok = (cond, msg) => { if (!cond) fehler++; console.log(cond ? "OK  " : "FAIL", msg); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const TAG = 24 * 3600 * 1000;

// Seite ohne App-Code auf derselben Domain: dort ist der Speicher nicht umgeleitet
const OHNE_APP = BASIS + "manifest.webmanifest";
const echteDaten = async () => { await page.goto(OHNE_APP); return page.evaluate(async () => {
  const ls = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); ls[k] = localStorage.getItem(k); }
  const saetze = await new Promise(res => { const r = indexedDB.open("vokabel_saetze", 1);
    r.onsuccess = () => { const erg = {}, q = r.result.transaction("saetze").objectStore("saetze").openCursor();
      q.onsuccess = () => { const c = q.result; if (c) { erg[c.key] = c.value; c.continue(); } else { r.result.close(); res(erg); } }; };
    r.onerror = () => res(null); });
  return { ls, saetze };
}); };
const nurEcht = d => JSON.stringify({ ls: Object.fromEntries(Object.entries(d.ls).filter(([k]) => k.startsWith("vokabel_")).sort()), saetze: d.saetze });

// ── echte Daten anlegen (wie von der echten App) ──
await page.goto(OHNE_APP);
await page.evaluate(async () => {
  localStorage.clear();
  const sp = Object.fromEntries(["E1","E2","E3","D1","D2","i1","i2"].map(t => [t, { name: {E1:"Französisch",D1:"Deutsch"}[t] || "", aktiv: ["E1","D1"].includes(t) }]));
  localStorage.setItem("vokabel_einstellungen", JSON.stringify({ modus: "schwer", gelerntSchwelle: 3, sprache: "alle" }));
  localStorage.setItem("vokabel_liste_l_fr", JSON.stringify({ id:"l_fr", name:"Echt", sprache:"fr", spalten: sp, naechste_id: 3,
    vokabeln: [{ id: 1, E1: { wert: "chien", falsch: [] }, D1: { wert: "Hund", falsch: [] }, fortschritt: { score: 3, stufe: 1, letzteAbfrage: new Date().toISOString() } },
               { id: 2, E1: { wert: "chat", falsch: [] }, D1: { wert: "Katze", falsch: [] } }] }));
  localStorage.setItem("vokabel_listen_index", JSON.stringify([{ id:"l_fr", name:"Echt", sprache:"fr" }]));
  await new Promise(res => { const r = indexedDB.open("vokabel_saetze", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("saetze");
    r.onsuccess = () => { const tx = r.result.transaction("saetze", "readwrite"); tx.objectStore("saetze").put([{ s: "Le *chien* dort.", u: "Der Hund schläft." }], "l_fr__1");
      tx.oncomplete = () => { r.result.close(); res(); }; }; });
});
const vorher = nurEcht(await echteDaten());

// ── Testversion startet leer ──
await page.goto(BASIS); await sleep(800);
const leer = await page.evaluate(() => ({ idx: localStorage.getItem("vokabel_listen_index"), schild: document.querySelector("[data-testleiste]")?.textContent || "" }));
ok(leer.idx === null, "Testversion sieht die echten Daten nicht");
ok(/^TEST · /.test(leer.schild) && !leer.schild.includes("+"), `Test-Schild sichtbar (${leer.schild})`);

// ── Daten kopieren ──
await page.click("[data-testleiste]"); await sleep(200);
await Promise.all([page.waitForNavigation(), page.click('[data-testdaten="kopieren"]')]); await sleep(800);
const kopie = await page.evaluate(async () => ({
  idx: localStorage.getItem("vokabel_listen_index"), liste: JSON.parse(localStorage.getItem("vokabel_liste_l_fr") || "null")?.name,
  saetze: await new Promise(res => { const r = indexedDB.open("vtest:vokabel_saetze", 1); r.onsuccess = () => { const q = r.result.transaction("saetze").objectStore("saetze").get("l_fr__1"); q.onsuccess = () => { r.result.close(); res(q.result?.[0]?.s); }; }; r.onerror = () => res(null); }),
}));
ok(kopie.idx && kopie.liste === "Echt", "Listen kopiert");
ok(kopie.saetze === "Le *chien* dort.", "Beispielsätze kopiert");

// ── in der Testversion etwas ändern (über die App selbst) ──
await einstUnter(page, "lernen", "lernregeln");
await page.click('[data-lernregel="an"][data-lernregel-wert="true"]'); await sleep(300);
const testEinst = await page.evaluate(() => JSON.parse(localStorage.getItem("vokabel_einstellungen")).lernRegeln?.an);
ok(testEinst === true, "Einstellung in der Testversion gespeichert");

// ── Zeitreise ──
await page.evaluate(() => document.querySelector("[data-testleiste]")?.click()); await sleep(200);
await Promise.all([page.waitForNavigation(), page.click('[data-zeitreise="+7"]')]); await sleep(800);
const reise = await page.evaluate(() => ({ jetzt: Date.now(), neu: new Date().getTime(), schild: document.querySelector("[data-testleiste]")?.textContent || "" }));
const tage = Math.round((reise.jetzt - Date.now()) / TAG);
ok(tage === 7 && Math.abs(reise.neu - reise.jetzt) < 2000, `Zeitreise +1 Woche: App-Uhr ${tage} Tage voraus`);
ok(reise.schild.includes("(+7)"), `Schild zeigt den Versatz (${reise.schild})`);
await page.evaluate(() => document.querySelector("[data-testleiste]")?.click()); await sleep(200);
await Promise.all([page.waitForNavigation(), page.click('[data-zeitreise="+1"]')]); await sleep(600);
ok(Math.round((await page.evaluate(() => Date.now()) - Date.now()) / TAG) === 8, "+1 Tag dazu: 8 Tage voraus");
ok(await page.evaluate(() => JSON.parse(localStorage.getItem("vokabel_einstellungen")).lernRegeln?.an) === true, "Testdaten bleiben bei der Zeitreise erhalten");
await page.evaluate(() => document.querySelector("[data-testleiste]")?.click()); await sleep(200);
await Promise.all([page.waitForNavigation(), page.click('[data-zeitreise="0"]')]); await sleep(600);   // Rückfrage „neu kopieren?“ → nein
ok(Math.round((await page.evaluate(() => Date.now()) - Date.now()) / TAG) === 0, "Heute: zurück auf die echte Zeit");

// ── echte Daten unverändert ──
ok(nurEcht(await echteDaten()) === vorher, "echte Daten (Speicher + Sätze) unverändert");

// ── Testdaten löschen ──
await page.goto(BASIS); await sleep(600);
await page.click("[data-testleiste]"); await sleep(200);
await Promise.all([page.waitForNavigation(), page.click('[data-testdaten="loeschen"]')]); await sleep(800);
const geloescht = await echteDaten();
ok(!geloescht.ls["vtest:vokabel_liste_l_fr"] && !geloescht.ls["vtest:vokabel_listen_index"], "Testdaten gelöscht (Grundeinträge legt die App beim Neustart wieder an)");
ok(nurEcht(geloescht) === vorher, "echte Daten auch nach dem Löschen unverändert");

await browser.close();
console.log(fehler ? `${fehler} FEHLER` : "ALLES OK");
process.exit(fehler ? 1 : 0);
