import puppeteer from "puppeteer-core";
import { menueShim, neueListe, zuListen } from "./hilfen.mjs";

// 476: Import in Nebula – Zurück als Pfeil-Symbol, „Analysieren“ mit Lupe, „KI-Prompt“ statt „Prompt generieren“ (Titel nicht mehr abgeschnitten),
// Datei/Zwischenablage einzeilig mit Symbol, Löschen als Symbol, „Importieren“ mit Symbol. Klassisch: Texte und Zeichen wie bisher.
const URL = "http://localhost:4199/vokabel-app/";
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--no-first-run"] });
const page = await browser.newPage();
await page.evaluateOnNewDocument(menueShim);
await page.setViewport({ width: 390, height: 844 });
page.on("pageerror", e => console.log("PAGEERROR", e.message));
let fehler = 0;
const ok = (cond, msg) => { if (!cond) fehler++; console.log(cond ? "OK  " : "FAIL", msg); };
const sleep = ms => new Promise(r => setTimeout(r, ms));

const oeffne = async neb => {
  await page.evaluate(neb => { localStorage.clear(); localStorage.setItem("vokabel_einstellungen", JSON.stringify({ sprache: "alle", ...(neb ? { oberflaeche: "nebula" } : {}) })); }, neb);
  await page.reload(); await sleep(800);
  await zuListen(page); await neueListe(page); await sleep(400);
  await page.evaluate(() => { const t = document.querySelector("textarea.inp"); const set = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value").set;
    set.call(t, "Englisch // Deutsch\nthe weather // das Wetter\nbrave // mutig"); t.dispatchEvent(new Event("input", { bubbles: true })); });
  await sleep(300);
};
const kopf = () => page.evaluate(() => {
  const h = document.querySelector(".liste-detail-header"), n = h.querySelector(".liste-detail-header-name");
  return { sym: [...h.querySelectorAll("svg.nsym")].map(s => s.dataset.nsym).join(","), knoepfe: [...h.querySelectorAll(".btn")].map(b => b.textContent.trim()).join(" | "),
    voll: n.scrollWidth <= n.clientWidth };
});
const knoepfe = () => page.evaluate(() => [...document.querySelectorAll(".import-ansicht .btn-sm")].map(b => ({ t: b.textContent.trim(), s: b.querySelector("svg.nsym")?.dataset.nsym || "", h: b.getBoundingClientRect().height })));

await page.goto(URL);
await oeffne(true);
const k = await kopf();
ok(k.sym === "klappe,suchen" && k.knoepfe === "Analysieren | KI-Prompt", `Nebula: Kopf mit Zurück-Pfeil, Lupe, „KI-Prompt“ (${k.sym} · ${k.knoepfe})`);
ok(k.voll, "Nebula: Titel „Importieren“ nicht abgeschnitten (390 px)");
const b = await knoepfe();
ok(b.map(x => `${x.s}:${x.t}`).join(" | ") === "ordner:Datei | importieren:Zwischenablage", `Nebula: Datei/Zwischenablage mit Symbol (${b.map(x => `${x.s}:${x.t}`).join(" | ")})`);
ok(b.every(x => x.h < 40), `Nebula: Knöpfe einzeilig (${b.map(x => Math.round(x.h)).join("/")} px)`);
ok(await page.evaluate(() => document.querySelector(".import-ansicht .btn-icon svg.nsym")?.dataset.nsym) === "loeschen", "Nebula: Text löschen als Symbol");
await page.evaluate(() => [...document.querySelectorAll("button")].find(b => b.textContent.trim() === "Analysieren")?.click()); await sleep(600);
const imp = await page.evaluate(() => { const b = [...document.querySelectorAll(".import-ansicht .btn-primary")].find(x => /^Importieren/.test(x.textContent.trim())); return b && `${b.querySelector("svg.nsym")?.dataset.nsym}:${b.textContent.trim()}`; });
ok(imp === "importieren:Importieren (2)", `Nebula: „Importieren“ mit Symbol (${imp})`);

await oeffne(false);
const kk = await kopf(), kb = await knoepfe();
ok(kk.sym === "" && kk.knoepfe === "Analysieren | Prompt generieren" && kb.map(x => x.t).join(" | ") === "📄 Datei | Aus Zwischenablage",
  `Klassisch: Texte wie bisher (${kk.knoepfe} · ${kb.map(x => x.t).join(" | ")})`);

await browser.close();
console.log(fehler ? `${fehler} FEHLER` : "ALLES OK");
process.exit(fehler ? 1 : 0);
