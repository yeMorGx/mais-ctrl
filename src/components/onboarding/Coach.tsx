import { useEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Bell } from "lucide-react";
import { LogoMark } from "@/components/Logo";
import { BrandBadge } from "@/components/story/brands";
import { CORAL, INK, MINT, PAPER, brl } from "@/components/story/chapters";
import type { Payment, PickedSub } from "./data";

/** A "voz" do MaisCtrl no onboarding: bolha de conversa que reage a cada resposta. */
export const Coach = ({ id, text, children, source, autoScroll = true }: { id: string; text: ReactNode; children?: ReactNode; source?: string; autoScroll?: boolean }) => {
  const [typing, setTyping] = useState(true);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    setTyping(true);
    const t = setTimeout(() => {
      setTyping(false);
      // no celular a resposta fica embaixo das opções: rola até ela quando a pessoa responde
      if (autoScroll && !id.endsWith("-0") && window.innerWidth < 1024) {
        setTimeout(() => ref.current?.scrollIntoView({ behavior: "smooth", block: "end" }), 350);
      }
    }, 550);
    return () => clearTimeout(t);
  }, [id, autoScroll]);

  return (
    <div ref={ref} className="flex gap-3" style={{ scrollMarginBottom: 110 }} aria-live="polite">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full" style={{ background: MINT }}>
        <LogoMark className="h-5 w-5 invert" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="mb-1.5 text-xs font-medium" style={{ color: "rgba(244,241,234,.5)" }}>MaisCtrl</p>
        <AnimatePresence mode="wait">
          {typing ? (
            <motion.div key="dots" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="inline-flex gap-1 rounded-2xl rounded-tl-md px-4 py-3.5" style={{ background: "rgba(244,241,234,.08)" }}>
              {[0, 1, 2].map((k) => (
                <motion.span key={k} className="h-2 w-2 rounded-full" style={{ background: "rgba(244,241,234,.6)" }}
                  animate={{ y: [0, -4, 0] }} transition={{ repeat: Infinity, duration: 0.7, delay: k * 0.12 }} />
              ))}
            </motion.div>
          ) : (
            <motion.div key={id} initial={{ opacity: 0, y: 8, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              className="rounded-2xl rounded-tl-md p-4 sm:p-5" style={{ background: "rgba(244,241,234,.06)", border: "1px solid rgba(244,241,234,.08)" }}>
              <div className="text-[15px] leading-relaxed" style={{ color: PAPER }}>{text}</div>
              {children && <div className="mt-4">{children}</div>}
              {source && <p className="mt-3 text-[11px]" style={{ color: "rgba(244,241,234,.4)" }}>Fonte: {source}</p>}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

/* ---------- gráficos pequenos ---------- */

/** Barras horizontais "você x média". */
export const VersusBars = ({ you, avg, youLabel = "Você", avgLabel = "Média no Brasil" }: { you: number; avg: number; youLabel?: string; avgLabel?: string }) => {
  const max = Math.max(you, avg) * 1.1 || 1;
  const over = you > avg;
  const rows: [string, number, string][] = [[youLabel, you, over ? CORAL : MINT], [avgLabel, avg, "rgba(244,241,234,.35)"]];
  return (
    <div className="space-y-2.5">
      {rows.map(([label, v, color]) => (
        <div key={label}>
          <div className="mb-1 flex justify-between text-xs"><span style={{ color: "rgba(244,241,234,.7)" }}>{label}</span><span className="tabular-nums">{brl(v)}/mês</span></div>
          <div className="h-3 overflow-hidden rounded-full" style={{ background: "rgba(244,241,234,.06)" }}>
            <motion.div className="h-full rounded-full" style={{ background: color }} initial={{ width: 0 }} animate={{ width: `${(v / max) * 100}%` }} transition={{ type: "spring", stiffness: 90, damping: 18 }} />
          </div>
        </div>
      ))}
    </div>
  );
};

/** 10 pessoas, n destacadas. */
export const People = ({ highlight, total = 10 }: { highlight: number; total?: number }) => (
  <div className="flex flex-wrap gap-1">
    {Array.from({ length: total }, (_, k) => (
      <motion.svg key={k} viewBox="0 0 20 28" className="h-7 w-5" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: k * 0.05 }}>
        <circle cx="10" cy="6" r="5" fill={k < highlight ? CORAL : "rgba(244,241,234,.2)"} />
        <path d="M1 27c0-6 4-11 9-11s9 5 9 11z" fill={k < highlight ? CORAL : "rgba(244,241,234,.2)"} />
      </motion.svg>
    ))}
  </div>
);

const PAY_LABEL: Record<Payment, string> = { credit: "Cartão de crédito", pix: "Pix", debit: "Débito", boleto: "Boleto" };

export const PaySplit = ({ split, mine }: { split: Record<Payment, number>; mine: Payment | null }) => (
  <div className="space-y-2">
    {(Object.keys(split) as Payment[]).map((k, idx) => (
      <div key={k} className="flex items-center gap-3 text-xs">
        <span className="w-28 shrink-0" style={{ color: k === mine ? PAPER : "rgba(244,241,234,.6)", fontWeight: k === mine ? 600 : 400 }}>{PAY_LABEL[k]}</span>
        <div className="h-2.5 flex-1 overflow-hidden rounded-full" style={{ background: "rgba(244,241,234,.06)" }}>
          <motion.div className="h-full rounded-full" style={{ background: k === mine ? MINT : "rgba(244,241,234,.3)" }}
            initial={{ width: 0 }} animate={{ width: `${split[k]}%` }} transition={{ delay: idx * 0.06, type: "spring", stiffness: 90, damping: 18 }} />
        </div>
        <span className="w-9 text-right tabular-nums">{split[k]}%</span>
      </div>
    ))}
  </div>
);

/** Régua do mês com as cobranças; destaca as que caem perto umas das outras. */
export const MonthStrip = ({ subs, close }: { subs: PickedSub[]; close: Set<string> }) => (
  <div>
    <div className="relative h-14">
      <div className="absolute inset-x-0 top-7 h-px" style={{ background: "rgba(244,241,234,.15)" }} />
      {subs.map((s, k) => (
        <motion.div key={s.name} className="absolute top-0 -translate-x-1/2" style={{ left: `${((s.day - 1) / 30) * 100}%` }}
          initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: k * 0.07, type: "spring" }}>
          <div className="rounded-xl p-0.5" style={{ boxShadow: close.has(s.name) ? `0 0 0 2px ${CORAL}` : "none" }}>
            <BrandBadge name={s.name} size={26} />
          </div>
        </motion.div>
      ))}
    </div>
    <div className="mt-1 flex justify-between text-[10px] tabular-nums" style={{ color: "rgba(244,241,234,.4)" }}>
      <span>dia 1</span><span>10</span><span>20</span><span>31</span>
    </div>
  </div>
);

/** Divisão de uma assinatura: antes x depois. */
export const SplitBars = ({ price, people }: { price: number; people: number }) => (
  <div className="grid grid-cols-2 gap-3 text-center">
    <div className="rounded-xl p-3" style={{ background: "rgba(244,241,234,.05)" }}>
      <p className="text-[11px]" style={{ color: "rgba(244,241,234,.55)" }}>Hoje</p>
      <p className="text-lg tabular-nums">{brl(price)}</p>
    </div>
    <motion.div className="rounded-xl p-3" style={{ background: "rgba(31,209,138,.12)" }} initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.2 }}>
      <p className="text-[11px]" style={{ color: MINT }}>Dividindo em {people}</p>
      <p className="text-lg tabular-nums" style={{ color: MINT }}>{brl(price / people)}</p>
    </motion.div>
  </div>
);

