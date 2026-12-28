// 696 Knöpfe der Reise (Regel des Nutzers): was die App steuert, ist rund – ein Kreis nur mit Symbol oder ein Knopf mit runden Enden.
const PFADE = {
  zurueck: "M14.500 5L8 12l6.500 7", weiter: "M9.500 5l6.500 7-6.500 7", ueberspringen: "M5 5.500l6.500 6.500L5 18.500M12.500 5.500l6.500 6.500-6.500 6.500",
  verlassen: "M13.500 4H7.200A1.700 1.700 0 005.500 5.700v12.600A1.700 1.700 0 007.200 20h6.300M11 12h9.500M16.800 8.200L20.600 12l-3.800 3.800",
  pause: "M9 6.500v11M15 6.500v11", lesen: "M4 18L8.500 6.500 13 18M5.600 14h5.800M20 12.200v5.800M20 15a2.600 3 0 11-5.200 0 2.600 3 0 015.200 0z", ton: "M4 9.500v5h3.200L12 18.500v-13L7.200 9.500zM15.500 9a4.200 4.200 0 010 6M18 6.500a7.800 7.800 0 010 11",
  milchstrasse: "M4 17.500C8 17 9 12 13 10.500s5-1 7-4M6 8.500h.01M9.500 5.500h.01M16.500 16.500h.01M12.500 19h.01M19 12.500h.01M4.500 13h.01", schnuppe: "M14.800 14.200a3.200 3.200 0 104.500 4.500 3.200 3.200 0 00-4.500-4.500zM13.500 13L4 3.500M17 12.500L10.500 6M12.500 17L6 10.500",
};
export const Symbol = ({ art, g = 26, w = 2.6 }) => <svg width={g} height={g} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={PFADE[art]}/></svg>;
/** Kreis nur mit Symbol; aus = blass (Schalter), an = türkis */
export const Rund = ({ art, an, className = "", ...o }) => <button className={`app-rund${an === true ? " an" : an === false ? " aus" : ""} ${className}`} {...o}><Symbol art={art}/></button>;
