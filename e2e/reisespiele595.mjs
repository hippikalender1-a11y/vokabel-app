import puppeteer from "puppeteer-core";
import { menueShim } from "./hilfen.mjs";

// 595/596: Spielstationen Luftballons, Kreuzworträtsel, Weltraumkatze, Tauschen, Leitungen, Fernrohr, Sudoku, Flagge hissen und Vereiste Fenster – Spiel passend zu den Wörtern (nie dasselbe wie zuletzt), Wörter mit Fehlern zuerst;
// Ballons: Buchstaben der Reihe nach, Markierung rückt erst nach der Landung weiter; Kreuzworträtsel: Buchstaben legen (696: bei neuen steht der erste schon da),
// bekannte aus Buchstaben legen, Lösungswort am Ende; alle zählen wie eine leichte Frage (606)
const URL = process.env.URL || "http://localhost:4199/vokabel-app/";
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--no-first-run"] });
const page = await browser.newPage();
await page.setViewport({ width: 390, height: 844 });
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
ok(sp.spiel && sp.spiel !== "labyrinth", `zuletzt Labyrinth, jetzt ein anderes Spiel (${sp.spiel})`);
const v = k => sp.vorrat.find(e => e.a === k);
ok(sp.vorrat.length >= 12 && sp.vorrat.every(e => e.wort && !/\s/.test(e.wort)) && sp.vorrat.filter(e => e.a.startsWith("la ")).every(e => e.art === "la") && sp.vorrat.filter(e => e.a.startsWith("l'")).every(e => e.art === "l'"), "Vorrat: Wörter und Artikel getrennt");
const stand = () => page.evaluate(() => JSON.stringify(JSON.parse(localStorage.getItem("vokabel_liste_l_en")).vokabeln.map(v => v.fortschritt || null)));
const vorher = await stand();
const z = () => page.evaluate(() => window.__reiseSpiel?.zustand());
const tippZwei = async p => { await page.mouse.click(...p); await sleep(160); await page.mouse.click(...p); };   // 696: erst der Hinweis in Worten, dann die Hilfe
// Station mit einem bestimmten Spiel öffnen (Planeten davor als erledigt eintragen); aendern: Vorrat anpassen
async function oeffne(spiel, erst = {}, aendern = "x => x") {
  await page.evaluate((S, spiel, erst, aendern) => { const r = JSON.parse(localStorage.getItem("vokabel_reise587")), f = (0, eval)(aendern);
    localStorage.setItem("vokabel_reise587", JSON.stringify({ ...r, spiel: null, erst, oben: [], unterwegs: [], idx: S, start: { modus: "warten", von: S - 1, nach: S }, abschnitte: r.abschnitte.map((a, i) => i === S ? { ...a, spiel, vorrat: a.vorrat.map(f) } : a) })); }, S, spiel, erst, aendern);
  await page.reload(); await sleep(700);
  await warteAuf(() => page.evaluate(() => window.__reiseBuehne?.zustand().phase === "warten"), 24000); await foto(`reise595_station_${spiel}`);
  await page.evaluate(() => window.__reiseBuehne.antippen());
  return !!(await warteAuf(() => page.$(`[data-reise-spiel="${spiel}"]`), 15000));
}
const oeffneAlt = async spiel => { await page.evaluate((S, spiel) => { const r = JSON.parse(localStorage.getItem("vokabel_reise587")); localStorage.setItem("vokabel_reise587", JSON.stringify({ ...r, spiel: null, oben: [], unterwegs: [], idx: S, start: { modus: "warten", von: S - 1, nach: S }, abschnitte: r.abschnitte.map((a, i) => i === S ? { ...a, spiel, vorrat: a.vorrat.map(e => ({ ...e, neu: false })) } : a) })); }, S, spiel); await page.reload(); await sleep(700); await warteAuf(() => page.evaluate(() => window.__reiseBuehne?.zustand().phase === "warten"), 24000); await page.evaluate(() => window.__reiseBuehne.antippen()); };
// 606: nach dem Spiel sind die eigenen Sterne der Station unterwegs
const sterneDa = async () => { const r = await page.evaluate(() => JSON.parse(localStorage.getItem("vokabel_reise587"))), l = r.sterne.map((k, i) => k.includes(`spiel:${S}`) ? i : -1).filter(i => i >= 0); return l.length > 0 && l.every(i => r.unterwegs.includes(i)) ? r.erst[`spiel:${S}`] : null; };
const zurueckInReise = async text => { ok(!!(await warteAuf(() => page.evaluate(() => !document.querySelector("[data-reise-spiel]") && !!document.querySelector("[data-reise]")), 15000)), text);
  ok(await page.evaluate(() => JSON.parse(localStorage.getItem("vokabel_reise587")).idx) === S + 1, "nächster Planet ist dran"); ok(!!(await sterneDa()), `Sterne der Station fliegen auf (${await sterneDa()})`); };


