import { useEffect, useRef, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Field } from "@/components/cards/CardFields";
import { useConfirm } from "@/components/hero/ConfirmDialog";
import { DateInput } from "@/components/hero/DateInput";
import { HeroSelect } from "@/components/hero/HeroSelect";
import { addMonths, BIZ_CATEGORIES, fixedDue, lateMonths, type BizFixed, type OpenBill } from "@/lib/business";
import { parseBRL } from "@/lib/money";
import { tv } from "@/i18n/values";
import { asText, CashDayNote, fmt, FormError, monthName, useAct, type TabProps } from "./parts";

/** Conta que se repete todo mês: aluguel, luz, DAS, assinatura. */
export const FixedDialog = ({ biz, d, today, open, fixed, onClose, top }: TabProps & { open: boolean; fixed: BizFixed | null; onClose: () => void; top?: ReactNode }) => {
  const act = useAct(), confirm = useConfirm(), month = today.slice(0, 7);
  const draft = () => ({ name: fixed?.name ?? "", category: fixed?.category ?? "Aluguel", amount: asText(fixed?.amount), due_day: fixed ? String(fixed.due_day) : "", business_day: fixed?.business_day ?? false, subscription: fixed?.subscription ?? false });
  const [v, setV] = useState(draft), [error, setError] = useState<string | null>(null), [saving, setSaving] = useState(false);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (open) { setV(draft()); setError(null); setSaving(false); } }, [open, fixed?.id]);
  const set = (p: Partial<typeof v>) => { setV((x) => ({ ...x, ...p })); setError(null); };
  const day = Number(v.due_day), okDay = Number.isInteger(day) && day >= 1 && day <= 31;
  /** Se o dia deste mês já passou, a primeira conta é a do mês que vem. */
  const first = okDay && fixedDue({ due_day: day, business_day: v.business_day }, month) < today ? addMonths(month, 1) : month;

  const submit = async () => {
    if (saving) return;
    const amount = parseBRL(v.amount), name = v.name.trim();
    if (!name) return setError("Diga o que é a conta.");
    if (!amount) return setError("Informe o valor.");
    if (!okDay) return setError("O dia vai de 1 a 31.");
    setSaving(true);
    const ok = await act(() => biz.saveFixed({ id: fixed?.id, name, category: v.category, amount, due_day: day, business_day: v.business_day, subscription: v.subscription, start_month: fixed?.start_month ?? first, end_month: fixed?.end_month ?? null }), fixed ? "Mudança salva" : "Conta fixa salva");
    setSaving(false);
    if (ok) onClose();
  };
  const end = async () => {
    if (!fixed) return;
    const paid = d.entries.some((e) => e.fixed_id === fixed.id && e.fixed_month === month), late = lateMonths(d, fixed, today);
    if (!(await confirm({ title: `Encerrar ${fixed.name}?`, description: "Ela sai das próximas contas. O que já foi pago continua no histórico.", confirmLabel: "Encerrar" }))) return;
    // O que já venceu continua sendo dívida, a não ser que a pessoa diga que não deve.
    const drop = late.length > 0 && await confirm({
      title: late.length === 1 ? `A conta de ${monthName(late[0])} já venceu. Ainda vai pagar?` : `${late.length} contas já venceram. Ainda vai pagar?`,
      description: "Se ainda vai pagar, continua em A pagar.", confirmLabel: "Não devo", cancelLabel: "Vou pagar",
    });
    const last = drop ? addMonths(late[0], -1) : paid || late.includes(month) ? month : addMonths(month, -1);
    if (await act(() => biz.endFixed(fixed.id, last), "Conta encerrada", () => biz.saveFixed({ ...fixed, end_month: fixed.end_month }))) onClose();
  };
  const toggle = (key: "business_day" | "subscription", title: string) => (
    <label className="flex min-h-11 cursor-pointer items-center justify-between gap-3 text-[14.5px]">{title}<Switch checked={v[key]} onCheckedChange={(on) => set({ [key]: on })} /></label>
  );
  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-[460px]">
        <DialogHeader><DialogTitle>{fixed ? "Conta fixa" : "Nova conta"}</DialogTitle><DialogDescription>{fixed ? "O valor novo vale para os meses que ainda não foram pagos." : "Aparece em A pagar todo mês, até você encerrar."}</DialogDescription></DialogHeader>
        {!fixed && top}
        <form noValidate className="space-y-4 pt-1" onSubmit={(e) => { e.preventDefault(); void submit(); }}>
          <Field label="O que é" htmlFor="fixed-name"><Input id="fixed-name" maxLength={80} autoComplete="off" placeholder="Aluguel, luz, sistema" value={v.name} onChange={(e) => set({ name: e.target.value })} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Valor (R$)" htmlFor="fixed-amount"><Input id="fixed-amount" inputMode="decimal" autoComplete="off" placeholder="0,00" value={v.amount} onChange={(e) => set({ amount: e.target.value })} /></Field>
            <Field label="Vence todo dia" htmlFor="fixed-day"><Input id="fixed-day" inputMode="numeric" maxLength={2} autoComplete="off" placeholder="1 a 31" value={v.due_day} onChange={(e) => set({ due_day: e.target.value.replace(/\D/g, "") })} /></Field>
          </div>
          <Field label="Tipo"><HeroSelect aria-label="Tipo" value={v.category} onChange={(category) => set({ category })} options={BIZ_CATEGORIES.out.map((c) => ({ value: c, label: tv(c) }))} /></Field>
          <div className="rounded-2xl bg-secondary/60 px-4 py-1.5">{toggle("business_day", "Em fim de semana ou feriado, vai para o próximo dia útil")}{toggle("subscription", "É uma assinatura")}</div>
          {!fixed && okDay && <p className="text-[13px] text-muted-foreground">A primeira conta é a de {monthName(first)}.</p>}
          <FormError>{error}</FormError>
          <div className="flex justify-end gap-2">
            {fixed && <Button type="button" variant="ghost" className="mr-auto text-destructive" onClick={() => void end()}>Encerrar</Button>}
            <Button type="button" variant="outline" onClick={onClose}>Cancelar</Button><Button type="submit" disabled={saving}>{saving ? "Salvando..." : "Salvar"}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

