import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeftRight, Pencil, Plus, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/cards/CardFields";
import { businessPath } from "@/components/dashboard/shell/sections";
import { addMonths, openBills, openReceivables, sumOf, withdrawable } from "@/lib/business";
import { ceilingView } from "@/lib/businessCeiling";
import { monthSummary } from "@/lib/businessMonth";
import { parseBRL } from "@/lib/money";
import { cn } from "@/lib/utils";
import { tv } from "@/i18n/values";
import { CeilingChart } from "./CeilingChart";
import { SwapCard, SwapDialog } from "./SwapCard";
import { asText, B, Big, brl, btnP, btnS, cap, card, COLS, daysBetween, dayTitle, fmt, FormError, G, GoTo, GREEN_DARK, Group, H2, monthName, Muted, Row, SegBar, useAct, type TabProps } from "./parts";

const Stat = ({ label, value, note }: { label: string; value: string; note: string }) => (
  <div className="min-w-0 rounded-[20px] bg-card px-[18px] py-4"><p className="text-[13px] text-muted-foreground">{label}</p><p className="mb-0.5 mt-1 truncate text-[20px] font-semibold tracking-[-.01em] tabular-nums">{value}</p><p className="text-[12.5px] text-muted-foreground">{note}</p></div>
);

export const HomeTab = (t: TabProps) => {
  const { biz, d, today } = t;
  const [reserve, setReserve] = useState(false), [swap, setSwap] = useState(false);
  const month = today.slice(0, 7), w = withdrawable(d, today), until = fmt(w.until, "dd/MM"), mei = d.profile.kind === "mei";
  const { all, late } = openReceivables(d, today), lateTotal = sumOf(late, (e) => e.amount), clients = new Set(late.map((e) => e.title)).size;
  const paid = (kind: "in" | "out") => sumOf(d.entries.filter((e) => e.kind === kind && e.paid_on?.slice(0, 7) === month && e.paid_on <= today), (e) => e.amount);
  const view = ceilingView(d, today), passed = view.billed > view.ceiling;

  const bills = openBills(d, today);
  const next = [
    ...bills.filter((b) => !b.late).map((b) => ({ key: b.key, on: b.due_on, title: b.title, category: b.category, sub: b.entry?.parts ? `Parcela ${b.entry.part} de ${b.entry.parts}` : b.detail ?? tv(b.category), amount: b.amount, money: false })),
    ...all.filter((e) => e.due_on >= today && e.due_on <= w.until).map((e) => ({ key: e.id, on: e.due_on, title: e.title, category: e.category, sub: e.detail ?? tv(e.category), amount: Number(e.amount), money: true })),
  ].sort((a, b) => a.on.localeCompare(b.on));
  const days = [...new Set(next.map((x) => x.on))], lateBills = bills.filter((b) => b.late);

  const last = addMonths(month, -1), closed = monthSummary(d, last), sent = d.sent.find((s) => s.month === last);
  const hasLast = closed.billed > 0 || closed.spent > 0 || closed.draws > 0;

  /** No celular o aviso vem antes do Teto; no computador, abaixo dos dois. */
  const warning = (className: string) => late.length > 0 && (
    <Link to={businessPath("receive")} onClick={() => window.scrollTo({ top: 0 })} className={cn("items-center gap-3 rounded-[18px] bg-warning/15 px-4 py-3.5 text-[14px] leading-normal transition-colors hover:bg-warning/20", className)}>
      <TriangleAlert className="h-[18px] w-[18px] shrink-0 text-warning" />
      <span className="flex-1"><B>{clients === 1 ? "1 cliente atrasado" : `${clients} clientes atrasados`}</B>{" "}{clients === 1 ? "deve" : "somam"} <B>{brl(lateTotal)}</B>. <span className="hidden sm:inline">{late[0].title} venceu {since(late[0].due_on, today)}.</span></span>
      <span className="shrink-0 font-medium text-warning">Cobrar</span>
    </Link>
  );

  return (
    <div className="space-y-3">
      <h1 className="sr-only">Visão geral do negócio</h1>
      <div className={mei ? COLS : undefined}>
        <section className={cn(card, "sm:p-8")}>
          <p className="text-[13.5px] text-muted-foreground">{w.missing ? "Faltam para as contas" : "Dá para retirar hoje"}, {fmt(today, "EEEE, d 'de' MMMM")}</p>
          <Big className={w.missing ? "text-warning" : undefined}>{brl(w.missing || w.free)}</Big>
          <p className="mt-3.5 max-w-[560px] text-[15px] leading-normal text-muted-foreground">
            {w.missing ? <>O caixa tem <B>{brl(w.cash)}</B>, menos do que já tem destino até {until}.</> : <>O caixa tem <B>{brl(w.cash)}</B>. {w.free < w.cash ? "O resto já tem destino. " : ""}O que ainda vão te pagar não entra na conta.</>}
          </p>
          <SegBar wide label={w.missing ? "Para onde o dinheiro do caixa precisa ir" : `Divisão dos ${brl(w.cash)} que estão no caixa`} segs={[
            { label: `Contas até ${until}`, value: w.bills, color: GREEN_DARK }, { label: "Reserva", value: w.reserve, color: "#4f4f4f" }, { label: "Acerto com você", value: w.owed, color: "#d9d6d0" }, { label: "Livre para retirar", value: w.free, color: G },
          ]} />
          <div className="mt-6 flex flex-wrap gap-2">
            <Link to={businessPath("draw")} onClick={() => window.scrollTo({ top: 0 })} className={cn(btnP, "w-full sm:w-auto")}><ArrowLeftRight className="h-4 w-4" /> Registrar retirada</Link>
            <button type="button" onClick={() => setReserve(true)} className={cn(btnS, "w-full sm:w-auto")}><Pencil className="h-4 w-4" /> {w.reserve ? "Mudar a reserva" : "Separar uma reserva"}</button>
          </div>
        </section>
        {mei && warning("flex lg:hidden")}
        {mei && (
          <section className={card}>
            <div className="flex items-center justify-between gap-3"><H2>Teto do MEI</H2><GoTo to={businessPath("ceiling")}>Abrir</GoTo></div>
            <p className={cn("mb-0.5 mt-3 text-[22px] font-semibold tracking-[-.02em] tabular-nums sm:text-[28px]", passed && "text-warning")}>{passed ? "Passou" : "Faltam"} {brl(passed ? view.billed - view.ceiling : view.left)}</p>
            <p className="text-[13px] text-muted-foreground">{brl(view.billed)} de {brl(view.ceiling)} em {view.year}</p>
            <div className="mt-6"><CeilingChart view={view} height={190} now={month} /></div>
            <p className="mt-3.5 text-[13.5px] text-muted-foreground">
              {passed ? "Fale com o contador." : view.missing.length ? <><span className="text-warning">{view.missing.length === 1 ? "Falta 1 mês deste ano no Cadastro." : `Faltam ${view.missing.length} meses deste ano no Cadastro.`}</span> O total real é maior.</> : view.average === null ? "A previsão aparece com 3 meses fechados." : view.passesIn ? <>No ritmo dos últimos 3 meses, passa do teto em <B className="text-warning">{monthName(view.passesIn)}</B>.</> : <>No ritmo dos últimos 3 meses, o ano fecha em <B>{brl(view.yearEnd!)}</B>, dentro do teto.</>}
            </p>
          </section>
        )}
      </div>

      {warning(mei ? "hidden lg:flex" : "flex")}

      <div className={COLS}>
        <section className={card}>
          <div className="flex items-center justify-between gap-3"><H2>O que entra e o que sai</H2><GoTo to={businessPath("pay")}>A pagar</GoTo></div>
          {!next.length && !lateBills.length && (
            <>
              <Muted className="mb-4 mt-2">Nada marcado até {until}. Anote o que os clientes vão pagar e as contas do negócio.</Muted>
              <div className="flex flex-wrap gap-2"><Link to={`${businessPath("receive")}?novo=recebimento`} className={btnS}><Plus className="h-4 w-4" /> Recebimento</Link><Link to={`${businessPath("pay")}?novo=pagar`} className={btnS}><Plus className="h-4 w-4" /> Conta a pagar</Link></div>
            </>
          )}
          {lateBills.length > 0 && <><Group late>Contas atrasadas</Group><ul>{lateBills.map((b) => <Row key={b.key} title={b.title} category={b.category} late sub={<>Venceu {since(b.due_on, today)}</>} value={`− ${brl(b.amount)}`} />)}</ul></>}
          {days.slice(0, 6).map((on) => (
            <div key={on}><Group>{on === today ? "Hoje" : dayTitle(on)}</Group><ul>{next.filter((x) => x.on === on).map((x) => <Row key={x.key} title={x.title} category={x.category} sub={x.sub} value={`${x.money ? "+" : "−"} ${brl(x.amount)}`} tone={x.money ? "in" : undefined} />)}</ul></div>
          ))}
        </section>
        <div className="flex min-w-0 flex-col gap-3">
          <div className="grid grid-cols-2 gap-3">
            <Stat label={`Entrou em ${monthName(month)}`} value={brl(paid("in"))} note="recebido até hoje" />
            <Stat label={`Saiu em ${monthName(month)}`} value={brl(paid("out"))} note={w.bills ? `faltam ${brl(w.bills)}` : "nada mais a pagar"} />
          </div>
          <SwapCard {...t} onAdd={() => setSwap(true)} />
          <section className={cn(card, "flex-1")}>
            <H2>{!hasLast ? "Resumo para o contador" : sent ? `${cap(monthName(last))} já foi para o contador` : `${cap(monthName(last))} está pronto para o contador`}</H2>
            <Muted className="mb-3 mt-2">{!hasLast ? "Cada mês fechado vira um resumo com o que entrou, o que saiu e os comprovantes." : sent ? `Marcado como enviado em ${fmt(sent.sent_on, "dd/MM")}.` : closed.missing.length === 0 ? "Está tudo pronto para mandar." : closed.missing.length === 1 ? "Falta 1 comprovante. Dá para mandar assim e completar depois." : `Faltam ${closed.missing.length} comprovantes. Dá para mandar assim e completar depois.`}</Muted>
            <GoTo to={businessPath("accountant")}>Abrir o resumo</GoTo>
          </section>
        </div>
      </div>
      <ReserveDialog {...t} open={reserve} onClose={() => setReserve(false)} />
      <SwapDialog {...t} open={swap} onClose={() => setSwap(false)} />
    </div>
  );
};

