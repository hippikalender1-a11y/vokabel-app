import puppeteer from "puppeteer-core";
import { menueShim, listeKachelOeffnen } from "./hilfen.mjs";

// 463: dritte Stufe der Auswahl heißt „Sammlungen“ (statt „Heute“); 464: mehr Abstand zwischen den Sammlungs-Knöpfen und den Listen;
// 465: kein „Score: …“ mehr oben in der Abfrage; 466: neue (nie abgefragte) Vokabeln in allen Vokabellisten grau hinterlegt – je Abfrageart
const URL = "http://localhost:4199/vokabel-app/";
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--no-first-run"] });
const page = await browser.newPage();
await page.evaluateOnNewDocument(menueShim);
await page.setViewport({ width: 390, height: 844 });
page.on("pageerror", e => console.log("PAGEERROR", e.message));
let fehler = 0;
const ok = (cond, msg) => { if (!cond) fehler++; console.log(cond ? "OK  " : "FAIL", msg); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const tab = async n => { await page.evaluate(n => [...document.querySelectorAll(".tab")].find(t => t.textContent.includes(n))?.click(), n); await sleep(500); };
const klick = async sel => { await page.evaluate(s => document.querySelector(s)?.click(), sel); await sleep(450); };
const auswahlAuf = async () => { await page.evaluate(() => { if (document.querySelector("[data-slot-kopf]")?.dataset.slotKopf !== "offen") document.querySelector("[data-slot-kopf-name]")?.click(); }); await sleep(400); };
const auswahlZu = async () => { await page.evaluate(() => { if (document.querySelector("[data-slot-kopf]")?.dataset.slotKopf === "offen") document.querySelector("[data-slot-kopf-name]")?.click(); }); await sleep(500); };
const zuStufe = async ziel => { for (let i = 0; i < 3 && await page.evaluate(() => document.querySelector("[data-auswahl-umschalter]")?.dataset.auswahlUmschalter) !== ziel; i++) await klick("[data-auswahl-umschalter]"); };
// Hintergrund der neuen Vokabeln = Farbrolle --vok-neu
const neuFarbe = () => page.evaluate(() => { const d = document.createElement("div"); d.style.background = "var(--vok-neu)"; document.body.appendChild(d);
  const c = getComputedStyle(d).backgroundColor; d.remove(); return c; });
const zeilen = sel => page.evaluate(s => [...document.querySelectorAll(s)].map(z => ({ neu: z.hasAttribute("data-vok-neu"), bg: getComputedStyle(z).backgroundColor })), sel);
const muster = z => z.map(x => x.neu ? "N" : "·").join("");

await page.goto(URL);
await page.evaluate(() => {
  localStorage.clear();
  const sp = Object.fromEntries(["E1","E2","E3","D1","D2","i1","i2"].map(t => [t, { name: "", aktiv: ["E1","D1"].includes(t) }]));
  const jetzt = Date.now(), h = s => new Date(jetzt - s * 1000).toISOString();
  const liste = (id, name, n, extra) => { localStorage.setItem(`vokabel_liste_${id}`, JSON.stringify({ id, name, sprache: "en", spalten: sp, naechste_id: n + 1,
    vokabeln: Array.from({ length: n }, (_, i) => ({ id: i + 1, E1: { wert: `${name}${i}`, falsch: [] }, D1: { wert: `${name.toUpperCase()}${i}`, falsch: [] }, ...(extra(i) || {}) })) }));
    return { id, name, sprache: "en" }; };
  // Alpha: Nr. 1–3 heute abgefragt (Übersetzung), Nr. 4 nur im Diktat abgefragt, Nr. 5 markiert; Rest neu
  const a = liste("l_alpha", "Alpha", 10, i => i < 3 ? { fortschritt: { score: 1, letzteAbfrage: h(60) } } : i === 3 ? { diktatFortschritt: { score: 1, letzteAbfrage: h(60) } } : i === 4 ? { markiert: true } : null);
  const b = liste("l_beta", "Beta", 8, () => null);
  localStorage.setItem("vokabel_listen_index", JSON.stringify([{ ...a, platz: { z: 0, s: 0 } }, { ...b, platz: { z: 1, s: 0 } }]));
  localStorage.setItem("vokabel_slots", JSON.stringify({ verlauf: [], ordner: [], gespeichert: [] }));
  localStorage.setItem("vokabel_einstellungen", JSON.stringify({ gelerntSchwelle: 3, sprache: "alle" }));
});
await page.reload(); await sleep(900);
const farbe = await neuFarbe();

// Alpha ganz laden (über „Listen“)
await tab("Quiz");
await auswahlAuf();
await zuStufe("listen");
await klick('[data-liste-id="l_alpha"]'); await sleep(800);
await auswahlZu();

// ── 466: Quiz-Tab – Vokabelliste über „n V“ ──
await klick("[data-kopf-anzahl]"); await sleep(500);
let z = await zeilen('.vok-zeile[data-such-ziel="quiz"]');
ok(z.length === 10 && z.filter(x => x.neu).length === 7 && z.filter(x => x.neu).every(x => x.bg === farbe), `466: Quiz-Vokabelliste – 7 von 10 grau (Farbrolle „Neue Vokabeln“ ${farbe}) (${muster(z)})`);
await page.evaluate(() => document.querySelector("[data-vok-bestaetigen]")?.click()); await sleep(500);

// ── 466: Statistik – Vokabelzeilen, je Abfrageart ──
await tab("Statistik");
await page.evaluate(() => { const k = document.querySelector('[data-statistik-liste-kopf="zu"]'); if (k) k.click(); }); await sleep(400);
z = await zeilen("[data-statistik-vok]");
ok(z.length === 10 && z.filter(x => x.neu).length === 7 && z.filter(x => x.neu).every(x => x.bg === farbe) && z.filter(x => !x.neu).every(x => x.bg !== farbe),
  `466: Statistik – 7 von 10 grau (${muster(z)})`);
const artName = () => page.evaluate(() => document.querySelector("[data-st-art-name]")?.textContent || "");
for (let i = 0; i < 3 && !/Diktat/.test(await artName()); i++) await klick("[data-kreismitte]");
if (/Diktat/.test(await artName())) {
  z = await zeilen("[data-statistik-vok]");
  ok(z.length === 10 && z.filter(x => x.neu).length === 9, `466: Statistik im Diktat – „neu“ nach dem Diktat-Stand (9 neu) (${muster(z)})`);
  // ── 466: Info-Box in der Statistik folgt der Abfrageart ──
  await page.evaluate(() => { const i = document.querySelector("[data-slot-info]"); if (i?.dataset.slotInfoZu !== undefined) i.click(); }); await sleep(300);
  await klick("[data-vorschau-vokabeln]");
  z = await zeilen("[data-vorschau-nr]");
  ok(z.length === 10 && z.filter(x => x.neu).length === 9, `466: Info-Vokabelliste im Diktat – 9 neu (${muster(z)})`);
  await klick("[data-vorschau-vokabeln]");
  for (let i = 0; i < 3 && !/Übersetzung/.test(await artName()); i++) await klick("[data-kreismitte]");
} else ok(false, "Statistik: Abfrageart Diktat nicht wählbar");

// ── 466: Info-Box – Vokabelliste (Übersetzung) ──
await page.evaluate(() => { const i = document.querySelector("[data-slot-info]"); if (i?.dataset.slotInfoZu !== undefined) i.click(); }); await sleep(300);
await klick("[data-vorschau-vokabeln]");
z = await zeilen("[data-vorschau-nr]");
ok(z.length === 10 && z.filter(x => x.neu).length === 7 && z.filter(x => x.neu).every(x => x.bg === farbe) && z.filter(x => !x.neu).every(x => x.bg !== farbe),
  `466: Info-Vokabelliste – 7 von 10 grau (${muster(z)})`);
await klick("[data-vorschau-vokabeln]");

// ── 466: Liste bearbeiten ──
await tab("Quiz");
await auswahlAuf();
await zuStufe("listen");
await listeKachelOeffnen(page, "l_alpha");
await page.evaluate(() => { const b = document.querySelector('[data-liste-bereich="vokabeln"]'); if (b && !b.closest(".offen")) b.click(); }); await sleep(500);
z = await zeilen('.liste-zeile[data-such-ziel="liste"]');
ok(z.length === 10 && z.filter(x => x.neu).length === 7 && z.filter(x => x.neu).every(x => x.bg === farbe), `466: Liste bearbeiten – 7 von 10 grau (${muster(z)})`);

// ── 463/464: Stufe „Sammlungen“, Abstand unter den Sammlungs-Knöpfen (mit Rahmen der geladenen Liste) ──
await page.reload(); await sleep(900);
await tab("Quiz");
await auswahlAuf();
await zuStufe("heute");
const st = await page.evaluate(() => { const u = document.querySelector("[data-auswahl-umschalter]");
  return { art: u?.dataset.auswahlUmschalter, aktuell: u?.querySelector("[data-aktuell]")?.textContent.trim(), alle: u?.textContent.replace(/\s+/g, " ").trim() }; });
ok(st.art === "heute" && st.aktuell === "Sammlungen" && !/Heute/.test(st.alle), `463: dritte Stufe heißt „Sammlungen“, kein „Heute“ im Umschalter (${JSON.stringify(st)})`);
await klick('[data-liste-id="l_alpha"]'); await sleep(600);
await auswahlAuf();
await zuStufe("heute");
const abst = await page.evaluate(() => {
  const r = e => e?.getBoundingClientRect();
  const gruppen = [...document.querySelectorAll("[data-heute-filter-gruppe]")].map(r), knoepfe = r(document.querySelector("[data-heute-knoepfe]"));
  const kachel = document.querySelector('[data-liste-id="l_alpha"]'), kr = r(kachel), cs = kachel && getComputedStyle(kachel);
  const sh = cs?.boxShadow || "", spreads = [...sh.matchAll(/(-?[\d.]+)px (-?[\d.]+)px (-?[\d.]+)px (-?[\d.]+)px/g)].map(m => +m[4]);
  const aussen = Math.max(0, cs ? (parseFloat(cs.outlineWidth) || 0) + (parseFloat(cs.outlineOffset) || 0) : 0, ...spreads);   // Rahmen der geladenen Liste ragt hinaus
  if (!gruppen.length || !knoepfe || !kr) return null;
  return { oben: Math.round(knoepfe.top - Math.max(...gruppen.map(g => g.bottom))), unten: Math.round(kr.top - knoepfe.bottom), aussen };
});
ok(abst && abst.aussen > 0 && abst.unten - abst.aussen >= abst.oben - 1, `464: unter den Sammlungs-Knöpfen (bis zum Rahmen der geladenen Liste) mindestens so viel Platz wie darüber (${JSON.stringify(abst)})`);
await auswahlZu();

// ── 465: kein „Score:“ oben in der Abfrage ──
await klick("[data-start-knopf]"); await sleep(800);
const kopf = await page.evaluate(() => ({ quiz: !!document.querySelector("[data-kopf-zaehler]"), text: document.querySelector(".topbar")?.textContent || "" }));
ok(kopf.quiz && !/Score|Akzente:/.test(kopf.text), `465: Abfrage-Kopf ohne „Score:“ (${kopf.text.replace(/\s+/g, " ").trim()})`);

await browser.close();
console.log(fehler ? `\n${fehler} FEHLER` : "\nALLES OK");
process.exit(fehler ? 1 : 0);
