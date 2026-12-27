import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Check, Minus, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Field, Segment } from "@/components/cards/CardFields";
import { useConfirm } from "@/components/hero/ConfirmDialog";
import { DateInput } from "@/components/hero/DateInput";
import { useNovo } from "@/components/couple/useNovo";
import { serif } from "@/components/story/chapters";
import { businessPath } from "@/components/dashboard/shell/sections";
import { cents, sumOf, type BizSave } from "@/lib/business";
import { breakView } from "@/lib/businessPj";
import { parseBRL } from "@/lib/money";
import { cn } from "@/lib/utils";
import { brl, btnP, btnS, cap, card, Choice, fmt, FormError, H2, monthName, Muted, Title, useAct, type TabProps } from "./parts";

/** Trinta dias: os pagos em verde. */
export const DayGrid = ({ days, small }: { days: number; small?: boolean }) => (
  <div role="img" aria-label={`${days} de 30 dias de folga pagos`} className={cn("grid", small ? "grid-cols-10 gap-1.5" : "grid-cols-6 gap-1.5 sm:grid-cols-10 sm:gap-2")}>
    {Array.from({ length: 30 }, (_, i) => (
      <span key={i} style={{ transitionDelay: `${i * 12}ms` }} className={cn("grid aspect-square place-items-center font-semibold tabular-nums transition-colors duration-300 motion-reduce:transition-none", small ? "rounded-[7px]" : "rounded-[14px] text-[14px] sm:text-[15px]", i < days ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground")}>{!small && i + 1}</span>
    ))}
  </div>
);
const Fact = ({ title, value, children, sub }: { title: string; value: string; sub?: React.ReactNode; children?: React.ReactNode }) => (
  <section className={cn(card, "flex flex-col")}><H2>{title}</H2><p className="mt-2.5 text-[26px] font-semibold tracking-[-.01em] tabular-nums">{value}</p>{sub && <Muted className="mt-0.5">{sub}</Muted>}{children}</section>
);

export const TimeOffTab = (t: TabProps) => {
  const { biz, d, today } = t, act = useAct(), confirm = useConfirm(), now = today.slice(0, 7), v = breakView(d, today);
  const [at, setAt] = useState(0), [form, setForm] = useState(false), [busy, setBusy] = useState(false);
  useNovo({ guardar: () => setForm(true) });
  const moves = [...d.saves].filter((s) => !s.month || Number(s.vacation) < 0 || Number(s.thirteenth) < 0).sort((a, b) => b.saved_on.localeCompare(a.saved_on));

  const save = async () => {
    if (!v || busy) return;
    setBusy(true);
    await act(() => biz.addSave({ month: now, saved_on: today, ...v.next }), `Guardado de ${monthName(now)} anotado`);
    setBusy(false);
  };
  const undo = async (s: BizSave) => {
    if (await confirm({ title: s.month ? `Desfazer o guardado de ${monthName(s.month)}?` : "Excluir esta anotação?", description: "O valor deixa de contar para férias e 13º.", confirmLabel: s.month ? "Desfazer" : "Excluir" })) void act(() => biz.removeSave(s.id), "Pronto");
  };
  const title = <Title title="Férias e 13º" sub="PJ não recebe nenhum dos dois. Aqui você guarda um pouco de cada nota."><button type="button" onClick={() => setForm(true)} className={btnS}>Já guardei ou usei</button></Title>;
  const dialog = <SaveDialog {...t} open={form} onClose={() => setForm(false)} />;
  if (!v) return (
    <>
      {title}
      <section className={cn(card, "sm:p-8")}><h2 className="text-[1.7rem] font-semibold leading-tight tracking-tight">Falta saber quanto entra</h2><Muted className="mb-5 mt-2 max-w-xl text-[15px]">Com um contrato cadastrado, o +Ctrl diz quanto guardar de cada nota e quantos dias de folga isso paga.</Muted><Link to={`${businessPath("contracts")}?novo=contrato`} className={btnP}><Plus className="h-4 w-4" /> Contrato</Link></section>
      {dialog}
    </>
  );
  const pick = v.months[at], year = now.slice(0, 4), first = [d.profile.start_on.slice(0, 7), ...d.saves.flatMap((s) => s.month ?? [])].sort()[0];
  const list = Array.from({ length: Number(now.slice(5)) }, (_, i) => `${year}-${String(i + 1).padStart(2, "0")}`).filter((m) => m >= first), share = v.thirteenthGoal ? Math.min(100, Math.max(0, (v.saved.thirteenth / v.thirteenthGoal) * 100)) : 0;
  const thisYear = sumOf(d.saves.filter((s) => (s.month ?? s.saved_on).slice(0, 4) === year), (s) => Number(s.vacation) + Number(s.thirteenth)), pays = v.split.inss + v.split.ir + v.split.costs;
  return (
    <>
      {title}
      <div className="space-y-3">
        <section className={cn(card, "grid items-center gap-x-12 gap-y-6 sm:p-8 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]")}>
          <div className="min-w-0">
            <p className="text-[13.5px] text-muted-foreground">Se você parar em {monthName(pick.month)}</p>
            <p aria-live="polite" className="mt-3 text-[3.4rem] leading-[.95] tracking-[-.02em] sm:text-[4.7rem]" style={serif}>{pick.days === 1 ? "1 dia pago" : `${pick.days} dias pagos`}</p>
            <Muted className="mt-3.5 text-[15px]">{pick.days >= 30 ? "As férias inteiras já estarão pagas." : pick.days === 29 ? "O outro dia fica sem pagamento." : `Os outros ${30 - pick.days} dias ficam sem pagamento.`}{at > 0 && pick.days < 30 && ` Conta com ${brl(v.base)} de notas por mês até lá.`}</Muted>
            <p className="mb-2.5 mt-6 text-[13.5px] text-muted-foreground">Quando você quer parar?</p>
            <Choice<number> label="Mês das férias" value={at} onChange={setAt} options={v.months.map((m, i) => [i, cap(monthName(m.month))])} className="grid max-w-[420px] grid-cols-3" />
          </div>
          <DayGrid days={pick.days} />
        </section>
        <div className="grid gap-3 md:grid-cols-3">
          <Fact title={v.nextMonth === now ? `Para guardar em ${monthName(now)}` : "Próximo valor a guardar"} value={brl(v.split.save)} sub={v.split.save ? <>{v.nextMonth !== now && `Em ${monthName(v.nextMonth)}. `}{brl(v.next.vacation)} para as férias e {brl(v.next.thirteenth)} para o 13º.</> : "Neste valor de nota não sobra para guardar."}>
            {v.nextMonth === now && v.split.save > 0 && <button type="button" disabled={busy} onClick={() => void save()} className={cn(btnP, "mt-4 self-start")}><Check className="h-4 w-4" /> Já guardei</button>}
          </Fact>
          <Fact title="Seu 13º" value={brl(v.saved.thirteenth)} sub={<>de {brl(v.thirteenthGoal)}.</>}>
            <div role="progressbar" aria-label="13º guardado" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(share)} className="mt-4 h-3 overflow-hidden rounded-full bg-secondary"><div className="h-full rounded-full bg-primary transition-[width] duration-500" style={{ width: `${share}%` }} /></div>
          </Fact>
          <Fact title="Quanto custa parar 30 dias" value={brl(v.cost)} sub={v.cost ? <>{brl(v.split.mine)} para você e {brl(pays)} de INSS e contas da empresa, que chegam mesmo sem nota{v.split.paidShare > 0 && ", menos o que o cliente paga nas férias"}.</> : "O cliente paga o mês de férias."} />
        </div>
        <section className={card}>
          <div className="flex items-baseline justify-between gap-3"><H2>Guardado em {year}</H2><span className="text-[16px] font-semibold tabular-nums">{brl(thisYear)}</span></div>
          <ul className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
            {list.map((m) => {
              const s = d.saves.find((x) => x.month === m), sum = s ? cents(Number(s.vacation) + Number(s.thirteenth)) : 0;
              return <li key={m}>{s
                ? <button type="button" onClick={() => void undo(s)} aria-label={`${cap(monthName(m))}: ${brl(sum)} guardados. Desfazer`} className="flex min-h-[58px] w-full items-center gap-2.5 rounded-2xl bg-secondary px-3.5 text-left text-[14px] transition-colors hover:bg-foreground/15"><Check className="h-4 w-4 shrink-0 text-primary" strokeWidth={2.6} /><span className="min-w-0">{cap(monthName(m))}<span className="block text-[12.5px] tabular-nums text-muted-foreground">{brl(sum)}</span></span></button>
                : <span className="flex min-h-[58px] items-center gap-2.5 rounded-2xl px-3.5 text-[14px] text-muted-foreground shadow-[inset_0_0_0_1px_#2e2e2e]"><Minus className="h-4 w-4 shrink-0" />{cap(monthName(m))}</span>}</li>;
            })}
          </ul>
          {moves.length > 0 && <ul className="mt-3">{moves.map((s) => {
            const sum = cents(Number(s.vacation) + Number(s.thirteenth)), both = !!Number(s.thirteenth) && !!Number(s.vacation), what = both ? "Férias e 13º" : Number(s.thirteenth) ? "13º" : "Férias";
            return <li key={s.id} className="flex items-center gap-3 py-1.5 text-[14.5px]"><span className="min-w-0 flex-1">{what}<span className="block text-[13px] text-muted-foreground">{sum < 0 ? "Usado" : "Guardado"} em {fmt(s.saved_on, "dd/MM/yyyy")}</span></span><span className={cn("font-semibold tabular-nums", sum > 0 && "text-primary")}>{sum < 0 ? "− " : "+ "}{brl(Math.abs(sum))}</span><button type="button" onClick={() => void undo(s)} aria-label="Excluir esta anotação" className={cn(btnS, "w-11 px-0")}><Trash2 className="h-4 w-4" /></button></li>;
          })}</ul>}
          <Muted className="mt-3.5 text-[13px]">O +Ctrl só anota. O dinheiro fica na conta ou no investimento que você escolher, e sai do valor livre para retirar.</Muted>
        </section>
      </div>
      {dialog}
    </>
  );
};

/** Anota o que já estava guardado antes do +Ctrl, um valor por fora, ou o uso do dinheiro. */
const SaveDialog = ({ biz, d, today, open, onClose }: TabProps & { open: boolean; onClose: () => void }) => {
  const act = useAct();
  const [type, setType] = useState<"in" | "out">("in"), [vacation, setVacation] = useState(""), [thirteenth, setThirteenth] = useState(""), [on, setOn] = useState(today), [error, setError] = useState<string | null>(null), [saving, setSaving] = useState(false);
  useEffect(() => { if (open) { setType("in"); setVacation(""); setThirteenth(""); setOn(today); setError(null); setSaving(false); } }, [open, today]);
  const read = (x: string) => (x.trim() ? parseBRL(x) : 0), saved = { vacation: sumOf(d.saves, (s) => s.vacation), thirteenth: sumOf(d.saves, (s) => s.thirteenth) };
  const submit = async () => {
    if (saving) return;
    const a = read(vacation), b = read(thirteenth);
    if (a === null || b === null) return setError("Confira os valores.");
    if (!a && !b) return setError("Informe um dos valores.");
    if (!on || on > today) return setError("Escolha um dia até hoje.");
    if (type === "out" && (a > saved.vacation || b > saved.thirteenth)) return setError(`Há ${brl(saved.vacation)} para férias e ${brl(saved.thirteenth)} para o 13º.`);
    const sign = type === "in" ? 1 : -1;
    setSaving(true);
    const ok = await act(() => biz.addSave({ month: null, saved_on: on, vacation: a * sign, thirteenth: b * sign }), "Anotado");
    setSaving(false);
    if (ok) onClose();
  };
  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="sm:max-w-[420px]">
        <DialogHeader><DialogTitle>Férias e 13º</DialogTitle><DialogDescription>{type === "in" ? "O que você já tinha guardado, ou um valor por fora do mês." : "O que você tirou do guardado para descansar ou no fim do ano."}</DialogDescription></DialogHeader>
        <form noValidate className="space-y-4 pt-1" onSubmit={(e) => { e.preventDefault(); void submit(); }}>
          <Segment label="O que aconteceu" value={type} onChange={(x) => { setType(x); setError(null); }} options={[["in", "Guardei"], ["out", "Usei"]]} />
          <div className="grid grid-cols-2 gap-3">
            <Field label="Férias (R$)" htmlFor="sv-a"><Input id="sv-a" inputMode="decimal" autoComplete="off" placeholder="0,00" value={vacation} onChange={(e) => { setVacation(e.target.value); setError(null); }} /></Field>
            <Field label="13º (R$)" htmlFor="sv-b"><Input id="sv-b" inputMode="decimal" autoComplete="off" placeholder="0,00" value={thirteenth} onChange={(e) => { setThirteenth(e.target.value); setError(null); }} /></Field>
          </div>
          <Field label="Dia"><DateInput aria-label="Dia" value={on} max={today} onChange={(e) => { setOn(e.target.value); setError(null); }} /></Field>
          {type === "out" && <Muted className="text-[13px]">Para levar o dinheiro para o Meu espaço, registre também a retirada.</Muted>}
          <FormError>{error}</FormError>
          <div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={onClose}>Cancelar</Button><Button type="submit" disabled={saving}>{saving ? "Salvando..." : "Salvar"}</Button></div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
