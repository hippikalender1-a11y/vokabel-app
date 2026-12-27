import puppeteer from "puppeteer-core";
import { menueShim } from "./hilfen.mjs";
// 692: voller Speicher – das Tagebuch des Schulordners darf nicht endlos neu gezeichnet werden; ein Fehler beim Zeichnen zeigt eine Meldung statt Weiß
const URL = process.env.URL || "http://localhost:4199/vokabel-app/";
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--no-first-run"] });
const sleep = ms => new Promise(r => setTimeout(r, ms)); let fehler = 0;
const ok = (c, m) => { if (!c) fehler++; console.log(c ? "OK  " : "FAIL", m); };
const page = await browser.newPage(); await page.setViewport({ width: 390, height: 844, hasTouch: true, isMobile: true }); await page.evaluateOnNewDocument(menueShim);
await page.evaluateOnNewDocument(() => { window.__voll = 0; addEventListener("vokabel-speicher-fehler", () => window.__voll++); });
await page.goto(URL);
await page.evaluate(() => { localStorage.clear();
  const sp = Object.fromEntries(["E1","E2","E3","D1","D2","i1","i2"].map(t => [t, { name: { E1: "Englisch", D1: "Deutsch" }[t] || "", aktiv: ["E1","D1"].includes(t) }])), z = n => String(n).padStart(2, "0"), d = new Date(), heute = `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`;
  localStorage.setItem("vokabel_liste_l1", JSON.stringify({ id: "l1", name: "Unit 1", sprache: "en", spalten: sp, naechste_id: 31, vokabeln: Array.from({ length: 30 }, (_, i) => ({ id: i + 1, E1: { wert: `word${i}`, falsch: [] }, D1: { wert: `Wort${i}`, falsch: [] } })) }));
  localStorage.setItem("vokabel_listen_index", JSON.stringify([{ id: "l1", name: "Unit 1", sprache: "en" }]));
  const k = { listenIds: ["l1"], vokabelAuswahl: Array.from({ length: 30 }, (_, i) => `l1__${i + 1}`), bereichTyp: "bereich", quizBereichTyp: "bereich", quizAusgewaehlt: ["D1","E1"], quizFrageTyp: "D1", quizAntwortTypenGeordnet: ["E1"], quizInfoTypenSession: [], quizSpalteModus: { E1: "karte" }, quizZeigeInfo: {} };
  localStorage.setItem("vokabel_slots", JSON.stringify({ verlauf: [], ordner: [{ id: "o1", name: "Englisch", platz: { z: 0, s: 0 }, schule: { seit: 1 }, plan: { menge: 20 } }], gespeichert: [{ id: "s1", name: "Unit 1", timestamp: 1, konfiguration: k, sessionFortschritt: null, ordner: "o1", platz: { z: 0, s: 0 }, schule: { art: "aufgabe", datum: heute } }] }));
  localStorage.setItem("vokabel_einstellungen", JSON.stringify({ sprache: "alle", gelerntSchwelle: 3, oberflaeche: "nebula" }));
  for (let n = 400000, i = 0; n >= 1; i++) { try { localStorage.setItem("fuell" + i, "x".repeat(n)); } catch { n = Math.floor(n / 2); } } });   // Speicher randvoll
await page.reload(); await sleep(2000);
const versuche = async () => { const a = await page.evaluate(() => window.__voll); await sleep(2500); return await page.evaluate(() => window.__voll) - a; };
ok(await page.evaluate(() => window.__voll) > 0, "Speicher ist wirklich voll (Schreiben schlägt fehl)");
ok(!!(await page.$('[data-speicher-warnung="voll"]')), "die App sagt, dass der Speicher voll ist");
{ const n = await versuche(); ok(n <= 2, `Start: keine Endlosschleife (${n} Schreibversuche in 2,5 s)`); }
await page.evaluate(() => document.querySelector('[data-bereich="schule"]')?.click()); await sleep(500);
await page.evaluate(() => document.querySelector('[data-schul-ordner="o1"]')?.click()); await sleep(1500);
ok(!!(await page.$("[data-rampe]")), "Startrampe öffnet auch bei vollem Speicher");
{ const n = await versuche(); ok(n <= 2, `Startrampe: keine Endlosschleife (${n} Schreibversuche in 2,5 s)`); }
await page.evaluate(() => { for (const k of Object.keys(localStorage)) if (k.startsWith("fuell")) localStorage.removeItem(k); }); await page.reload(); await sleep(1500);
ok(await page.evaluate(() => !!localStorage.getItem("vokabel_tagebuch630_o1") && window.__voll === 0), "wieder Platz: das Tagebuch wird gespeichert");
// Fehler beim Zeichnen: Liste mit unbrauchbarem Inhalt
await page.evaluate(() => { localStorage.setItem("vokabel_listen_index", JSON.stringify([null, 5])); }); await page.reload(); await sleep(1500);
{ const s = await page.evaluate(() => ({ da: !!document.querySelector("[data-absturz]"), knopf: !!document.querySelector("[data-absturz-neu]"), text: document.getElementById("root").innerText })); ok(s.da && s.knopf && /keine Websitedaten/.test(s.text), `Absturz: Meldung statt weißem Bildschirm (${s.text.slice(0, 40).replace(/\n/g, " ")})`); }
await browser.close(); console.log(fehler ? `\n${fehler} FEHLER` : "\nalles OK"); process.exit(fehler ? 1 : 0);
