import { useState, type ReactNode } from "react";
import type { PlaceKind } from "@/lib/coupleLife";
import { cn } from "@/lib/utils";
import { artOf, photoOf } from "./art";

/** A foto pronta de um lugar ou de uma ideia. Com `name`, ela combina com o nome do lugar. */
export const Scene = ({ kind, seed, name, className }: { kind: PlaceKind; seed: string; name?: string | null; className?: string }) =>
  <img src={photoOf(artOf(kind, seed, name))} alt="" aria-hidden draggable={false} loading="lazy" className={cn("object-cover", className)} />;

/** A foto do lugar. Sem foto, ou se ela não abrir, fica a foto pronta. */
export const Picture = ({ kind, seed, name, src, className, empty }: { kind: PlaceKind; seed: string; name?: string | null; src?: string | null; className?: string; /** No lugar da cena, quando não há foto. */ empty?: ReactNode }) => {
  const [broken, setBroken] = useState<string | null>(null);
  if (!src || src === broken) return empty ? <>{empty}</> : <Scene kind={kind} seed={seed} name={name} className={className} />;
  return <img src={src} alt="" aria-hidden draggable={false} loading="lazy" referrerPolicy="no-referrer" onError={() => setBroken(src)} className={cn("object-cover", className)} />;
};
