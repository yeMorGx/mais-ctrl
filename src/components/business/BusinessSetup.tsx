import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, BriefcaseBusiness, Check } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/cards/CardFields";
import { DateInput } from "@/components/hero/DateInput";
import { useToast } from "@/hooks/use-toast";
import type { Business } from "@/hooks/useBusiness";
import { addMonths, cashOf, fixedDue, rebalance, type BizData, type BizProfile } from "@/lib/business";
import { parseBRL } from "@/lib/money";
import { cn } from "@/lib/utils";
import { asText, btnP, btnS, cap, card, fmt, FormError, H2, Title, useAct } from "./parts";

type Draft = { name: string; trade: string; kind: BizProfile["kind"] | null; opened_on: string; cash: string; reserve: string; months: Record<string, string>; das: string; same: boolean | null; note: string };
type Step = "name" | "kind" | "cash" | "months" | "das" | "income" | "note";
const TEXT: Record<Step, [string, string]> = {
  name: ["Como se chama o seu negócio?", "Pode ser o nome que os clientes conhecem."],
  kind: ["É MEI?", "Se for, acompanhamos o teto do ano."],
  cash: ["Quanto o negócio tem hoje?", "Some a conta do banco e o dinheiro em mãos do negócio."],
  months: ["Quanto já faturou em cada mês?", "Serve para somar o teto e prever o ano. Pode deixar em branco."],
  das: ["Quanto é o seu DAS?", "O valor está no carnê do MEI. Vira uma conta fixa do dia 20. Pode deixar em branco."],
  income: ["Esse dinheiro já está na sua renda?", "Quando você retira do negócio, o valor soma na renda do Meu espaço."],
  note: ["Fim da mensagem de cobrança", "Aparece no texto que você manda ao cliente. Por exemplo, a sua chave Pix."],
};
/** Zero digitado vale zero; vazio, também. null: não dá para entender. */
const amountOf = (t: string) => (!t.trim() || /^0+([.,]0+)?$/.test(t.trim()) ? 0 : parseBRL(t));
/** Meses de antes do +Ctrl que contam: os do ano e, no começo do ano, os 3 últimos do ano anterior. */
const monthsUntil = (start: string) => {
  const last = start.slice(0, 7), jan = `${start.slice(0, 4)}-01`, back = addMonths(last, -3), list: string[] = [];
  for (let m = jan < back ? jan : back; m <= last; m = addMonths(m, 1)) list.push(m);
  return list;
};
const option = (on: boolean) => cn("flex min-h-[64px] w-full items-center gap-3 rounded-2xl px-4 py-3 text-left transition-colors", on ? "bg-primary/15" : "bg-secondary hover:bg-secondary/70");
const Option = ({ on, title, sub, onClick }: { on: boolean; title: string; sub: string; onClick: () => void }) => (
  <button type="button" aria-pressed={on} onClick={onClick} className={option(on)}>
    <span className="min-w-0 flex-1"><span className="block text-[15px] font-medium">{title}</span><span className="block text-[13px] text-muted-foreground">{sub}</span></span>
    <span className={cn("grid h-6 w-6 shrink-0 place-items-center rounded-full", on ? "bg-primary text-primary-foreground" : "bg-foreground/10")}>{on && <Check className="h-4 w-4" strokeWidth={3} />}</span>
  </button>
);