// ── Luftballons ──
const bedarf = [sp.vorrat[2], sp.vorrat[5]];
ok(await oeffne("ballons", { [bedarf[0].key]: "falsch", [bedarf[1].key]: "nachgeholt" }), "Luftballons öffnen sich an der Station");
let s = await z(); ok(s.spiel === "ballons" && s.runden === 4, `vier Wörter (${s?.runden})`);
const falsch = await warteAuf(async () => { const s = await z(), q = s.ballons.find(b => !b.richtig && b.frei); if (!q) return null; await page.mouse.click(q.x, q.y); return q.z; }, 12000);
await sleep(200); s = await z(); ok(falsch && s.fehler === 1 && s.markiert === 0, `falscher Ballon (${falsch}): Fehler, Lösungszeile bleibt leer`);
const gefragt = new Set(); let flug = 0, flugOk = 0, land = 0, landOk = 0, bild = 0;
for (const t0 = Date.now(); Date.now() - t0 < 120000;) {
  s = await z(); if (s.ende) break; gefragt.add(s.frage);
  const q = s.ballons.find(b => b.richtig && b.frei);
  if (q && !s.fertig && s.felder.every(f => f.res === f.da)) { const vor = s.markiert, frage = s.frage; await page.mouse.click(q.x, q.y); await sleep(150); const f = await z(); flug++; if (f.markiert === vor && f.felder[vor].res) flugOk++;
    if (++bild === 5) await foto("reise595_ballons");
    await sleep(850); const n = await z(); land++; if (n.markiert === vor + 1 || n.fertig || n.frage !== frage) landOk++; }
  await sleep(100);
}
s = await z(); ok(s.ende && s.sterne === 3, `alle Wörter geschafft, ★ für die drei ohne Fehler (${s.sterne})`);
ok(flug > 12 && flugOk === flug && landOk === land, `Markierung bleibt bis zur Landung und rückt dann weiter (${flugOk}/${flug}, ${landOk}/${land})`);
ok(bedarf.every(e => gefragt.has(e.f)), `Wörter mit Fehlern sind dabei (${[...gefragt].join(", ")})`);
await sleep(600); s = await z(); await page.mouse.click(195, await warteAuf(async () => (await z()).knopf, 6000)); await zurueckInReise("„Weiter“: zurück in der Reise");

