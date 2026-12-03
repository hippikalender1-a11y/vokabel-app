import puppeteer from "puppeteer-core";

// 401: Statistik, Vokabelliste – Tipp auf einen Score-Balken blendet die Balken aller Zeilen aus (Text bekommt den Platz),
// Tipp auf den Text blendet sie wieder ein; bleibt gespeichert (Einstellung statistikBalkenAus)
const URL = "http://localhost:4199/vokabel-app/";
const browser = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--no-first-run"] });
const page = await browser.newPage();
await page.setViewport({ width: 390, height: 844 });
page.on("pageerror", e => console.log("PAGEERROR", e.message));
let fehler = 0;
const ok = (cond, msg) => { if (!cond) fehler++; console.log(cond ? "OK  " : "FAIL", msg); };
const sleep = ms => new Promise(r => setTimeout(r, ms));

const zurStatistik = async () => {
  await page.evaluate(() => { const u = document.querySelector('[data-auswahl-umschalter="listen"]'), n = document.querySelector("[data-slot-kopf-name]"); if (u && n && /Liste oder Quiz wählen/.test(n.textContent)) { u.click(); u.click(); } }); await sleep(300);
  await page.evaluate(() => [...document.querySelectorAll(".tab")].find(t => t.textContent === "Statistik").click()); await sleep(600);
};
await page.goto(URL);
await page.evaluate(() => {
  localStorage.clear();
  localStorage.setItem("vokabel_stufen_v1", "1");
  localStorage.setItem("vokabel_statistik_liste_zu", "false");
  const sp = Object.fromEntries(["E1","E2","E3","D1","D2","i1","i2"].map(t => [t, { name: {E1:"Französisch",D1:"Deutsch"}[t] || "", aktiv: ["E1","D1"].includes(t) }]));
  const jetzt = new Date().toISOString();
  const l = { id:"l_fr", name:"Verbes", sprache:"fr", spalten: sp, naechste_id: 5,
    vokabeln: [1, -2, 3, null].map((sc, i) => ({ id: i + 1, E1:{wert:"un très long mot français numéro " + i, falsch:[]}, D1:{wert:"ein sehr langes deutsches Wort " + i, falsch:[]},
      ...(sc === null ? {} : { fortschritt: { score: sc, streak: 0, aufgedecktStreak: 0, letzteAbfrage: jetzt, stufeSeit: jetzt } }) })) };
  localStorage.setItem("vokabel_liste_l_fr", JSON.stringify(l));
  localStorage.setItem("vokabel_listen_index", JSON.stringify([{ id:"l_fr", name:l.name, sprache:"fr" }]));
  localStorage.setItem("vokabel_einstellungen", JSON.stringify({ modus:"schwer", autoplay:false, vorlesen:["E1"], gelerntSchwelle:3, sprache:"alle" }));
});
await page.reload(); await sleep(600);
await zurStatistik();

const stand = () => page.evaluate(() => { const z = [...document.querySelectorAll("[data-statistik-vok]")];
  return { zeilen: z.length, balken: document.querySelectorAll("[data-statistik-score-balken]").length,
    textBreite: Math.round(z[0]?.querySelector("[data-statistik-text]")?.getBoundingClientRect().width || 0),
    score: z.map(r => r.textContent.match(/[+−-]?\d+|–/g)?.slice(-1)[0]).join(","),
    gespeichert: JSON.parse(localStorage.getItem("vokabel_einstellungen") || "{}").statistikBalkenAus };
});
let s0 = await stand();
ok(s0.zeilen === 4 && s0.balken === 4, `Liste mit 4 Zeilen, je ein Score-Balken (${JSON.stringify(s0)})`);

await page.evaluate(() => document.querySelectorAll("[data-statistik-score-balken]")[1].click()); await sleep(300);
let s1 = await stand();
ok(s1.balken === 0 && s1.zeilen === 4, `401: Tipp auf einen Balken – alle Balken weg (${JSON.stringify(s1)})`);
ok(s1.textBreite > s0.textBreite + 60, `401: der Text bekommt den Platz (${s0.textBreite} → ${s1.textBreite} px)`);
ok(await page.evaluate(() => [...document.querySelectorAll("[data-statistik-vok]")].every(r => /\d{1,2}\.\d{1,2}\./.test(r.textContent) || /–/.test(r.textContent))), "401: Score und Datum bleiben stehen");
ok(s1.gespeichert === true, "401: bleibt gespeichert");

await page.reload(); await sleep(600); await zurStatistik();
ok((await stand()).balken === 0, "401: nach dem Neuladen weiter ohne Balken");

await page.evaluate(() => document.querySelectorAll("[data-statistik-text]")[2].click()); await sleep(300);
let s2 = await stand();
ok(s2.balken === 4 && s2.textBreite === s0.textBreite && s2.gespeichert === false, `401: Tipp auf den Text – Balken wieder da (${JSON.stringify(s2)})`);
await page.evaluate(() => document.querySelectorAll("[data-statistik-text]")[2].click()); await sleep(300);
ok((await stand()).balken === 4, "401: mit Balken bewirkt ein Tipp auf den Text nichts");

console.log(fehler ? `${fehler} FEHLER` : "ALLES OK");
await browser.close();
