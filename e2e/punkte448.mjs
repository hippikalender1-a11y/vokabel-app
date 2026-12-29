import puppeteer from "puppeteer-core";

// 448: Info-Zeile der Auswahl zeigt alle drei Stufen (Quiz · Listen · Heute), die aktuelle hervorgehoben – antippen wechselt direkt
// 449: Statistik – die Info-Zeile steht immer oben (auch bei zugeklappter Auswahl) und ersetzt die Kopfzeile „Lernfortschritt“ (ohne Ø-Score)
const URL = "http://localhost:4199/vokabel-app/";
const BILD = process.env.BILD_DIR || null;
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--no-first-run"] });
const page = await browser.newPage();
await page.setViewport({ width: 390, height: 844, hasTouch: true, isMobile: true });
let seitenFehler = 0;
page.on("pageerror", e => { seitenFehler++; console.log("PAGEERROR", e.message); });
let fehler = 0;
const ok = (cond, msg) => { if (!cond) fehler++; console.log(cond ? "OK  " : "FAIL", msg); };
const sleep = ms => new Promise(r => setTimeout(r, ms));

await page.goto(URL);
await page.evaluate(() => {
  localStorage.clear();
  localStorage.setItem("vokabel_stufen_v1", "1");
  const sp = Object.fromEntries(["E1","E2","E3","D1","D2","i1","i2"].map(t => [t, { name: {E1:"Englisch",D1:"Deutsch"}[t] || "", aktiv: ["E1","D1"].includes(t) }]));
  const heute = new Date().toISOString(), alt = new Date(Date.now() - 3 * 86400000).toISOString();
  const liste = (id, name) => ({ id, name, sprache:"en", spalten: sp, naechste_id: 11,
    vokabeln: Array.from({length:10},(_, i) => ({ id: i+1, E1: { wert: id+"w"+i, falsch: [] }, D1: { wert: "Wort"+i, falsch: [] },
      ...(i < 3 ? { fortschritt: { score: i === 0 ? -1 : 1, letzteAbfrage: i === 2 ? heute : alt } } : {}) })) });
  ["l_a","l_b"].forEach((id, i) => localStorage.setItem("vokabel_liste_" + id, JSON.stringify(liste(id, "Unit " + (i + 1)))));
  localStorage.setItem("vokabel_listen_index", JSON.stringify([{ id:"l_a", name:"Unit 1", sprache:"en", platz:{z:0,s:0} }, { id:"l_b", name:"Unit 2", sprache:"en", platz:{z:1,s:0} }]));
  localStorage.setItem("vokabel_slots", JSON.stringify({ verlauf:[], ordner:[], gespeichert: [{ id:"s1", name:"Teil 1", timestamp:1,
    konfiguration:{ listenIds:["l_a"], vokabelAuswahl:[], bereichTyp:"alle", quizAusgewaehlt:["D1","E1"], quizFrageTyp:"D1", quizAntwortTypenGeordnet:["E1"] }, sessionFortschritt:null, platz:{z:0,s:0} }] }));
});
await page.reload(); await sleep(900);
await page.evaluate(() => [...document.querySelectorAll(".tab")].find(t => t.textContent.includes("Quiz"))?.click()); await sleep(300);
await page.evaluate(() => { const k = document.querySelector("[data-slot-kopf]"); if (k && k.dataset.slotKopf !== "offen") document.querySelector("[data-slot-kopf-name]").click(); }); await sleep(500);

const umschalter = () => page.evaluate(() => {
  const u = document.querySelector(".info-umschalter[data-auswahl-umschalter]");
  return u ? { stufe: u.dataset.auswahlUmschalter, teile: [...u.querySelectorAll("[data-auswahl-stufe]")].map(t => t.dataset.auswahlStufe + (t.hasAttribute("data-aktuell") ? "*" : "")).join(","),
    groesse: [...u.querySelectorAll("[data-auswahl-stufe]")].map(t => parseFloat(getComputedStyle(t).fontSize)) } : null;
});
const tippe = async stufe => { await page.evaluate(s => document.querySelector(`.info-umschalter [data-auswahl-stufe="${s}"]`)?.click(), stufe); await sleep(350); };

// ── 448 ──
let u = await umschalter();
ok(u && u.teile.replace(/\*/g, "") === "quiz,listen,heute,schule", `448/517: vier Stufen in der Info-Zeile – Schule im Quiz-Tab (${u?.teile})`);
ok(u && u.teile.split(",").filter(x => x.endsWith("*")).length === 1 && u.teile.includes(`${u.stufe}*`), `448: genau die aktuelle Stufe hervorgehoben (${u?.stufe})`);
const gross = u.groesse[u.teile.split(",").findIndex(x => x.endsWith("*"))], klein = Math.max(...u.groesse.filter(g => g !== gross));
ok(gross > klein, `448: die aktuelle größer als die anderen (${gross} > ${klein})`);
if (BILD) await page.screenshot({ path: `${BILD}/448_quiz.png` });
await tippe("heute"); u = await umschalter();
ok(u?.stufe === "heute" && u.teile.includes("heute*"), `448: „Heute“ antippen wechselt direkt (${u?.teile})`);
await tippe("quiz"); u = await umschalter();
ok(u?.stufe === "quiz" && u.teile.includes("quiz*"), `448: „Quiz“ antippen wechselt direkt zurück (${u?.teile})`);
await tippe("listen"); u = await umschalter();
ok(u?.stufe === "listen", `448: „Listen“ antippen (${u?.stufe})`);
if (BILD) await page.screenshot({ path: `${BILD}/448_listen.png` });
await page.evaluate(() => document.querySelector(".info-umschalter[data-auswahl-umschalter]").click()); await sleep(350); u = await umschalter();
ok(u?.stufe === "heute", `448: auf die Zeile selbst tippen schaltet weiter wie bisher (${u?.stufe})`);

// ── 449 ──
await page.evaluate(() => [...document.querySelectorAll(".tab")].find(t => t.textContent.includes("Statistik"))?.click()); await sleep(500);
await page.evaluate(() => { const k = document.querySelector("[data-slot-kopf]"); if (k && k.dataset.slotKopf === "offen") document.querySelector("[data-slot-kopf-name]").click(); }); await sleep(500);
const st = await page.evaluate(() => ({ zu: document.querySelector("[data-slot-kopf]")?.dataset.slotKopf, info: !!document.querySelector("[data-slot-info]"),
  alterKopf: !!document.querySelector("[data-statistik-kopf-titel]"), zahlen: document.querySelector("[data-vorschau-zahlen]")?.innerText.replace(/\s+/g, " "),
  oe: /Ø/.test(document.querySelector("[data-slot-info]")?.innerText || ""), inhalt: !!document.querySelector("[data-st-anzahl]") }));
ok(st.zu !== "offen" && st.inhalt, `449: Statistik auch bei zugeklappter Auswahl (${JSON.stringify(st)})`);
ok(!st.alterKopf, "449: die Kopfzeile „Lernfortschritt“ gibt es nicht mehr");
ok(!st.oe && st.inhalt, "449: kein Ø-Score in der Info-Zeile, Statistik-Inhalt darunter");
if (BILD) await page.screenshot({ path: `${BILD}/449_statistik.png` });

ok(seitenFehler === 0, `keine Seitenfehler (${seitenFehler})`);
await browser.close();
console.log(fehler ? `\n${fehler} FEHLER` : "\nALLES OK");
process.exit(fehler ? 1 : 0);