// ── Kreuzworträtsel ──
async function kreuz(name) {
  let s = await z(), gelegt = 0, getippt = 0, gezogen = 0, n = 0;
  for (const t0 = Date.now(); Date.now() - t0 < 100000;) {
    s = await z(); if (s.bonus?.t || s.ende) break; if (s.warten) { await sleep(80); continue; }
    { const i = s.felder.findIndex((f, k) => !f.licht && !s.eingabe[k]); if (i < 0) { await sleep(80); continue; } const st = s.steine.find(q => !q.weg && q.z === s.felder[i].z); if (!st) { ok(false, `Stein ${s.felder[i].z} fehlt`); break; } await page.mouse.click(st.x, st.y); gelegt++; }
    await sleep(270); if (++n === 6) await foto(name);
  }
  return { gelegt, getippt, gezogen };
}
ok(await oeffne("kreuzwort", {}, "(e, i) => ({ ...e, neu: i % 2 === 0 })"), "Kreuzworträtsel öffnet sich an der Station");
s = await z(); ok(s.woerter.length >= 4 && s.woerter.length <= 5, `Gitter mit ${s.woerter.length} Wörtern (${s.woerter.map(w => w.wort)})`);
ok(s.woerter.every(w => w.neu === (sp.vorrat.findIndex(e => e.wort === w.wort) % 2 === 0)) && !("chips" in s) && s.woerter.filter(w => w.neu && w.wort.length > 3).length > 0, "696: keine fertigen Wörter mehr, neue sind gekennzeichnet");
// falsch: Wort bzw. Buchstabe
{ const i = s.steine.findIndex(q => !s.felder.some(f => f.z === q.z)); await page.mouse.click(s.steine[i].x, s.steine[i].y); await sleep(320);
  for (let k = 0; k < 60; k++) { const q = await z(); if (q.woerter[s.aktiv].fehler || q.eingabe.every((e, j) => e || q.felder[j].licht)) break; if (q.warten) { await sleep(60); continue; } const st = q.steine.find(x => !x.weg); await page.mouse.click(st.x, st.y); await sleep(120); } }
await warteAuf(async () => (await z()).woerter[s.aktiv].fehler, 3000); const f1 = await z(); ok(f1.woerter[s.aktiv].fehler === 1 && !f1.woerter[s.aktiv].geloest, "falsch: Fehler gezählt, Zeile bleibt dunkel");
await warteAuf(async () => !(await z()).warten, 3000);
for (let k = 0; k < 10; k++) { const q = await z(); const j = q.eingabe.findIndex(Boolean); if (j < 0) break; await page.mouse.click(...q.felder[j].xy); await sleep(300); }
ok((await z()).eingabe.every(e => !e), "gelegte Buchstaben lassen sich wieder herausnehmen");
const k1 = await kreuz("reise595_kreuzwort"); s = await z();
ok(s.woerter.every(w => w.geloest), `alle Wörter gelöst (${JSON.stringify(k1)})`);
if (s.bonus) { await warteAuf(async () => (await z()).bonus.bereit, 6000); await sleep(400); await foto("reise595_loesungswort"); s = await z(); const p = s.bonus.wahl.find(q => q.t === s.bonus.frage); await page.mouse.click(p.x, p.y); }
ok(!!(await warteAuf(async () => (await z()).ende, 5000)), `Lösungswort (${s.bonus?.wort} = ${s.bonus?.frage}) und Ende`);
await sleep(700); s = await z(); await foto("reise595_ende"); await page.mouse.click(195, await warteAuf(async () => (await z()).knopf, 6000)); await zurueckInReise("„Weiter“: zurück in der Reise");
// Antwort deutsch: Nomen groß im Gitter, der/die/das vor dem Wort getrennt
ok(await oeffne("kreuzwort", {}, "(e, i) => { const [art, wort] = e.f.includes(' ') ? e.f.split(' ') : ['', e.f]; return { ...e, f: e.a, a: e.f, art, wort, sprache: 'de', neu: i % 3 === 0 }; }"), "Kreuzworträtsel mit deutschen Antworten");
s = await z(); ok(s.woerter.length >= 3 && s.woerter.every(w => w.wort === [...w.wort].map(c => c === "ß" ? c : c.toUpperCase()).join("")), `deutsche Wörter in Großbuchstaben (${s.woerter.map(w => w.wort)})`);
await kreuz("reise595_kreuz_deutsch"); s = await z(); ok(s.woerter.every(w => w.geloest), "auch deutsch lösbar");
await page.click("[data-reise-spiel-ueberspringen]"); await zurueckInReise("„überspringen ›“ geht auch hier");