/** Sem cadastro, uma pergunta por vez. Com cadastro, tudo na mesma tela para mudar o que quiser. */
export const BusinessSetup = ({ biz, d: data, today }: { biz: Business; d: BizData | null; today: string }) => {
  const act = useAct(), { toast } = useToast(), still = useReducedMotion();
  const p = data?.profile ?? null, start = p?.start_on ?? today, cash = data ? cashOf(data, today) : 0;
  const [v, setV] = useState<Draft>(() => p
    ? { name: p.name, trade: p.trade ?? "", kind: p.kind, opened_on: p.opened_on ?? "", cash: asText(cash) || "0,00", reserve: asText(p.reserve), months: Object.fromEntries(Object.entries(p.billed_months).map(([m, n]) => [m, asText(n) || "0,00"])), das: "", same: p.same_income, note: p.charge_note ?? "" }
    : { name: "", trade: "", kind: null, opened_on: "", cash: "", reserve: "", months: {}, das: "", same: null, note: "" });
  const cashText = useRef(v.cash);
  const [at, setAt] = useState(0), [back, setBack] = useState(false), [error, setError] = useState<string | null>(null), [saving, setSaving] = useState(false);
  const title = useRef<HTMLHeadingElement>(null), moved = useRef(false);
  useEffect(() => { if (moved.current) title.current?.focus({ preventScroll: true }); }, [at]);
  const set = (x: Partial<Draft>) => { setV((o) => ({ ...o, ...x })); setError(null); };
  const months = monthsUntil(start).filter((m) => !v.opened_on || m >= v.opened_on.slice(0, 7));
  const steps: Step[] = v.kind === "outro" ? ["name", "kind", "cash", "income"] : ["name", "kind", "cash", "months", "das", "income"];

  const problem = (s: Step, x: Draft): string | null => {
    if (s === "name" && !x.name.trim()) return "Escreva o nome do negócio.";
    if (s === "kind") return !x.kind ? "Escolha uma das opções." : x.opened_on > today ? "A abertura não pode ser depois de hoje." : null;
    if (s === "cash") return (!p || x.cash !== cashText.current) && amountOf(x.cash) === null ? "Confira quanto o negócio tem hoje." : amountOf(x.reserve) === null ? "Confira o valor da reserva." : null;
    if (s === "months") return months.some((m) => amountOf(x.months[m] ?? "") === null) ? "Confira os valores dos meses." : null;
    if (s === "das") return amountOf(x.das) === null ? "Confira o valor do DAS." : null;
    if (s === "income" && x.same === null) return "Escolha uma das opções.";
    return null;
  };
  const save = async (x: Draft) => {
    setSaving(true);
    // Só guarda o mês que a pessoa preencheu: em branco é "não informou", não é zero.
    const billed_months = Object.fromEntries(months.filter((m) => x.months[m]?.trim()).map((m) => [m, amountOf(x.months[m])!]));
    const now = amountOf(x.cash)!;
    const profile = {
      name: x.name.trim(), trade: x.trade.trim() || null, kind: x.kind!, opened_on: x.opened_on || null, start_on: start,
      start_balance: data ? (x.cash === cashText.current ? Number(data.profile.start_balance) : rebalance(data, today, now)) : now,
      reserve: amountOf(x.reserve)!, billed_months, charge_note: x.note.trim() || null, same_income: !!x.same,
    };
    const das = !data && x.kind === "mei" ? amountOf(x.das)! : 0;
    await act(async () => {
      await biz.saveProfile(profile);
      cashText.current = x.cash;
      if (!das) return;
      const f = { name: "DAS do MEI", category: "Impostos", amount: das, due_day: 20, business_day: true, subscription: false, end_month: null }, month = today.slice(0, 7);
      try { await biz.saveFixed({ ...f, start_month: fixedDue(f, month) >= today ? month : addMonths(month, 1) }); }
      catch { toast({ title: "O DAS não foi salvo", description: "O cadastro está pronto. Cadastre o DAS em A pagar.", variant: "destructive" }); }
    }, "Cadastro salvo");
    setSaving(false);
  };
  const next = (patch: Partial<Draft> = {}) => {
    const x = { ...v, ...patch }; setV(x);
    const wrong = problem(steps[at], x);
    if (wrong) return setError(wrong);
    if (at === steps.length - 1) return void save(x);
    moved.current = true; setBack(false); setError(null); setAt(at + 1);
  };

  const fields = (s: Step, edit: boolean) => {
    if (s === "name") return (
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Nome" htmlFor="biz-name"><Input id="biz-name" maxLength={80} autoComplete="organization" value={v.name} onChange={(e) => set({ name: e.target.value })} /></Field>
        <Field label="O que faz" htmlFor="biz-trade"><Input id="biz-trade" maxLength={60} autoComplete="off" placeholder="Confeitaria, eletricista, loja" value={v.trade} onChange={(e) => set({ trade: e.target.value })} /></Field>
      </div>
    );
    if (s === "kind") return (
      <div className="space-y-2">
        <Option on={v.kind === "mei"} title="Sim, sou MEI" sub="Tem teto de faturamento por ano e paga o DAS." onClick={() => set({ kind: "mei" })} />
        <Option on={v.kind === "outro"} title="Não" sub="Outro tipo de empresa, ou ainda sem CNPJ." onClick={() => set({ kind: "outro", opened_on: "" })} />
        {v.kind === "mei" && <Field className="pt-3" label="Quando abriu o MEI" hint="No ano da abertura o teto é menor, proporcional aos meses."><DateInput aria-label="Quando abriu o MEI" value={v.opened_on} max={today} onChange={(e) => set({ opened_on: e.target.value })} /></Field>}
      </div>
    );
    if (s === "cash") return (
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="No caixa hoje (R$)" htmlFor="biz-cash" hint={edit ? "Se não bate com o banco, corrija aqui. Os lançamentos não mudam." : undefined}><Input id="biz-cash" inputMode="decimal" autoComplete="off" placeholder="0,00" value={v.cash} onChange={(e) => set({ cash: e.target.value })} /></Field>
        <Field label="Reserva (R$)" htmlFor="biz-reserve" hint="Quanto deve ficar sempre no negócio."><Input id="biz-reserve" inputMode="decimal" autoComplete="off" placeholder="0,00" value={v.reserve} onChange={(e) => set({ reserve: e.target.value })} /></Field>
      </div>
    );
    if (s === "months") return (
      <div className="grid grid-cols-2 gap-x-3 gap-y-4 sm:grid-cols-3">
        {months.map((m) => {
          const label = cap(fmt(`${m}-01`, m.slice(0, 4) === start.slice(0, 4) ? "MMMM" : "MMM yyyy"));
          return <Field key={m} label={m === start.slice(0, 7) ? `${label}, até ${fmt(start, "dd/MM")}` : label} htmlFor={`biz-${m}`}><Input id={`biz-${m}`} inputMode="decimal" autoComplete="off" placeholder="0,00" value={v.months[m] ?? ""} onChange={(e) => set({ months: { ...v.months, [m]: e.target.value } })} /></Field>;
        })}
      </div>
    );
    if (s === "das") return <Field label="Valor por mês (R$)" htmlFor="biz-das"><Input id="biz-das" inputMode="decimal" autoComplete="off" placeholder="0,00" className="sm:max-w-[240px]" value={v.das} onChange={(e) => set({ das: e.target.value })} /></Field>;
    if (s === "note") return <Field label="Texto" htmlFor="biz-note"><Input id="biz-note" maxLength={200} autoComplete="off" placeholder="Pix: sua chave" value={v.note} onChange={(e) => set({ note: e.target.value })} /></Field>;
    const pick = (same: boolean) => (edit ? set({ same }) : next({ same }));
    return (
      <div className="space-y-2">
        <Option on={v.same === false} title="Não, pode somar" sub="Cada retirada aumenta a renda do mês no Meu espaço." onClick={() => pick(false)} />
        <Option on={v.same === true} title="Sim, é o mesmo dinheiro da minha renda" sub="As retiradas ficam só aqui, para não contar duas vezes." onClick={() => pick(true)} />
      </div>
    );
  };

  if (p) {
    const all: Step[] = [...(v.kind === "mei" ? (["name", "kind", "cash", "months", "income", "note"] as Step[]) : (["name", "kind", "cash", "income", "note"] as Step[]))];
    const submit = () => { const wrong = all.map((s) => problem(s, v)).find(Boolean); if (wrong) return setError(wrong); void save(v); };
    return (
      <form noValidate className="mx-auto max-w-3xl" onSubmit={(e) => { e.preventDefault(); submit(); }}>
        <Title title="Cadastro" sub={`Caixa contado desde ${fmt(p.start_on, "dd/MM/yyyy")}.`} />
        <div className="space-y-3">
          {all.map((s) => <section key={s} className={card}><H2>{s === "name" ? "O negócio" : s === "cash" ? "Caixa e reserva" : s === "months" ? "Faturado antes do +Ctrl" : TEXT[s][0]}</H2><p className="mb-4 mt-1 text-[13.5px] text-muted-foreground">{TEXT[s][1]}</p>{fields(s, true)}</section>)}
          <FormError>{error}</FormError>
          <button type="submit" disabled={saving} className={cn(btnP, "w-full sm:w-auto")}><Check className="h-4 w-4" /> {saving ? "Salvando..." : "Salvar cadastro"}</button>
        </div>
      </form>
    );
  }
  const step = steps[at];
  return (
    <form noValidate className={cn(card, "mx-auto max-w-2xl sm:p-8")} onSubmit={(e) => { e.preventDefault(); next(); }}>
      <div role="progressbar" aria-label="Avanço do cadastro" aria-valuemin={1} aria-valuemax={steps.length} aria-valuenow={at + 1} className="mb-8 flex items-center gap-3">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-[14px] bg-primary text-primary-foreground"><BriefcaseBusiness className="h-5 w-5" /></span>
        <span className="flex h-2 flex-1 gap-1">{steps.map((s, i) => <span key={s} className={cn("flex-1 rounded-full transition-colors duration-500", i <= at ? "bg-primary" : "bg-secondary")} />)}</span>
      </div>
      <motion.div key={step} initial={still ? false : { opacity: 0, x: back ? -28 : 28 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }} className="min-h-[250px]">
        <h2 ref={title} tabIndex={-1} className="text-[1.7rem] font-semibold leading-tight tracking-tight outline-none">{TEXT[step][0]}</h2>
        <p className="mb-6 mt-1.5 text-[15px] text-muted-foreground">{TEXT[step][1]}</p>
        {fields(step, false)}
      </motion.div>
      <div className="mt-6 space-y-4">
        <FormError>{error}</FormError>
        <div className="flex items-center justify-between gap-2">
          {at > 0 ? <button type="button" onClick={() => { moved.current = true; setBack(true); setError(null); setAt(at - 1); }} className={btnS}><ArrowLeft className="h-4 w-4" /> Voltar</button> : <span />}
          <button type="submit" disabled={saving} className={btnP}>{saving ? "Salvando..." : at === steps.length - 1 ? "Concluir" : "Continuar"}</button>
        </div>
      </div>
    </form>
  );
};
