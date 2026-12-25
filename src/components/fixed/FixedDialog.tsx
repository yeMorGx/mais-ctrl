import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Field } from "@/components/cards/CardFields";
import { HeroSelect } from "@/components/hero/HeroSelect";
import type { Change } from "@/hooks/useCardActivity";
import { EMPTY_FIXED, FIXED_CATEGORIES, FIXED_IDEAS, setFixedAmount, fixedIn, type FixedDraft, type FixedMonthRow, type FixedRow } from "@/lib/fixedExpenses";
import type { UserCard } from "@/lib/userCards";
import { cn } from "@/lib/utils";
import { fromFixed, offerToCouple } from "@/lib/coupleOffer";

const NO_CARD = "__nenhum";

/** Cadastro e edição de um gasto fixo. Quando o valor muda todo mês, dá para ajustar o do mês aberto. */
export const FixedDialog = ({ open, onClose, editing, idea, month, monthName, months, cards, onSave }: {
  open: boolean; onClose: () => void; editing: FixedRow | null; idea?: (typeof FIXED_IDEAS)[number] | null;
  month: string; monthName: string; months: FixedMonthRow[]; cards: UserCard[]; onSave: (changes: Change[], done: string) => Promise<boolean>;
}) => {
  const [d, setD] = useState<FixedDraft>(EMPTY_FIXED);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const set = (p: Partial<FixedDraft>) => { setD((v) => ({ ...v, ...p })); setError(null); };

  useEffect(() => {
    if (!open) return;
    setError(null);
    setD(editing ? {
      name: editing.name, category: editing.category, amount: String(editing.amount), due_day: String(editing.due_day), varies: editing.varies, card_id: editing.card_id,
      month_amount: String(fixedIn(editing, months, month)?.amount ?? editing.amount),
    } : { ...EMPTY_FIXED, ...(idea ? { name: idea.name, category: idea.category, varies: !!idea.varies } : {}) });
    // Preenche só quando a janela abre.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const submit = async () => {
    const [amount, day, own] = [Number(d.amount), Number(d.due_day), Number(d.month_amount)];
    if (!d.name.trim()) return setError("Dê um nome ao gasto.");
    if (!(amount > 0)) return setError("Informe o valor.");
    if (!Number.isInteger(day) || day < 1 || day > 31) return setError("O dia do vencimento vai de 1 a 31.");
    if (editing && d.varies && !(own > 0)) return setError(`Informe o valor de ${monthName}.`);
    const row = { name: d.name.trim(), category: d.category, amount, due_day: day, varies: d.varies, card_id: d.card_id };
    const id = crypto.randomUUID();
    const changes: Change[] = editing ? [{ op: "update", in: "fixed", id: editing.id, row: { ...row, updated_at: new Date().toISOString() } }]
      : [{ op: "insert", in: "fixed", row: { id, ...row, start_month: month, end_month: null } }];
    if (editing && d.varies && own !== fixedIn(editing, months, month)?.amount) changes.push(setFixedAmount(editing, months, month, own));
    setSaving(true);
    const ok = await onSave(changes, editing ? "Gasto atualizado" : "Gasto fixo adicionado");
    setSaving(false);
    if (ok) onClose();
    if (ok && !editing) offerToCouple(fromFixed({ id, ...row }, month));
  };

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-[460px]">
        <DialogHeader>
          <DialogTitle>{editing ? "Editar gasto fixo" : "Novo gasto fixo"}</DialogTitle>
          <DialogDescription>{editing ? "As mudanças valem para os meses que ainda não foram pagos." : `Conta que se repete todo mês, a partir de ${monthName}.`}</DialogDescription>
        </DialogHeader>
        <form noValidate className="space-y-4 pt-1" onSubmit={(e) => { e.preventDefault(); submit(); }}>
          {!editing && (
            <div className="flex flex-wrap gap-1.5">
              {FIXED_IDEAS.map((i) => (
                <button key={i.name} type="button" onClick={() => set({ name: i.name, category: i.category, varies: !!i.varies })}
                  className={cn("h-8 rounded-full px-3 text-[13px] font-medium transition-colors", d.name === i.name ? "bg-primary/15 text-primary" : "bg-secondary text-muted-foreground hover:text-foreground")}>{i.name}</button>
              ))}
            </div>
          )}
          <Field label="Nome" htmlFor="fixed-name"><Input id="fixed-name" maxLength={60} autoComplete="off" placeholder="Ex.: Aluguel" value={d.name} onChange={(e) => set({ name: e.target.value })} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label={d.varies ? "Valor médio (R$)" : "Valor (R$)"} htmlFor="fixed-amount"><Input id="fixed-amount" type="number" step="0.01" min={0} placeholder="0,00" value={d.amount} onChange={(e) => set({ amount: e.target.value })} /></Field>
            <Field label="Vence dia" htmlFor="fixed-day"><Input id="fixed-day" type="number" min={1} max={31} placeholder="10" value={d.due_day} onChange={(e) => set({ due_day: e.target.value })} /></Field>
          </div>
          <div className={cn("grid gap-3", cards.length > 0 && "sm:grid-cols-2")}>
            <Field label="Categoria"><HeroSelect aria-label="Categoria" value={d.category} onChange={(category) => set({ category })} options={FIXED_CATEGORIES.map((c) => ({ value: c, label: c }))} /></Field>
            {cards.length > 0 && (
              <Field label="Cobrado em cartão">
                <HeroSelect aria-label="Cobrado em cartão" value={d.card_id ?? NO_CARD} onChange={(v) => set({ card_id: v === NO_CARD ? null : v })}
                  options={[{ value: NO_CARD, label: "Não" }, ...cards.map((c) => ({ value: c.id, label: `${c.name} · ${c.last4}` }))]} />
              </Field>
            )}
          </div>
          <label className="flex items-center justify-between gap-3 rounded-xl bg-secondary/60 px-4 py-3 text-sm">
            <span>O valor muda todo mês<span className="block text-xs text-muted-foreground">Como luz e água. Você ajusta o valor de cada mês.</span></span>
            <Switch checked={d.varies} onCheckedChange={(varies) => set({ varies })} />
          </label>
          {editing && d.varies && (
            <Field label={`Valor de ${monthName} (R$)`} htmlFor="fixed-month"><Input id="fixed-month" type="number" step="0.01" min={0} value={d.month_amount} onChange={(e) => set({ month_amount: e.target.value })} /></Field>
          )}
          {error && <p role="alert" className="rounded-xl bg-destructive/10 px-3.5 py-2.5 text-[13.5px]">{error}</p>}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={onClose}>Cancelar</Button>
            <Button type="submit" disabled={saving}>{saving ? "Salvando..." : editing ? "Salvar" : "Adicionar"}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
