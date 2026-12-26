import puppeteer from "puppeteer-core";
import { auswahlZu, menueShim } from "./hilfen.mjs";

// 503 Schritt 2: Schulordner – Ordner lang drücken › „🎓 Schulordner“; darin Zeitleiste (neueste oben) und „＋ Aufgegeben“
// 516: im Quiz-Tab mit der normalen Vokabel-Auswahl (antippen, lang drücken = Von–Bis; frühere Aufgaben tragen ihr Datum), oben Kasten mit Datum; „📝 Wörter ändern“.
const URL = process.env.URL || "http://localhost:4199/vokabel-app/";
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--no-first-run"] });
const page = await browser.newPage();
await page.setViewport({ width: 390, height: 900 });
await page.evaluateOnNewDocument(menueShim);
page.on("pageerror", e => console.log("PAGEERROR", e.message));
let fehler = 0;
const ok = (cond, msg) => { if (!cond) fehler++; console.log(cond ? "OK  " : "FAIL", msg); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const W = [["pitch", "Spielfeld"], ["snow", "Schnee"], ["weather", "Wetter"], ["cloud", "Wolke"], ["rain", "Regen"], ["wind", "Wind"]];
const zwei = n => String(n).padStart(2, "0");
const iso = d => `${d.getFullYear()}-${zwei(d.getMonth() + 1)}-${zwei(d.getDate())}`;
const heute = new Date(), gestern = new Date(Date.now() - 864e5);
const name = d => `${zwei(d.getDate())}.${zwei(d.getMonth() + 1)}.${String(d.getFullYear()).slice(2)}`;

const lade = async neb => {
  await page.goto(URL);
  await page.evaluate((W, neb) => {
    localStorage.clear();
    localStorage.setItem("vokabel_einstellungen", JSON.stringify({ sprache: "alle", ...(neb ? { oberflaeche: "nebula" } : {}) }));
    const sp = Object.fromEntries(["E1","E2","E3","D1","D2","i1","i2"].map(t => [t, { name: {E1:"Englisch",D1:"Deutsch"}[t] || "", aktiv: ["E1","D1"].includes(t) }]));
    localStorage.setItem("vokabel_liste_l_en", JSON.stringify({ id:"l_en", name:"Unit 2", sprache:"en", spalten: sp, naechste_id: 7,
      vokabeln: W.map(([e, d], i) => ({ id: i + 1, E1: { wert: e, falsch: [] }, D1: { wert: d, falsch: [] } })) }));
    localStorage.setItem("vokabel_listen_index", JSON.stringify([{ id:"l_en", name:"Unit 2", sprache:"en" }]));
    localStorage.setItem("vokabel_slots", JSON.stringify({ verlauf:[], ordner:[{ id:"o1", name:"Englisch", platz:{z:0,s:0} }], gespeichert:[] }));
  }, W, neb);
  await page.reload(); await sleep(600);
  // Quiz-Tab, Auswahl offen, „Quiz“ im Raster
  await page.evaluate(() => [...document.querySelectorAll(".tab")].find(t => t.textContent.includes("Quiz"))?.click()); await sleep(300);
  await page.evaluate(() => { const k = document.querySelector("[data-slot-kopf]"); if (k && k.dataset.slotKopf !== "offen") document.querySelector("[data-slot-kopf-name]")?.click(); }); await sleep(300);
  for (let i = 0; i < 3 && await page.evaluate(() => document.querySelector("[data-auswahl-umschalter]")?.dataset.auswahlUmschalter !== "quiz"); i++) {
    await page.evaluate(() => (document.querySelector('[data-auswahl-stufe="quiz"]') || document.querySelector("[data-auswahl-umschalter]"))?.click()); await sleep(250); }
};
// 548: Schulordner öffnet mit der Tagesansicht – für Zeitleiste/Knöpfe zur Liste umschalten
const liste = async () => { if (!(await page.$("[data-schul-aktionen]")) && await page.$("[data-schul-ansicht]")) { await page.evaluate(() => document.querySelector("[data-schul-ansicht]").click()); await sleep(400); } };
const slots = () => page.evaluate(() => JSON.parse(localStorage.getItem("vokabel_slots")));
const menue = async (sel, aktion) => {
  if (sel.includes("data-slot-id")) await liste();
  await page.evaluate(s => { const el = document.querySelector(s); el.scrollIntoView({ block: "center" }); const r = el.getBoundingClientRect();
    el.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: r.x + 10, clientY: r.y + 10 })); }, sel);
  await sleep(350);
  const da = await page.evaluate(async a => { const b = window.__aktion(a); if (!b) return false; await b.click(); return true; }, aktion);
  await sleep(400);
  return da;
};
const wort = i => page.click(`.vok-zeile[data-such-id="l_en__${i}"]`);
const lang = async sel => { await page.evaluate(s => { const el = document.querySelector(s); const r = el.getBoundingClientRect();
  el.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: r.x + 10, clientY: r.y + 10 })); }, sel); await sleep(350); };
