import { isEn } from "@/i18n/lang";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { eachDayOfInterval, endOfMonth, endOfWeek, format, isSameDay, isSameMonth, isToday, startOfMonth, startOfWeek } from "date-fns";
import { ptBR } from "date-fns/locale";
import { CalendarClock, CalendarCheck, CreditCard, HandCoins, Landmark, Receipt, ShoppingBag, type LucideIcon } from "lucide-react";
import { SubscriptionLogo } from "@/components/dashboard/SubscriptionLogo";
import type { ChargeKind, MonthCharge } from "@/lib/monthTotal";
import { cn } from "@/lib/utils";

const brl = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const ICON: Record<Exclude<ChargeKind, "subscription">, LucideIcon> = {
  fixed: CalendarCheck, card: Receipt, installment: CreditCard, purchase: ShoppingBag, financing: Landmark, loan: Landmark, debt: HandCoins,
};
const LABEL: Record<ChargeKind, string> = {
  fixed: "Gasto fixo", subscription: "Assinatura", card: "Fatura", installment: "Parcela", purchase: "Compra online", financing: "Financiamento", loan: "Empréstimo", debt: "Dívida",
};
const PANEL = 264;
const SHOWN = 4;

/** Mês em quadradinhos. Passar o mouse, tocar ou focar um dia com gasto abre o que saiu nele. */
export const MonthDots = ({ bills, today, onOpen }: { bills: MonthCharge[]; today: Date; onOpen: () => void }) => {
  const reduce = useReducedMotion();
  const box = useRef<HTMLDivElement>(null);
  const cells = useRef(new Map<number, HTMLButtonElement>());
  const [active, setActive] = useState<number | null>(null);
  const [place, setPlace] = useState<{ x: number; arrow: number; top?: number; bottom?: number } | null>(null);

  const days = eachDayOfInterval({ start: startOfWeek(startOfMonth(today)), end: endOfWeek(endOfMonth(today)) });
  const byDay = (d: Date) => bills.filter((b) => isSameDay(b.dueDate, d));
  const busiest = Math.max(1, ...days.map((d) => byDay(d).reduce((s, b) => s + b.value, 0)));
  const day = active == null ? null : new Date(active);
  const list = day ? byDay(day).sort((a, b) => b.value - a.value) : [];

  // Metade de cima do mês abre para baixo; a de baixo, para cima. Nunca passa das bordas do calendário.
  useLayoutEffect(() => {
    const cell = active == null ? null : cells.current.get(active);
    if (!cell || !box.current) { setPlace(null); return; }
    const [b, c] = [box.current.getBoundingClientRect(), cell.getBoundingClientRect()];
    const width = Math.min(PANEL, b.width);
    const middle = c.left - b.left + c.width / 2;
    const x = Math.min(Math.max(middle - width / 2, 0), b.width - width);
    const above = c.top - b.top > b.height / 2;
    setPlace({ x, arrow: middle - x, ...(above ? { bottom: b.bottom - c.top + 10 } : { top: c.bottom - b.top + 10 }) });
  }, [active]);

  // No toque não existe "tirar o mouse": tocar fora do calendário fecha.
  useEffect(() => {
    if (active == null) return;
    const close = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setActive(null); };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [active]);

  return (
    <div className="rounded-[20px] bg-card p-6">
      <div className="flex items-center justify-between">
        <h2 className="text-[17px] font-semibold">Gastos por dia</h2>
        <button type="button" onClick={onOpen} className="grid h-8 w-8 place-items-center rounded-lg text-muted-foreground hover:bg-secondary hover:text-foreground" aria-label="Abrir calendário">
          <CalendarClock className="h-4 w-4" />
        </button>
      </div>

      <div ref={box} className="relative mt-5" onPointerLeave={(e) => { if (e.pointerType === "mouse") setActive(null); }}
        onKeyDown={(e) => { if (e.key === "Escape") setActive(null); }}>
        <div className="grid grid-cols-7 gap-1.5 text-center">
          {(isEn ? ["S", "M", "T", "W", "T", "F", "S"] : ["D", "S", "T", "Q", "Q", "S", "S"]).map((d, i) => (
            <span key={i} className="pb-1 text-[11px] font-medium text-muted-foreground/70">{d}</span>
          ))}
          {days.map((d) => {
            const inMonth = isSameMonth(d, today);
            const items = inMonth ? byDay(d) : [];
            const sum = items.reduce((s, b) => s + b.value, 0);
            const base = "relative grid aspect-square place-items-center rounded-lg text-[13px] tabular-nums";
            if (items.length === 0) {
              return (
                <div key={d.toISOString()} onPointerEnter={() => setActive(null)}
                  className={cn(base, !inMonth && "opacity-0", d < today && "text-muted-foreground/40", isToday(d) && "ring-1 ring-foreground/40")}>
                  {format(d, "d")}
                </div>
              );
            }
            const key = d.getTime();
            const on = active === key;
            return (
              <motion.button key={d.toISOString()} type="button" ref={(el) => { if (el) cells.current.set(key, el); else cells.current.delete(key); }}
                aria-label={`${format(d, "d 'de' MMMM", { locale: ptBR })}: ${items.map((b) => `${b.name}, ${brl(b.value)}`).join("; ")}. Total de ${brl(sum)}`}
                aria-expanded={on}
                onPointerEnter={(e) => { if (e.pointerType === "mouse") setActive(key); }}
                onPointerUp={(e) => { if (e.pointerType !== "mouse") setActive(on ? null : key); }}
                onFocus={(e) => { if (e.currentTarget.matches(":focus-visible")) setActive(key); }}
                onBlur={() => setActive((a) => (a === key ? null : a))}
                animate={{ scale: on && !reduce ? 1.1 : 1 }} transition={{ type: "spring", stiffness: 480, damping: 26 }}
                className={cn(base, "cursor-default font-semibold text-foreground outline-none transition-shadow", isToday(d) && "ring-1 ring-foreground/40", on && "z-10 ring-2 ring-primary")}
                style={{ background: `hsl(var(--c-primary) / ${0.12 + 0.5 * (sum / busiest)})` }}>
                {format(d, "d")}
              </motion.button>
            );
          })}
        </div>

        <AnimatePresence>
          {day && place && list.length > 0 && (
            <motion.div key={place.top != null ? "baixo" : "cima"} role="presentation"
              className="pointer-events-none absolute left-0 z-30 rounded-2xl bg-popover p-4 text-popover-foreground shadow-[0_18px_40px_-12px_rgb(0_0_0/.85)] ring-1 ring-foreground/10"
              style={{ top: place.top, bottom: place.bottom, width: `min(${PANEL}px, 100%)` }}
              initial={{ opacity: 0, scale: reduce ? 1 : 0.95, x: place.x }} animate={{ opacity: 1, scale: 1, x: place.x }} exit={{ opacity: 0, scale: reduce ? 1 : 0.97 }}
              transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 34, opacity: { duration: 0.12 } }}>
              <motion.span aria-hidden initial={false} animate={{ left: place.arrow - 6 }} transition={{ type: "spring", stiffness: 420, damping: 34 }}
                className={cn("absolute h-3 w-3 rotate-45 bg-popover", place.top != null ? "-top-1.5" : "-bottom-1.5")} />
              <div className="flex items-baseline justify-between gap-3">
                <p className="text-[13px] text-muted-foreground">{isToday(day) ? "Hoje" : <span className="inline-block first-letter:uppercase">{format(day, "EEEE, d", { locale: ptBR })}</span>}</p>
                <p className="text-[16px] font-semibold tabular-nums">{brl(list.reduce((s, b) => s + b.value, 0))}</p>
              </div>
              <ul className="mt-3 space-y-2.5">
                {list.slice(0, SHOWN).map((b) => {
                  const Icon = b.kind === "subscription" ? null : ICON[b.kind];
                  return (
                    <li key={b.id} className="flex items-center gap-2.5">
                      {Icon ? <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-secondary text-muted-foreground"><Icon className="h-4 w-4" /></span>
                        : <SubscriptionLogo name={b.name} website={b.website} size={32} className="!rounded-lg" />}
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[13.5px] font-medium leading-tight">{b.name}</span>
                        <span className="block text-[12px] leading-tight text-muted-foreground">{LABEL[b.kind]}{b.paid && b.kind !== "purchase" ? (b.kind === "fixed" ? " · pago" : " · paga") : ""}</span>
                      </span>
                      <span className="text-[13.5px] font-semibold tabular-nums">{brl(b.value)}</span>
                    </li>
                  );
                })}
              </ul>
              {list.length > SHOWN && <p className="mt-2.5 text-[12px] text-muted-foreground">e mais {list.length - SHOWN}</p>}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <p className="mt-4 text-[13px] text-muted-foreground">Quanto mais forte o verde, mais sai naquele dia.</p>
    </div>
  );
};
