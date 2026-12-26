import { motion, useReducedMotion } from "framer-motion";
import type { CeilingView } from "@/lib/businessCeiling";
import { cn } from "@/lib/utils";
import { AMBER, brl0, cap, fmt, G, GREEN_DARK } from "./parts";

const hatch = "repeating-linear-gradient(135deg,#1c6e4c 0 3px,transparent 3px 8px)";

/** Faturamento somado mês a mês. Cheio é o que já entrou, listrado é a previsão, âmbar é o que passa do teto. */
export const CeilingChart = ({ view, height, now }: { view: CeilingView; height: number; /** Mês atual, "aaaa-mm". */ now: string }) => {
  const still = useReducedMotion();
  const end = view.bars[11].forecast, top = Math.max(view.ceiling, end) * 1.08, px = (v: number) => (v / top) * height;
  return (
    <div role="img" aria-label={`Faturamento somado mês a mês em ${view.year}: ${brl0(view.billed)} até agora, com teto de ${brl0(view.ceiling)}`} className="relative">
      <div className="flex items-end gap-1 sm:gap-1.5" style={{ height }}>
        {view.bars.map((b, i) => {
          const value = Math.max(b.forecast, b.billed), future = b.month > now, over = Math.max(0, value - view.ceiling);
          const shown = future && view.yearEnd === null ? 0 : value;
          return (
            <motion.span key={b.month} className="relative min-w-0 flex-1 overflow-hidden rounded-[6px] sm:rounded-[8px]" initial={still ? false : { height: 0 }} animate={{ height: Math.max(px(shown), 4) }} transition={{ duration: still ? 0 : 0.6, delay: still ? 0 : i * 0.03, ease: [0.22, 1, 0.36, 1] }}
              style={{ background: shown ? hatch : "hsl(var(--c-foreground)/.08)" }}>
              {!future && <span className="absolute inset-x-0 bottom-0" style={{ height: px(b.billed), background: b.month === now ? G : GREEN_DARK }} />}
              {over > 0 && shown > 0 && <span className="absolute inset-x-0 top-0" style={{ height: Math.max(px(over), 3), background: AMBER }} />}
            </motion.span>
          );
        })}
      </div>
      <span className="absolute inset-x-0 border-t-2 border-dashed border-warning" style={{ top: height - px(view.ceiling) }} />
      <div className="mt-2 flex gap-1 sm:gap-1.5">
        {view.bars.map((b) => <span key={b.month} className={cn("min-w-0 flex-1 text-center text-[10.5px] sm:text-[12px]", b.month === now ? "font-medium text-foreground" : "text-muted-foreground")}>{cap(fmt(`${b.month}-01`, "MMM").replace(".", ""))}</span>)}
      </div>
    </div>
  );
};
