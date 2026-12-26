import { useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight, BriefcaseBusiness, Check, Trash2, User, type LucideIcon } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useConfirm } from "@/components/hero/ConfirmDialog";
import { DateInput } from "@/components/hero/DateInput";
import { useNovo } from "@/components/couple/useNovo";
import { serif } from "@/components/story/chapters";
import { addMonths, sumOf, withdrawable, type BizDraw } from "@/lib/business";
import { parseBRL } from "@/lib/money";
import { cn } from "@/lib/utils";
import { SwapCard, SwapDialog } from "./SwapCard";
import { asText, B, brl, brl0, btnP, btnS, cap, card, CashDayNote, fmt, FormError, G, GREEN_DARK, H2, monthName, Muted, Title, useAct, type TabProps } from "./parts";

const Pocket = ({ title, icon: Icon, value, light, children }: { title: string; icon: LucideIcon; value: string; light?: boolean; children: ReactNode }) => (
  <div className={cn("min-w-0 flex-1 rounded-[20px_20px_72px_72px] p-2 sm:rounded-[22px_22px_96px_96px] sm:p-2.5", light ? "bg-[#f5f3ef] text-[#0a0a0a]" : "bg-secondary")}>
    <div className={cn("h-full rounded-[13px_13px_64px_64px] border-2 border-dashed px-4 pb-9 pt-4 text-center [border-top-style:solid] sm:rounded-[14px_14px_86px_86px] sm:px-5 sm:pb-14 sm:pt-6", light ? "border-[#b9b5ac]" : "border-foreground/25")}>
      <span className="inline-flex items-center gap-2 text-[14px] font-semibold"><Icon className="h-[17px] w-[17px]" strokeWidth={1.9} />{title}</span>
      <motion.p key={value} initial={{ scale: 1.06 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 320, damping: 18 }} className="mt-3 text-[2.5rem] leading-none tracking-[-.01em] tabular-nums sm:mt-4 sm:text-[2.9rem]" style={serif}>{value}</motion.p>
      <p className={cn("mx-auto mt-2.5 max-w-[240px] text-[13.5px] leading-normal", light ? "text-[#55524c]" : "text-muted-foreground")}>{children}</p>
    </div>
  </div>
);

