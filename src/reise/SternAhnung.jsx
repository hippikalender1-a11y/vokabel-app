import { useMemo } from "react";

// 700 Das Ziel im Sternenstaub: das gemalte Sternbild ist nur zu erahnen. Seine Linien sind unsichtbar; ab und zu gleitet ein fast waagerechter, weicher Lichtstreifen
// langsam darüber wie ein Reflex auf einer bewegten Glasscheibe – das Bild ist die Maske. Die Sterne blitzen einzeln auf, jeder in seinem Takt. Die Phase hängt an der
// Uhr, damit beim Neuzeichnen nichts von vorn beginnt.
const zufall = n => { const x = Math.sin(n * 127.1 + 31.7) * 43758.5453; return x - Math.floor(x); }, TAKT = 16;
/** Sternbild (S in Himmelskoordinaten um 108/105) → Orte 0 … 1 */
export const bildOrte = S => S.map(([x, y]) => [.5 + (x - 108) / 172, .5 + (y - 105) / 172]);
/** 709: freier Rand über dem obersten Stern eines Bildes (Kante g, Bild füllt den Anteil f) – so weit rückt der Name nach unten, damit er dicht darüber steht */
export const obenFrei = (S, g, f = .84) => S?.length ? Math.max(0, (g - g * f) / 2 + Math.min(...bildOrte(S).map(p => p[1])) * g * f - 12) : 0;
/** festes Sternenfeld um die Mitte: ein größerer Kreis gibt nur mehr davon frei, nichts wird skaliert */
const STERNE = Array.from({ length: 70 }, (_, k) => { const q = 25 * Math.sqrt(k + .8) + (zufall(k) - .5) * 10, a = k * 2.39996 + (zufall(k + 40) - .5) * .5; return { q, x: Math.cos(a) * q, y: Math.sin(a) * q, r: .65 + zufall(k + 90) * .55, o: .2 + Math.floor(zufall(k + 300) * 5) * .06 }; });
export const Staub = ({ r }) => <svg className="staub" width={2 * r} height={2 * r} viewBox={`${-r} ${-r} ${2 * r} ${2 * r}`} aria-hidden="true">{STERNE.filter(s => s.q < r - 10).map((s, i) => <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#fff" opacity={s.o}/>)}</svg>;

/** Kantenlänge des Sternbilds in einem Kreis mit Halbmesser r */
export const ahnungG = r => Math.min(1.44 * r, 190);
export function SternAhnung({ bild, r, g = ahnungG(r) }) {
  const { S, L } = bild, d = 2 * r, inhalt = useMemo(() => {
    const P = bildOrte(S).map(([x, y]) => [(d - g) / 2 + x * g, (d - g) / 2 + y * g]), linie = ([a, b]) => P[a] && P[b] ? `<line x1="${P[a][0].toFixed(1)}" y1="${P[a][1].toFixed(1)}" x2="${P[b][0].toFixed(1)}" y2="${P[b][1].toFixed(1)}"/>` : "";
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${d}" height="${d}"><g stroke="#fff" stroke-linecap="round"><g stroke-width="1.2" stroke-opacity=".06">${(L || []).map(linie).join("")}</g><g stroke-width=".35">${(L || []).map(linie).join("")}</g></g>${P.map(([x, y], i) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(1.5 + zufall(i + 11) * .7).toFixed(2)}" fill="#fff"/>`).join("")}</svg>`;
    return { P, maske: `url("data:image/svg+xml,${encodeURIComponent(svg)}") 0 0/100% 100% no-repeat` };
  }, [S, L, d, g]);
  const jetzt = performance.now() / 1000;
  return (
    <span className="ahnung" data-ziel-ahnung style={{ width: d, height: d, "--r": `${d}px` }} aria-hidden="true">
      <svg width={d} height={d}>{inhalt.P.map(([x, y], i) => { const t = 6 + zufall(i * 7 + 3) * 7; return <circle key={i} cx={x} cy={y} r={.95 + zufall(i + 11) * .45} style={{ animationDuration: `${t}s`, animationDelay: `${-((jetzt + zufall(i * 13 + 5) * t) % t)}s` }}/>; })}</svg>
      <span className="glas" style={{ WebkitMask: inhalt.maske, mask: inhalt.maske }}><b style={{ animationDelay: `${-(jetzt % TAKT)}s` }}/></span>
    </span>);
}
