import puppeteer from "puppeteer-core";
import { menueShim } from "./hilfen.mjs";

// 686: die sieben Spiele aus der Spielhalle sind Stationen der Reise – jedes öffnet sich an der Station mit seiner Anleitung, lässt sich mit den Wörtern des Tages
// zu Ende spielen, zählt im Lernstand und führt zurück zum nächsten Planeten. Aufruf auch mit einem Spiel: node … station686.mjs domino
const URL = process.env.URL || "http://localhost:4199/vokabel-app/";
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--no-first-run"] });
const page = await browser.newPage();
await page.setViewport({ width: 390, height: 844, hasTouch: true, isMobile: true });
await page.evaluateOnNewDocument(menueShim);
const fehlerSeite = []; page.on("pageerror", e => { fehlerSeite.push(e.message); console.log("PAGEERROR", e.message); });
let fehler = 0;
const ok = (cond, msg) => { if (!cond) fehler++; console.log(cond ? "OK  " : "FAIL", msg); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const zwei = n => String(n).padStart(2, "0");
const HEUTE = (d => `${d.getFullYear()}-${zwei(d.getMonth() + 1)}-${zwei(d.getDate())}`)(new Date());
const WDH = 4;
const W = [["la fenêtre", "das Fenster"], ["le chat", "die Katze"], ["l'école", "die Schule"], ["la plage", "der Strand"], ["le livre", "das Buch"], ["le soleil", "die Sonne"], ["le frère", "der Bruder"], ["jouer", "spielen"], ["la maison", "das Haus"], ["le jardin", "der Garten"], ["l'ami", "der Freund"], ["la porte", "die Tür"], ["la fleur", "die Blume"], ["la pomme", "der Apfel"], ["l'eau", "das Wasser"], ["la lune", "der Mond"], ["l'étoile", "der Stern"], ["l'arbre", "der Baum"], ["le train", "der Zug"], ["le pain", "das Brot"], ["le chien", "der Hund"], ["la rue", "die Straße"], ["la chambre", "das Zimmer"], ["la tête", "der Kopf"], ["la main", "die Hand"], ["le jour", "der Tag"], ["la nuit", "die Nacht"], ["la mer", "das Meer"], ["le ciel", "der Himmel"], ["le lait", "die Milch"], ["le fromage", "der Käse"], ["le vélo", "das Fahrrad"], ["la table", "der Tisch"], ["la ville", "die Stadt"]];
const SHOT = process.env.SHOT, foto = async n => { if (SHOT) await page.screenshot({ path: `${SHOT}/${n}.png` }); };

await page.goto(URL);
await page.evaluate((W, heute) => {
  localStorage.clear();
  localStorage.setItem("vokabel_einstellungen", JSON.stringify({ sprache: "alle", gelerntSchwelle: 3, oberflaeche: "nebula", lernRegeln: { reise: true, reiseMix: true, reiseSpiele: true, arten: ["mc", "karte"] } }));
  const sp = Object.fromEntries(["E1","E2","E3","D1","D2","i1","i2"].map(t => [t, { name: {E1:"Französisch",D1:"Deutsch"}[t] || "", aktiv: ["E1","D1"].includes(t) }]));
  localStorage.setItem("vokabel_liste_l_en", JSON.stringify({ id:"l_en", name:"Leçon 2", sprache:"fr", spalten: sp, naechste_id: 35,
    vokabeln: W.map(([e, d], i) => ({ id: i + 1, E1: { wert: e, falsch: [] }, D1: { wert: d, falsch: [] },
      ...(i < 15 ? { fortschritt: { score: 1, letzteAbfrage: "2026-01-01T10:00:00.000Z", stufeSeit: "2026-01-01T10:00:00.000Z" } } : {}), ...(i >= 30 ? { fortschritt: { score: 3, letzteAbfrage: "2026-01-01T10:00:00.000Z", stufeSeit: "2026-01-01T10:00:00.000Z" } } : {}) })) }));   // 31–34: gelernt und fällig
  localStorage.setItem("vokabel_reise595_spiel", JSON.stringify("labyrinth"));
  localStorage.setItem("vokabel_listen_index", JSON.stringify([{ id:"l_en", name:"Leçon 2", sprache:"fr" }]));
  const keys = W.map((_, i) => `l_en__${i + 1}`);
  const k = { listenIds:["l_en"], vokabelAuswahl: keys, bereichTyp:"bereich", quizBereichTyp:"bereich", quizAusgewaehlt:["D1","E1"], quizFrageTyp:"D1",
    quizAntwortTypenGeordnet:["E1"], quizInfoTypenSession:[], quizSpalteModus:{ E1:"karte" }, quizZeigeInfo:{} };
  localStorage.setItem("vokabel_slots", JSON.stringify({ verlauf:[], ordner:[{ id:"o1", name:"Französisch", platz:{z:0,s:0}, schule:{ seit: 1 }, plan: { menge: 40 } }],
    gespeichert:[{ id:"a1", name: "Leçon 2", timestamp: 1, konfiguration: k, sessionFortschritt: null, ordner:"o1", platz:{z:0,s:0}, schule:{ art:"aufgabe", datum: heute } }] }));
}, W, HEUTE);
await page.reload(); await sleep(800);
await page.evaluate(() => [...document.querySelectorAll(".tab")].find(t => t.textContent.includes("Quiz"))?.click()); await sleep(300);
await page.evaluate(() => { const k = document.querySelector("[data-slot-kopf]"); if (k && k.dataset.slotKopf !== "offen") document.querySelector("[data-slot-kopf-name]")?.click(); }); await sleep(300);
await page.evaluate(() => document.querySelector('[data-auswahl-stufe="schule"]')?.click()); await sleep(400); await page.evaluate(() => document.querySelector('[data-schul-ordner="o1"]')?.click()); await sleep(600);

const warteAuf = async (f, ms = 8000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const v = await f(); if (v) return v; await sleep(100); } return null; };
await page.evaluate(() => document.querySelector("[data-plan-weiter]")?.click());
ok(!!(await warteAuf(() => page.$("[data-reise-ueberraschung]"), 12000)), "Reise startet mit der Malfläche");
await page.evaluate(() => document.querySelector("[data-reise-ueberraschung]").click());
ok(!!(await warteAuf(() => page.evaluate(() => window.__reiseBuehne?.zustand().phase === "warten"), 24000)), "Rakete fliegt zum ersten Planeten");
const g = await page.evaluate(() => JSON.parse(localStorage.getItem("vokabel_reise587")));
const S = g.abschnitte.findIndex(a => a.art === "spiel"), sp = g.abschnitte[S];
ok(S > 0 && g.abschnitte.filter(a => a.art === "spiel").length === 1, `eine Spielstation (${g.abschnitte.map(a => a.art === "spiel" ? a.spiel : a.keys.length)})`);
ok(sp.spiel !== "labyrinth", `zuletzt Labyrinth, jetzt ein anderes Spiel (${sp.spiel})`);
const v = k => sp.vorrat.find(e => e.a === k);
ok(sp.vorrat.length >= 12 && sp.vorrat.every(e => e.wort && !/\s/.test(e.wort)) && sp.vorrat.filter(e => e.a.startsWith("la ")).every(e => e.art === "la") && sp.vorrat.filter(e => e.a.startsWith("l'")).every(e => e.art === "l'"), "Vorrat: Wörter und Artikel getrennt");
const stand = () => page.evaluate(() => JSON.stringify(JSON.parse(localStorage.getItem("vokabel_liste_l_en")).vokabeln.map(v => v.fortschritt || null)));
const vorher = await stand();
const z = () => page.evaluate(() => window.__reiseSpiel?.zustand());
// Station mit einem bestimmten Spiel öffnen (Planeten davor als erledigt eintragen); aendern: Vorrat anpassen
async function oeffne(spiel, erst = {}, aendern = "x => x") {
  await page.evaluate((S, spiel, erst, aendern) => { const r = JSON.parse(localStorage.getItem("vokabel_reise587")), f = (0, eval)(aendern);
    localStorage.setItem("vokabel_reise587", JSON.stringify({ ...r, spiel: null, erst, oben: [], unterwegs: [], idx: S, start: { modus: "warten", von: S - 1, nach: S }, abschnitte: r.abschnitte.map((a, i) => i === S ? { ...a, spiel, vorrat: a.vorrat.map(f) } : a) })); }, S, spiel, erst, aendern);
  await page.reload(); await sleep(700);
  await warteAuf(() => page.evaluate(() => window.__reiseBuehne?.zustand().phase === "warten"), 24000); await sleep(400); ok(await page.evaluate(s => document.querySelector("[data-reise-anleitung]")?.dataset.reiseAnleitung === s, spiel), `${spiel}: Station mit Anleitung`); await sleep(1800); await foto(`station686_${spiel}`);
  await page.evaluate(() => window.__reiseBuehne.antippen());
  return !!(await warteAuf(() => page.$(`[data-reise-spiel="${spiel}"]`), 15000));
}
// 606: nach dem Spiel sind die eigenen Sterne der Station unterwegs
const sterneDa = async () => { const r = await page.evaluate(() => JSON.parse(localStorage.getItem("vokabel_reise587"))), l = r.sterne.map((k, i) => k.includes(`spiel:${S}`) ? i : -1).filter(i => i >= 0); return l.length > 0 && l.every(i => r.unterwegs.includes(i)) ? r.erst[`spiel:${S}`] : null; };
const zurueckInReise = async text => { ok(!!(await warteAuf(() => page.evaluate(() => !document.querySelector("[data-reise-spiel]") && !!document.querySelector("[data-reise]")), 15000)), text);
  ok(await page.evaluate(() => JSON.parse(localStorage.getItem("vokabel_reise587")).idx) === S + 1, "nächster Planet ist dran"); ok(!!(await sterneDa()), `Sterne der Station fliegen auf (${await sterneDa()})`); };