// ── Rettet die Weltraumkatze ──
ok(await oeffne("katze", { [bedarf[0].key]: "falsch" }), "Weltraumkatze öffnet sich an der Station");
s = await z(); ok(s.spiel === "katze" && s.runden === 4 && s.straenge === 6, `vier Katzen, sechs Stränge (${s.runden}, ${s.straenge})`);
const bauart = x => page.evaluate(x => window.__reiseSpiel.bauart(x), x), bau = await bauart(); ok(["roehre", "iris", "luke"].includes(bau), `eine der drei Stationen (${bau})`);
if (SHOT) for (const b of ["roehre", "iris", "luke"]) { await bauart(b); await sleep(2300); await foto(`reise596_tor_${b}`); } await bauart("luke"); await sleep(1800);
ok(s.tafel.filter(t => !t.artikel).every(t => /^[a-zßà-ÿœ]$/i.test(t.z)) && s.tafel.filter(t => t.artikel).every(t => ["le", "la", "l'", "les", "der", "die", "das"].includes(t.z)), "Tafel: Artikel und Buchstaben");
const tippe = async richtig => { const q = (await z()).tafel.find(t => !t.zustand && t.richtig === richtig); if (q) await page.mouse.click(q.x, q.y); await sleep(90); return q; };
const w1 = await tippe(true); s = await z(); ok(s.felder.filter(f => f.res).length === s.felder.filter(f => f.z === w1.z).length, `richtiger Buchstabe (${w1.z}) an allen Stellen zugleich`);
await tippe(false); await tippe(false); s = await z(); ok(s.straenge === 4 && s.fehler === 2, "zwei falsche: zwei Stränge gerissen"); await sleep(1300); await foto("reise596_katze");
for (let i = 0; i < 4; i++) await tippe(false);
s = await z(); ok(s.ausgang === "weg" && s.straenge === 0 && !s.gerettet.length, "Seil gerissen: die Katze treibt davon");
const verloren = s.frage; ok(!!(await warteAuf(async () => { const q = await z(); return q.nr === 1 && q.runden === 5; }, 8000)), "das Wort kommt am Ende noch einmal");
let letzte = "", rett = 0;
for (const t0 = Date.now(); Date.now() - t0 < 90000;) { s = await z(); if (s.ende) break; letzte = s.frage; if (!s.ausgang) await tippe(true); else { if (++rett === 6) await foto("reise596_rettung"); await sleep(200); } }
s = await z(); ok(s.ende && letzte === verloren && s.gerettet.length === 4 && s.sterne === 3, `alle vier gerettet, ★ für die drei beim ersten Versuch (${s.gerettet.length}, ${s.sterne})`);
await sleep(700); s = await z(); await page.mouse.click(195, await warteAuf(async () => (await z()).knopf, 6000)); await zurueckInReise("„Weiter“: zurück in der Reise");

// ── Tauschen (649, statt Schiebepuzzle) ── auch eine laufende Reise mit dem früheren Schiebepuzzle zeigt es
await oeffneAlt("schiebe"); ok(!!(await warteAuf(() => page.$('[data-reise-spiel="tausch"]'), 9000)), "Reise mit dem früheren Schiebepuzzle: es öffnet sich „Tauschen“");
s = await warteAuf(z, 5000); ok(s.spiel === "tausch" && s.runden === 3 && s.feld.flat().sort().join() === s.ziel.flat().sort().join(), `drei Zeilen mit den richtigen Buchstaben (${s.ziel.map(q => q.join("")).join(", ")})`); await sleep(400); await foto("reise649_tausch");
{ const falschN = q => q.feld.flat().filter((x, i) => x !== q.ziel.flat()[i]).length; let vor = falschN(s), zuege = 0, faellt = true; while (vor > 0 && zuege < 60) { let zug = null; for (let r = 0; r < 3 && !zug; r++) for (let c = 0; c < s.ziel[r].length && !zug; c++) if (s.feld[r][c] !== s.ziel[r][c]) for (let y = 0; y < 3 && !zug; y++) for (let x = 0; x < s.ziel[y].length && !zug; x++) if (s.feld[y][x] === s.ziel[r][c] && s.feld[y][x] !== s.ziel[y][x]) zug = [[r, c], [y, x]]; for (const [a, b] of zug) { await page.mouse.click(...s.mitte[a][b]); await sleep(70); } s = await z(); const n = falschN(s); if (n >= vor) faellt = false; vor = n; zuege++; }
  ok(vor === 0 && faellt && s.sterne === 3, `gelöst in ${zuege} Tauschen, jeder bringt einen Buchstaben ans Ziel, drei Sterne`); }
