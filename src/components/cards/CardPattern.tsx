import { useId } from "react";

/** Desenhos de fundo do cartão. "liso" não desenha nada. */
export const CARD_PATTERNS = [
  { key: "arcos", label: "Arcos" }, { key: "ondas", label: "Ondas" }, { key: "faixas", label: "Faixas" },
  { key: "pontos", label: "Pontos" }, { key: "relevo", label: "Relevo" }, { key: "facetas", label: "Facetas" },
  { key: "luz", label: "Luz" }, { key: "circulos", label: "Círculos" }, { key: "liso", label: "Liso" },
] as const;

const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const wave = (y: number, a: number) => `M-20 ${y} C 50 ${y - a}, 110 ${y + a}, 170 ${y} S 290 ${y - a}, 350 ${y}`;

/** O cartão mede 317 x 200 aqui dentro. A cor vem do tema: claro sobre escuro ou escuro sobre claro. */
export const CardPattern = ({ pattern, ink, glow }: { pattern: string; ink: "light" | "dark"; glow: string }) => {
  const id = useId();
  const color = ink === "light" ? "#fff" : "#000";
  const soft = ink === "light" ? 1 : 0.8;

  const draw = () => {
    switch (pattern) {
      case "ondas":
        return <g fill="none" stroke={color} strokeOpacity={0.09 * soft} strokeWidth="7">{range(8).map((i) => <path key={i} d={wave(70 + i * 20, 26)} />)}</g>;
      case "faixas":
        return <g fill={color} fillOpacity={0.055 * soft}>{range(5).map((i) => <path key={i} d={`M${130 + i * 46} 200 L${250 + i * 46} 0 h22 L${152 + i * 46} 200 z`} />)}</g>;
      case "pontos":
        return (
          <g fill={color}>
            {range(9).flatMap((y) => range(16).map((x) => (
              <circle key={`${x}-${y}`} cx={12 + x * 20} cy={14 + y * 22} r={0.6 + (x + y) * 0.15} fillOpacity={(0.04 + (x + y) * 0.007) * soft} />
            )))}
          </g>
        );
      case "relevo":
        return (
          <g fill="none" stroke={color} strokeOpacity={0.13 * soft} strokeWidth="1.2">
            {range(9).map((i) => {
              const k = 1 + i * 0.32;
              return <path key={i} transform={`translate(232 92) scale(${k}) rotate(${i * 4})`} vectorEffect="non-scaling-stroke"
                d="M-26 -8 C-24 -26 -4 -24 8 -20 C24 -15 32 -4 26 10 C21 22 4 20 -8 21 C-22 22 -28 8 -26 -8 Z" />;
            })}
          </g>
        );
      case "facetas":
        return (
          <g fill={color}>
            {["M120 0 L230 90 L317 0 Z", "M230 90 L317 0 V130 Z", "M230 90 L317 130 V200 H190 Z", "M120 0 L230 90 L190 200 L90 200 Z", "M120 0 L90 200 L0 120 L0 0 Z"].map((d, i) => (
              <path key={d} d={d} fillOpacity={[0.09, 0.03, 0.07, 0.05, 0.015][i] * soft} />
            ))}
          </g>
        );
      case "luz":
        return (
          <>
            <defs>
              <radialGradient id={`${id}-a`}><stop offset="0" stopColor={glow} stopOpacity=".6" /><stop offset="1" stopColor={glow} stopOpacity="0" /></radialGradient>
              <radialGradient id={`${id}-b`}><stop offset="0" stopColor="#fff" stopOpacity=".2" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></radialGradient>
            </defs>
            <ellipse cx="270" cy="40" rx="150" ry="120" fill={`url(#${id}-a)`} />
            <ellipse cx="150" cy="210" rx="170" ry="90" fill={`url(#${id}-b)`} />
          </>
        );
      case "circulos":
        return (
          <g fill={color} fillOpacity={0.065 * soft}>
            <circle cx="262" cy="52" r="92" /><circle cx="196" cy="150" r="82" /><circle cx="306" cy="172" r="62" />
          </g>
        );
      case "liso":
        return null;
      default:
        return (
          <g fill="none" stroke={color} strokeOpacity={0.07 * soft} strokeWidth="9">
            {[70, 100, 130, 160, 190, 220, 250].map((r) => <circle key={r} cx="300" cy="215" r={r} />)}
          </g>
        );
    }
  };
  return <svg viewBox="0 0 317 200" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full" aria-hidden>{draw()}</svg>;
};
