// Tests ohne Ton: wird vor jedem Test geladen (node --import ./stumm.mjs …, siehe alle_parallel.mjs / alle.sh).
// Jeder Test-Browser bekommt --mute-audio, und jede Seite eine stumme Sprachausgabe: speak() spricht nicht,
// meldet aber Anfang und Ende (nach einer zur Textlänge passenden Zeit) – wie eine echte, nur ohne Ton.
// Tests, die prüfen, was vorgelesen wird, ersetzen speechSynthesis danach selbst; das geht weiterhin vor.
import puppeteer from "puppeteer-core";

const STUMM = `(() => {
  const s = window.speechSynthesis; if (!s) return;
  try {
    s.speak = u => { setTimeout(() => { try { u.onstart && u.onstart(); } catch {} }, 0);
      setTimeout(() => { try { u.onend && u.onend(); } catch {} }, Math.min(1500, 200 + 50 * String(u.text || "").length)); };
  } catch {}
})();`;

// 538: in der App ist der Lernmodus von Anfang an an (Prüffrage nur Karte, ohne Tastatur). Ältere Tests ohne eigene Lernmodus-Einstellung
// laufen weiter mit der früheren Vorgabe (Lernmodus aus; 691: auch ohne Reise, also mit der Tageskarte statt der Startrampe); ein Test mit localStorage „e2e_vorgabe“ = „echt“ bekommt die echte Vorgabe.
const ALTE_VORGABE = `(() => {
  try {
    if (localStorage.getItem("e2e_vorgabe") === "echt") return;
    const k = "vokabel_einstellungen", e = JSON.parse(localStorage.getItem(k) || "{}") || {};
    if (e.lernRegeln && typeof e.lernRegeln === "object") return;
    localStorage.setItem(k, JSON.stringify({ ...e, lernRegeln: { an: false, pruefform: "karte", ...(location.pathname.includes("-test/") ? {} : { reise: false }) } }));
  } catch {}
})();`;

const launch = puppeteer.launch.bind(puppeteer);
puppeteer.launch = async (opts = {}) => {
  const browser = await launch({ ...opts, args: [...(opts.args || []), "--mute-audio"] });
  // 631: auch Seiten aus eigenen Browser-Kontexten (createBrowserContext) – die sprachen vorher laut
  const stelleStumm = ziel => { const neueSeite = ziel.newPage.bind(ziel); ziel.newPage = async (...a) => { const p = await neueSeite(...a); await p.evaluateOnNewDocument(STUMM); await p.evaluateOnNewDocument(ALTE_VORGABE); return p; }; return ziel; };
  const neuerKontext = browser.createBrowserContext.bind(browser); browser.createBrowserContext = async (...a) => stelleStumm(await neuerKontext(...a));
  return stelleStumm(browser);
};