ok(!!(await warteAuf(async () => (await z()).ende, 15000)), "die Rakete hebt ab, Ende"); await sleep(700); s = await z(); await page.mouse.click(195, await warteAuf(async () => (await z()).knopf, 6000)); await zurueckInReise("„Weiter“: zurück in der Reise");

// ── Leitungen ──
ok(await oeffne("leitungen"), "Leitungen öffnen sich an der Station"); s = await warteAuf(z, 5000); await sleep(500); ok(s.n === 5 && s.buchsen.length === 10, `fünf Paare auf der Platine (${s.n})`);
{ const ziehe = async P => { await page.mouse.move(...P[0]); await page.mouse.down(); for (const q of P.slice(1)) { await page.mouse.move(...q, { steps: 3 }); await sleep(15); } await page.mouse.up(); await sleep(80); };
  for (let i = 0; i < s.n; i++) { await ziehe([s.buchsen[2 * i].ort, ...s.wege[i], s.buchsen[2 * i + 1].ort]); if (i === 2) await foto("reise649_leitungen"); } s = await z(); ok(s.verbunden.every(Boolean) && s.sterne === 5, `alle Paare verbunden, fünf Sterne (${s.verbunden})`); }
ok(!!(await warteAuf(async () => (await z()).ende, 9000)), "Strom fließt, Ende"); await sleep(700); s = await z(); await page.mouse.click(195, await warteAuf(async () => (await z()).knopf, 6000)); await zurueckInReise("„Weiter“: zurück in der Reise");

// ── Fernrohr ──
ok(await oeffne("fernrohr"), "Fernrohr öffnet sich an der Station"); { const da = () => warteAuf(async () => { const q = await z(); return (q?.frei || q?.ende) && q; }, 9000); s = await da(); await foto("reise649_fernrohr"); const falsch = [s.woerter.find(w => !w.o && w.p !== s.ziel), s.woerter.find(w => w.o && w.p !== s.ziel)]; for (const w of falsch) await page.mouse.click(w.x, w.y); await sleep(300); ok((await z()).runde === 0 && (await z()).frei, "falsches Paar: es geht nicht weiter");
  const runden = s.runden; for (let r = 0; r < runden; r++) { s = await da(); const A = s.woerter.filter(w => w.p === s.ziel); if (A.length !== 2) { ok(false, "genau ein gemeinsames Wort"); break; } for (const w of A) await page.mouse.click(w.x, w.y); await sleep(250); if (r === 1) { await warteAuf(async () => (await z()).schwenk > .4, 5000); await foto("reise649_schwenk"); } }
  ok(!!(await warteAuf(async () => (await z()).ende, 9000)), "alle Runden gefunden, Ende"); s = await z(); ok(s.sterne === runden - 1 && s.ergebnis.every(e => e.ok === true), `ein Fehlversuch kostet den Stern, zählt aber nicht als falsch (${s.sterne} von ${runden})`); }
await sleep(700); s = await z(); await page.mouse.click(195, await warteAuf(async () => (await z()).knopf, 6000)); await zurueckInReise("„Weiter“: zurück in der Reise");