/** Paga a conta fixa ou o imposto de um mês com outro valor ou em outro dia. */
export const PayFixedDialog = ({ biz, d, today, bill, onClose }: TabProps & { bill: OpenBill | null; onClose: () => void }) => {
  const act = useAct();
  const [amount, setAmount] = useState(""), [on, setOn] = useState(today), [error, setError] = useState<string | null>(null), [saving, setSaving] = useState(false);
  /** Mantém o texto enquanto a janela fecha. */
  const last = useRef(bill);
  if (bill) last.current = bill;
  const b = bill ?? last.current;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (bill) { setAmount(asText(bill.amount)); setOn(today); setError(null); setSaving(false); } }, [bill?.key]);
  if (!b?.month) return null;
  const submit = async () => {
    if (saving) return;
    const value = parseBRL(amount);
    if (!value) return setError("Informe o valor.");
    if (!on || on > today || on < d.profile.start_on) return setError(`Escolha um dia entre ${fmt(d.profile.start_on, "dd/MM/yyyy")} e hoje.`);
    setSaving(true);
    const ok = await act(() => biz.payBill(b, on, value), "Conta paga");
    setSaving(false);
    if (ok) onClose();
  };
  return (
    <Dialog open={!!bill} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="sm:max-w-[420px]">
        <DialogHeader><DialogTitle>{b.title}</DialogTitle><DialogDescription>{b.tax ? "O +Ctrl calculou este valor. Se a guia vier com outro, troque aqui." : <>Conta de {monthName(b.month)}. O valor muda só neste mês.</>}</DialogDescription></DialogHeader>
        <form noValidate className="space-y-4 pt-1" onSubmit={(e) => { e.preventDefault(); void submit(); }}>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Valor pago (R$)" htmlFor="pay-amount"><Input id="pay-amount" inputMode="decimal" autoComplete="off" value={amount} onChange={(e) => { setAmount(e.target.value); setError(null); }} /></Field>
            <Field label="Pago em"><DateInput aria-label="Pago em" value={on} min={d.profile.start_on} max={today} onChange={(e) => { setOn(e.target.value); setError(null); }} /></Field>
          </div>
          <CashDayNote d={d} on={on} />
          <FormError>{error}</FormError>
          <div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={onClose}>Cancelar</Button><Button type="submit" disabled={saving}>{saving ? "Salvando..." : "Paguei"}</Button></div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
