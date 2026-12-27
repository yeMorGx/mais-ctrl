import { useRef, useState } from "react";
import { Check, ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { Segment } from "@/components/cards/CardFields";
import { useNovo } from "@/components/couple/useNovo";
import { addMonths, billsUntil, cashOf, dayIn, openBills, sumOf, type BizEntry, type BizFixed, type OpenBill } from "@/lib/business";
import { ceilingView } from "@/lib/businessCeiling";
import { cn } from "@/lib/utils";
import { tv } from "@/i18n/values";
import { EntryDialog } from "./EntryDialog";
import { FixedDialog, PayFixedDialog } from "./FixedDialog";
import { B, Big, brl, btnS, card, COLS, daysBetween, dayTitle, fmt, Group, H2, monthName, Muted, Row, Title, useAct, type TabProps } from "./parts";

type Form = { type: "entry"; entry: BizEntry | null } | { type: "fixed"; fixed: BizFixed | null };

export const PayTab = (t: TabProps) => {
  const { biz, d, today } = t, act = useAct();
  const now = today.slice(0, 7), first = d.profile.start_on.slice(0, 7);
  const [form, setForm] = useState<Form>({ type: "entry", entry: null }), [open, setOpen] = useState(false);
  const [paying, setPaying] = useState<OpenBill | null>(null), [month, setMonth] = useState(now);
  const busy = useRef(new Set<string>());
  const show = (f: Form) => { setForm(f); setOpen(true); };
  useNovo({ pagar: () => show({ type: "entry", entry: null }) });

  const until = billsUntil(today), bills = openBills(d, today, until), total = sumOf(bills, (b) => b.amount), cash = cashOf(d, today);
  const later = d.entries.filter((e) => e.kind === "out" && !e.paid_on && e.due_on > until).sort((a, b) => a.due_on.localeCompare(b.due_on));
  const fixed = d.fixed.filter((f) => !f.end_month || f.end_month >= now), monthly = sumOf(fixed, (f) => f.amount), average = ceilingView(d, today).average;
  const paid = d.entries.filter((e) => e.kind === "out" && e.paid_on?.slice(0, 7) === month).sort((a, b) => b.paid_on!.localeCompare(a.paid_on!));
  const days = [...new Set(bills.filter((b) => !b.late).map((b) => b.due_on))];

  const pay = async (b: OpenBill) => {
    if (busy.current.has(b.key)) return;
    busy.current.add(b.key);
    let id: string | null = null;
    if (b.entry) await act(() => biz.editEntry(b.entry!.id, { paid_on: today }), `${b.title}: paga`, () => biz.editEntry(b.entry!.id, { paid_on: null }));
    else await act(async () => { id = await biz.payBill(b, today, b.amount); }, `${b.title}: paga`, async () => { if (id) await biz.removeEntry({ id, receipt_path: null }); });
    busy.current.delete(b.key);
  };
  /** Explica quando o vencimento andou por causa de fim de semana ou feriado. */
  const subOf = (b: OpenBill) => {
    if (b.late) return `Venceu em ${fmt(b.due_on, "dd/MM")}, ${daysBetween(b.due_on, today) === 1 ? "ontem" : `há ${daysBetween(b.due_on, today)} dias`}`;
    if (b.fixed && b.month && dayIn(b.month, b.fixed.due_day) !== b.due_on) return `O dia ${b.fixed.due_day} não é dia útil`;
    if (b.tax) return dayIn(addMonths(b.month!, 1), 20) === b.due_on ? "Calculado pelo +Ctrl" : "O dia 20 não é dia útil";
    return b.entry?.parts ? `Parcela ${b.entry.part} de ${b.entry.parts}` : b.detail ?? tv(b.category);
  };
  const line = (b: OpenBill) => (
    <Row key={b.key} title={b.title} category={b.category} late={b.late} sub={subOf(b)} value={brl(b.amount)} onClick={() => (b.entry ? show({ type: "entry", entry: b.entry }) : setPaying(b))}>
      <button type="button" aria-label={`Marcar ${b.title} como paga`} onClick={() => void pay(b)} className={cn(btnS, "w-11 shrink-0 px-0")}><Check className="h-[18px] w-[18px] text-primary" strokeWidth={2.2} /></button>
    </Row>
  );
  const choice = <Segment label="Repete" value={form.type} onChange={(type) => setForm(type === "entry" ? { type, entry: null } : { type, fixed: null })} options={[["entry", "Uma vez"], ["fixed", "Todo mês"]]} />;

  return (
    <>
      <Title title="A pagar" sub="Contas, impostos e assinaturas do negócio."><button type="button" onClick={() => show({ type: "entry", entry: null })} className={btnS}><Plus className="h-4 w-4" /> Nova conta</button></Title>
      <div className={COLS}>
        <div className="flex min-w-0 flex-col gap-3">
          <section className={cn(card, "sm:p-7")}>
            <p className="text-[13.5px] text-muted-foreground">Ainda sai até {fmt(until, "d 'de' MMMM")}</p>
            <Big>{brl(total)}</Big>
            <p className="mt-3.5 text-[15px] text-muted-foreground">
              {!bills.length ? "Nenhuma conta em aberto." : <>{bills.length === 1 ? "1 conta." : `${bills.length} contas.`} O caixa tem <B>{brl(cash)}</B> {cash >= total ? (bills.length === 1 ? "e cobre." : "e cobre todas.") : <>e faltam <B className="text-warning">{brl(total - cash)}</B>.</>}</>}
            </p>
          </section>
          {(bills.length > 0 || later.length > 0) && (
            <section className={cn(card, "flex-1 pt-2 sm:pt-3")}>
              {bills.some((b) => b.late) && <><Group late>Atrasadas</Group><ul>{bills.filter((b) => b.late).map(line)}</ul></>}
              {days.map((on) => <div key={on}><Group>{on === today ? "Hoje" : dayTitle(on)}</Group><ul>{bills.filter((b) => b.due_on === on).map(line)}</ul></div>)}
              {later.length > 0 && <><Group>Depois de {fmt(until, "dd/MM")}</Group><ul>{later.map((e) => <Row key={e.id} title={e.title} category={e.category} sub={`${e.parts ? `Parcela ${e.part} de ${e.parts}, ` : ""}${fmt(e.due_on, "dd/MM/yyyy")}`} value={brl(Number(e.amount))} onClick={() => show({ type: "entry", entry: e })} />)}</ul></>}
            </section>
          )}
        </div>
        <div className="flex min-w-0 flex-col gap-3">
          <section className={card}>
            <div className="flex items-baseline justify-between gap-3"><H2>Contas fixas e assinaturas</H2>{monthly > 0 && <span className="text-[15px] font-semibold tabular-nums">{brl(monthly)}</span>}</div>
            <p className="mb-2 mt-1 text-[13.5px] text-muted-foreground">{!fixed.length ? "Aluguel, luz, DAS e sistemas entram aqui e se repetem todo mês." : average ? `Por mês. Levam ${Math.round((monthly / average) * 100)}% do que entra em média (${brl(average)}).` : "Por mês."}</p>
            <ul>{fixed.map((f) => <Row key={f.id} title={f.name} category={f.category} sub={f.subscription ? `Assinatura, dia ${f.due_day}` : `Todo dia ${f.due_day}`} value={brl(Number(f.amount))} onClick={() => show({ type: "fixed", fixed: f })} />)}</ul>
            <button type="button" onClick={() => show({ type: "fixed", fixed: null })} className={cn(btnS, "mt-2 w-full")}><Plus className="h-4 w-4" /> Conta fixa</button>
          </section>
          <section className={cn(card, "flex-1")}>
            <div className="mb-2 flex items-center justify-between gap-3">
              <H2>{month === now ? "Já saiu em" : "Saiu em"} {monthName(month)}</H2>
              <span className="flex">
                <button type="button" aria-label="Mês anterior" disabled={month <= first} onClick={() => setMonth(addMonths(month, -1))} className="grid h-9 w-9 place-items-center rounded-full hover:bg-secondary disabled:opacity-30"><ChevronLeft className="h-4 w-4" /></button>
                <button type="button" aria-label="Mês seguinte" disabled={month >= now} onClick={() => setMonth(addMonths(month, 1))} className="grid h-9 w-9 place-items-center rounded-full hover:bg-secondary disabled:opacity-30"><ChevronRight className="h-4 w-4" /></button>
              </span>
            </div>
            {!paid.length && <Muted>Nenhuma conta paga neste mês.</Muted>}
            <ul>{paid.map((e) => <Row key={e.id} title={e.title} category={e.category} sub={`${e.parts ? `Parcela ${e.part} de ${e.parts}, ` : e.detail ? `${e.detail}, ` : ""}${fmt(e.paid_on!, "dd/MM")}`} value={brl(Number(e.amount))} onClick={() => show({ type: "entry", entry: e })} />)}</ul>
            {paid.length > 0 && <p className="mt-2 flex justify-between border-t border-border pt-3.5 text-[15px] font-semibold"><span>Total</span><span className="tabular-nums">{brl(sumOf(paid, (e) => e.amount))}</span></p>}
          </section>
        </div>
      </div>
      <EntryDialog {...t} kind="out" open={open && form.type === "entry"} entry={form.type === "entry" ? form.entry : null} onClose={() => setOpen(false)} top={choice} />
      <FixedDialog {...t} open={open && form.type === "fixed"} fixed={form.type === "fixed" ? form.fixed : null} onClose={() => setOpen(false)} top={choice} />
      <PayFixedDialog {...t} bill={paying} onClose={() => setPaying(null)} />
    </>
  );
};