// ── Sudoku ──
ok(sp.vorrat.every(e => typeof e.stand === "number"), "Vorrat kennt den Lernstand");
ok(await oeffne("sudoku", {}, "e => ({ ...e, stand: -2 })"), "Sudoku öffnet sich an der Station");
s = await z(); const N = s.N, frei = s.vor.map((q, i) => q == null && Math.floor(i / N) !== s.reihe ? i : -1).filter(i => i >= 0), gold = q => q.feld.slice(q.reihe * N, q.reihe * N + N).filter(x => x != null).length;
ok([4, 6].includes(N) && s.vor.slice(s.reihe * N, s.reihe * N + N).every(q => q == null), `Feld ${N}×${N}, goldene Reihe ohne Vorgaben (${s.antwort})`);
const goldVor = gold(s); await page.mouse.click(...s.mitte[s.reihe * N]); await page.mouse.click(...s.tafel[1]); await sleep(120); ok(gold(await z()) === goldVor, "goldene Reihe nimmt keine Eingabe an"); await foto("reise598_sudoku");
const verlauf = [goldVor]; for (const i of frei) { await page.mouse.click(...s.mitte[i]); await sleep(30); await page.mouse.click(...s.tafel[s.loesung[i]]); await sleep(50); verlauf.push(gold(await z())); }
ok(verlauf.at(-1) === N && new Set(verlauf).size > 2 && verlauf.every((q, i) => !i || q >= verlauf[i - 1]), `goldene Reihe füllt sich von selbst (${[...new Set(verlauf)]})`);
await sleep(500); s = await z(); ok(s.geloest && s.sterne === 1, "gelöst, ★ ohne Tipp"); ok(!!(await warteAuf(async () => (await z()).ende, 12000)), "Funkspruch geht hinaus, Ende");
await sleep(700); s = await z(); await page.mouse.click(195, await warteAuf(async () => (await z()).knopf, 6000)); await zurueckInReise("„Weiter“: zurück in der Reise");

// ── Flagge hissen ──
ok(await oeffne("flagge"), "Flagge hissen öffnet sich an der Station"); s = await warteAuf(z, 8000); const sprache = await page.evaluate(S => JSON.parse(localStorage.getItem("vokabel_reise587")).abschnitte[S].vorrat[0].sprache, S);
ok(s?.spiel === "wortlegen" && s.hand.length === 9 && s.buch > 5000, `neun Buchstaben, ${s?.buch} gültige Wörter (${sprache})`);
const kennt = w => page.evaluate(w => window.__reiseSpiel.kennt(w), w), formen = { fr: ["maisons", "enfants", "fenêtre"], de: ["Häuser", "Kinder", "Fenster"], en: ["houses", "went", "window"] }[sprache];
ok((await Promise.all(formen.map(kennt))).every(Boolean) && !(await kennt("xqzt")), `Formen und Satzwörter gelten (${formen}), Unsinn nicht`);
await tippZwei(s.knoepfe.tipp); await sleep(150); { const gr = w => w.toLowerCase().replace(/ß/g, "ss").replace(/œ/g, "oe").normalize("NFD").replace(/\p{M}/gu, ""), lege = async c => { const q = (await z()).hand.find(h => h.z === c && !h.liegt); await page.mouse.click(q.x, q.y); await sleep(250); };
  s = await z(); const w = gr(s.ziel.wort); ok(s.leuchtet === w[0] && !s.reihe && s.tipp === 1, `Tipp: der erste Buchstabe leuchtet (${s.leuchtet})`); await tippZwei(s.knoepfe.tipp); ok((await z()).tipp === 1, "noch nicht gelegt: kein weiterer Tipp"); await lege(w[0]); ok((await z()).leuchtet === null, "gelegt: Leuchten aus"); await tippZwei(s.knoepfe.tipp); await sleep(100); s = await z(); ok(s.leuchtet === w[1] && s.tipp === 2, `nächster Tipp: der zweite (${s.leuchtet})`);
  const q = (await z()).hand.find(h => h.liegt); await page.mouse.click(q.x, q.y); await sleep(300);
  const an = p => z().then(q => q.hand.find(h => h.platz === p)), ziehe = async (a, b) => { await page.mouse.move(a.x, a.y); await page.mouse.down(); for (let i = 1; i <= 8; i++) await page.mouse.move(a.x + (b.x - a.x) * i / 8, a.y + (b.y - a.y) * i / 8); await page.mouse.up(); await sleep(350); };
  const vorO = (await z()).hand.sort((a, b) => a.platz - b.platz).map(h => h.z).join(""); await ziehe(await an(0), await an(3)); const nachO = (await z()).hand.sort((a, b) => a.platz - b.platz).map(h => h.z).join(""); ok(nachO === vorO.slice(1, 4) + vorO[0] + vorO.slice(4) && !(await z()).reihe, `Vorrat von Hand geordnet (${vorO} → ${nachO})`);
  await page.mouse.click((await an(5)).x, (await an(5)).y); await sleep(300); await page.mouse.click((await an(6)).x, (await an(6)).y); await sleep(350); s = await z(); const l = s.hand.filter(h => h.liegt).sort((a, b) => a.x - b.x), r0 = s.reihe; await ziehe(l[0], { x: l[1].x + 12, y: l[1].y }); s = await z(); ok(s.reihe === r0[1] + r0[0], `gelegte Reihe umgeordnet (${r0} → ${s.reihe})`);
  for (const h of (await z()).hand.filter(h => h.liegt)) { const q = (await z()).hand.find(x => x.platz === h.platz); await page.mouse.click(q.x, q.y); await sleep(300); } }
