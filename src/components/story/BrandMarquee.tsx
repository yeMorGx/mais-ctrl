import { isEn } from "@/i18n/lang";
import { useEffect, useRef } from "react";
import {
  siNetflix, siSpotify, siYoutube, siIcloud, siApplemusic, siMax, siDeezer, siParamountplus,
  siCrunchyroll, siTwitch, siPlaystation, siDuolingo, siNotion, siGoogledrive, siDropbox,
  siTidal, siAudible, siTinder, siStrava, siUber, siIfood, siDoordash,
  type SimpleIcon,
} from "simple-icons";

const ROW_A: SimpleIcon[] = [siNetflix, siSpotify, siYoutube, siIcloud, siApplemusic, siMax, siDeezer, siParamountplus, siCrunchyroll, siTwitch, isEn ? siDoordash : siIfood];
const ROW_B: SimpleIcon[] = [siPlaystation, siDuolingo, siNotion, siGoogledrive, siDropbox, siTidal, siAudible, siTinder, siStrava, siUber];

const Logo = ({ icon, dark }: { icon: SimpleIcon; dark: boolean }) => (
  <span className="flex shrink-0 items-center gap-3 px-6 md:px-10">
    <svg viewBox="0 0 24 24" className="h-7 w-7 md:h-10 md:w-10" fill={`#${icon.hex}`} aria-hidden>
      <path d={icon.path} />
    </svg>
    <span className="whitespace-nowrap text-xl font-medium tracking-tight md:text-3xl" style={{ color: dark ? "#F4F1EA" : "#0B100E" }}>
      {icon.title}
    </span>
  </span>
);

const Row = ({ icons, dir, dark }: { icons: SimpleIcon[]; dir: 1 | -1; dark: boolean }) => {
  const track = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = track.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let x = 0, skew = 0, raf = 0;
    const loop = () => {
      const v = (window as unknown as { __lenis?: { velocity: number } }).__lenis?.velocity ?? 0;
      x += (0.6 + Math.abs(v) * 0.25) * dir;
      const half = el.scrollWidth / 2;
      if (x <= -half) x += half;
      if (x > 0) x -= half;
      skew += (Math.max(-12, Math.min(12, v * 0.6)) - skew) * 0.1;
      el.style.transform = `translate3d(${x}px,0,0) skewX(${-skew}deg)`;
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [dir]);
  return (
    <div className="overflow-hidden py-3">
      <div ref={track} className="flex w-max will-change-transform">
        {[...icons, ...icons].map((ic, i) => (
          <Logo key={ic.slug + i} icon={ic} dark={dark} />
        ))}
      </div>
    </div>
  );
};

export const BrandMarquee = ({ dark = false }: { dark?: boolean }) => (
  <div className="relative mask-[linear-gradient(90deg,transparent,black_12%,black_88%,transparent)]">
    <Row icons={ROW_A} dir={-1} dark={dark} />
    <Row icons={ROW_B} dir={1} dark={dark} />
  </div>
);