/** "há 7 dias", "ontem". */
const since = (on: string, today: string) => { const n = daysBetween(on, today); return n === 1 ? "ontem" : `há ${n} dias`; };

const ReserveDialog = ({ biz, d, open, onClose }: TabProps & { open: boolean; onClose: () => void }) => {
  const act = useAct();
  const [text, setText] = useState(""), [error, setError] = useState<string | null>(null), [saving, setSaving] = useState(false);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (open) { setText(asText(d.profile.reserve)); setError(null); } }, [open]);
  const submit = async () => {
    const reserve = !text.trim() || /^0+([.,]0+)?$/.test(text.trim()) ? 0 : parseBRL(text);
    if (reserve === null) return setError("Confira o valor.");
    setSaving(true);
    const ok = await act(() => biz.saveProfile({ ...d.profile, reserve }), "Reserva salva");
    setSaving(false);
    if (ok) onClose();
  };
  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="sm:max-w-[400px]">
        <DialogHeader><DialogTitle>Reserva do negócio</DialogTitle><DialogDescription>Quanto deve ficar sempre no caixa. Esse valor não aparece como livre para retirar.</DialogDescription></DialogHeader>
        <form noValidate className="space-y-4 pt-1" onSubmit={(e) => { e.preventDefault(); void submit(); }}>
          <Field label="Valor (R$)" htmlFor="reserve"><Input id="reserve" inputMode="decimal" autoComplete="off" placeholder="0,00" value={text} onChange={(e) => { setText(e.target.value); setError(null); }} /></Field>
          <FormError>{error}</FormError>
          <div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={onClose}>Cancelar</Button><Button type="submit" disabled={saving}>{saving ? "Salvando..." : "Salvar"}</Button></div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