export const DrawTab = (t: TabProps) => {
  const { biz, d, today } = t, act = useAct(), confirm = useConfirm(), still = useReducedMotion();
  const [text, setText] = useState(""), [on, setOn] = useState(today), [error, setError] = useState<string | null>(null), [saving, setSaving] = useState(false);
  const [flight, setFlight] = useState<{ id: number; amount: number } | null>(null), [swap, setSwap] = useState(false), [limit, setLimit] = useState(5);
  const input = useRef<HTMLInputElement>(null);
  useNovo({ retirada: () => input.current?.focus(), trocada: () => setSwap(true) });

  const now = today.slice(0, 7), w = withdrawable(d, today), amount = parseBRL(text) ?? 0, left = Math.round((w.free - amount) * 100) / 100;
  const inMonth = (m: string) => sumOf(d.draws.filter((x) => x.drawn_on.slice(0, 7) === m), (x) => x.amount);
  const start = d.profile.start_on.slice(0, 7), months = [5, 4, 3, 2, 1, 0].map((n) => addMonths(now, -n)).filter((m) => m >= start), top = Math.max(...months.map(inMonth), 1);
  const list = [...d.draws].sort((a, b) => b.drawn_on.localeCompare(a.drawn_on)), closed = months.filter((m) => m < now);
  const set = (v: string) => { setText(v); setError(null); };

  const submit = async () => {
    if (saving) return;
    if (!amount) { input.current?.focus(); return setError("Informe quanto vai retirar."); }
    if (!on || on > today || on < d.profile.start_on) return setError(`Escolha um dia entre ${fmt(d.profile.start_on, "dd/MM/yyyy")} e hoje.`);
    setSaving(true);
    const ok = await act(() => biz.addDraw({ amount, drawn_on: on, note: null }), "Retirada registrada");
    setSaving(false);
    if (!ok) return;
    if (!still) setFlight({ id: Date.now(), amount });
    setText(""); setOn(today);
  };
  const remove = async (x: BizDraw) => { if (await confirm({ title: `Excluir a retirada de ${brl(Number(x.amount))}?`, description: "O valor volta para o caixa e sai da renda do Meu espaço.", confirmLabel: "Excluir" })) void act(() => biz.removeDraw(x.id), "Retirada excluída"); };
  const chip = (label: string, value: number) => <button key={label} type="button" aria-pressed={amount === value} onClick={() => set(asText(value))} className={cn(btnS, amount === value && "bg-foreground text-background hover:bg-foreground")}>{label}</button>;

  return (
    <>
      <Title title="Retirada" sub="O dinheiro que sai do negócio e entra na sua vida pessoal." />
      <section className={cn(card, "sm:p-8")}>
        <div className="relative flex flex-col items-stretch gap-3 sm:flex-row sm:gap-4">
          <Pocket light title="Negócio" icon={BriefcaseBusiness} value={brl(w.cash)}>{w.missing ? <>no caixa, e faltam {brl(w.missing)} para as contas</> : <>no caixa, com {brl(w.free)} livres</>}</Pocket>
          <div className="flex shrink-0 items-center justify-center gap-3 self-center sm:w-[92px] sm:flex-col sm:gap-2">
            <span className="grid h-11 w-11 place-items-center rounded-full bg-primary text-primary-foreground sm:order-2 sm:h-14 sm:w-14"><ArrowRight className="h-5 w-5 rotate-90 sm:h-6 sm:w-6 sm:rotate-0" strokeWidth={2.2} /></span>
            <span className="min-h-5 text-[17px] font-semibold tabular-nums text-primary sm:order-1 sm:text-[13px]">{amount > 0 && brl(amount)}</span>
          </div>
          <Pocket title="Meu espaço" icon={User} value={brl(inMonth(now))}>já veio do negócio em {monthName(now)}{d.profile.same_income ? ", sem somar na renda" : " e conta como renda"}</Pocket>
          <AnimatePresence>
            {flight && (
              <motion.span key={flight.id} aria-hidden className="pointer-events-none absolute left-1/2 top-1/2 z-10 -ml-16 -mt-5 grid h-10 w-32 place-items-center rounded-full bg-primary text-[14px] font-semibold tabular-nums text-primary-foreground"
                initial={{ opacity: 0, x: window.innerWidth < 640 ? 0 : -260, y: window.innerWidth < 640 ? -150 : -10, scale: 0.7 }}
                animate={{ opacity: [0, 1, 1, 0], x: window.innerWidth < 640 ? 0 : [-260, 0, 260], y: window.innerWidth < 640 ? [-150, 0, 150] : [-10, -70, -10], scale: [0.7, 1.05, 0.8] }}
                transition={{ duration: 0.95, ease: "easeInOut" }} onAnimationComplete={() => setFlight(null)}>{brl(flight.amount)}</motion.span>
            )}
          </AnimatePresence>
        </div>
        <form noValidate onSubmit={(e) => { e.preventDefault(); void submit(); }} className="mt-7 grid items-end gap-x-8 gap-y-5 lg:grid-cols-2">
          <div className="min-w-0">
            <div className="grid grid-cols-[minmax(0,1fr)_150px] gap-3">
              <div><label htmlFor="draw" className="text-[13.5px] text-muted-foreground">Quanto vai retirar</label><Input ref={input} id="draw" inputMode="decimal" autoComplete="off" placeholder="0,00" value={text} onChange={(e) => set(e.target.value)} className="mt-2 h-[58px] rounded-[18px] px-5 text-[22px] font-semibold tabular-nums md:text-[24px]" /></div>
              <div><span className="text-[13.5px] text-muted-foreground">Dia</span><div className="mt-2 flex h-[58px] items-center"><DateInput aria-label="Dia da retirada" value={on} min={d.profile.start_on} max={today} onChange={(e) => { setOn(e.target.value); setError(null); }} className="w-full" /></div></div>
            </div>
            <div className="mt-2.5 flex flex-wrap gap-1.5">{chip(brl0(500), 500)}{chip(brl0(1000), 1000)}{w.free > 0 && chip("Tudo que está livre", w.free)}</div>
          </div>
          <div>
            <p role="status" className="text-[14.5px] text-muted-foreground">
              {!amount ? (w.missing ? "Hoje não há valor livre para retirar." : <>Há <B>{brl(w.free)}</B> livres no negócio.</>)
                : left >= 0 ? <>Depois desta retirada, sobram <B>{brl(left)}</B> livres no negócio.</>
                : <span className="text-warning">Passa do livre em <b className="font-semibold">{brl(-left)}</b>. Esse dinheiro já tem destino.</span>}
            </p>
            {amount > 0 && <div className="mt-2"><CashDayNote d={d} on={on} /></div>}
            {error && <div className="mt-3"><FormError>{error}</FormError></div>}
            <button type="submit" disabled={saving} className={cn(btnP, "mt-3.5 w-full sm:w-auto")}><Check className="h-4 w-4" /> {saving ? "Registrando..." : "Registrar retirada"}</button>
            <p className="mt-3 text-[12.5px] text-muted-foreground">O +Ctrl só anota. A transferência você faz no seu banco.</p>
          </div>
        </form>
      </section>
      <div className="mt-3 grid grid-cols-1 gap-3 lg:grid-cols-2">
        <SwapCard {...t} detailed onAdd={() => setSwap(true)} />
        <section className={card}>
          <H2>Suas retiradas</H2>
          {!list.length && <Muted className="mt-2">Nenhuma retirada até agora. A primeira aparece aqui.</Muted>}
          {closed.length > 0 && <p className="mt-1 text-[13.5px] text-muted-foreground">Média de <B>{brl(closed.reduce((s, m) => s + inMonth(m), 0) / closed.length)}</B> por mês fechado.</p>}
          {months.length > 1 && list.length > 0 && (
            <div className="mt-5 flex h-[190px] items-end gap-2.5" role="img" aria-label="Retiradas por mês">
              {months.map((m) => (
                <span key={m} className="min-w-0 flex-1 text-center text-[12px] tabular-nums">{brl0(inMonth(m))}
                  <motion.span className="mb-2 mt-1.5 block rounded-xl" style={{ background: m === now ? G : GREEN_DARK }} initial={still ? false : { height: 0 }} animate={{ height: Math.max((inMonth(m) / top) * 130, 4) }} transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }} />
                  <span className="text-muted-foreground">{cap(fmt(`${m}-01`, "MMM").replace(".", ""))}</span>
                </span>
              ))}
            </div>
          )}
          <ul className="mt-3">
            {list.slice(0, limit).map((x) => (
              <li key={x.id} className="flex items-center gap-3 py-1.5 text-[15px]">
                <span className="flex-1 text-muted-foreground">{cap(fmt(x.drawn_on, "EEEE, dd/MM"))}</span><span className="font-semibold tabular-nums">{brl(Number(x.amount))}</span>
                <button type="button" aria-label={`Excluir a retirada de ${fmt(x.drawn_on, "dd/MM")}`} onClick={() => void remove(x)} className="grid h-10 w-10 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"><Trash2 className="h-4 w-4" /></button>
              </li>
            ))}
          </ul>
          {list.length > limit && <button type="button" onClick={() => setLimit(limit + 20)} className={cn(btnS, "mt-2 w-full")}>Mostrar mais</button>}
        </section>
      </div>
      <SwapDialog {...t} open={swap} onClose={() => setSwap(false)} />
    </>
  );
};
