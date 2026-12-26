import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/cards/CardFields";
import { DateInput } from "@/components/hero/DateInput";
import { HeroSelect } from "@/components/hero/HeroSelect";
import { tv } from "@/i18n/values";
import { COST_CATEGORIES, isoDay, type RunCost } from "@/lib/runs";

const empty = () => ({ amount: "", category: COST_CATEGORIES[0], date: isoDay(new Date()), note: "" });

export const CostDialog = ({ open, onClose, bike, onSave }: { open: boolean; onClose: () => void; bike: boolean; onSave: (c: Omit<RunCost, "id">) => Promise<boolean> }) => {
  const [d, setD] = useState(empty);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  useEffect(() => { if (open) { setD(empty()); setError(null); } }, [open]);
  const set = (p: Partial<ReturnType<typeof empty>>) => { setD((v) => ({ ...v, ...p })); setError(null); };
  const submit = async () => {
    const amount = Number(d.amount);
    if (!(amount > 0)) return setError("Informe o valor.");
    if (!d.date || d.date > isoDay(new Date())) return setError("Escolha um dia até hoje.");
    setSaving(true);
    const ok = await onSave({ spent_on: d.date, category: d.category, amount, note: d.note.trim() || null });
    setSaving(false);
    if (ok) onClose();
  };
  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="sm:max-w-[420px]">
        <DialogHeader>
          <DialogTitle>Gasto do trabalho</DialogTitle>
          <DialogDescription>{bike ? "Sai do que sobrou no mês." : "Sai do que sobrou no mês. O combustível não precisa: ele já é calculado pelos km."}</DialogDescription>
        </DialogHeader>
        <form noValidate className="space-y-4 pt-1" onSubmit={(e) => { e.preventDefault(); submit(); }}>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Valor (R$)" htmlFor="cost-amount"><Input id="cost-amount" type="number" step="0.01" min={0} placeholder="0,00" value={d.amount} onChange={(e) => set({ amount: e.target.value })} /></Field>
            <Field label="Dia"><DateInput aria-label="Dia do gasto" value={d.date} max={isoDay(new Date())} onChange={(e) => set({ date: e.target.value })} /></Field>
          </div>
          <Field label="Com o quê"><HeroSelect aria-label="Com o quê" value={d.category} onChange={(category) => set({ category })} options={COST_CATEGORIES.map((c) => ({ value: c, label: tv(c) }))} /></Field>
          <Field label="Observação" htmlFor="cost-note"><Input id="cost-note" maxLength={120} autoComplete="off" placeholder="Opcional" value={d.note} onChange={(e) => set({ note: e.target.value })} /></Field>
          {error && <p role="alert" className="rounded-xl bg-destructive/10 px-3.5 py-2.5 text-[13.5px]">{error}</p>}
          <div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={onClose}>Cancelar</Button><Button type="submit" disabled={saving}>{saving ? "Salvando..." : "Anotar gasto"}</Button></div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
