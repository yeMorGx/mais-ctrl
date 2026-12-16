import { Dumbbell, Flower2, ShoppingBag, GraduationCap, Package, Sparkles, Tv, Bot, type LucideIcon } from "lucide-react";
import { siNetflix, siSpotify, siIcloud, siYoutube, siNubank, siDuolingo, siWhatsapp, siApplemusic, siDeezer, siMax, siPlaystation, siGoogledrive, siIfood, siCrunchyroll, siParamountplus, siAppletv, siUber, siNotion, siDropbox, siYoutubemusic, type SimpleIcon } from "simple-icons";

const MAP: Record<string, SimpleIcon> = {
  Netflix: siNetflix,
  Spotify: siSpotify,
  "iCloud+": siIcloud,
  "YouTube Premium": siYoutube,
  Nubank: siNubank,
  Duolingo: siDuolingo,
  WhatsApp: siWhatsapp,
  "Apple Music": siApplemusic,
  Deezer: siDeezer,
  Max: siMax,
  "PlayStation Plus": siPlaystation,
  "Google One": siGoogledrive,
  "Clube iFood": siIfood,
  Crunchyroll: siCrunchyroll,
  "Paramount+": siParamountplus,
  "Apple TV+": siAppletv,
  "Uber One": siUber,
  Notion: siNotion,
  Dropbox: siDropbox,
  "YouTube Music": siYoutubemusic,
  "Duolingo Super": siDuolingo,
};

/** Categorias sem marca: ícone em vez da inicial. */
const GENERIC: Record<string, { icon: LucideIcon; color: string }> = {
  Academia: { icon: Dumbbell, color: "#FF8A5B" },
  "App de meditação": { icon: Flower2, color: "#B49CFF" },
  "Clube de delivery": { icon: ShoppingBag, color: "#FFB547" },
  "Curso que você abandonou": { icon: GraduationCap, color: "#5BC0FF" },
  Curso: { icon: GraduationCap, color: "#5BC0FF" },
  "Amazon Prime": { icon: Package, color: "#1A98FF" },
  "Disney+": { icon: Sparkles, color: "#113CCF" },
  Globoplay: { icon: Tv, color: "#FB0234" },
  "ChatGPT Plus": { icon: Bot, color: "#10A37F" },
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
  const g = GENERIC[name];
  if (g) {
    const Icon = g.icon;
    return (
      <span className="grid shrink-0 place-items-center rounded-xl" style={{ ...box, background: dark ? "#fff" : "#0B100E0d" }}>
        <Icon style={{ width: size * 0.56, height: size * 0.56, color: g.color }} strokeWidth={2.2} aria-hidden />
      </span>
    );
  }
  return (
    <span className="grid shrink-0 place-items-center rounded-xl text-sm font-semibold" style={{ ...box, background: dark ? "rgba(244,241,234,.1)" : "rgba(11,16,14,.06)" }}>
      {name[0]}
    </span>
  );
};
