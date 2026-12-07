import puppeteer from "puppeteer-core";

// Statistik-Kopf: Info-Zeile statt Kopfzeile (449), Fortschrittsbalken im Vollbild mit eigenen Rollen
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
const farbe = sel => page.evaluate(sel => { const el = document.querySelector(sel); return el ? getComputedStyle(el).color : null; }, sel);
const variable = n => page.evaluate(n => getComputedStyle(document.documentElement).getPropertyValue("--" + n).trim(), n);

await page.goto(URL);
await page.evaluate(() => {
  localStorage.clear();
  const sp = Object.fromEntries(["E1","E2","E3","D1","D2","i1","i2"].map(t => [t, { name: {E1:"Englisch",D1:"Deutsch"}[t] || "", aktiv: ["E1","D1"].includes(t) }]));
  localStorage.setItem("vokabel_liste_l_e", JSON.stringify({ id:"l_e", name:"Englisch 6", sprache:"en", spalten: sp, naechste_id: 6,
    vokabeln: Array.from({length:5},(_, i) => ({ id: i+1, E1: { wert: "w"+i, falsch: [] }, D1: { wert: "d"+i, falsch: [] }, ...(i < 2 ? { fortschritt: { score: 4 } } : {}) })) }));
  localStorage.setItem("vokabel_listen_index", JSON.stringify([{ id:"l_e", name:"Englisch 6", sprache:"en", platz:{z:0,s:0} }]));
  const basis = { haupt: "#2d6a4f", "haupt-hell": "#52b788", "auf-haupt": "#fff", hintergrund: "#f7f5f0", karte: "#fff", flaeche: "#f0ede8", "text-stark": "#1a1a1a", text: "#3b3832",
    text2: "#6b6560", text3: "#9b9590", rahmen: "#e0dbd2", richtig: "#2d6a4f", falsch: "#c0392b", gelb: "#f9a825", orange: "#e67e22", info: "#6a1b9a",
    gelernt: "#2d6a4f", arbeit: "#e9c46a", nie: "#d6d2cb", negativ: "#e57373", kopfzeile: "#335544", "kopf-schrift": "#ffffff", "kopf-schrift-leise": "#ddeedd", "fortschritt-gelernt": "#ff00aa" };
  localStorage.setItem("vokabel_einstellungen", JSON.stringify({ wiederholTage:[3650,3650,3650,3650], gelerntSchwelle: 3, sprache: "alle", farbschema: "e1", eigeneSchemata: [{ id: "e1", name: "Test", basis: "natur", farben: basis, elemente: {} }] }));
});
await page.reload(); await sleep(500); await page.evaluate(() => { const u = document.querySelector('[data-auswahl-umschalter="listen"]'), n = document.querySelector("[data-slot-kopf-name]"); if (u && n && /Liste oder Quiz wählen/.test(n.textContent)) { u.click(); u.click(); } }); await sleep(300);   // 289: Start mit Listen-Auswahl → Quiz
await page.evaluate(() => [...document.querySelectorAll(".tab")].find(t => t.textContent.includes("Statistik")).click()); await sleep(500);
await page.evaluate(() => { const c = [...document.querySelectorAll(".quiz-setup-check, .karte-zeile")].find(e => e.textContent.includes("Englisch 6")); c?.click(); }); await sleep(400);
// 449: die Kopfzeile „Lernfortschritt“ entfällt – oben steht die Info-Zeile der Auswahl
ok(await page.evaluate(() => !!document.querySelector("[data-slot-info]") && !document.querySelector("[data-statistik-kopf-titel]")), "449: Info-Zeile statt Kopfzeile „Lernfortschritt“");
const kreis = await page.evaluate(() => { const t = [...document.querySelectorAll(".sektion div, .sektion span")].find(e => /Vergessen|Gewusst|Gelernt/.test(e.textContent) && e.children.length === 0); return t ? getComputedStyle(t).color : null; });
ok(kreis && kreis !== "rgb(255, 255, 255)", `Texte der Statistik nicht in der Kopf-Schrift (${kreis})`);
ok(await variable("gelernt") === "#2d6a4f", "Balken-Farbe Gelernt bleibt unabhängig");
// 354: im Balken der Info-Zeile „nie abgefragt“ ganz rechts; 356: aktiver Tab hinterlegt statt unterstrichen
await page.evaluate(() => { const k = document.querySelector("[data-slot-info]"); if (k?.hasAttribute("data-slot-info-zu")) k.click(); return null; });
await sleep(300);
const reihe = await page.evaluate(() => [...document.querySelectorAll("[data-vorschau-balken] > span")].map(d => d.dataset.gruppe).join(","));
ok(/nie$/.test(reihe) && !/nie,/.test(reihe), `354: Balken der Info-Zeile – nie abgefragt ganz rechts (${reihe})`);
const tab = await page.evaluate(() => { const t = document.querySelector(".tab.aktiv"), u = [...document.querySelectorAll(".tab")].find(x => !x.classList.contains("aktiv")), cs = getComputedStyle(t);
  return { bg: cs.backgroundColor, rand: cs.borderBottomWidth, andere: getComputedStyle(u).backgroundColor }; });
ok(tab.bg !== "rgba(0, 0, 0, 0)" && tab.bg !== tab.andere && tab.rand === "0px", `356: aktiver Tab hinterlegt, ohne Unterstrich (${JSON.stringify(tab)})`);
// Vollbild: Kopf mit Fortschrittsbalken in den eigenen Rollen (fortschritt-…), nie abgefragt ganz rechts
await page.click("[data-statistik-vollbild-knopf]"); await sleep(500);
const vb = await page.evaluate(() => [...document.querySelectorAll("[data-vollbild-balken] > div")].map(d => [d.dataset.gruppe, getComputedStyle(d).backgroundColor]));
console.log("     Vollbild-Balken:", JSON.stringify(vb));
ok(vb.some(([g, c]) => g === "gelernt" && c === "rgb(255, 0, 170)"), "Fortschrittsbalken (Vollbild): eigene Farbe für Gelernt");
ok(vb.length && vb[vb.length - 1][0] === "nie", "354: Fortschrittsbalken (Vollbild) – nie abgefragt ganz rechts");

await browser.close();
console.log(fehler ? `\n${fehler} FEHLER` : "\nALLES OK");
process.exit(fehler ? 1 : 0);
