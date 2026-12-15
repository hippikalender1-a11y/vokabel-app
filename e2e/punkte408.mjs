import puppeteer from "puppeteer-core";
import { zuListen, listeKachelOeffnen } from "./hilfen.mjs";

// 408: „Liste bearbeiten“ ohne Quiz starten · Quiz erstellen · Statistik; 410: dafür „Lernen“ und „Inhalt“ – antippen klappt das Menü
// darunter auf (wie Lern-Modus), noch einmal antippen klappt es zu; 409: Panel einer Liste – „＋ Quiz erstellen“ breit über
// „📂 Liste bearbeiten“; 411: ↑ auch in „Liste bearbeiten“, wenn die Liste vorher angetippt war; 412: Listen-Kacheln mit Balken wie die Quiz,
// „Gelernte ausblenden“ blendet ganz gelernte Listen aus
const URL = "http://localhost:4199/vokabel-app/";
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--no-first-run"] });
const page = await browser.newPage();
await page.setViewport({ width: 390, height: 844 });
page.on("pageerror", e => console.log("PAGEERROR", e.message));
let fehler = 0;
const ok = (cond, msg) => { if (!cond) fehler++; console.log(cond ? "OK  " : "FAIL", msg); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const kontext = async sel => { await page.evaluate(s => { const el = document.querySelector(s); el.scrollIntoView({ block: "center" }); const r = el.getBoundingClientRect();
  el.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: r.x + 10, clientY: r.y + 10 })); }, sel); await sleep(400); };
const panel = () => page.evaluate(() => [...document.querySelectorAll("[data-info-panel] [data-info-aktion]")].map(b => `${b.dataset.infoAktion}${b.classList.contains("haupt") ? "#haupt" : ""}`));
const panelZu = async () => { await page.evaluate(() => document.querySelector("[data-info-schliessen]")?.click()); await sleep(300); };

await page.goto(URL);
await page.evaluate(() => {
  localStorage.clear();
  localStorage.setItem("vokabel_stufen_v1", "1");
  const heute = new Date().toISOString();
  const sp = Object.fromEntries(["E1","E2","E3","D1","D2","i1","i2"].map(t => [t, { name: {E1:"Englisch",D1:"Deutsch"}[t] || "", aktiv: ["E1","D1"].includes(t) }]));
  // Unit 1: 60 Vokabeln, 15 gelernt (Score 5), 6 davon heute abgefragt; Unit 2: alles gelernt
  const vok = (n, gelernt, heuteN) => Array.from({ length: n }, (_, i) => ({ id: i + 1, E1: { wert: `word${i + 1}`, falsch: [] }, D1: { wert: `Wort${i + 1}`, falsch: [] },
    ...(i < gelernt ? { fortschritt: { score: 5, stufe: 1, stufeSeit: heute, ...(i < heuteN ? { letzteAbfrage: heute } : {}) } } : {}) }));
  localStorage.setItem("vokabel_liste_l_a", JSON.stringify({ id:"l_a", name:"Unit 1", sprache:"en", spalten: sp, naechste_id: 61, vokabeln: vok(60, 15, 6) }));
  localStorage.setItem("vokabel_liste_l_b", JSON.stringify({ id:"l_b", name:"Unit 2", sprache:"en", spalten: sp, naechste_id: 5, vokabeln: vok(4, 4, 0) }));
  localStorage.setItem("vokabel_listen_index", JSON.stringify([{ id:"l_a", name:"Unit 1", sprache:"en", platz:{z:0,s:0} }, { id:"l_b", name:"Unit 2", sprache:"en", platz:{z:1,s:0} }]));
});
await page.reload(); await sleep(900);
await page.evaluate(() => { const u = document.querySelector('[data-auswahl-umschalter="listen"]'), n = document.querySelector("[data-slot-kopf-name]"); if (u && n && /Liste oder Quiz wählen/.test(n.textContent)) { u.click(); u.click(); } }); await sleep(300);
await zuListen(page);