for (let r = 0; r < 3; r++) { await warteAuf(async () => { const q = await z(); return !q.hisst && q.hand.length === 9; }, 6000); await sleep(700); s = await z(); const vorH = s.zielHoch, w = s.ziel.wort.toLowerCase().replace(/ß/g, "ss").replace(/œ/g, "oe").normalize("NFD").replace(/\p{M}/gu, "");
  for (const c of w) { const q = (await z()).hand.find(h => h.z === c && !h.liegt); await page.mouse.click(q.x, q.y); await sleep(200); } if (r === 1) await foto("reise599_flagge"); await page.mouse.click(...s.knoepfe.hiss); await sleep(200); const bed = s.ziel.frage; s = await z(); ok(s.kopf.includes(s.gelegt.at(-1)) && !s.kopf.includes(bed), `beim Hissen ohne Übersetzung („${s.kopf}“)`); ok((s.gelegt.length === r + 1 && s.zielHoch > vorH || s.zielHoch >= .85) && (r || Math.abs(s.zielHoch - Math.max(.5, w.length - 3) / 18) < .001), `${s.gelegt.at(-1)}: Flagge steigt (${vorH.toFixed(2)} → ${s.zielHoch.toFixed(2)})`); }
{ const nachLegen = (await z()).zielHoch; ok(nachLegen < .87, `durchs Legen nicht ganz oben (${nachLegen.toFixed(2)})`); for (let k = 0; k < 3; k++) { const q = await warteAuf(async () => { const q = await z(); return q.abfrage?.nr === k && q.abfrage.wahl == null ? q : null; }, 9000); if (!q) { ok(false, `Abfrage ${k + 1} fehlt`); break; } await sleep(350); if (k === 1) await foto("reise600_abfrage"); await page.mouse.click(...q.abfrage.knoepfe[q.abfrage.ok]); await sleep(150); }
  s = await z(); ok(s.gewusst === 3 && s.zielHoch === 1, "alle drei Bedeutungen gewusst: Flagge ganz nach oben"); }
ok(!!(await warteAuf(async () => (await z()).knopf, 12000)), "nach drei Wörtern und der Abfrage fertig"); await sleep(500); s = await z(); await page.mouse.click(195, await warteAuf(async () => (await z()).knopf, 6000)); await zurueckInReise("„Weiter“: zurück in der Reise");

