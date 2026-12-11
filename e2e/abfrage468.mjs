import puppeteer from "puppeteer-core";
import { menueShim } from "./hilfen.mjs";

// 468: Abfrage in Nebula – Symbole aus dem Nebula-Satz (Pausieren, Markieren als Fähnchen, Lautsprecher/stumm,
// Plakette richtig/falsch, Haken/Kreuz auf Gewusst/Nicht gewusst), Rundknopf 40 px kreisrund mit zwei Zuständen,
// Rollen „Punkte“, „Beschriftung“, „Balken: leer/gefüllt“ (nur Nebula); Klassisch bleibt ohne diese Symbole.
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

const starte = async neb => {
  await page.evaluate(neb => {
    localStorage.clear();
    const sp = Object.fromEntries(["E1","E2","E3","D1","D2","i1","i2"].map(t => [t, { name: ({E1:"Englisch",D1:"Deutsch"})[t] || "", aktiv: ["E1","D1"].includes(t) }]));
    const vok = [["the weather","das Wetter"],["brave","mutig"],["a journey","eine Reise"]].map(([e, d], i) => ({ id: i + 1, E1: { wert: e, falsch: [] }, D1: { wert: d, falsch: [] }, fortschritt: { score: 1 } }));
    localStorage.setItem("vokabel_liste_l_a", JSON.stringify({ id: "l_a", name: "Unit 3", sprache: "en", spalten: sp, naechste_id: 4, vokabeln: vok }));
    localStorage.setItem("vokabel_listen_index", JSON.stringify([{ id: "l_a", name: "Unit 3", sprache: "en", platz: { z: 0, s: 0 } }]));
    localStorage.setItem("vokabel_slots", JSON.stringify({ verlauf: [], ordner: [], gespeichert: [] }));
    localStorage.setItem("vokabel_einstellungen", JSON.stringify({ gelerntSchwelle: 3, sprache: "alle", autoplay: true, ...(neb ? { oberflaeche: "nebula" } : {}) }));
  }, neb);
  await page.reload(); await sleep(800);
  await page.evaluate(() => [...document.querySelectorAll(".tab")].find(x => x.textContent.includes("Quiz"))?.click()); await sleep(400);
  await page.evaluate(() => { if (document.querySelector("[data-slot-kopf]")?.dataset.slotKopf !== "offen") document.querySelector("[data-slot-kopf-name]")?.click(); }); await sleep(400);
  await klick('[data-liste-id="l_a"]'); await sleep(300);
  await page.evaluate(() => { if (document.querySelector("[data-slot-kopf]")?.dataset.slotKopf === "offen") document.querySelector("[data-slot-kopf-name]")?.click(); }); await sleep(400);
  await klick("[data-start-knopf]"); await sleep(800);
};
const symbole = () => page.evaluate(() => [...document.querySelectorAll("svg.nsym")].map(s => s.dataset.nsym));
const knopf = sel => page.evaluate(s => { const b = document.querySelector(s); if (!b) return null; const c = getComputedStyle(b);
  return { w: b.offsetWidth, h: b.offsetHeight, r: c.borderTopLeftRadius, rand: c.borderTopColor, nsym: b.querySelector("svg.nsym")?.dataset.nsym || "" }; }, sel);
const variable = n => page.evaluate(n => getComputedStyle(document.documentElement).getPropertyValue(n).trim(), n);

await page.goto(URL);

