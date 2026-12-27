import { useRef, useState } from "react";
import { AlertCircle, Check, Copy, MessageCircle, Pencil, Plus, Send } from "lucide-react";
import { useNovo } from "@/components/couple/useNovo";
import { useCardActivity } from "@/hooks/useCardActivity";
import { useMonthCharges } from "@/hooks/useMonthCharges";
import { usePurchases } from "@/hooks/usePurchases";
import { useToast } from "@/hooks/use-toast";
import { cents, dayIn, type BizContract } from "@/lib/business";
import { contractIn, dueNotes, incomeMonths, nextDrop, renewalText, companyCosts, laboreFor } from "@/lib/businessPj";
import { whatsappUrl } from "@/lib/chargeText";
import { monthTotal, type MonthSubscription } from "@/lib/monthTotal";
import { laboreTax } from "@/lib/pjTax";
import { cn } from "@/lib/utils";
import { ContractDialog } from "./ContractDialog";
import { useIssue } from "./useIssue";
import { B, Big, brl, btnP, btnS, cap, card, Choice, daysBetween, fmt, G, H2, monthList, monthName, Muted, Title, type TabProps } from "./parts";

const COLORS = [G, "#d9d6d0", "#168a5c", "#8f8a80", "#7fe3bb", "#5c5850"];
const monthsText = (n: number) => (n === 1 ? "1 mês" : `${n} meses`);
const monthsApart = (a: string, b: string) => (Number(b.slice(0, 4)) - Number(a.slice(0, 4))) * 12 + Number(b.slice(5, 7)) - Number(a.slice(5, 7));