for (const spiel of process.argv[2] ? [process.argv[2]] : ["sprung", "klingel", "domino", "planeten", "schnuppen", "wende", "mahjong"]) {
  const vor = JSON.parse(await stand()); if (!(await oeffne(spiel))) { ok(false, `${spiel} öffnet sich nicht`); continue; }
  let s = await warteAuf(async () => { const q = await z(); return q?.spiel === spiel && q.bereit && q; }), t0 = Date.now(), n = 0; ok(!!s, `${spiel}: läuft mit den Wörtern des Tages`); if (!s) continue; await sleep(600); await foto(`spiel686_${spiel}`);
  while (Date.now() - t0 < 200000) { s = await z(); if (!s || s.ende) break; const T = spiel === "mahjong" ? s.paar?.map(k => s.steine[k].ort) : s.taps; if (T && s.bereit) { for (const t of T) { await page.mouse.click(...t); await sleep(T.length > 1 ? 40 : 150); } n++; } await sleep(60); }
  ok(s?.ende && s.ergebnis.length >= 5 && s.ergebnis.every(e => e.key.startsWith("l_en__")), `${spiel}: zu Ende gespielt, ${s?.ergebnis?.length} Wörter in ${Math.round((Date.now() - t0) / 1000)} s`); await sleep(500);
  await page.mouse.click(195, await warteAuf(async () => (await z())?.knopf, 6000)); await zurueckInReise(`${spiel}: „Weiter“ führt zurück in die Reise`);
  const nach = JSON.parse(await stand()), hoch = nach.filter((x, i) => (x?.score ?? 0) > (vor[i]?.score ?? 0)).length, gelernt = nach.filter((x, i) => (x?.score ?? 0) >= 3 && (vor[i]?.score ?? 0) < 3).length; ok(gelernt === 0, `${spiel}: ${hoch} Vokabeln gestiegen, keine dadurch gelernt`); if (spiel === (process.argv[2] || "sprung")) ok(hoch > 0, `${spiel}: zählt im Lernstand`);
}
ok(!fehlerSeite.length, `keine Seitenfehler (${fehlerSeite.length})`); console.log(fehler ? `\n${fehler} FEHLER` : "\nalles OK"); await browser.close(); process.exit(fehler ? 1 : 0);
