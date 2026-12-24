// 503: Testversion (eigene Adresse /vokabel-app-test/, gebaut mit „npm run build:test“).
// Nur dort aktiv (__TESTVERSION__); in der echten App fällt dieser Code beim Bauen weg.
//  1. Eigener Speicher: Die Testversion liegt auf derselben Domain wie die echte App und sähe sonst
//     deren localStorage. Alle Schlüssel bekommen hier den Vorsatz TEST_PRAEFIX – die App merkt davon nichts,
//     die echten Daten werden nie geschrieben (nur von „Daten kopieren“ gelesen).
//  2. Zeitreise: Date liefert „jetzt + Versatz“. Der Versatz ändert sich nur mit neuem Laden der Seite,
//     Zeitabstände (langer Druck, Animationen) bleiben also richtig.
export const TEST_PRAEFIX = "vtest:";
const ZEIT_SCHLUESSEL = "vtest-zeitversatz";   // außerhalb des Vorsatzes: übersteht „Daten kopieren“
export const TAG_MS = 24 * 3600 * 1000;

// Die ursprünglichen Speicher-Funktionen (erst bei Bedarf geholt – so bleibt in der echten App nichts übrig)
let _echt = null;
function echtSp() {
  if (!_echt) {
    const P = Storage.prototype;
    _echt = { get: P.getItem, set: P.setItem, del: P.removeItem, key: P.key, clear: P.clear,
      laenge: Object.getOwnPropertyDescriptor(P, "length").get };
  }
  return _echt;
}

// Alle Schlüssel des echten Speichers (ohne Umweg über den Vorsatz)
function echteSchluessel() {
  const echt = echtSp(), n = echt.laenge.call(localStorage), erg = [];
  for (let i = 0; i < n; i++) erg.push(echt.key.call(localStorage, i));
  return erg;
}
const testSchluessel = () => echteSchluessel().filter(k => k?.startsWith(TEST_PRAEFIX));

export function zeitVersatz() {
  try { return Number(echtSp().get.call(localStorage, ZEIT_SCHLUESSEL)) || 0; } catch { return 0; }
}
export function setzeZeitVersatz(ms) {
  echtSp().set.call(localStorage, ZEIT_SCHLUESSEL, String(Math.round(ms)));
  location.reload();
}

// Kopiert alle Daten der echten App (Schlüssel „vokabel_…“ und die Beispielsätze) in die Testversion.
// Die echten Daten werden dabei nur gelesen.
export async function kopiereEchteDaten() {
  const echt = echtSp(), lies = k => { try { return JSON.parse(echt.get.call(localStorage, k)) || {}; } catch { return {}; } }, E = "vokabel_einstellungen", vorher = lies(TEST_PRAEFIX + E);
  testSchluessel().forEach(k => echt.del.call(localStorage, k));
  echteSchluessel().filter(k => k?.startsWith("vokabel_"))
    .forEach(k => echt.set.call(localStorage, TEST_PRAEFIX + k, echt.get.call(localStorage, k)));
  // 652: Oberfläche und Reise-Einstellungen der Testversion bleiben – die echte App kennt sie (noch) nicht, sonst wäre die Startrampe weg
  const reise = Object.fromEntries(Object.entries(vorher.lernRegeln || {}).filter(([k]) => k.startsWith("reise"))), neu = lies(E);
  echt.set.call(localStorage, TEST_PRAEFIX + E, JSON.stringify({ ...neu, oberflaeche: vorher.oberflaeche || neu.oberflaeche || "nebula", ...(Object.keys(reise).length ? { lernRegeln: { ...(neu.lernRegeln || {}), ...reise } } : {}) }));
  await kopiereSaetze();
}
/** 652: „Zur Rakete“ – schaltet alles ein, was die Startrampe braucht, und merkt für nach dem Neuladen, dass die App bei der Schule aufgehen soll */
const RAKETE_KEY = "vtest-zur-rakete";
export function zurRakete() {
  let e = {}; try { e = JSON.parse(localStorage.getItem("vokabel_einstellungen")) || {}; } catch { /* neu */ }
  localStorage.setItem("vokabel_einstellungen", JSON.stringify({ ...e, oberflaeche: "nebula", lernRegeln: { ...(e.lernRegeln || {}), reise: true, reiseRampe: true } }));
  sessionStorage.setItem(RAKETE_KEY, "1"); location.reload();
}
export function willZurRakete() { try { const w = sessionStorage.getItem(RAKETE_KEY); sessionStorage.removeItem(RAKETE_KEY); return !!w; } catch { return false; } }
export function loescheTestdaten() {
  testSchluessel().forEach(k => echtSp().del.call(localStorage, k));
  return loescheDb(TEST_PRAEFIX + "vokabel_saetze");
}