export const ContractsTab = ({ subscriptions, ...t }: TabProps & { subscriptions: MonthSubscription[] }) => {
  const { biz, d, today } = t, now = today.slice(0, 7), { issue, receive } = useIssue(biz, today), { toast } = useToast();
  const [form, setForm] = useState<{ open: boolean; contract: BizContract | null }>({ open: false, contract: null });
  const [chosen, setChosen] = useState<string | null>(null), [raise, setRaise] = useState(5), ask = useRef<HTMLElement>(null);
  useNovo({ contrato: () => setForm({ open: true, contract: null }) });
  const open = (contract: BizContract | null) => setForm({ open: true, contract });

  const alive = d.contracts.filter((c) => !c.ends_on || c.ends_on >= today).sort((a, b) => Number(b.amount) - Number(a.amount)), ended = d.contracts.filter((c) => !alive.includes(c)).sort((a, b) => b.ends_on!.localeCompare(a.ends_on!));
  const colorOf = (id: string) => COLORS[alive.findIndex((c) => c.id === id) % COLORS.length];
  const months = incomeMonths(d, today), total = months[0].total, drop = nextDrop(d, today), best = Math.max(...months.map((m) => m.total), 1), noEnd = alive.some((c) => !c.ends_on);
  const target = alive.find((c) => c.id === chosen) ?? [...alive].sort((a, b) => (a.ends_on ?? "9").localeCompare(b.ends_on ?? "9"))[0] ?? null;
  const text = target ? renewalText(target, raise, today) : "";
  const copy = async () => { try { await navigator.clipboard.writeText(text); toast({ title: "Mensagem copiada" }); } catch { toast({ title: "Não deu para copiar", description: "Selecione o texto e copie.", variant: "destructive" }); } };
  const renew = (c: BizContract) => { setChosen(c.id); ask.current?.scrollIntoView({ block: "center", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); };

  const chart = (
    <div className="mt-7 overflow-x-auto [scrollbar-width:none]">
      <div role="img" aria-label={`Renda por contrato nos próximos 12 meses: ${months.map((m) => `${monthName(m.month)} ${brl(m.total)}`).join(", ")}`} className="flex min-w-[300px] items-end gap-1 sm:gap-2">
        {months.map((m, i) => (
          <div key={m.month} className="min-w-0 flex-1">
            <div className="flex h-[150px] flex-col justify-end gap-[3px] sm:h-[240px]">
              {m.total < best && <span className="min-h-2 flex-1 rounded-lg shadow-[inset_0_0_0_1px_#2e2e2e] sm:rounded-xl" />}
              {[...m.parts].sort((a, b) => Number(b.amount) - Number(a.amount)).map((c) => <span key={c.id} title={`${c.client}: ${brl(Number(c.amount))}`} className="rounded-lg sm:rounded-xl" style={{ height: `${(Number(c.amount) / best) * 94}%`, background: colorOf(c.id), opacity: c.ends_on ? 1 : 0.55 }} />)}
            </div>
            <p className={cn("mt-2 text-center text-[11px] sm:text-[12px]", i ? "text-muted-foreground" : "font-semibold")}>{cap(fmt(`${m.month}-01`, "MMM").replace(".", ""))}</p>
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <>
      <Title title="Contratos" sub="Quem te contrata, por quanto e até quando."><button type="button" onClick={() => open(null)} className={btnS}><Plus className="h-4 w-4" /> Novo contrato</button></Title>
      <div className="space-y-3">
        {!alive.length ? (
          <section className={cn(card, "sm:p-8")}>
            <h2 className="max-w-xl text-[1.7rem] font-semibold leading-tight tracking-tight">Nenhum contrato ativo</h2>
            <Muted className="mb-5 mt-2 max-w-xl text-[15px]">Cadastre o valor, o dia da nota e quando acaba. O +Ctrl avisa 60 dias antes do fim e mostra até que mês a renda está garantida.</Muted>
            <button type="button" onClick={() => open(null)} className={btnP}><Plus className="h-4 w-4" /> Contrato</button>
          </section>
        ) : (
          <section className={cn(card, "sm:p-8")}>
            <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
              <div className="min-w-0">
                <p className="text-[13.5px] text-muted-foreground">{!total ? "Nenhum contrato vale neste mês" : drop ? `Garantido por contrato até ${fmt(dayIn(drop.until, 31), "d 'de' MMMM")}` : noEnd ? "Por contrato, sem data para acabar" : "Garantido por contrato pelos próximos 12 meses"}</p>
                <Big>{brl(total)}</Big>
                <p className="mt-3.5 text-[15px] leading-normal text-muted-foreground">por mês.{drop && <> Se {drop.ends.map((c) => c.client).join(" e ")} {drop.ends.length === 1 ? "não renovar" : "não renovarem"}, {monthName(drop.month)} cai para <B className="text-warning">{brl(drop.total)}</B>.</>}</p>
              </div>
              <ul className="flex flex-wrap gap-x-5 gap-y-2 text-[13px] text-muted-foreground">
                {alive.map((c) => <li key={c.id} className="flex items-center gap-2"><span aria-hidden className="h-3.5 w-3.5 rounded-[4px]" style={{ background: colorOf(c.id), opacity: c.ends_on ? 1 : 0.55 }} />{c.client}{!c.ends_on && ", sem prazo"}</li>)}
                {months.some((m) => m.total < best) && <li className="flex items-center gap-2"><span aria-hidden className="h-3.5 w-3.5 rounded-[4px] shadow-[inset_0_0_0_1px_#4a4a4a]" />Sem contrato</li>}
              </ul>
            </div>
            {chart}
          </section>
        )}
        {alive.length > 0 && (
          <div className="grid items-start gap-3 lg:grid-cols-2 xl:grid-cols-3">
            {alive.map((c) => <ContractCard key={c.id} c={c} t={t} share={contractIn(c, now) && total ? Math.round((Number(c.amount) / total) * 100) : 0} onEdit={() => open(c)} onRenew={() => renew(c)} several={alive.length > 1} issue={issue} receive={receive} />)}
            {target && (
              <section ref={ask} className={cn(card, "h-full")}>
                <H2>{target.ends_on ? "Pedir a renovação" : "Pedir reajuste"}</H2>
                <Muted className="mb-2.5 mt-1 text-[13.5px]">{target.client}, hoje {brl(Number(target.amount))}</Muted>
                <Choice<number> label="Reajuste" value={raise} onChange={setRaise} options={[[5, "5%"], [8, "8%"], [10, "10%"]]} />
                <p className="mt-4 break-words rounded-[20px] rounded-bl-[6px] bg-[#0f3d2c] px-[18px] py-4 text-[14.5px] leading-relaxed text-[#f5f3ef]">{text}</p>
                <div className="mt-3.5 flex flex-wrap gap-2">
                  <a href={whatsappUrl(target.phone, text)} target="_blank" rel="noopener noreferrer" className={btnP}><Send className="h-4 w-4" /> Abrir no WhatsApp</a>
                  <button type="button" onClick={() => void copy()} className={btnS}><Copy className="h-4 w-4" /> Copiar</button>
                </div>
              </section>
            )}
          </div>
        )}
        <Runway d={d} today={today} subscriptions={subscriptions} />
        {ended.length > 0 && (
          <section className={card}>
            <H2 className="mb-1">Contratos encerrados</H2>
            <ul>{ended.map((c) => <li key={c.id} className="flex items-center justify-between gap-3 py-2 text-[14.5px]"><span className="min-w-0"><span className="block truncate font-medium">{c.client}</span><span className="block text-[13px] text-muted-foreground">Acabou em {fmt(c.ends_on!, "dd/MM/yyyy")}, {brl(Number(c.amount))} por mês</span></span><button type="button" onClick={() => open(c)} className={btnS}>Abrir</button></li>)}</ul>
          </section>
        )}
      </div>
      <ContractDialog {...t} open={form.open} contract={form.contract} onClose={() => setForm((f) => ({ ...f, open: false }))} />
    </>
  );
};

const ContractCard = ({ c, t: { d, today }, share, several, onEdit, onRenew, issue, receive }: { c: BizContract; t: TabProps; share: number; several: boolean; onEdit: () => void; onRenew: () => void } & ReturnType<typeof useIssue>) => {
  const left = c.ends_on ? daysBetween(today, c.ends_on) : null, soon = left !== null && left <= 60, future = c.starts_on > today;
  const since = c.value_since, still = since ? monthsApart(since, today) : 0;
  const notes = dueNotes(d, c, today), unpaid = d.entries.filter((e) => e.contract_id === c.id && !e.paid_on).sort((a, b) => a.due_on.localeCompare(b.due_on));
  const facts: [string, string, boolean?][] = [
    ...(future ? [["Começa em", fmt(c.starts_on, "dd/MM/yyyy")] as [string, string]] : []),
    ["Acaba em", left === null ? "Sem prazo" : `${fmt(c.ends_on!, "dd/MM/yyyy")}, ${left === 0 ? "hoje" : left === 1 ? "amanhã" : left <= 90 ? `em ${left} dias` : `em ${monthsText(monthsApart(today, c.ends_on!))}`}`, soon],
    ...(c.notice_days !== null ? [["Para sair, avisa antes", c.notice_days === 1 ? "1 dia" : `${c.notice_days} dias`] as [string, string]] : []),
    ...(since ? [["Mesmo valor desde", `${fmt(since, "MMMM 'de' yyyy")}${still > 0 ? `, há ${monthsText(still)}` : ""}`] as [string, string]] : []),
    ["Nota", `Emitir até dia ${c.issue_day}`], ["Pagamento", `Todo dia ${c.pay_day}`], ["Pausa para férias", c.paid_break ? "O cliente paga" : "Não é paga"],
  ];
  return (
    <section className={cn(card, "flex h-full flex-col")}>
      <div className="flex items-start justify-between gap-3"><div className="min-w-0"><H2 className="break-words">{c.client}</H2><p className="mt-0.5 text-[13.5px] text-muted-foreground">{future ? "Ainda não começou" : `${share}% da sua renda`}</p></div><p className="whitespace-nowrap text-[20px] font-semibold tabular-nums">{brl(Number(c.amount))}</p></div>
      <dl className="mb-4 mt-3.5 text-[14px]">{facts.map(([label, value, warn]) => <div key={label} className="flex justify-between gap-4 py-2"><dt className="text-muted-foreground">{label}</dt><dd className={cn("text-right font-medium", warn && "text-warning")}>{value}</dd></div>)}</dl>
      {notes.length === 0 && unpaid.length === 0 && !future && <p className="mb-3 flex items-center gap-2 text-[13.5px] text-muted-foreground"><Check className="h-4 w-4 text-primary" /> Nota de {monthName(today.slice(0, 7))} emitida e recebida.</p>}
      <div className="mt-auto flex flex-wrap gap-2">
        {unpaid.map((e) => <button key={e.id} type="button" onClick={() => void receive(e)} className={btnP}><Check className="h-4 w-4" /> Recebi {e.contract_month ? monthName(e.contract_month) : brl(Number(e.amount))}</button>)}
        {notes.map((m, i) => <button key={m} type="button" onClick={() => void issue(c, m)} className={unpaid.length || i ? btnS : btnP}><Check className="h-4 w-4" /> {notes.length > 1 ? `Emiti a nota de ${monthName(m)}` : "Emiti a nota"}</button>)}
        <button type="button" onClick={onEdit} className={btnS}><Pencil className="h-4 w-4" /> Editar</button>
        <button type="button" onClick={onRenew} className={cn(btnS, !several && "lg:hidden")}><MessageCircle className="h-4 w-4" /> {c.ends_on ? "Renovar" : "Reajuste"}</button>
      </div>
      {notes.length > 1 && <p className="mt-3 flex gap-2 text-[13px] text-warning"><AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> Falta a nota de {monthList(notes.slice(0, -1))}.</p>}
    </section>
  );
};

/** Por quantos meses a reserva paga a vida e a empresa sem nenhuma nota. */
const Runway = ({ d, today, subscriptions }: Pick<TabProps, "d" | "today"> & { subscriptions: MonthSubscription[] }) => {
  const { charges, loading, failed } = useMonthCharges(subscriptions, useCardActivity(), usePurchases());
  const reserve = Number(d.profile.reserve), now = today.slice(0, 7), { inss, ir } = laboreTax(laboreFor(d.profile, now));
  const home = monthTotal(charges, new Date()).total, company = cents(companyCosts(d, now).total + inss + ir), months = home + company > 0 ? Math.floor(reserve / (home + company) + 1e-9) : 0;
  if (loading || failed) return null;
  return (
    <section className={cn(card, "flex flex-wrap items-center justify-between gap-x-10 gap-y-2")}>
      <div><H2>Se ficar sem contrato</H2><p className="mt-2 text-[22px] font-semibold tracking-[-.01em]">{!reserve ? "Você ainda não tem reserva" : months ? `A reserva cobre ${monthsText(months)}` : "A reserva não cobre um mês"}</p></div>
      <Muted className="max-w-[520px]">{reserve > 0 && <>Você tem <B>{brl(reserve)}</B> de reserva. </>}Neste mês saem {brl(home)} no Meu espaço e {brl(company)} da empresa.{!reserve && " Informe a reserva no Cadastro."}</Muted>
    </section>
  );
};
