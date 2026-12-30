// 713 Hilfen für die Satz-Bildschirme. Rein rechnend.
import { antwortText, trenne } from "./antworten.js";
const glatt = s => s.toLowerCase().normalize("NFC").replace(/[^\p{L}]/gu, ""), umlaut = s => s.replace(/ä/g, "a").replace(/ö/g, "o").replace(/ü/g, "u").replace(/ß/g, "ss");
const KLEIN = new Set("der die das den dem des ein eine einen einem einer sich zu an auf in im mit von vor um für zum zur etw etwas jdn jdm jemanden jemandem sein haben machen werden".split(" "));
const stamm = w => umlaut(glatt(w)).replace(/(ieren|eln|ern|en|n|e)$/, "");
/**
 * Die Vokabel im deutschen Satz finden, auch gebeugt („aufgeben“ → „… gibt nie auf“ geht nicht, „Brücke“ → „Brücken“ schon).
 * Ergebnis: [{ t: Stück des Satzes, fett }] und ob überhaupt etwas gefunden wurde
 */
export function fettIm(satz, deutsch) {
  const kerne = trenne(deutsch, ";").flatMap(a => trenne(a, ",")).flatMap(a => trenne(a, "/")).map(a => { const w = antwortText(a).split(/\s+/).filter(x => !KLEIN.has(glatt(x))); return w.length ? w : antwortText(a).split(/\s+/); }).map(l => l.map(stamm).filter(x => x.length > 1));
  const passt = w => { const s = umlaut(glatt(w)); if (!s) return false; return kerne.some(l => l.some(k => s === k || (k.length >= 3 && s.startsWith(k) && s.length - k.length <= 4) || (k.length >= 5 && new RegExp(`^(ge)?${k}(e|t|st|te|ten|et|en)?$`).test(s)) || (k.length >= 6 && s.length >= 6 && [...k].findIndex((c, i) => c !== s[i]) >= Math.ceil(k.length * .75)))); };
  let da = false; const l = []; for (const t of String(satz || "").split(/(\s+)/)) { const m = t.match(/^([^\p{L}]*)(.*?)([^\p{L}]*)$/su), f = !!m[2] && passt(m[2]); if (f) { da = true; if (m[1]) l.push({ t: m[1], fett: false }); l.push({ t: m[2], fett: true }); if (m[3]) l.push({ t: m[3], fett: false }); } else l.push({ t, fett: false }); }
  return { teile: l.reduce((r, x) => { const v = r[r.length - 1]; if (v && v.fett === x.fett) v.t += x.t; else r.push({ ...x }); return r; }, []), da };
}
const FUELL = { en: ["up", "off", "on", "to", "in", "out", "at", "for", "away", "back", "with", "down"], fr: ["à", "de", "en", "sur", "pour", "avec", "dans", "du", "au", "par"], es: ["a", "de", "en", "por", "para", "con", "al", "del"], it: ["a", "di", "in", "per", "con", "su", "al", "del"] };
/** Lückensatz mit mehreren Wörtern: Kacheln = die fehlenden Wörter und dazu bis zu drei andere; fremde = Wörter aus anderen Lösungen. zuf 0 … 1, je Frage fest → { woerter, kacheln: [Text] } */
export function wortKacheln(form, fremde = [], sprache = "en", zuf = Math.random) {
  const woerter = String(form || "").trim().split(/\s+/), klein = new Set(woerter.map(w => w.toLowerCase())), misch = l => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(zuf() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const kurz = misch(FUELL[sprache] || []).filter(w => !klein.has(w)), lang = misch([...new Set(fremde)]).filter(w => w.length > 3 && !klein.has(w.toLowerCase()) && !/[^\p{L}'’-]/u.test(w)), dazu = [], braucht = woerter.length > 2 ? 2 : 3;
  const fk = woerter.some(w => w.length <= 3); if (fk && kurz.length) dazu.push(kurz.shift()); while (dazu.length < braucht && lang.length) dazu.push(lang.shift()); while (dazu.length < braucht && kurz.length) dazu.push(kurz.shift());
  return { woerter, kacheln: misch([...woerter, ...dazu]) };
}