/** Linha do tempo dos avisos antes da cobrança. */
export const ReminderLine = ({ days }: { days: number }) => {
  const marks = days === 1 ? [1] : [days, 1];
  return (
    <div className="relative h-14">
      <div className="absolute inset-x-0 top-6 h-px" style={{ background: "rgba(244,241,234,.15)" }} />
      {marks.map((d) => (
        <motion.div key={d} className="absolute top-0 flex -translate-x-1/2 flex-col items-center" style={{ left: `${({ 7: 12, 3: 42, 1: 66 } as Record<number, number>)[d]}%` }} initial={{ y: -8, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>
          <span className="grid h-7 w-7 place-items-center rounded-full" style={{ background: MINT, color: INK }}><Bell className="h-3.5 w-3.5" /></span>
          <span className="mt-1 text-[10px]" style={{ color: "rgba(244,241,234,.6)" }}>{d === 1 ? "véspera" : `${d} dias antes`}</span>
        </motion.div>
      ))}
      <div className="absolute right-0 top-0 flex flex-col items-center">
        <span className="grid h-7 w-7 place-items-center rounded-full text-[11px] font-bold" style={{ background: CORAL, color: INK }}>R$</span>
        <span className="mt-1 text-[10px]" style={{ color: "rgba(244,241,234,.6)" }}>cobrança</span>
      </div>
    </div>
  );
};
