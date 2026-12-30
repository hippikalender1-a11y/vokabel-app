import { useEffect, useRef, useState } from "react";
import { RaketeKlein } from "./TagAnsicht.jsx";

// 714 Besucher: ab und zu zieht eine kleine Rakete durch den Himmel des Startbilds. Tippt man sie an, bleibt sie kurz stehen und grüßt, dann grüßt die Katze zurück – immer in irgendeiner Sprache.
// Vertraute Grüße kommen öfter; in einem Durchlauf sagen beide nie dasselbe. Bewegt wird nur verschoben und gedreht (Web Animations), dazwischen läuft nichts.
const GRUESSE = [["Hallo!", "Deutsch", 6], ["Guten Tag!", "Deutsch", 4], ["Servus!", "Bairisch", 3], ["Moin!", "Norddeutsch", 3], ["Hello!", "Englisch", 5], ["Hi!", "Englisch", 3], ["Bonjour!", "Französisch", 5], ["Salut!", "Französisch", 3], ["¡Hola!", "Spanisch", 4], ["Ciao!", "Italienisch", 4], ["Olá!", "Portugiesisch", 2], ["Hoi!", "Niederländisch", 2], ["Hej!", "Schwedisch", 2], ["Merhaba!", "Türkisch", 2], ["Aloha!", "Hawaiisch", 2],
  ["Ahoj!", "Tschechisch"], ["Cześć!", "Polnisch"], ["Szia!", "Ungarisch"], ["Zdravo!", "Serbisch"], ["Bună!", "Rumänisch"], ["Moi!", "Finnisch"], ["Halló!", "Isländisch"], ["Priwet!", "Russisch"], ["Jassu!", "Griechisch"], ["Salve!", "Latein"], ["Dia dhuit!", "Irisch"], ["Konnichiwa!", "Japanisch"], ["Nǐ hǎo!", "Chinesisch"], ["Annyeong!", "Koreanisch"], ["Namaste!", "Hindi"], ["Xin chào!", "Vietnamesisch"], ["Sawasdee!", "Thailändisch"], ["Marhaba!", "Arabisch"], ["Schalom!", "Hebräisch"], ["Salam!", "Persisch"], ["Jambo!", "Suaheli"], ["Sawubona!", "Zulu"], ["Kia ora!", "Māori"], ["Saluton!", "Esperanto"]];
/** zufälliger Gruß, anders als „nicht“ (Text) */
export function gruss(nicht = "", zufall = Math.random) { const l = GRUESSE.filter(x => x[0] !== nicht), s = l.reduce((a, x) => a + (x[2] || 1), 0); let z = zufall() * s; for (const x of l) if ((z -= x[2] || 1) < 0) return x; return l[0]; }
const ruhig = () => matchMedia("(prefers-reduced-motion: reduce)").matches, zw = (a, b) => a + Math.random() * (b - a);
/** mass = { b, h } der Seite; an = darf gerade fliegen; onKatze(Gruß | null) = die Katze antwortet; window.__besucher() lässt sofort eine kommen (Tests) */
export function Besucher({ mass, an, onKatze }) {
  const [r, setR] = useState(null), [wort, setWort] = useState(null), ref = useRef(null), flug = useRef(null), uhren = useRef([]), katze = useRef(null); katze.current = onKatze;
  const spaeter = (f, ms) => uhren.current.push(setTimeout(f, ms)), weg = () => { uhren.current.forEach(clearTimeout); uhren.current = []; setWort(null); katze.current(null); };
  useEffect(() => {
    if (!an || ruhig()) { setR(null); return; } const komm = () => setR({ nr: Date.now(), links: Math.random() < .5, y: zw(.17, .3), steigt: zw(-.09, .05), bogen: zw(-.05, .03), h: zw(28, 40), dauer: zw(9000, 13000), ton: [0, 0, 60, 120, 200, 290][Math.floor(Math.random() * 6)] });
    if (r) return; const id = setTimeout(komm, first.da ? zw(16000, 38000) : zw(5000, 9000)); first.da = true; window.__besucher = komm; return () => { clearTimeout(id); delete window.__besucher; };
  }, [an, r]);
  useEffect(() => {
    if (!r) { weg(); return; } const { b, h } = mass, s = r.links ? 1 : -1, x0 = r.links ? -60 : b + 60, L = b + 120, P = []; for (let i = 0; i <= 12; i++) { const u = i / 12, y = h * (r.y + r.steigt * u + r.bogen * 4 * u * (1 - u)), dy = h * (r.steigt + r.bogen * 4 * (1 - 2 * u)); P.push({ transform: `translate(${(x0 + s * L * u).toFixed(1)}px,${y.toFixed(1)}px)`, dreh: Math.atan2(s * L, -dy) * 180 / Math.PI }); }
    const a = ref.current.animate(P.map(({ transform }) => ({ transform })), { duration: r.dauer, fill: "both" }), c = ref.current.firstChild.animate(P.map(p => ({ transform: `translate(-50%,-50%) rotate(${p.dreh.toFixed(1)}deg)` })), { duration: r.dauer, fill: "both" }); flug.current = [a, c]; a.onfinish = () => setR(null); return () => { a.cancel(); c.cancel(); weg(); };
  }, [r]);   // eslint-disable-line react-hooks/exhaustive-deps
  const tipp = e => { e.stopPropagation(); if (wort) return; const g = gruss(), k = gruss(g[0]), x = ref.current.getBoundingClientRect().left; flug.current.forEach(q => q.pause()); setWort({ g, seite: x < 90 ? "l" : x > mass.b - 90 ? "r" : "" }); spaeter(() => katze.current(k), 950); spaeter(() => { setWort(null); flug.current?.forEach(q => q.play()); }, 3000); spaeter(() => katze.current(null), 3900); };
  return r && <button className="besucher" data-besucher={wort ? "gruesst" : "fliegt"} ref={ref} onClick={tipp} aria-label="Vorbeifliegende Rakete" style={{ "--ton": `${r.ton}deg` }}><i><RaketeKlein h={r.h} fliegt/></i>{wort && <span className={`besucher-rede ${wort.seite}`} data-besucher-rede>{wort.g[0]}<small>{wort.g[1]}</small></span>}</button>;
}
const first = { da: false };
