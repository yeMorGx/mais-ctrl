import { useEffect, useState } from "react";
import { DateInput } from "@/components/hero/DateInput";
import { Field, Segment } from "@/components/cards/CardFields";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import type { CoupleStore } from "@/hooks/useCoupleMoney";
import type { LifeChange } from "@/hooks/useCoupleLife";
import type { Outing, Place } from "@/lib/coupleLife";
import { FormDialog, type Save } from "./CoupleDialogs";
import { Hearts } from "./gift";
import type { SaveLife } from "./life";
import { PersonPick } from "./parts";

/** Como foi: fecha o encontro, carimba o lugar e, se quiserem, leva o gasto para as contas do casal. */
export const VisitDialog = ({ what, store, today, save, saveMoney, onClose, onDone }: {
  what: { outing: Outing | null; place: Place | null } | null; store: CoupleStore; today: string; save: SaveLife; saveMoney: Save; onClose: () => void; onDone?: (p: Place | null) => void;
}) => {
  const [f, setF] = useState({ on: today, rating: 0, again: "yes" as "yes" | "no", amount: "", payer: null as string | null, bill: true });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!what) return;
    setError(null);
    const { outing, place } = what;
    setF({ on: outing && outing.scheduled_on < today ? outing.scheduled_on : today, rating: 0, again: "yes", amount: outing?.amount ? String(outing.amount) : place?.price ? String(place.price) : "", payer: outing?.payer ?? store.me?.id ?? null, bill: true });
    // Preenche só quando a janela abre.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [what]);
  const set = (p: Partial<typeof f>) => { setF((x) => ({ ...x, ...p })); setError(null); };
  if (!what) return null;
  const { outing, place } = what;
  const title = outing?.title ?? place?.name ?? "";
  const amount = f.amount === "" ? 0 : Number(f.amount.replace(",", "."));

  const submit = async () => {
    if (!f.on || f.on > today) return setError("A data precisa ser hoje ou antes.");
    if (!(amount >= 0)) return setError("O valor precisa ser um número.");
    if (place && !f.rating) return setError("Dê uma nota de 1 a 5 corações.");
    setBusy(true);
    const changes: LifeChange[] = [];
    if (outing) changes.push({ op: "update", in: "outings", id: outing.id, row: { done_at: new Date().toISOString(), scheduled_on: f.on, amount, payer: f.payer } });
    if (place) changes.push({ op: "update", in: "places", id: place.id, row: { visited_on: f.on, rating: f.rating, again: f.again === "yes" } });
    const ok = await save(changes, "");
    if (ok && f.bill && amount > 0) {
      const id = crypto.randomUUID(), month = `${f.on.slice(0, 8)}01`;
      const payer = f.payer ?? store.me?.id ?? null;
      await saveMoney([
        { op: "insert", in: "bills", row: { id, name: title.slice(0, 60), category: place?.kind === "eat" ? "Restaurante" : "Lazer", amount, due_day: Number(f.on.slice(8, 10)), varies: false, payer, every_months: 1, start_month: month, end_month: month, split: null, owner_pct: null, source_id: null, website: null } },
        { op: "insert", in: "months", row: { bill_id: id, month, amount, paid_at: new Date().toISOString(), paid_by: payer } },
      ], "O gasto entrou em Contas");
    }
    setBusy(false);
    if (ok) { onClose(); onDone?.(place); }
  };
  return (
    <FormDialog open onClose={onClose} title="Como foi?" hint={title} error={error} saving={busy} submit={submit} action={place ? "Carimbar" : "Guardar"}>
      {place && (
        <>
          <Hearts value={f.rating} onChange={(rating) => set({ rating })} className="justify-center" />
          <Field label="Voltariam?"><Segment label="Voltariam?" value={f.again} onChange={(again) => set({ again })} options={[["yes", "Com certeza"], ["no", "Uma vez bastou"]]} /></Field>
        </>
      )}
      <div className="grid grid-cols-2 gap-3">
        <Field label="Quando" htmlFor="cv-on"><DateInput id="cv-on" aria-label="Quando" max={today} value={f.on} onChange={(e) => set({ on: e.target.value })} /></Field>
        <Field label="Quanto deu (R$)" htmlFor="cv-amount"><Input id="cv-amount" type="number" step="0.01" min={0} placeholder="0,00" value={f.amount} onChange={(e) => set({ amount: e.target.value })} /></Field>
      </div>
      {amount > 0 && (
        <>
          <Field label="Quem pagou"><PersonPick label="Quem pagou" people={store.people} value={f.payer ?? store.me?.id ?? null} onChange={(payer) => set({ payer })} /></Field>
          <label className="flex items-center justify-between gap-3 rounded-xl bg-secondary/60 px-4 py-3 text-[14.5px] font-medium">Colocar nas contas do mês<Switch checked={f.bill} onCheckedChange={(bill) => set({ bill })} /></label>
        </>
      )}
    </FormDialog>
  );
};
