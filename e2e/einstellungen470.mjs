import puppeteer from "puppeteer-core";
import { menueShim } from "./hilfen.mjs";

// 470: Statistik und Einstellungen in Nebula – Klapp-Pfeil (ein Pfeil, dreht sich) an den Einstellungs-Köpfen und an der
// Vokabelliste der Statistik; Ein/Aus als Elementart „Schalter“ (Akzente je Sprache, Auto-Play, Regeln Leicht/Schwer);
// Langzeit-Stufen in der Rolle Langzeit, fällige hohl in derselben Rolle (474). Klassisch: ▸/▾, An|Aus, Häkchen wie bisher.
const URL = "http://localhost:4199/vokabel-app/";
const SHOT = process.env.SHOT;
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--no-first-run"] });
const page = await browser.newPage();
await page.evaluateOnNewDocument(menueShim);
await page.setViewport({ width: 390, height: 844 });
page.on("pageerror", e => console.log("PAGEERROR", e.message));
let fehler = 0;
const ok = (cond, msg) => { if (!cond) fehler++; console.log(cond ? "OK  " : "FAIL", msg); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const klick = async sel => { await page.evaluate(s => document.querySelector(s)?.click(), sel); await sleep(350); };
const tab = async t => { await page.evaluate(t => [...document.querySelectorAll(".tab")].find(x => x.textContent.includes(t))?.click(), t); await sleep(450); };
const einst = () => page.evaluate(() => JSON.parse(localStorage.getItem("vokabel_einstellungen") || "{}"));

const lade = async neb => {
  await page.evaluate(neb => {
    localStorage.clear();
    const sp = Object.fromEntries(["E1","E2","E3","D1","D2","i1","i2"].map(t => [t, { name: ({E1:"Französisch",D1:"Deutsch"})[t] || "", aktiv: ["E1","D1"].includes(t) }]));
    const h = s => new Date(Date.now() - s * 1000).toISOString();
    const vok = [["le café","der Kaffee"],["la forêt","der Wald"],["être","sein"]].map(([e, d], i) => ({ id: i + 1, E1: { wert: e, falsch: [] }, D1: { wert: d, falsch: [] },
      ...(i === 0 ? { fortschritt: { score: 3, letzteAbfrage: h(86400 * 40) } } : i === 1 ? { fortschritt: { score: 4, letzteAbfrage: h(3600) } } : {}) }));
    localStorage.setItem("vokabel_liste_l_f", JSON.stringify({ id: "l_f", name: "Unité 1", sprache: "fr", spalten: sp, naechste_id: 4, vokabeln: vok }));
    localStorage.setItem("vokabel_listen_index", JSON.stringify([{ id: "l_f", name: "Unité 1", sprache: "fr", platz: { z: 0, s: 0 } }]));
    localStorage.setItem("vokabel_slots", JSON.stringify({ verlauf: [], ordner: [], gespeichert: [] }));
    localStorage.setItem("vokabel_einstellungen", JSON.stringify({ gelerntSchwelle: 3, sprache: "alle", ...(neb ? { oberflaeche: "nebula" } : {}) }));
  }, neb);
  await page.reload(); await sleep(800);
};
const zuAkzenten = async () => {
  await tab("Einstellungen");
  await page.evaluate(() => { const k = document.querySelector('[data-einst-kopf="lernen"]'); if (k.dataset.offen !== "ja") k.click(); }); await sleep(350);
  await klick('[data-einst-unter="akzente"]');
};

await page.goto(URL);

// ── Nebula ──
await lade(true);
await tab("Einstellungen");
let pfeil = await page.evaluate(() => [...document.querySelectorAll(".einst-kopf-pfeil")].map(p => p.querySelector("svg.nsym")?.dataset.nsym || p.textContent).join(","));
ok(/^(klappe,)+klappe$/.test(pfeil), `Nebula: Einstellungs-Köpfe mit Klapp-Pfeil (${pfeil})`);
await klick('[data-einst-kopf="lernen"]');
const dreh = await page.evaluate(() => { const s = document.querySelector('[data-einst-kopf="lernen"] svg.nsym'); return { offen: s.classList.contains("offen"), zu: !document.querySelector('[data-einst-kopf="sicherung"] svg.nsym').classList.contains("offen") }; });
ok(dreh.offen && dreh.zu, "Nebula: offener Kopf – Pfeil gedreht, andere nicht");
await klick('[data-einst-unter="akzente"]');
ok(await page.evaluate(() => !!document.querySelector('[data-akzent-schalter="fr"]') && !document.querySelector('[data-akzent-sprache]')), "Nebula: Akzente je Sprache als Schalter statt An|Aus");
const vorher = !!(await einst()).akzenteSprachen?.fr;
const an0 = await page.evaluate(() => document.querySelector('[data-akzent-schalter="fr"]').getAttribute("aria-checked"));
await klick('[data-akzent-schalter="fr"]');
const an1 = await page.evaluate(() => document.querySelector('[data-akzent-schalter="fr"]').getAttribute("aria-checked"));
ok(an0 !== an1 && (await einst()).akzenteSprachen?.fr === (an1 === "true"), `Nebula: Schalter schaltet um und speichert (${an0} → ${an1}, vorher gespeichert ${vorher})`);
const farbeAn = await page.evaluate(() => { const s = document.querySelector('[data-akzent-schalter="fr"]'); return getComputedStyle(s).backgroundColor; });
ok(an1 === "true" ? farbeAn === "rgb(0, 230, 214)" : farbeAn !== "rgb(0, 230, 214)", `Nebula: an = Hauptfarbe, aus = Rahmen (${an1}, ${farbeAn})`);
if (SHOT) await page.screenshot({ path: `${SHOT}/akzente.png` });

// Regeln Leicht/Schwer und Vorlesen
await tab("Quiz");
await page.evaluate(() => { if (document.querySelector("[data-slot-kopf]")?.dataset.slotKopf !== "offen") document.querySelector("[data-slot-kopf-name]")?.click(); }); await sleep(400);
await klick('[data-liste-id="l_f"]');
await page.evaluate(() => { if (document.querySelector("[data-slot-kopf]")?.dataset.slotKopf === "offen") document.querySelector("[data-slot-kopf-name]")?.click(); }); await sleep(400);
// 488: Regeln stehen jetzt in Einstellungen › Lernen
await tab("Einstellungen"); await page.evaluate(() => { const k = document.querySelector('[data-einst-kopf="lernen"]'); if (k.dataset.offen !== "ja") k.click(); }); await sleep(400);
await klick("[data-stufe-regeln]");
const regeln = await page.evaluate(() => ({ schalter: document.querySelectorAll("[data-regel-schalter]").length, haken: document.querySelectorAll(".modal .checkbox").length }));
ok(regeln.schalter >= 4 && regeln.haken === 0, `Nebula: Regeln Leicht/Schwer als Schalter (${regeln.schalter} Schalter, ${regeln.haken} Häkchen)`);
const r0 = await page.evaluate(() => document.querySelector("[data-regel-schalter]").className);
await page.evaluate(() => document.querySelector("[data-regel-schalter]").parentElement.click()); await sleep(300);
const r1 = await page.evaluate(() => document.querySelector("[data-regel-schalter]").className);
ok(r0 !== r1, `Nebula: Regel umschalten (${r0} → ${r1})`);
if (SHOT) await page.screenshot({ path: `${SHOT}/regeln.png` });
await page.keyboard.press("Escape"); await sleep(300);
await page.evaluate(() => document.querySelector(".modal-overlay, .modal-hintergrund")?.click()); await sleep(300);
await page.evaluate(() => document.querySelector(".overlay")?.click()); await sleep(300);
// 488: Auto-Play als eigener Knopf in Einstellungen › Stimmen
await page.evaluate(() => { const k = document.querySelector('[data-einst-kopf="stimmen"]'); if (k.dataset.offen !== "ja") k.click(); }); await sleep(400);
await klick('[data-einst-unter="autoplay"]');
const ap0 = (await einst()).autoplay;
ok(await page.evaluate(() => !!document.querySelector("[data-autoplay-dialog]")), "Nebula: Auto-Play als Schalter");
await klick("[data-autoplay-dialog]");
ok(!!(await einst()).autoplay !== !!ap0, `Nebula: Auto-Play umgeschaltet (${!!ap0} → ${!!(await einst()).autoplay})`);
if (SHOT) await page.screenshot({ path: `${SHOT}/vorlesen.png` });
await page.keyboard.press("Escape"); await sleep(300);

// Statistik
await lade(true);
await tab("Statistik");
const st = await page.evaluate(() => {
  const teil = document.querySelector('[data-st-langzeit] [data-st-teil="r"]'), hohl = document.querySelector('[data-st-langzeit] .st-hohl');
  return { r: teil && getComputedStyle(teil).backgroundColor, hohl: hohl && getComputedStyle(hohl).backgroundColor, innen: hohl && getComputedStyle(hohl, "::before").backgroundColor };
});
ok(st.r === "rgb(0, 230, 214)", `491: Nebula – Langzeit-Stufe in der Rolle Gelernt (${st.r})`);
ok(st.hohl === "rgb(0, 230, 214)" && st.innen === "rgb(140, 92, 255)", `491: Nebula – fällige als innerer Balken in Langzeit / Fällig, außen Gelernt (${st.hohl} / ${st.innen})`);
// 490: Vokabelliste als Feld-Knopf – der Pfeil (::after) dreht sich beim Auf-/Zuklappen
const listePfeil = () => page.evaluate(() => { const k = document.querySelector("[data-statistik-liste-kopf]"); return { st: k.dataset.statistikListeKopf, m: getComputedStyle(k, "::after").maskImage || getComputedStyle(k, "::after").webkitMaskImage, t: getComputedStyle(k, "::after").transform }; });
const k0 = await listePfeil();
ok(/svg/.test(k0.m || ""), "Nebula: Vokabelliste mit Klapp-Pfeil");
await klick("[data-statistik-liste-kopf]"); await new Promise(r => setTimeout(r, 400));
const k1 = await listePfeil();
ok(k0.st !== k1.st && k0.t !== k1.t, `Nebula: Pfeil dreht sich beim Auf-/Zuklappen (${k0.st} ${k0.t} → ${k1.st} ${k1.t})`);
if (SHOT) await page.screenshot({ path: `${SHOT}/statistik.png`, fullPage: true });

// ── Klassisch ──
await lade(false);
await tab("Einstellungen");
pfeil = await page.evaluate(() => [...document.querySelectorAll(".einst-kopf-pfeil")].map(p => p.textContent).join(""));
ok(/^▸+$/.test(pfeil), `Klassisch: Pfeile ▸ wie bisher (${pfeil})`);
await zuAkzenten();
ok(await page.evaluate(() => !!document.querySelector('[data-akzent-sprache="fr:an"]') && !document.querySelector(".schalter")), "Klassisch: Akzente An|Aus wie bisher");
await tab("Statistik");
ok(await page.evaluate(() => document.querySelectorAll("svg.nsym").length) === 0, "Klassisch: keine Nebula-Symbole in der Statistik");

await browser.close();
console.log(fehler ? `${fehler} FEHLER` : "ALLES OK");
process.exit(fehler ? 1 : 0);