const listeZu = async () => { if (await page.evaluate(() => !!document.querySelector("[data-vok-bestaetigen]"))) { await page.click("[data-vok-bestaetigen]"); await sleep(300); } };
const fertig = async () => { await listeZu(); await page.click("[data-aufgabe-fertig]"); await sleep(700); };
// 518: „＋ Aufgegeben“ beginnt mit der Listenauswahl (Listen der letzten Aufgabe angehakt), „Weiter“ → Wörter
const aufgegeben = async () => {
  await liste();
  await page.click('[data-schul-neu="aufgabe"]'); await sleep(400);
  const z = await page.evaluate(() => ({ schritt: document.querySelector("[data-neue-session-dialog]")?.dataset.neueSessionDialog,
    an: [...document.querySelectorAll('[data-neu-liste][data-an="an"]')].map(b => b.dataset.neuListe).join(),
    weiter: !document.querySelector("[data-neu-weiter]")?.disabled, titel: document.querySelector(".modal-titel")?.textContent || "" }));
  if (!z.an) await page.click('[data-neu-liste="l_en"]');
  await sleep(150); await page.click("[data-neu-weiter]"); await sleep(500);
  return z;
};

for (const neb of [false, true]) {
  const wo = neb ? "Nebula" : "Klassisch";
  await lade(neb);
  ok(await menue('[data-ordner-id="o1"]', "🎓 Schulordner"), `${wo}: Ordner-Menü hat „🎓 Schulordner“`);
  ok(!!(await slots()).ordner[0].schule, `${wo}: Ordner ist Schulordner`);
  ok(await page.evaluate(() => document.querySelector("[data-auswahl-umschalter]")?.dataset.auswahlUmschalter) === "schule" && !(await page.evaluate(() => !!document.querySelector('[data-ordner-id="o1"]'))),
    `${wo}: 517 – gleich unter Schule geöffnet, nicht mehr bei den Quiz`);
  await liste();
  ok(await page.evaluate(() => !!document.querySelector("[data-schul-aktionen]")), `${wo}: im Schulordner „＋ Aufgegeben“`);

  // ── erste Aufgabe: heute, 2 antippen + von–bis 3…5 ──
  const z1 = await aufgegeben();
  ok(z1.schritt === "liste" && z1.an === "" && !z1.weiter && z1.titel.includes("Englisch"), `${wo}: 518 – leerer Schulordner beginnt mit der Listenauswahl, nichts angehakt (${JSON.stringify(z1)})`);
  ok(await page.evaluate(() => document.querySelectorAll('.vok-zeile[data-such-ziel="quiz"]').length) === 6 && !(await page.evaluate(() => !!document.querySelector("[data-start-knopf]"))),
    `${wo}: Quiz-Tab mit der normalen Vokabel-Auswahl (6 Wörter), ohne Start`);
  await wort(1); await wort(2); await sleep(150);
  await lang('.vok-zeile[data-such-id="l_en__3"]'); await wort(5); await sleep(250);
  await listeZu();
  const f = await page.evaluate(() => ({ datum: document.querySelector("[data-schul-datum-wahl]")?.dataset.schulDatumWahl, liste: !!document.querySelector('[data-aufgabe-liste="l_en"]'), n: document.querySelector("[data-aufgabe-woerter]")?.dataset.aufgabeWoerter,
    einst: !!document.querySelector("[data-start-knopf], [data-erstellen-weiter]") }));
  ok(f.datum === iso(heute) && f.liste && f.n === "5" && !f.einst, `${wo}: Kasten – Datum heute, Liste, 2 angetippt + lang 3…5 = 5 Wörter, keine Einstellungen (${JSON.stringify(f)})`);
  await fertig();
  let d = await slots();
  const a1 = d.gespeichert.find(x => x.ordner === "o1");
  ok(a1 && a1.name === name(heute) && a1.schule?.datum === iso(heute) && a1.konfiguration.vokabelAuswahl.length === 5, `${wo}: Quiz „${a1?.name}“ im Schulordner mit 5 Wörtern`);

  // ── zweite Aufgabe: gestern, Wort 6 und 1 (1 trägt das Datum von heute) ──
  const z2 = await aufgegeben();
  ok(z2.schritt === "liste" && z2.an === "l_en" && z2.weiter, `${wo}: 518 – Liste der letzten Aufgabe ist angehakt (${JSON.stringify(z2)})`);
  const badge = await page.evaluate(() => document.querySelector('.vok-zeile[data-such-id="l_en__1"] [data-schul-frueher]')?.dataset.schulFrueher);
  ok(badge === iso(heute), `${wo}: Wort aus früherer Aufgabe trägt ihr Datum (${badge})`);
  await wort(6); await wort(1); await sleep(150);
  await listeZu();
  await page.click('[data-schul-tag="-1"]'); await sleep(150);
  await fertig();
  await liste();
  const reihe = await page.evaluate(() => [...document.querySelectorAll("[data-zeitleiste] [data-schul-datum]")].map(e => e.dataset.schulDatum));
  ok(reihe.join() === [iso(heute), iso(gestern)].join(), `${wo}: Zeitleiste neueste oben (${reihe.join(" | ")})`);

  // ── Wörter ändern: Wort 2 heraus ──
  const id1 = a1.id;
  ok(await menue(`[data-slot-id="${id1}"]`, "📝 Wörter ändern"), `${wo}: Menü der Aufgabe hat „📝 Wörter ändern“`);
  ok(await page.evaluate(() => document.querySelectorAll('.vok-zeile[data-such-ziel="quiz"] .checkbox.checked').length) === 5, `${wo}: Wörter ändern – die 5 Wörter sind gewählt`);
  await wort(2); await sleep(150);
  await listeZu();
  ok(await page.evaluate(() => document.querySelector("[data-aufgabe-kasten]")?.dataset.aufgabeKasten) === "aendern", `${wo}: Kasten „Aufgabe ändern“`);
  await fertig();
  d = await slots();
  ok(d.gespeichert.find(x => x.id === id1).konfiguration.vokabelAuswahl.length === 4, `${wo}: nach dem Ändern 4 Wörter`);

  // ── Schulaufgabe (2b): Termin, Art, Schwerpunkt seit der letzten (= beide Aufgaben: 1,3,4,5 + 6,1 → 5 Wörter) ──
  await liste();
  await page.click('[data-schul-neu="test"]'); await sleep(400);
  const tage = await page.evaluate(() => [...document.querySelectorAll("[data-schul-termin]")].map(b => b.dataset.schulTermin));
  ok(tage.length === 5 && await page.evaluate(() => document.querySelector("[data-schul-termin-wahl]")?.dataset.schulTerminWahl) === tage[4], `${wo}: Termin-Vorschläge (5 Schultage), Vorgabe der fünfte`);
  await page.click(`[data-schul-termin="${tage[2]}"]`); await page.click('[data-schul-art="sa"]'); await page.click('[data-schul-auffrischen="7"]'); await page.click('[data-schul-generalprobe="aus"]'); await sleep(200);
  ok(await page.evaluate(() => document.querySelector("[data-schul-schwerpunkt-anzahl]")?.dataset.schulSchwerpunktAnzahl) === "5", `${wo}: Schwerpunkt seit letzter Schulaufgabe = 5 Wörter`);
  await page.click("[data-schul-anlegen]"); await sleep(500);
  d = await slots();
  let t = d.gespeichert.find(x => x.schule?.art === "sa");
  ok(t && t.schule.termin === tage[2] && t.schule.auffrischen === 7 && t.schule.generalprobe === false && t.schule.aufgaben.length === 2 && t.konfiguration.vokabelAuswahl.length === 5 && t.name.startsWith("Schulaufgabe "),
    `${wo}: Schulaufgabe angelegt (${t?.name}, ${t?.konfiguration.vokabelAuswahl.length} V.)`);
  await liste();
  ok(await page.evaluate(() => document.querySelector("[data-zeitleiste] [data-schul-datum]")?.dataset.schulTest) === "sa", `${wo}: Schulaufgabe steht oben in der Zeitleiste`);
  // neue Aufgabe vor dem Termin kommt von selbst in den Schwerpunkt
  await aufgegeben(); await wort(2); await fertig();
  t = (await slots()).gespeichert.find(x => x.id === t.id);
  ok(t.schule.aufgaben.length === 3 && t.konfiguration.vokabelAuswahl.length === 6, `${wo}: neue Aufgabe ergänzt den Schwerpunkt (${t.konfiguration.vokabelAuswahl.length} V.)`);
  // ändern: Schwerpunkt selbst wählen – die Aufgabe von gestern heraus
  ok(await menue(`[data-slot-id="${t.id}"]`, "📝 Schulaufgabe ändern"), `${wo}: Menü „📝 Schulaufgabe ändern“`);
  await page.click("[data-schul-schwerpunkt]"); await sleep(200);
  const gesternId = (await slots()).gespeichert.find(x => x.schule?.datum === iso(gestern)).id;
  await page.click(`[data-schul-aufgabe="${gesternId}"]`); await sleep(200);
  await page.click("[data-schul-anlegen]"); await sleep(500);
  t = (await slots()).gespeichert.find(x => x.id === t.id);
  ok(t.schule.schwerpunkt === "eigen" && t.schule.aufgaben.length === 2 && !t.schule.aufgaben.includes(gesternId), `${wo}: eigener Schwerpunkt ohne die Aufgabe von gestern`);

  // ── 584: antippen markiert nur – nichts geladen, keine Auswahl, Kopf bleibt beim Schulordner ──
  await liste();
  const vorher = await page.evaluate(() => document.querySelector("[data-slot-kopf-name]")?.textContent || "");
  await page.click(`[data-slot-id="${id1}"]`); await sleep(1600);
  const kopf = await page.evaluate(() => document.querySelector("[data-slot-kopf-name]")?.textContent || "");
  const nr = await page.$("[data-multi-nr]");
  ok(kopf === vorher && !kopf.includes(name(heute)) && !nr && !!(await page.$("[data-schul-ansicht]")), `${wo}: Aufgabe antippen lädt nicht, Kopf bleibt (${kopf.trim()})`);

  // ── 676: der Balken im Kopf misst die Wörter des Schulordners, nicht das zuletzt geladene Quiz ──
  const balken = async n => { await page.evaluate(n => { const l = JSON.parse(localStorage.getItem("vokabel_liste_l_en")); l.vokabeln.forEach((v, i) => { delete v.fortschritt; if (i < n) v.fortschritt = { score: 6, letzteAbfrage: new Date().toISOString() }; }); localStorage.setItem("vokabel_liste_l_en", JSON.stringify(l)); }, n);
    await page.reload(); await sleep(900); await page.evaluate(() => [...document.querySelectorAll(".tab")].find(t => t.textContent.includes("Quiz"))?.click()); await sleep(300); await page.evaluate(() => { const k = document.querySelector("[data-slot-kopf]"); if (k && k.dataset.slotKopf !== "offen") document.querySelector("[data-slot-kopf-name]")?.click(); }); await sleep(300);
    for (let i = 0; i < 6 && !(await page.$("[data-schul-ansicht]")); i++) { await page.evaluate(() => (document.querySelector('[data-schul-ordner="o1"]') || document.querySelector('[data-auswahl-stufe="schule"]'))?.click()); await sleep(400); } return page.evaluate(() => [document.querySelector("[data-schul-ansicht]") ? "da" : "weg", document.querySelector("[data-kopf-balken]")?.dataset.kopfBalken]); };
  const b0 = await balken(0), b6 = await balken(6); ok(b0[1] === "0" && +b6[1] > 50, `${wo}: 676 – Balken im Kopf folgt dem Lernstand des Schulordners (${b0} → ${b6})`);
}

await browser.close();
console.log(fehler ? `${fehler} FEHLER` : "ALLES OK");
process.exit(fehler ? 1 : 0);