// ── 412: Listen-Kacheln – Balken statt Mini-Kreise, heute Abgefragtes als Füllung ──
const kachel = id => page.evaluate(i => { const k = document.querySelector(`[data-liste-id="${i}"]`); if (!k) return null; const f = k.querySelector("[data-listen-balken]");
  return { pct: f?.dataset.listenBalken, voll: !!f?.querySelector(".kachel-balken.voll"), haken: !!f?.querySelector(".kachel-voll"), heute: k.dataset.heute, fuellung: /linear-gradient/.test(k.style.backgroundImage), kreise: !!k.querySelector("[data-listen-kreise]") }; }, id);
let a = await kachel("l_a"), b = await kachel("l_b");
ok(a && a.pct === "25" && !a.voll && !a.kreise, `412: Unit 1 – Balken 25 % statt Kreise (${JSON.stringify(a)})`);
ok(a && a.heute === "12" && a.fuellung, `412: Unit 1 – heute abgefragt als Füllung (6 von 51 anstehenden → 12 %, ruhende Gelernte zählen nicht – wie bei den Quiz) (${JSON.stringify(a)})`);
ok(b && b.pct === "100" && b.voll && b.haken && b.fuellung && b.heute === "100", `412/422/430: Unit 2 – voll mit ✓, gefüllt wie heute abgefragt (nichts fällig) (${JSON.stringify(b)})`);

// ── 412: „Gelernte ausblenden“ im Menü der Listen-Ebene, blendet ganz gelernte Listen aus ──
await kontext("[data-alle-listen]");
let m = await panel();
ok(m.includes("🙈 Gelernte ausblenden"), `412: Menü der Listen-Ebene mit „🙈 Gelernte ausblenden“ (${m.join(" | ")})`);
await page.evaluate(() => document.querySelector('[data-info-aktion="🙈 Gelernte ausblenden"]').click()); await sleep(500);
ok(!(await page.$('[data-liste-id="l_b"]')) && !!(await page.$('[data-liste-id="l_a"]')), "412: Unit 2 (ganz gelernt) ausgeblendet, Unit 1 bleibt");
await kontext("[data-alle-listen]");
ok((await panel()).includes("👁 Gelernte einblenden"), "412: danach „👁 Gelernte einblenden“");
await page.evaluate(() => document.querySelector('[data-info-aktion="👁 Gelernte einblenden"]').click()); await sleep(500);
ok(!!(await page.$('[data-liste-id="l_b"]')), "412: wieder eingeblendet");

// ── 409: Panel einer Liste – „＋ Quiz erstellen“ breit direkt über „📂 Liste bearbeiten“ ──
await kontext('[data-liste-id="l_a"]');
m = await panel();
const iA = m.indexOf("＋ Quiz erstellen#haupt"), iL = m.indexOf("📂 Liste bearbeiten#haupt");
ok(iA >= 0 && iL === iA + 1 && iL === m.length - 1, `409: „＋ Quiz erstellen“ breit über „📂 Liste bearbeiten“ (${m.join(" | ")})`);
const farbe = await page.evaluate(() => { const x = document.querySelector('[data-info-aktion="＋ Quiz erstellen"]'), y = document.querySelector('[data-info-aktion="📂 Liste bearbeiten"]');
  return [getComputedStyle(x).backgroundColor, getComputedStyle(y).backgroundColor, Math.round(x.getBoundingClientRect().width), Math.round(y.getBoundingClientRect().width)]; });
ok(farbe[0] === farbe[1] && farbe[2] === farbe[3], `409: gleich gefüllt und gleich breit wie „Liste bearbeiten“ (${farbe.join(" / ")})`);
ok(!m.some(x => /Ablage/.test(x) && /aufteilen/.test(x)), "409: nicht mehr in der Ablage");
await page.evaluate(() => document.querySelector('[data-info-aktion="＋ Quiz erstellen"]').click()); await sleep(800);
await page.click('[data-neue-session-art="mehrere"]'); await sleep(600);   // 514: „＋ Quiz erstellen“ → aufteilen
ok(!!(await page.$("[data-aufteilen]")), "409: führt in „In mehrere Quiz aufteilen“");
await page.evaluate(() => [...document.querySelectorAll("[data-aufteilen] button")].find(b => /Abbrechen/.test(b.textContent))?.click()); await sleep(500);

// ── 411: Liste antippen, dann über das Panel öffnen – ↑ erscheint trotzdem ──
await zuListen(page);
await page.click('[data-liste-id="l_a"]'); await sleep(500);   // wählt aus (listenWahl) und lädt
await listeKachelOeffnen(page, "l_a");
ok(!!(await page.$("[data-listen-zeile]")), "Liste bearbeiten geöffnet");

