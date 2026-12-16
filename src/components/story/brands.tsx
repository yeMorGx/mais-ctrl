import { siNetflix, siSpotify, siIcloud, siYoutube, siNubank, siDuolingo, siWhatsapp, type SimpleIcon } from "simple-icons";

const MAP: Record<string, SimpleIcon> = {
  Netflix: siNetflix,
  Spotify: siSpotify,
  "iCloud+": siIcloud,
  "YouTube Premium": siYoutube,
  Nubank: siNubank,
  Duolingo: siDuolingo,
  WhatsApp: siWhatsapp,
};

/** Logo da marca quando existe; senão, a inicial num quadradinho. */
export const BrandBadge = ({ name, size = 40, dark = true }: { name: string; size?: number; dark?: boolean }) => {
  const icon = MAP[name];
  const box = { width: size, height: size };
  if (icon) {
    return (
      <span className="grid shrink-0 place-items-center rounded-xl" style={{ ...box, background: dark ? "#fff" : "#0B100E0d" }}>
        <svg viewBox="0 0 24 24" style={{ width: size * 0.56, height: size * 0.56 }} fill={`#${icon.hex}`} aria-hidden>
          <path d={icon.path} />
        </svg>
      </span>
    );
  }
  return (
    <span className="grid shrink-0 place-items-center rounded-xl text-sm font-semibold" style={{ ...box, background: dark ? "rgba(244,241,234,.1)" : "rgba(11,16,14,.06)" }}>
      {name[0]}
    </span>
  );
};
