import { DESTINATION_COUNTRIES, FLAG_ACCENT, FLAG_GRADIENTS, ORIGIN_COUNTRIES } from "@/lib/config";
import type { DestinationCountry, OriginCountry } from "@/lib/types";

type Code = OriginCountry | DestinationCountry;
const info = (c: Code) => (c in ORIGIN_COUNTRIES ? ORIGIN_COUNTRIES[c as OriginCountry] : DESTINATION_COUNTRIES[c as DestinationCountry]);

/** A thin bar in a country's flag colours. */
export function FlagStripe({ country, className = "h-1.5" }: { country: Code; className?: string }) {
  return <div aria-hidden className={`rounded-full ${className}`} style={{ background: FLAG_GRADIENTS[country] }} />;
}

/** A pill with the country's flag and name, tinted in its main flag colour. */
export function CountryChip({ country, dark = false }: { country: Code; dark?: boolean }) {
  const c = info(country);
  const accent = FLAG_ACCENT[country];
  return (
    <span
      className="chip border transition hover:-translate-y-0.5"
      style={
        dark
          ? { background: "rgb(255 255 255 / 0.1)", borderColor: "rgb(255 255 255 / 0.2)", color: "#fff" }
          : { background: `${accent}14`, borderColor: `${accent}40`, color: accent }
      }
    >
      <span aria-hidden>{c.flag}</span> {c.name}
    </span>
  );
}
