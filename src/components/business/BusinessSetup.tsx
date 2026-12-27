import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, BriefcaseBusiness, Check, RotateCcw } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/cards/CardFields";
import { DateInput } from "@/components/hero/DateInput";
import { useToast } from "@/hooks/use-toast";
import { businessPath } from "@/components/dashboard/shell/sections";
import type { Business } from "@/hooks/useBusiness";
import { Switch } from "@/components/ui/switch";
import { addMonths, cashOf, fixedDue, lateMonths, rebalance, type BizData, type BizProfile } from "@/lib/business";
import { keepPayroll } from "@/lib/businessPj";
import { parseBRL } from "@/lib/money";
import { cn } from "@/lib/utils";
import { asText, btnP, btnS, cap, card, fmt, FormError, H2, Title, useAct } from "./parts";

type Draft = { name: string; trade: string; kind: BizProfile["kind"] | null; opened_on: string; cash: string; reserve: string; months: Record<string, string>; das: string; same: boolean | null; note: string; mode: "fator_r" | "fixed" | null; rate: string; labore: string; other: boolean; payroll: Record<string, string> };
type Step = "name" | "kind" | "cash" | "months" | "das" | "income" | "note" | "tax" | "labore";
const TEXT: Record<Step, [string, string]> = {
  name: ["Como se chama o seu negócio?", "Pode ser o nome que os clientes conhecem."],
  kind: ["Como você trabalha?", "As telas mudam conforme a resposta."],
  tax: ["Como a empresa paga imposto?", "Se não souber, pergunte ao contador. Dá para mudar depois."],
  labore: ["Quanto é o seu pró-labore?", "É o salário de sócio, o que paga INSS. O imposto depende dele."],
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

/** PJ: o imposto olha 12 meses, que podem terminar dois meses atrás. */
const PJ_TEXT: Partial<Record<Step, [string, string]>> = {
  months: ["Quanto faturou em cada mês?", "Some as notas emitidas, pagas ou não. O imposto olha 12 meses. Pode deixar em branco."],
  cash: ["Quanto a empresa tem hoje?", "Some as contas do CNPJ. A reserva é o que segura você se ficar sem contrato."],
};
const PJ_STEPS: Step[] = ["name", "kind", "tax", "labore", "months", "cash", "income"];
const SECTION: Partial<Record<Step, string>> = { name: "O negócio", cash: "Caixa e reserva", months: "Faturado antes do +Ctrl", labore: "Pró-labore", tax: "Imposto" };

/** Sem cadastro, uma pergunta por vez. Com cadastro, tudo na mesma tela, ou "Refazer cadastro" para responder de novo. */
export const BusinessSetup = ({ biz, d: data, today }: { biz: Business; d: BizData | null; today: string }) => {
  const act = useAct(), { toast } = useToast(), still = useReducedMotion(), navigate = useNavigate();
  const p = data?.profile ?? null, start = p?.start_on ?? today, cash = data ? cashOf(data, today) : 0;
  const saved = (): Draft => (p
    ? { name: p.name, trade: p.trade ?? "", kind: p.kind, opened_on: p.opened_on ?? "", cash: asText(cash) || "0,00", reserve: asText(p.reserve), months: Object.fromEntries(Object.entries(p.billed_months).map(([m, n]) => [m, asText(n) || "0,00"])), das: "", same: p.same_income, note: p.charge_note ?? "", mode: p.tax_mode ?? "fator_r", rate: p.tax_rate ? String(p.tax_rate).replace(".", ",") : "", labore: asText(p.pro_labore), other: Object.keys(p.payroll_months ?? {}).length > 0, payroll: Object.fromEntries(Object.entries(p.payroll_months ?? {}).map(([m, n]) => [m, asText(n) || "0,00"])) }
    : { name: "", trade: "", kind: null, opened_on: "", cash: "", reserve: "", months: {}, das: "", same: null, note: "", mode: null, rate: "", labore: "", other: false, payroll: {} });
  const [v, setV] = useState<Draft>(saved);
  /** redo: respondendo tudo de novo. dropDas: quem deixa de ser MEI não paga mais o DAS. */
  const [redo, setRedo] = useState(false), [dropDas, setDropDas] = useState(true);
  const cashText = useRef(v.cash);
  const [at, setAt] = useState(0), [back, setBack] = useState(false), [error, setError] = useState<string | null>(null), [saving, setSaving] = useState(false);
  const title = useRef<HTMLHeadingElement>(null), moved = useRef(false);
  useEffect(() => { if (moved.current) title.current?.focus({ preventScroll: true }); }, [at]);
  const set = (x: Partial<Draft>) => { setV((o) => ({ ...o, ...x })); setError(null); };
  const pj = v.kind === "pj", last = start.slice(0, 7);
  const months = (pj ? Array.from({ length: 14 }, (_, i) => addMonths(last, i - 13)) : monthsUntil(start)).filter((m) => !v.opened_on || m >= v.opened_on.slice(0, 7));
  const steps: Step[] = pj ? PJ_STEPS : v.kind === "outro" ? ["name", "kind", "cash", "income"] : ["name", "kind", "cash", "months", ...(p ? [] : ["das" as const]), "income"];
  const das = p?.kind === "mei" && v.kind && v.kind !== "mei" ? data!.fixed.find((f) => f.category === "Impostos" && /\bDAS\b/.test(f.name) && !f.end_month) : undefined;

  /** Meses em que o pró-labore ainda pesa no imposto. O atual segue o valor de cima. */
  const payrollMonths = Array.from({ length: 14 }, (_, i) => addMonths(today.slice(0, 7), i - 14)).filter((m) => !v.opened_on || m >= v.opened_on.slice(0, 7));
  const rateOf = (t: string) => { const n = Number(t.trim().replace("%", "").replace(",", ".")); return t.trim() && Number.isFinite(n) && n > 0 && n <= 100 ? Math.round(n * 100) / 100 : null; };
  const text = (s: Step) => (pj && PJ_TEXT[s]) || TEXT[s];

  const problem = (s: Step, x: Draft): string | null => {
    if (s === "name" && !x.name.trim()) return "Escreva o nome do negócio.";
    if (s === "kind") return !x.kind ? "Escolha uma das opções." : x.opened_on > today ? "A abertura não pode ser depois de hoje." : null;
    if (s === "cash") return (!p || x.cash !== cashText.current) && amountOf(x.cash) === null ? "Confira quanto o negócio tem hoje." : amountOf(x.reserve) === null ? "Confira o valor da reserva." : null;
    if (s === "tax") return !x.mode ? "Escolha uma das opções." : x.mode === "fixed" && rateOf(x.rate) === null ? "Informe a alíquota, entre 0 e 100." : null;
    if (s === "labore") return amountOf(x.labore) === null ? "Confira o pró-labore." : x.other && payrollMonths.some((m) => amountOf(x.payroll[m] ?? "") === null) ? "Confira o pró-labore dos meses." : null;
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
    const labore = pj ? amountOf(x.labore)! : 0;
    const told = x.other ? Object.fromEntries(payrollMonths.filter((m) => x.payroll[m]?.trim()).map((m) => [m, amountOf(x.payroll[m])!])) : {};
    // Só o PJ grava estas colunas: quem é MEI não depende delas.
    const extra = pj ? { pro_labore: labore, payroll_months: p?.kind === "pj" ? keepPayroll({ ...p, payroll_months: told }, labore, today) : told, tax_mode: x.mode!, tax_rate: x.mode === "fixed" ? rateOf(x.rate) : null } : {};
    const dasAmount = !data && x.kind === "mei" ? amountOf(x.das)! : 0;
    const ok = await act(async () => {
      await biz.saveProfile({ ...profile, ...extra });
      cashText.current = x.cash;
      if (das && dropDas) {
        const month = today.slice(0, 7);
        // O que já venceu continua em A pagar.
        try { await biz.endFixed(das.id, lateMonths(data!, das, today).includes(month) ? month : addMonths(month, -1)); }
        catch { toast({ title: "O DAS do MEI não foi encerrado", description: "O cadastro está pronto. Encerre o DAS em A pagar.", variant: "destructive" }); }
      }
      if (!dasAmount) return;
      const f = { name: "DAS do MEI", category: "Impostos", amount: dasAmount, due_day: 20, business_day: true, subscription: false, end_month: null }, month = today.slice(0, 7);
      try { await biz.saveFixed({ ...f, start_month: fixedDue(f, month) >= today ? month : addMonths(month, 1) }); }
      catch { toast({ title: "O DAS não foi salvo", description: "O cadastro está pronto. Cadastre o DAS em A pagar.", variant: "destructive" }); }
    }, "Cadastro salvo");
    setSaving(false);
    if (ok && redo) navigate(businessPath("home"));
  };
  const restart = (on: boolean) => { const x = saved(); cashText.current = x.cash; setV(x); setDropDas(true); setError(null); setBack(false); setAt(0); setRedo(on); window.scrollTo({ top: 0 }); };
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
        <Field label="O que faz" htmlFor="biz-trade"><Input id="biz-trade" maxLength={60} autoComplete="off" placeholder={pj ? "Design, programação, consultoria" : "Confeitaria, eletricista, loja"} value={v.trade} onChange={(e) => set({ trade: e.target.value })} /></Field>
      </div>
    );
    if (s === "kind") return (
      <div className="space-y-2">
        <Option on={v.kind === "mei"} title="Sou MEI" sub="Tem teto de faturamento por ano e paga o DAS." onClick={() => set({ kind: "mei" })} />
        <Option on={v.kind === "pj"} title="Trabalho PJ" sub="Emito nota pela minha empresa para um ou mais clientes, por contrato." onClick={() => set({ kind: "pj" })} />
        <Option on={v.kind === "outro"} title="Tenho outro tipo de negócio" sub="Outra empresa, ou ainda sem CNPJ." onClick={() => set({ kind: "outro", opened_on: "" })} />
        {pj && <Field className="pt-3" label="Quando abriu a empresa" hint="No primeiro ano a conta do imposto é outra."><DateInput aria-label="Quando abriu a empresa" value={v.opened_on} max={today} onChange={(e) => set({ opened_on: e.target.value })} /></Field>}
        {v.kind === "mei" && <Field className="pt-3" label="Quando abriu o MEI" hint="No ano da abertura o teto é menor, proporcional aos meses."><DateInput aria-label="Quando abriu o MEI" value={v.opened_on} max={today} onChange={(e) => set({ opened_on: e.target.value })} /></Field>}
        {das && <label className="flex min-h-11 cursor-pointer items-center justify-between gap-3 pt-3 text-[14.5px]"><span>Encerrar o DAS do MEI<span className="block text-[13px] text-muted-foreground">Sai de A pagar. O que já venceu continua lá.</span></span><Switch checked={dropDas} onCheckedChange={setDropDas} /></label>}
      </div>
    );
    if (s === "cash") return (
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="No caixa hoje (R$)" htmlFor="biz-cash" hint={edit ? "Se não bate com o banco, corrija aqui. Os lançamentos não mudam." : undefined}><Input id="biz-cash" inputMode="decimal" autoComplete="off" placeholder="0,00" value={v.cash} onChange={(e) => set({ cash: e.target.value })} /></Field>
        <Field label="Reserva (R$)" htmlFor="biz-reserve" hint="Quanto deve ficar sempre no negócio."><Input id="biz-reserve" inputMode="decimal" autoComplete="off" placeholder="0,00" value={v.reserve} onChange={(e) => set({ reserve: e.target.value })} /></Field>
      </div>
    );
    if (s === "tax") return (
      <div className="space-y-2">
        <Option on={v.mode === "fator_r"} title="Simples, e a alíquota depende do pró-labore" sub="De 6% a 15,5% na primeira faixa. Costuma ser o caso de tecnologia, design, consultoria e engenharia." onClick={() => set({ mode: "fator_r" })} />
        <Option on={v.mode === "fixed"} title="Tenho a alíquota do contador" sub="Lucro Presumido, ou outra atividade do Simples." onClick={() => set({ mode: "fixed" })} />
        {v.mode === "fixed" && <Field className="pt-3" label="Alíquota sobre a nota (%)" htmlFor="biz-rate"><Input id="biz-rate" inputMode="decimal" autoComplete="off" placeholder="16,33" className="sm:max-w-[240px]" value={v.rate} onChange={(e) => set({ rate: e.target.value })} /></Field>}
      </div>
    );
    if (s === "labore") return (
      <div className="space-y-4">
        <Field label="Pró-labore por mês (R$)" htmlFor="biz-labore" hint={edit ? "Vale a partir deste mês. Os anteriores ficam como estavam." : undefined}><Input id="biz-labore" inputMode="decimal" autoComplete="off" placeholder="0,00" className="sm:max-w-[240px]" value={v.labore} onChange={(e) => set({ labore: e.target.value })} /></Field>
        <label className="flex min-h-11 cursor-pointer items-center justify-between gap-3 text-[14.5px]">Foi outro valor em algum dos últimos meses<Switch checked={v.other} onCheckedChange={(other) => set({ other })} /></label>
        {v.other && (
          <div className="grid grid-cols-2 gap-x-3 gap-y-4 sm:grid-cols-3">
            {payrollMonths.map((m) => <Field key={m} label={cap(fmt(`${m}-01`, "MMM yyyy"))} htmlFor={`biz-pay-${m}`}><Input id={`biz-pay-${m}`} inputMode="decimal" autoComplete="off" placeholder={v.labore || "0,00"} value={v.payroll[m] ?? ""} onChange={(e) => set({ payroll: { ...v.payroll, [m]: e.target.value } })} /></Field>)}
          </div>
        )}
      </div>
    );
    if (s === "months") return (<>
      {pj && <button type="button" disabled={!months.some((m) => v.months[m]?.trim())} onClick={() => { const same = months.map((m) => v.months[m]).find((x) => x?.trim())!; set({ months: Object.fromEntries(months.map((m) => [m, v.months[m]?.trim() || m === last ? v.months[m] ?? "" : same])) }); }} className={cn(btnS, "mb-5")}>Repetir o primeiro valor nos vazios</button>}
      <div className="grid grid-cols-2 gap-x-3 gap-y-4 sm:grid-cols-3">
        {months.map((m) => {
          const label = cap(fmt(`${m}-01`, m.slice(0, 4) === start.slice(0, 4) ? "MMMM" : "MMM yyyy"));
          return <Field key={m} label={m === start.slice(0, 7) ? `${label}, até ${fmt(start, "dd/MM")}` : label} htmlFor={`biz-${m}`}><Input id={`biz-${m}`} inputMode="decimal" autoComplete="off" placeholder="0,00" value={v.months[m] ?? ""} onChange={(e) => set({ months: { ...v.months, [m]: e.target.value } })} /></Field>;
        })}
      </div>
    </>);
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

  if (p && !redo) {
    const all: Step[] = [...(v.kind === "mei" ? (["name", "kind", "cash", "months", "income", "note"] as Step[]) : pj ? [...PJ_STEPS, "note" as Step] : (["name", "kind", "cash", "income", "note"] as Step[]))];
    const submit = () => { const wrong = all.map((s) => problem(s, v)).find(Boolean); if (wrong) return setError(wrong); void save(v); };
    return (
      <form noValidate className="mx-auto max-w-3xl" onSubmit={(e) => { e.preventDefault(); submit(); }}>
        <Title title="Cadastro" sub={`Caixa contado desde ${fmt(p.start_on, "dd/MM/yyyy")}.`}><button type="button" onClick={() => restart(true)} className={btnS}><RotateCcw className="h-4 w-4" /> Refazer cadastro</button></Title>
        <div className="space-y-3">
          {all.map((s) => <section key={s} className={card}><H2>{SECTION[s] ?? text(s)[0]}</H2><p className="mb-4 mt-1 text-[13.5px] text-muted-foreground">{text(s)[1]}</p>{fields(s, true)}</section>)}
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
        <h2 ref={title} tabIndex={-1} className="text-[1.7rem] font-semibold leading-tight tracking-tight outline-none">{text(step)[0]}</h2>
        <p className="mb-6 mt-1.5 text-[15px] text-muted-foreground">{text(step)[1]}</p>
        {fields(step, false)}
      </motion.div>
      <div className="mt-6 space-y-4">
        <FormError>{error}</FormError>
        <div className="flex items-center justify-between gap-2">
          {at > 0 ? <button type="button" onClick={() => { moved.current = true; setBack(true); setError(null); setAt(at - 1); }} className={btnS}><ArrowLeft className="h-4 w-4" /> Voltar</button> : redo ? <button type="button" onClick={() => restart(false)} className={btnS}>Cancelar</button> : <span />}
          <button type="submit" disabled={saving} className={btnP}>{saving ? "Salvando..." : at === steps.length - 1 ? "Concluir" : "Continuar"}</button>
        </div>
      </div>
    </form>
  );
};
