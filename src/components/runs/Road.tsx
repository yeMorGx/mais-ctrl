import { useLayoutEffect, useRef, useState } from "react";
import { animate, useReducedMotion } from "framer-motion";

const ROAD = "M-20 196C70 196 92 178 100 136S146 52 202 70S246 164 302 150S348 58 410 58";

/**
 * O dia como uma estrada. O trecho amarelo é o que pagou o combustível; o verde, o que sobrou.
 * `paid`: parte da estrada que foi para o combustível (0 a 1).
 */
export const Road = ({ paid, label }: { paid: number; label: string }) => {
  const line = useRef<SVGPathElement>(null);
  const still = useReducedMotion();
  const [at, setAt] = useState({ part: 0, x: -20, y: 196, length: 1 });

  useLayoutEffect(() => {
    const el = line.current;
    if (!el) return;
    const length = el.getTotalLength();
    // A linha começa e termina fora do desenho: a conta vale só para o trecho visível.
    const [from, to] = [20, length - 20];
    const go = (part: number) => { const p = el.getPointAtLength(from + (to - from) * part); setAt({ part: from + (to - from) * part, x: p.x, y: p.y, length }); };
    if (still) { go(paid); return; }
    const run = animate(0, paid, { duration: 0.9, ease: [0.22, 1, 0.36, 1], onUpdate: go });
    return () => run.stop();
  }, [paid, still]);

  const all = paid >= 1;
  return (
    <svg viewBox="0 0 390 224" role="img" aria-label={label} className="block w-full">
      <path d={ROAD} fill="none" stroke="hsl(var(--c-foreground) / .07)" strokeWidth="46" />
      <path d={ROAD} fill="none" stroke="hsl(var(--c-primary))" strokeWidth="7" strokeDasharray="16 11" />
      {/* Cobre o tracejado no trecho que foi para o combustível. */}
      <path d={ROAD} fill="none" stroke="hsl(var(--c-card))" strokeWidth="9" strokeDasharray={`${at.part} ${at.length}`} />
      <path d={ROAD} fill="none" stroke="hsl(var(--c-foreground) / .07)" strokeWidth="9" strokeDasharray={`${at.part} ${at.length}`} />
      <path ref={line} d={ROAD} fill="none" stroke="hsl(var(--c-warning))" strokeWidth="7" strokeDasharray={`${at.part} ${at.length}`} opacity={paid > 0 ? 1 : 0} />
      {paid > 0 && !all && <circle cx={at.x} cy={at.y} r="12" fill="hsl(var(--c-card))" stroke="hsl(var(--c-warning))" strokeWidth="5" />}
    </svg>
  );
};
