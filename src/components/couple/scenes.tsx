import { useId, useState, type ReactNode } from "react";
import type { PlaceKind } from "@/lib/coupleLife";
import { cn } from "@/lib/utils";
import { artOf, drawArt } from "./art";

/** A cena desenhada de um lugar ou de uma ideia. Com `name`, ela combina com o nome do lugar. */
export const Scene = ({ kind, seed, name, className }: { kind: PlaceKind; seed: string; name?: string | null; className?: string }) => {
  const sky = useId();
  const { tone, art } = drawArt(artOf(kind, seed, name), seed);
  return (
    <svg viewBox="0 0 360 300" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden>
      <defs><linearGradient id={sky} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={tone.top} /><stop offset=".8" stopColor={tone.low} /></linearGradient></defs>
      <rect width="360" height="300" fill={`url(#${sky})`} />{art}
    </svg>
  );
};

/** A foto do lugar. Sem foto, ou se ela não abrir, fica a cena desenhada. */
export const Picture = ({ kind, seed, name, src, className, empty }: { kind: PlaceKind; seed: string; name?: string | null; src?: string | null; className?: string; /** No lugar da cena, quando não há foto. */ empty?: ReactNode }) => {
  const [broken, setBroken] = useState<string | null>(null);
  if (!src || src === broken) return empty ? <>{empty}</> : <Scene kind={kind} seed={seed} name={name} className={className} />;
  return <img src={src} alt="" aria-hidden draggable={false} loading="lazy" referrerPolicy="no-referrer" onError={() => setBroken(src)} className={cn("object-cover", className)} />;
};