// ── 408/410: Knöpfe der geöffneten Liste ──
const knoepfe = () => page.evaluate(() => ({ alt: [...document.querySelectorAll("button")].filter(b => /^(Quiz starten|Quiz erstellen|Statistik)$/.test(b.textContent.trim()) && b.closest(".sektion")).length,
  menues: [...document.querySelectorAll("[data-liste-menue]")].map(b => `${b.dataset.listeMenue}:${b.textContent.trim()}${b.classList.contains("bestaetigen-knopf") ? "#hell" : ""}`).join("|"),
  inhalt: [...document.querySelectorAll("[data-liste-menue-inhalt] [data-liste-aktion]")].map(b => b.dataset.listeAktion), vokabeln: !!document.querySelector('[data-such-ziel="liste"]') }));
let k = await knoepfe();
ok(k.alt === 0, `408: kein „Quiz starten“, „Quiz erstellen“, „Statistik“ (${k.alt})`);
ok(k.menues === "lernen:📊 Lernen|inhalt:📚 Inhalt" && k.inhalt.length === 0, `410: Knöpfe „Lernen“ und „Inhalt“, zu (${k.menues})`);
await page.click('[data-liste-menue="lernen"]'); await sleep(300);
k = await knoepfe();
ok(k.menues === "lernen:Bestätigen#hell|inhalt:📚 Inhalt", `410: Lernen offen – „Bestätigen“ hervorgehoben (${k.menues})`);
ok(k.inhalt.includes("↺ Lernstand zurücksetzen") && k.inhalt.includes("＋ Quiz erstellen"), `410: Lernen-Menü darunter (${k.inhalt.join(" | ")})`);
const hell = await page.evaluate(() => { const b = document.querySelector('[data-liste-menue="lernen"]'); const d = document.createElement("div"); d.style.background = "var(--bestaetigen)"; document.body.appendChild(d);
  const c = getComputedStyle(d).backgroundColor; d.remove(); return getComputedStyle(b).backgroundColor === c; });
ok(hell, "410: offen in der Bestätigen-Farbe");
await page.click('[data-liste-menue="inhalt"]'); await sleep(300);
k = await knoepfe();
ok(k.menues === "lernen:📊 Lernen|inhalt:Bestätigen#hell" && k.inhalt.includes("📤 Exportieren") && k.inhalt.includes("＋ Vokabeln importieren"), `410: Inhalt offen, Lernen zu (${k.menues}; ${k.inhalt.join(" | ")})`);
await page.click('[data-liste-menue="inhalt"]'); await sleep(300);
k = await knoepfe();
ok(k.menues === "lernen:📊 Lernen|inhalt:📚 Inhalt" && k.inhalt.length === 0, "410: noch einmal antippen klappt zu");
await page.click('[data-liste-bereich="vokabeln"]'); await sleep(400);
ok(!(await page.$("[data-liste-menues]")), "410: Vokabeln offen – „Lernen“ und „Inhalt“ ausgeblendet");

// ── 411: weit nach unten scrollen → ↑ ──
await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight)); await sleep(400);
ok(!!(await page.$("[data-nach-oben]")), "411: ↑ erscheint in „Liste bearbeiten“, obwohl die Liste vorher angetippt war");
await page.click("[data-nach-oben]"); await sleep(300);
ok(await page.evaluate(() => window.scrollY) === 0, "411: ↑ springt an den Anfang");

// ── 410: ein Punkt im Menü führt aus und klappt zu ──
await page.click('[data-liste-bereich="vokabeln"]'); await sleep(300);
await page.click('[data-liste-menue="lernen"]'); await sleep(300);
await page.evaluate(() => document.querySelector('[data-liste-aktion="＋ Quiz erstellen"]').click()); await sleep(800);
await page.click('[data-neue-session-art="mehrere"]'); await sleep(600);   // 514: „＋ Quiz erstellen“ → aufteilen
ok(!!(await page.$("[data-aufteilen]")), "410: „＋ Quiz erstellen“ aus dem Lernen-Menü öffnet das Aufteilen");

console.log(fehler ? `${fehler} FEHLER` : "ALLES OK");
await browser.close();
