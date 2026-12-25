import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { animate, motion, useReducedMotion } from "framer-motion";
import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import type { ChargeKind } from "@/lib/monthTotal";
import { HALF, PIECES, piecePath } from "@/lib/spaceMorph";

/** Cores do recap: chapadas, só as da marca. O coral aparece apenas na tela do Couple. */
export const INK = "#0A0A0A";
export const BONE = "#F5F3EF";
export const GREEN = "#1FD18A";
export const DEEP = "#0B3B2A";
export const MINT = "#B8E6D0";
export const CORAL = "#FF8E78";

export const EASE = [0.22, 1, 0.36, 1] as const;
export const display = { fontFamily: "Outfit, Figtree, system-ui, sans-serif", letterSpacing: "-0.045em", lineHeight: 0.88 } as const;

/** Dinheiro sem centavos: aqui o que importa é o tamanho. */
export const money = (n: number) => `${n < 0 ? "-" : ""}R$\u00a0${Math.abs(Math.round(n)).toLocaleString("pt-BR")}`;
export const moneyCents = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
export const monthName = (iso: string) => format(parseISO(iso), "MMMM", { locale: ptBR });
export const Cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export const KIND_NAME: Record<ChargeKind, string> = {
  card: "Faturas", fixed: "Gastos fixos", subscription: "Assinaturas", installment: "Parcelas", purchase: "Compras online", financing: "Financiamentos", loan: "Empréstimos", debt: "Dívidas",
};

/** Maior tamanho em que o texto cabe em uma linha, sem passar da altura dada. */
export const fit = (text: string, vh = 24, width = 88) => `min(${(width / Math.max(3, text.length * 0.56)).toFixed(2)}cqw, ${vh}cqh)`;

/** Número que conta até o valor. O tamanho já nasce certo, então nada pula na tela. */
export const Count = ({ to, format: fmt = (n) => Math.round(n).toLocaleString("pt-BR"), delay = 0.35, duration = 1.5 }: { to: number; format?: (n: number) => string; delay?: number; duration?: number }) => {
  const still = useReducedMotion();
  const [n, setN] = useState(still ? to : 0);
  useEffect(() => {
    if (still) return setN(to);
    const run = animate(0, to, { duration, delay, ease: [0.16, 1, 0.3, 1], onUpdate: setN });
    return () => run.stop();
  }, [to, still, delay, duration]);
  return <span className="tabular-nums">{fmt(n)}</span>;
};

/** Linha que sobe de dentro de uma máscara. */
export const Rise = ({ children, delay = 0, className, style }: { children: ReactNode; delay?: number; className?: string; style?: CSSProperties }) => (
  <span className={`block overflow-hidden pb-[0.08em] pt-[0.06em] ${className ?? ""}`} style={style}>
    <motion.span className="block" initial={{ y: "110%" }} animate={{ y: 0 }} transition={{ delay, duration: 0.8, ease: EASE }}>{children}</motion.span>
  </span>
);

export const Fade = ({ children, delay = 0, className, style }: { children: ReactNode; delay?: number; className?: string; style?: CSSProperties }) => (
  <motion.div className={className} style={style} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay, duration: 0.6, ease: EASE }}>{children}</motion.div>
);

/** A logo (p = 0) ou o coração (p = 1), pedaço por pedaço. */
export const Mark = ({ p = 0, color, className, style }: { p?: 0 | 1; color: string; className?: string; style?: CSSProperties }) => (
  <svg viewBox={`${-HALF} ${-HALF} ${HALF * 2} ${HALF * 2}`} className={`overflow-visible ${className ?? ""}`} style={style} aria-hidden>
    {PIECES.map((k) => <path key={k.join()} d={piecePath(k, p)} fill={color} stroke={p ? color : "none"} strokeWidth={p ? 0.8 : 0} />)}
  </svg>
);

/** Largura e altura de um elemento, em pixels. */
export const useSize = <T extends HTMLElement>() => {
  const ref = useRef<T>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const read = () => setSize({ w: el.clientWidth, h: el.clientHeight });
    read();
    const obs = new ResizeObserver(read);
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  return [ref, size] as const;
};

export type Box = { x: number; y: number; w: number; h: number };
/** Divide um retângulo em blocos proporcionais aos valores, sempre cortando o lado maior. */
export const split = (values: number[], box: Box): Box[] => {
  if (values.length <= 1) return values.map(() => box);
  const total = values.reduce((a, b) => a + b, 0) || 1;
  let cut = 1, acc = values[0];
  while (cut < values.length - 1 && acc + values[cut] / 2 < total / 2) acc += values[cut++];
  const part = acc / total;
  const [a, b]: [Box, Box] = box.w >= box.h
    ? [{ ...box, w: box.w * part }, { ...box, x: box.x + box.w * part, w: box.w * (1 - part) }]
    : [{ ...box, h: box.h * part }, { ...box, y: box.y + box.h * part, h: box.h * (1 - part) }];
  return [...split(values.slice(0, cut), a), ...split(values.slice(cut), b)];
};
