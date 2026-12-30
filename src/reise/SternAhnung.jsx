import { useMemo } from "react";

// 700 Das Ziel im Sternenstaub: das gemalte Sternbild ist nur zu erahnen. Seine Linien sind unsichtbar; ab und zu gleitet ein fast waagerechter, weicher Lichtstreifen
// langsam darüber wie ein Reflex auf einer bewegten Glasscheibe – das Bild ist die Maske. Die Sterne blitzen einzeln auf, jeder in seinem Takt. Die Phase hängt an der
// Uhr, damit beim Neuzeichnen nichts von vorn beginnt.
const zufall = n => { const x = Math.sin(n * 127.1 + 31.7) * 43758.5453; return x - Math.floor(x); }, TAKT = 16;
/** Sternbild (S in Himmelskoordinaten um 108/105) → Orte 0 … 1 */
export const bildOrte = S => S.map(([x, y]) => [.5 + (x - 108) / 172, .5 + (y - 105) / 172]);
/** festes Sternenfeld um die Mitte: ein größerer Kreis gibt nur mehr davon frei, nichts wird skaliert */
const STERNE = Array.from({ length: 70 }, (_, k) => { const q = 25 * Math.sqrt(k + .8) + (zufall(k) - .5) * 10, a = k * 2.39996 + (zufall(k + 40) - .5) * .5; return { q, x: Math.cos(a) * q, y: Math.sin(a) * q, r: .65 + zufall(k + 90) * .55, o: .2 + Math.floor(zufall(k + 300) * 5) * .06 }; });
export const Staub = ({ r }) => <svg className="staub" width={2 * r} height={2 * r} viewBox={`${-r} ${-r} ${2 * r} ${2 * r}`} aria-hidden="true">{STERNE.filter(s => s.q < r - 10).map((s, i) => <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#fff" opacity={s.o}/>)}</svg>;

/** Kantenlänge des Sternbilds in einem Kreis mit Halbmesser r */
export const ahnungG = r => Math.min(1.44 * r, 190);

/**
 * 711: das Sternbild oben rechts am Himmel, in Startbild und Planetenansicht an derselben Stelle: der Name in der Zeile des Datums, die Ecke oben rechts des Sternbilds
 * (sein äußerster und sein oberster Stern) auf demselben Punkt. Im Startbild ist es um GROSS größer, gewachsen um diese Ecke. mass = Seite, rand = Abstand der Inhaltsspalte
 * zum rechten Rand des umgebenden Kastens; staub = vor der Landung: Sternenstaub, das gemalte Ziel ist nur zu erahnen
 */
export const GROSS = 1.3;
export function HimmelBild({ mass, bild, name, gross = false, staub = false, rand = 0, className, ...rest }) {
  const b = Math.min(mass.b, 560), z = gross ? GROSS : 1, g0 = Math.max(74, Math.min(120, b * .23)) * .86, g = g0 * z, P = bild?.S?.length ? bildOrte(bild.S) : [[.12, .12], [.88, .88]], xs = P.map(p => p[0]), ys = P.map(p => p[1]), x1 = Math.max(...xs), y0 = Math.min(...ys), w = (x1 - Math.min(...xs)) * g0, h = (Math.max(...ys) - y0) * g0;
  const aussen = b * .02, oben = mass.h * .125 - 8, r = b * .107 - aussen, o = mass.h * .19 - oben, platz = staub ? b * .5 : b * .455 - 62, wort = Math.max(1, ...(name || "").split(/[\s-]+/).map(x => x.length)), schrift = Math.max(10, Math.min(14, platz / wort / .57)), auf = i => bild.z?.[i] === "o", ort = ([x, y]) => [(x - x1) * g0, (y - y0) * g0];   // r, o = die Ecke, vom rechten oberen Rand des Knopfs aus
  return (
    <button className={`himmel-bild ${className}`} data-ecke={`${Math.round(b * .107)}/${Math.round(mass.h * .19)}`} style={{ right: rand + aussen, top: oben, width: r + w * z + 12, height: o + h * z + 12 }} {...rest}>
      {name && <b style={{ right: b * .045 - aussen, maxWidth: platz, fontSize: schrift }}>{name}</b>}
      {staub ? <span style={{ width: g, height: g, right: r + (x1 - .5) * g - g / 2, top: o + (.5 - y0) * g - g / 2 }}><Staub r={g * .62}/>{bild?.S && <SternAhnung bild={bild} r={g * .62} g={g}/>}</span>
        : <svg width={(w + 8) * z} height={(h + 8) * z} viewBox={`${-w - 4} -4 ${w + 8} ${h + 8}`} style={{ right: r - 4 * z, top: o - 4 * z, transformOrigin: `${(w + 4) * z}px ${4 * z}px` }} aria-hidden="true">{(bild.L || []).map(([a, c], i) => { const [p, q] = [P[a], P[c]].map(x => x && ort(x)); return p && q && <line key={i} x1={p[0]} y1={p[1]} x2={q[0]} y2={q[1]} stroke="#7fe3dc" strokeWidth="1.1" strokeLinecap="round" opacity={auf(a) || auf(c) ? .25 : .85}/>; })}{P.map(ort).map(([x, y], i) => <circle key={"s" + i} cx={x} cy={y} r={auf(i) ? 2.2 : 1.6} fill={auf(i) ? "var(--falsch)" : "#fff"}/>)}</svg>}
    </button>);
}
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