// ── Nebula ──
await starte(true);
ok(await page.evaluate(() => !!document.querySelector("[data-karte-frage]")), "Nebula: Abfrage läuft");
let sy = await symbole();
ok(sy.includes("pausieren") && sy.includes("markieren") && sy.includes("lautsprecher"), `Nebula: Symbole Pausieren, Markieren, Lautsprecher (${sy.join(",")})`);
const auto = await knopf("[data-autoplay-schalter]");
ok(auto && auto.w === 40 && auto.h === 40 && parseFloat(auto.r) >= 20 && auto.nsym === "lautsprecher", `Nebula: Vorlesen oben = Rundknopf 40 px, an = Lautsprecher (${JSON.stringify(auto)})`);
await klick("[data-autoplay-schalter]");
const aus = await knopf("[data-autoplay-schalter]");
ok(aus.nsym === "stumm" && aus.rand !== auto.rand, `Nebula: aus = Lautsprecher mit Kreuz, anderer Rand (${aus.rand} statt ${auto.rand})`);
const mark = await knopf("[data-markieren]");
ok(mark.w === 40 && mark.h === 40 && mark.nsym === "markieren", `Nebula: Markieren = Fähnchen im Rundknopf 40 px (${JSON.stringify(mark)})`);
await klick("[data-markieren]");
const markAn = await knopf("[data-markieren]");
ok(markAn.rand === await page.evaluate(() => getComputedStyle(document.querySelector("[data-markieren]")).color) && markAn.rand !== mark.rand, "Nebula: markiert = Rand und Fähnchen in der Hervorhebung");
const label = await page.evaluate(() => getComputedStyle(document.querySelector(".quiz-label")).color);
ok(label === "rgb(143, 163, 217)", `Nebula: Spaltenname in der Rolle Beschriftung (${label})`);
const punkt = await page.evaluate(() => getComputedStyle(document.querySelector(".score-symbole .sym")).borderTopColor);
ok(punkt === "rgb(0, 230, 214)", `Nebula: Punkte in der Rolle Punkte (${punkt})`);
const balken = await page.evaluate(() => { const t = document.querySelector(".paket-teil"); return t ? { bg: getComputedStyle(t).backgroundColor, r: getComputedStyle(t).borderTopLeftRadius, rand: getComputedStyle(t).borderTopWidth } : null; });
ok(balken && balken.bg === "rgb(30, 48, 102)" && balken.rand === "0px" && parseFloat(balken.r) > 100, `Nebula: Balken ohne Rand, leer in Rolle Balken: leer, runde Enden (${JSON.stringify(balken)})`);
await klick("[data-frei-klick]"); await sleep(300);
sy = await symbole();
ok(sy.includes("aufdecken") && sy.includes("bestaetigen") && sy.includes("abbrechen"), `Nebula: aufgedeckt – Auge, Haken und Kreuz auf den Knöpfen (${sy.join(",")})`);
const ja = await page.evaluate(() => document.querySelector(".karte-btn-ja")?.textContent);
ok(ja === "Gewusst", `Nebula: Knopf ohne ✓-Zeichen, Symbol statt Text (${ja})`);
await klick(".karte-btn-ja"); await sleep(100);
ok((await symbole()).includes("richtig"), "Nebula: gewusst – Plakette „richtig“");
const rollen = await page.evaluate(() => ["--punkte", "--beschriftung", "--balken-leer", "--balken-voll"].map(n => getComputedStyle(document.documentElement).getPropertyValue(n).trim()));
ok(rollen.join(",") === "#00e6d6,#8fa3d9,#1e3066,#00e6d6", `Nebula: Rollen aus der Vorlage (${rollen})`);

// ── Klassisch: keine Nebula-Symbole, Knöpfe wie bisher ──
await starte(false);
ok((await symbole()).length === 0, "Klassisch: keine Nebula-Symbole in der Abfrage");
const kAuto = await knopf("[data-autoplay-schalter]");
ok(kAuto.w === 36, `Klassisch: Vorlesen oben bleibt 36 px (${kAuto.w})`);
ok(await page.evaluate(() => document.querySelector("[data-markieren]")?.textContent) === "🚩", "Klassisch: Markieren bleibt 🚩");
await klick("[data-frei-klick]"); await sleep(300);
ok(await page.evaluate(() => document.querySelector(".karte-btn-ja")?.textContent) === "✓ Gewusst", "Klassisch: „✓ Gewusst“ unverändert");
ok(await variable("--punkte") !== "", "Klassisch: Rollen-Variablen vorhanden (Standardwerte), aber ungenutzt");

// ── Rollen-Liste: neue Rollen nur in Nebula ──
const rollenListe = async () => {
  await page.evaluate(() => [...document.querySelectorAll(".tab")].find(t => t.textContent.includes("Einstellungen")).click()); await sleep(300);
  await page.evaluate(() => { const k = document.querySelector('[data-einst-kopf="farben"]'); if (k.dataset.offen !== "ja") k.click(); }); await sleep(300);
  for (const t of ["vorlagen", "eigene", "werkzeuge"]) {
    if (await page.$("[data-farben-bearbeiten]")) break;
    await page.evaluate(t => document.querySelector(`[data-farb-tab="${t}"]`)?.click(), t); await sleep(300);
  }
  await klick("[data-farben-bearbeiten]"); await sleep(300);
  return page.evaluate(() => [...document.querySelectorAll("[data-schema-editor] [data-farbrolle]")].map(z => z.dataset.farbrolle).join(","));
};
await page.evaluate(() => document.querySelector("[data-quiz-pause]")?.click()); await sleep(500);
let txt = await rollenListe();
ok(/haupt/.test(txt) && !/punkte|balken-voll|beschriftung/.test(txt), `Klassisch: Editor ohne Rollen Punkte/Beschriftung/Balken (${txt.split(",").length} Rollen)`);
await starte(true);
await page.evaluate(() => document.querySelector("[data-quiz-pause]")?.click()); await sleep(500);
txt = await rollenListe();
ok(/punkte/.test(txt) && /balken-voll/.test(txt) && /beschriftung/.test(txt), `Nebula: Editor mit Rollen Punkte/Beschriftung/Balken (${txt.split(",").length} Rollen)`);

await browser.close();
console.log(fehler ? `${fehler} FEHLER` : "ALLES OK");
process.exit(fehler ? 1 : 0);
