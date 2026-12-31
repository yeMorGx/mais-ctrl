import { useState } from "react";
import { Dumbbell, Flower2, ShoppingBag, GraduationCap, type LucideIcon } from "lucide-react";
import { siNetflix, siSpotify, siIcloud, siYoutube, siNubank, siDuolingo, siWhatsapp, siApplemusic, siDeezer, siPlaystation, siIfood, siChase, siVenmo, siDoordash, siCrunchyroll, siParamountplus, siAppletv, siUber, siNotion, siDropbox, siYoutubemusic, type SimpleIcon } from "simple-icons";

const MAP: Record<string, SimpleIcon> = {
  Netflix: siNetflix,
  Spotify: siSpotify,
  "iCloud+": siIcloud,
  "YouTube +Premium": siYoutube,
  Nubank: siNubank,
  Duolingo: siDuolingo,
  Chase: siChase,
  Venmo: siVenmo,
  DoorDash: siDoordash,
  DashPass: siDoordash,
  WhatsApp: siWhatsapp,
  "Apple Music": siApplemusic,
  Deezer: siDeezer,
  "PlayStation Plus": siPlaystation,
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

/** Ícones oficiais dos apps (App Store, 128px) em public/brands/app. Se o arquivo faltar, cai no logo abaixo. */
const APP: Record<string, string> = {
  Globoplay: "globoplay", "Disney+": "disney-plus", "HBO Max": "hbo-max", Max: "hbo-max", "Google One": "google-one",
  "ChatGPT Plus": "chatgpt", "Amazon Prime": "amazon-prime", "Paramount+": "paramount-plus", Crunchyroll: "crunchyroll",
  Deezer: "deezer", "Duolingo Super": "duolingo", Duolingo: "duolingo", "Clube iFood": "ifood", "Uber One": "uber",
  "PlayStation Plus": "playstation", "Apple TV+": "apple-tv", Netflix: "netflix", Spotify: "spotify",
  "YouTube +Premium": "youtube", "Xbox Game Pass": "xbox", "Apple Music": "apple-music",
};

/** Logos oficiais que não estão no simple-icons (arquivos em public/brands, do pacote thesvg). */
const IMG: Record<string, string> = {
  "Disney+": "/brands/disney-plus.svg",
  "HBO Max": "/brands/hbo-max.svg",
  "Google One": "/brands/google-one.svg",
  "ChatGPT Plus": "/brands/chatgpt.svg",
  "Amazon Prime": "/brands/amazon-prime.svg",
  "Xbox Game Pass": "/brands/xbox.svg",
};

/** Categorias sem marca: ícone em vez da inicial. */
const GENERIC: Record<string, { icon: LucideIcon; color: string }> = {
  // nomes usados na versão em inglês
  Gym: { icon: Dumbbell, color: "#FF8A5B" },
  "Meditation app": { icon: Flower2, color: "#B49CFF" },
  "Delivery membership": { icon: ShoppingBag, color: "#FFB547" },
  "Course you never finished": { icon: GraduationCap, color: "#5BC0FF" },
  Course: { icon: GraduationCap, color: "#5BC0FF" },
  Academia: { icon: Dumbbell, color: "#FF8A5B" },
  "App de meditação": { icon: Flower2, color: "#B49CFF" },
  "Clube de delivery": { icon: ShoppingBag, color: "#FFB547" },
  "Curso que você abandonou": { icon: GraduationCap, color: "#5BC0FF" },
  Curso: { icon: GraduationCap, color: "#5BC0FF" },
};

/** Logo da marca quando existe; senão, a inicial num quadradinho. */
export const BrandBadge = ({ name, size = 40, dark = true }: { name: string; size?: number; dark?: boolean }) => {
  const [appFailed, setAppFailed] = useState(false);
  const app = APP[name];
  if (app && !appFailed) {
    return (
      <img src={`/brands/app/${app}.png`} alt="" draggable={false} onError={() => setAppFailed(true)}
        className="shrink-0 rounded-xl object-cover" style={{ width: size, height: size, boxShadow: "0 0 0 1px rgba(244,241,234,.08)" }} />
    );
  }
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
  const img = IMG[name];
  if (img) {
    return (
      <span className="grid shrink-0 place-items-center overflow-hidden rounded-xl" style={{ ...box, background: dark ? "#fff" : "#0B100E0d" }}>
        <img src={img} alt="" draggable={false} style={{ width: size * 0.74, height: size * 0.6, objectFit: "contain" }} />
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
