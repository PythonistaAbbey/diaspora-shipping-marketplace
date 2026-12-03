import { DESTINATION_COUNTRIES, FLAG_ACCENT, ORIGIN_COUNTRIES } from "@/lib/config";
import type { DestinationCountry, OriginCountry } from "@/lib/types";

const ORIGINS = Object.keys(ORIGIN_COUNTRIES) as OriginCountry[];
const DESTS = Object.keys(DESTINATION_COUNTRIES) as DestinationCountry[];

/** Animated diagram of every shipping route: four origin countries to three destinations. */
export function RouteMap() {
  const W = 520;
  const H = 300;
  const oy = (i: number) => 40 + i * ((H - 80) / (ORIGINS.length - 1));
  const dy = (i: number) => 60 + i * ((H - 120) / (DESTS.length - 1));
  const ox = 120;
  const dx = W - 100;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Shipping routes from Nigeria, Ghana, South Africa and Kenya to Canada, the United Kingdom and the United States">
      <defs>
        {ORIGINS.map((o) => (
          <linearGradient key={o} id={`g-${o}`} x1="0" x2="1">
            <stop offset="0%" stopColor={FLAG_ACCENT[o]} stopOpacity="0.95" />
            <stop offset="100%" stopColor="#fcd116" stopOpacity="0.9" />
          </linearGradient>
        ))}
      </defs>
      {ORIGINS.map((o, i) =>
        DESTS.map((d, j) => {
          const y1 = oy(i);
          const y2 = dy(j);
          const path = `M ${ox + 22} ${y1} C ${W / 2} ${y1}, ${W / 2} ${y2}, ${dx - 22} ${y2}`;
          return (
            <g key={`${o}-${d}`}>
              <path d={path} fill="none" stroke={`url(#g-${o})`} strokeOpacity="0.25" strokeWidth="2" />
              <path
                d={path}
                fill="none"
                stroke={`url(#g-${o})`}
                strokeWidth="2"
                strokeLinecap="round"
                strokeDasharray="4 16"
                className="animate-dash"
                style={{ animationDelay: `${(i * 3 + j) * -0.35}s` }}
              />
            </g>
          );
        }),
      )}
      {ORIGINS.map((o, i) => (
        <g key={o} className="transition-transform">
          <circle cx={ox} cy={oy(i)} r="20" fill="rgb(255 255 255 / 0.12)" stroke="rgb(255 255 255 / 0.35)" />
          <text x={ox} y={oy(i) + 7} textAnchor="middle" fontSize="20">{ORIGIN_COUNTRIES[o].flag}</text>
          <text x={ox - 30} y={oy(i) + 5} textAnchor="end" fontSize="12" fill="#e7f6ee">{ORIGIN_COUNTRIES[o].name}</text>
        </g>
      ))}
      {DESTS.map((d, j) => (
        <g key={d}>
          <circle cx={dx} cy={dy(j)} r="22" fill="rgb(255 255 255 / 0.14)" stroke="rgb(252 209 22 / 0.6)" />
          <text x={dx} y={dy(j) + 7} textAnchor="middle" fontSize="20">{DESTINATION_COUNTRIES[d].flag}</text>
          <text x={dx + 30} y={dy(j) + 5} fontSize="12" fill="#e7f6ee">{d === "GB" ? "UK" : d === "US" ? "USA" : "Canada"}</text>
        </g>
      ))}
    </svg>
  );
}