// ── Vereiste Fenster ──
ok(await oeffne("rubbeln"), "Vereiste Fenster öffnen sich an der Station"); s = await z(); ok(s.runden === 3 && s.stufe === "leicht" && s.scheiben.length === 3, `drei Runden, Beginn leicht (${s.scheiben.map(q => q.wort)})`);
const rubble = async (q, bis = 9) => { await page.mouse.move(q.x, q.y + q.h * .3); await page.mouse.down(); for (const [n, t] of [.28, .6, .92].entries()) for (let i = 0; i <= 12; i++) { const u = n === 1 ? 1 - i / 12 : i / 12; await page.mouse.move(q.x + q.b * u, q.y + q.h * t); if (bis < 1 && (await z()).scheiben.find(x => x.wort === q.wort).anteil >= bis) { await page.mouse.up(); return; } } await page.mouse.up(); };
const fa = s.scheiben.find(q => !q.ok), ri = s.scheiben.find(q => q.ok); await rubble(fa, .3); s = await z(); ok(!s.scheiben.some(q => q.wahl) && s.scheiben.find(q => q.wort === fa.wort).anteil === 0, "ein Drittel frei und losgelassen: nicht gewertet, friert gleich wieder zu"); await foto("reise600_rubbeln"); await sleep(800);
await page.mouse.move(fa.x, fa.y + fa.h * .3); await page.mouse.down(); for (const t of [.28, .6, .92]) { await page.mouse.move(fa.x, fa.y + fa.h * t); for (let i = 0; i <= 12; i++) await page.mouse.move(fa.x + fa.b * i / 12, fa.y + fa.h * t); }
s = await z(); ok(s.scheiben.find(q => q.wort === fa.wort).anteil > .9 && !s.scheiben.some(q => q.wahl), "ganz frei, Finger noch auf der Scheibe: noch nicht gewertet"); await page.mouse.up(); await sleep(300); s = await z(); ok(s.fehler === 1 && !s.geloest, "falsche Scheibe ganz frei: Fehler, weiter mit den anderen"); await rubble(ri); await sleep(900); s = await z(); ok(s.geloest && s.sterne === 0, "richtige Scheibe: gelöst, kein ★ nach Fehlversuch"); await foto("reise600_richtig");
const stufen = ["leicht"]; for (let r = 1; r < 3; r++) { await warteAuf(async () => { const q = await z(); return q.nr === r && !q.geloest; }, 6000); await sleep(500); s = await z(); stufen.push(s.stufe); await rubble(s.scheiben.find(q => q.ok)); await sleep(200); }
ok(stufen.join() === "leicht,mittel,schwer", `Abfolge ${stufen}`); ok(!!(await warteAuf(async () => (await z()).knopf, 8000)) && (await z()).sterne === 2, "Ende, zwei ★"); await sleep(500); s = await z(); await page.mouse.click(195, await warteAuf(async () => (await z()).knopf, 6000)); await zurueckInReise("„Weiter“: zurück in der Reise");
{ // 606: die Vokabeln zählen wie eine leichte Frage – gestiegen wird höchstens bis eine Stufe vor „gelernt“
  const vor = JSON.parse(vorher), nach = JSON.parse(await stand()), hoch = nach.filter((x, i) => (x?.score ?? 0) > (vor[i]?.score ?? 0)).length, gelernt = nach.filter((x, i) => (x?.score ?? 0) >= 3 && (vor[i]?.score ?? 0) < 3).length;
  ok(hoch >= 5 && gelernt === 0, `die Spiele zählen im Lernstand (${hoch} Vokabeln gestiegen, keine dadurch gelernt)`); }

// 696: zwei Wörter = zwei Fenster; reißt das Seil zweimal, sitzt die Katze im Dunkeln an ihrem Fenster
ok(await oeffne("katze", {}, "(e, i) => i < 2 ? e : { ...e, wort: '' }"), "Weltraumkatze mit zwei Wörtern"); s = await z(); ok(s.runden === 2 && s.fenster === 2, `so viele Fenster wie Wörter (${s.fenster})`);
{ const wort1 = s.frage; for (const t0 = Date.now(); Date.now() - t0 < 60000;) { s = await z(); if (s.ende) break; if (s.ausgang) { await sleep(150); continue; } await tippe(s.frage !== wort1); }
  s = await z(); ok(s.ende && s.sitze.length === 2 && s.sitze.filter(q => q.dunkel).length === 1 && s.gerettet.length === 1, `am Ende sind alle Fenster besetzt, eines dunkel (${JSON.stringify(s.sitze.map(q => !!q.dunkel))})`); await foto("reise696_dunkel"); }
await sleep(700); await page.mouse.click(195, await warteAuf(async () => (await z()).knopf, 9000)); await zurueckInReise("„Weiter“: zurück in der Reise");

ok(!fehlerSeite.length, `keine Seitenfehler (${fehlerSeite.length})`);
console.log(fehler ? `\n${fehler} FEHLER` : "\nalles OK");
await browser.close();
process.exit(fehler ? 1 : 0);