function oeffneDb(name, neuAnlegen) {
  return new Promise(res => {
    let neu = false;
    const r = indexedDB.open(name, 1);
    r.onupgradeneeded = () => { neu = true; r.result.createObjectStore("saetze"); };
    r.onsuccess = () => {
      if (neu && !neuAnlegen) { r.result.close(); indexedDB.deleteDatabase(name); res(null); }   // gab es nicht: nichts hinterlassen
      else res(r.result);
    };
    r.onerror = () => res(null);
  });
}
const loescheDb = name => new Promise(res => { const r = indexedDB.deleteDatabase(name); r.onsuccess = r.onerror = r.onblocked = () => res(); });
async function kopiereSaetze() {
  const quelle = await oeffneDb("vokabel_saetze", false);
  if (!quelle) return;
  const eintraege = await new Promise(res => {
    const erg = [], req = quelle.transaction("saetze").objectStore("saetze").openCursor();
    req.onsuccess = () => { const c = req.result; if (c) { erg.push([c.key, c.value]); c.continue(); } else res(erg); };
    req.onerror = () => res(erg);
  });
  quelle.close();
  const ziel = await oeffneDb(TEST_PRAEFIX + "vokabel_saetze", true);
  if (!ziel) return;
  await new Promise(res => {
    const tx = ziel.transaction("saetze", "readwrite"), st = tx.objectStore("saetze");
    st.clear(); eintraege.forEach(([k, v]) => st.put(v, k));
    tx.oncomplete = tx.onerror = () => res();
  });
  ziel.close();
}

function aktiviere() {
  const P = Storage.prototype, echt = echtSp(), EchtDate = Date;
  // 1. eigener Speicher – nur localStorage, sessionStorage bleibt unberührt
  const istLs = s => s === window.localStorage;
  P.getItem = function (k) { return echt.get.call(this, istLs(this) ? TEST_PRAEFIX + k : k); };
  P.setItem = function (k, v) { return echt.set.call(this, istLs(this) ? TEST_PRAEFIX + k : k, v); };
  P.removeItem = function (k) { return echt.del.call(this, istLs(this) ? TEST_PRAEFIX + k : k); };
  P.key = function (i) {
    if (!istLs(this)) return echt.key.call(this, i);
    const k = testSchluessel()[i];
    return k == null ? null : k.slice(TEST_PRAEFIX.length);
  };
  P.clear = function () { if (istLs(this)) testSchluessel().forEach(k => echt.del.call(this, k)); else echt.clear.call(this); };
  Object.defineProperty(P, "length", { configurable: true, get() { return istLs(this) ? testSchluessel().length : echt.laenge.call(this); } });

  // 2. Zeitreise
  const versatz = zeitVersatz();
  if (versatz) {
    class ReiseDate extends EchtDate {
      constructor(...a) { if (a.length === 0) super(EchtDate.now() + versatz); else super(...a); }
      static now() { return EchtDate.now() + versatz; }
    }
    globalThis.Date = ReiseDate;
  }
}

if (__TESTVERSION__ && typeof window !== "undefined") aktiviere();

// 505: Antwortart zum Testen erzwingen (nur Antwort-Spalten E/D) – "tippen" | "puzzle" | "luecke"; leer = wie eingestellt
const ART_KEY = "vtest-antwortart";
export function testAntwortArt(typ) {
  if (!__TESTVERSION__ || !typ || !/^[ED]/.test(typ)) return null;
  try { return localStorage.getItem(ART_KEY) || null; } catch { return null; }
}
export function setzeTestAntwortArt(art) {
  try { if (art) localStorage.setItem(ART_KEY, art); else localStorage.removeItem(ART_KEY); } catch { /* egal */ }
}
