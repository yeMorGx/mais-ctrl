import { useState, type ReactNode } from "react";
import type { PlaceKind } from "@/lib/coupleLife";
import { cn } from "@/lib/utils";

/** Três cenas de cartão-postal, desenhadas: mesa posta, parque e serra. Cada lugar cai numa hora do dia. */
const SKIES = [
  { top: "#FF8E78", low: "#FBD9A5", sun: "#FFF3E6", far: "#C65A48", near: "#8E2A2A", front: "#4A1414" },
  { top: "#FFB59A", low: "#FFE3D3", sun: "#FFF6EF", far: "#E9826B", near: "#A8402F", front: "#5C1C16" },
  { top: "#6B221C", low: "#D9705C", sun: "#FFD9CC", far: "#8E2A2A", near: "#4A1613", front: "#260A08" },
] as const;

export const Scene = ({ kind, seed, className }: { kind: PlaceKind; seed: string; className?: string }) => {
  const h = [...seed].reduce((a, c) => a + c.charCodeAt(0), 0);
  const s = SKIES[h % SKIES.length], x = 90 + (h % 5) * 45;
  return (
    <svg viewBox="0 0 360 300" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden>
      <rect width="360" height="300" fill={s.top} />
      {kind === "eat" ? (
        <>
          <circle cx="180" cy="150" r="190" fill={s.low} opacity=".5" />
          <path d="M0 214h360v86H0z" fill={s.near} /><path d="M0 214h360v14H0z" fill={s.front} opacity=".45" />
          <ellipse cx="180" cy="226" rx="104" ry="22" fill={s.front} opacity=".5" />
          <ellipse cx="180" cy="216" rx="98" ry="20" fill={s.sun} /><ellipse cx="180" cy="214" rx="66" ry="12" fill={s.low} />
          <path d="M126 210c4-46 26-66 54-66s50 20 54 66z" fill={s.far} /><circle cx="180" cy="138" r="8" fill={s.front} />
          <path d="M142 200c3-24 13-37 27-42" stroke={s.sun} strokeWidth="5" strokeLinecap="round" fill="none" opacity=".6" />
          <g fill="none" stroke={s.sun} strokeWidth="5" strokeLinecap="round" opacity=".85"><path d="M158 118c-9-12 9-20 0-34" /><path d="M202 118c-9-12 9-20 0-34" /><path d="M180 108c-9-12 9-20 0-34" /></g>
          <g fill={s.front}><path d="M296 124h34l-4 34a13 13 0 0 1-26 0zM310 168h6v40h-6z" /><rect x="298" y="206" width="30" height="6" rx="3" /><path d="M30 124h34l-4 34a13 13 0 0 1-26 0zM44 168h6v40h-6z" /><rect x="32" y="206" width="30" height="6" rx="3" /></g>
          <g fill={s.low}><path d="M299 138h28l-2 19a11 11 0 0 1-23 0zM33 138h28l-2 19a11 11 0 0 1-23 0z" /></g>
        </>
      ) : kind === "visit" ? (
        <>
          <path d="M0 90h360v210H0z" fill={s.low} opacity=".6" /><circle cx={x} cy="96" r="38" fill={s.sun} />
          <path d="M0 214c70-38 150-34 220-10s110 6 140-8v104H0z" fill={s.far} />
          <g fill={s.near}><circle cx="70" cy="150" r="44" /><circle cx="40" cy="178" r="32" /><circle cx="102" cy="180" r="32" /><path d="M65 180h11v70H65z" /><circle cx="306" cy="172" r="34" /><path d="M301 190h10v58h-10z" /></g>
          <path d="M0 250c90-24 240-24 360 0v50H0z" fill={s.front} />
          <g stroke={s.sun} strokeWidth="6" strokeLinecap="round"><path d="M158 228h72M158 216h72M166 228v22M222 228v22" /></g>
          <path d="M206 206c-9-6-13-10-13-15 0-7 9-8 13-2 4-6 13-5 13 2 0 5-4 9-13 15z" fill="#FF8E78" stroke={s.sun} strokeWidth="2" />
        </>
      ) : (
        <>
          <path d="M0 110h360v190H0z" fill={s.low} opacity=".55" /><circle cx={x} cy="112" r="44" fill={s.sun} />
          <path d="m0 210 70-74 52 48 70-96 74 92 40-38 54 60v98H0z" fill={s.far} /><path d="m192 88 24 30-14 8-10-9-12 8-9-9z" fill={s.sun} />
          <path d="M0 236c80-34 170 8 230-12s100-12 130-2v78H0z" fill={s.near} />
          <path d="M150 300c30-26 74-24 62-44-8-13-42-12-34-24" fill="none" stroke={s.sun} strokeWidth="7" strokeLinecap="round" strokeDasharray="1 15" />
          <path d="M0 278c110-16 250-14 360 2v20H0z" fill={s.front} />
          <g transform="translate(262 40) rotate(-16)" fill={s.sun}><path d="M0 12 58 0 44 14 60 20 40 20 24 34 28 19z" /></g>
        </>
      )}
    </svg>
  );
};

/** A foto do lugar. Sem foto, ou se ela não abrir, fica a cena desenhada. */
export const Picture = ({ kind, seed, src, className, empty }: { kind: PlaceKind; seed: string; src?: string | null; className?: string; /** No lugar da cena, quando não há foto. */ empty?: ReactNode }) => {
  const [broken, setBroken] = useState<string | null>(null);
  if (!src || src === broken) return empty ? <>{empty}</> : <Scene kind={kind} seed={seed} className={className} />;
  return <img src={src} alt="" aria-hidden draggable={false} loading="lazy" referrerPolicy="no-referrer" onError={() => setBroken(src)} className={cn("object-cover", className)} />;
};
