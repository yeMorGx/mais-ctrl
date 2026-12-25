import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Slider } from "@heroui/react";
import { Check } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Field, Segment } from "@/components/cards/CardFields";
import { SubscriptionLogo } from "@/components/dashboard/SubscriptionLogo";
import { FixedIcon } from "@/components/fixed/FixedIcon";
import { DateInput } from "@/components/hero/DateInput";
import { HeroSelect } from "@/components/hero/HeroSelect";
import { useAuth } from "@/hooks/useAuth";
import type { CoupleChange, CoupleStore } from "@/hooks/useCoupleMoney";
import { supabase } from "@/integrations/supabase/client";
import { billIn, COUPLE_CATEGORIES, isOnce, SPLIT_LABEL, type CoupleBill, type CoupleIncome, type CoupleSplit, type SplitMode } from "@/lib/couple";
import { cn } from "@/lib/utils";
import { brl, FormError, monthName, PersonPick } from "./parts";

export type Save = (changes: CoupleChange[], done: string, log?: { action: string; name?: string; amount?: number }) => Promise<boolean>;
const num = (s: string) => Number(s.replace(",", "."));

/** Janela com formulário: título, campos, aviso de erro e botões. */
export const FormDialog = ({ open, onClose, title, hint, error, saving, submit, action = "Salvar", children }: {
  open: boolean; onClose: () => void; title: string; hint?: string; error?: string | null; saving?: boolean; submit: () => void; action?: string; children: ReactNode;
}) => (
  <Dialog open={open} onOpenChange={(o) => { if (!o) onClose(); }}>
    <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-[460px]">
      <DialogHeader><DialogTitle>{title}</DialogTitle><DialogDescription>{hint}</DialogDescription></DialogHeader>
      <form noValidate className="min-w-0 space-y-4 pt-1" onSubmit={(e: FormEvent) => { e.preventDefault(); submit(); }}>
        {children}
        <FormError>{error}</FormError>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>Cancelar</Button>
          <Button type="submit" disabled={saving}>{saving ? "Salvando..." : action}</Button>
        </div>
      </form>
    </DialogContent>
  </Dialog>
);

/** Porcentagem de cada um, com um controle só. */
const SplitPct = ({ store, value, onChange }: { store: CoupleStore; value: number; onChange: (v: number) => void }) => {
  const [a, b] = store.people;
  return (
    <div className="space-y-3 rounded-xl bg-secondary/60 p-4">
      <div className="flex justify-between text-[14px]"><span>{a?.name} <b className="tabular-nums">{value}%</b></span><span>{b?.name} <b className="tabular-nums">{100 - value}%</b></span></div>
      <Slider aria-label={`Parte de ${a?.name}`} minValue={0} maxValue={100} step={5} value={value} onChange={(v) => onChange(Array.isArray(v) ? v[0] : v)}>
        <Slider.Track><Slider.Fill /><Slider.Thumb /></Slider.Track>
      </Slider>
    </div>
  );
};

type BillForm = { name: string; category: string; amount: string; when: "monthly" | "yearly" | "once"; due_day: string; date: string; varies: boolean; payer: string | null; split: SplitMode | "default"; pct: number; month_amount: string };

export const BillDialog = ({ store, month, open, editing, once, onClose, onSave }: { store: CoupleStore; month: string; open: boolean; editing: CoupleBill | null; once?: boolean; onClose: () => void; onSave: Save }) => {
  const [f, setF] = useState<BillForm | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const set = (p: Partial<BillForm>) => { setF((x) => x && { ...x, ...p }); setError(null); };
  useEffect(() => {
    if (!open) return;
    setError(null);
    const now = new Date();
    const inMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}` === month.slice(0, 7);
    setF(editing ? {
      name: editing.name, category: editing.category, amount: String(editing.amount), when: isOnce(editing) ? "once" : editing.every_months === 12 ? "yearly" : "monthly",
      due_day: String(editing.due_day), date: `${editing.start_month.slice(0, 8)}${String(editing.due_day).padStart(2, "0")}`, varies: editing.varies, payer: editing.payer,
      split: editing.split ?? "default", pct: Number(editing.owner_pct ?? store.data.split.owner_pct), month_amount: String(billIn(editing, store.data.months, month)?.amount ?? editing.amount),
    } : { name: "", category: "Outros", amount: "", when: once ? "once" : "monthly", due_day: "", date: `${month.slice(0, 8)}${inMonth ? String(now.getDate()).padStart(2, "0") : "01"}`, varies: false, payer: once ? store.me?.id ?? null : null, split: "default", pct: store.data.split.owner_pct, month_amount: "" });
    // Preenche só quando a janela abre.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  if (!f) return null;

  const submit = async () => {
    const amount = num(f.amount), own = num(f.month_amount);
    const single = f.when === "once";
    const due = single ? Number(f.date.slice(8, 10)) : Number(f.due_day);
    if (!f.name.trim()) return setError("Dê um nome à conta.");
    if (!(amount > 0)) return setError("Informe o valor.");
    if (single && !f.date) return setError("Informe a data.");
    if (!Number.isInteger(due) || due < 1 || due > 31) return setError("O dia do vencimento vai de 1 a 31.");
    if (editing && f.varies && !single && !(own > 0)) return setError(`Informe o valor de ${monthName(month)}.`);
    const start = single ? `${f.date.slice(0, 8)}01` : editing && !isOnce(editing) ? editing.start_month : month;
    const row = {
      name: f.name.trim(), category: f.category, amount, due_day: due, varies: f.varies && !single, payer: f.payer, every_months: f.when === "yearly" ? 12 : 1,
      start_month: start, end_month: single ? start : editing && !isOnce(editing) ? editing.end_month : null, split: f.split === "default" ? null : f.split, owner_pct: f.split === "custom" ? f.pct : null,
    };
    const id = editing?.id ?? crypto.randomUUID();
    const changes: CoupleChange[] = editing ? [{ op: "update", in: "bills", id, row: { ...row, updated_at: new Date().toISOString() } }] : [{ op: "insert", in: "bills", row: { id, source_id: null, website: null, ...row } }];
    const now = editing ? billIn(editing, store.data.months, month) : null;
    if (editing && f.varies && !single && now && own !== now.amount) {
      changes.push(now.entry ? { op: "update", in: "months", id: now.entry.id, row: { amount: own } } : { op: "insert", in: "months", row: { bill_id: id, month, amount: own, paid_at: null, paid_by: null } });
    }
    // Gasto avulso com quem pagou já entra como pago; é assim que a pessoa lança no dia a dia.
    if (!editing && single && f.payer) changes.push({ op: "insert", in: "months", row: { bill_id: id, month: start, amount, paid_at: new Date().toISOString(), paid_by: f.payer } });
    setSaving(true);
    const ok = await onSave(changes, editing ? "Conta atualizada" : single ? "Gasto adicionado" : "Conta adicionada", { action: editing ? "editou" : "adicionou", name: row.name, amount });
    setSaving(false);
    if (ok) onClose();
  };

  return (
    <FormDialog open={open} onClose={onClose} title={editing ? "Editar conta" : f.when === "once" ? "Novo gasto" : "Nova conta"} error={error} saving={saving} submit={submit} action={editing ? "Salvar" : "Adicionar"}
      hint={editing ? "Os meses já pagos continuam com o valor que foi pago." : f.when === "once" ? "Um gasto que aconteceu uma vez." : "Ela volta sozinha todo mês."}>
      <Segment<BillForm["when"]> label="Repetição" value={f.when} onChange={(when) => set({ when })} options={[["monthly", "Todo mês"], ["yearly", "Todo ano"], ["once", "Uma vez"]]} />
      <Field label="Nome" htmlFor="cb-name"><Input id="cb-name" maxLength={60} autoComplete="off" placeholder={f.when === "once" ? "Ex.: Mercado" : "Ex.: Aluguel"} value={f.name} onChange={(e) => set({ name: e.target.value })} /></Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label={f.varies && f.when !== "once" ? "Valor médio (R$)" : "Valor (R$)"} htmlFor="cb-amount"><Input id="cb-amount" type="number" step="0.01" min={0} placeholder="0,00" value={f.amount} onChange={(e) => set({ amount: e.target.value })} /></Field>
        {f.when === "once" ? <Field label="Data" htmlFor="cb-date"><DateInput id="cb-date" aria-label="Data" value={f.date} onChange={(e) => set({ date: e.target.value })} /></Field>
          : <Field label="Vence dia" htmlFor="cb-day"><Input id="cb-day" type="number" min={1} max={31} placeholder="10" value={f.due_day} onChange={(e) => set({ due_day: e.target.value })} /></Field>}
      </div>
      <Field label="Categoria"><HeroSelect aria-label="Categoria" value={f.category} onChange={(category) => set({ category })} options={[...new Set([...COUPLE_CATEGORIES, f.category])].map((c) => ({ value: c, label: c }))} /></Field>
      <Field label={f.when === "once" ? "Quem pagou" : "Quem costuma pagar"}><PersonPick label="Quem paga" people={store.people} value={f.payer} onChange={(payer) => set({ payer })} none={f.when === "once" ? "Não pago" : "Varia"} /></Field>
      <Field label="Divisão">
        <HeroSelect aria-label="Divisão" value={f.split} onChange={(v) => set({ split: v as BillForm["split"] })}
          options={[{ value: "default", label: `Como o casal combinou (${SPLIT_LABEL[store.data.split.mode].toLowerCase()})` }, ...(Object.keys(SPLIT_LABEL) as SplitMode[]).map((k) => ({ value: k, label: SPLIT_LABEL[k] }))]} />
      </Field>
      {f.split === "custom" && <SplitPct store={store} value={f.pct} onChange={(pct) => set({ pct })} />}
      {f.when !== "once" && (
        <label className="flex items-center justify-between gap-3 rounded-xl bg-secondary/60 px-4 py-3 text-sm">O valor muda todo mês<Switch checked={f.varies} onCheckedChange={(varies) => set({ varies })} /></label>
      )}
      {editing && f.varies && f.when !== "once" && <Field label={`Valor de ${monthName(month)} (R$)`} htmlFor="cb-month"><Input id="cb-month" type="number" step="0.01" min={0} value={f.month_amount} onChange={(e) => set({ month_amount: e.target.value })} /></Field>}
    </FormDialog>
  );
};

export const IncomeDialog = ({ store, month, open, editing, onClose, onSave }: { store: CoupleStore; month: string; open: boolean; editing: CoupleIncome | null; onClose: () => void; onSave: Save }) => {
  const [f, setF] = useState({ member_id: "", name: "", amount: "", recurrence: "monthly" });
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    if (!open) return;
    setError(null);
    setF(editing ? { member_id: editing.member_id, name: editing.name, amount: String(editing.amount), recurrence: editing.recurrence } : { member_id: store.me?.id ?? "", name: "", amount: "", recurrence: "monthly" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  const set = (p: Partial<typeof f>) => { setF({ ...f, ...p }); setError(null); };
  const submit = async () => {
    const amount = num(f.amount);
    if (!(amount > 0)) return setError("Informe o valor.");
    const row = { member_id: f.member_id, name: f.name.trim() || "Renda", amount, recurrence: f.recurrence, received_on: f.recurrence === "one_time" ? editing?.received_on ?? month : null };
    setSaving(true);
    const ok = await onSave([editing ? { op: "update", in: "incomes", id: editing.id, row } : { op: "insert", in: "incomes", row }], editing ? "Renda atualizada" : "Renda adicionada", { action: editing ? "editou a renda" : "adicionou a renda", name: row.name });
    setSaving(false);
    if (ok) onClose();
  };
  return (
    <FormDialog open={open} onClose={onClose} title={editing ? "Editar renda" : "Nova renda"} hint="Os dois veem este valor." error={error} saving={saving} submit={submit} action={editing ? "Salvar" : "Adicionar"}>
      <Field label="De quem é"><PersonPick label="De quem é" people={store.people} value={f.member_id} onChange={(id) => set({ member_id: id ?? "" })} /></Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Nome" htmlFor="ci-name"><Input id="ci-name" maxLength={60} placeholder="Ex.: Salário" value={f.name} onChange={(e) => set({ name: e.target.value })} /></Field>
        <Field label="Valor (R$)" htmlFor="ci-amount"><Input id="ci-amount" type="number" step="0.01" min={0} placeholder="0,00" value={f.amount} onChange={(e) => set({ amount: e.target.value })} /></Field>
      </div>
      <Field label="Repetição"><HeroSelect aria-label="Repetição" value={f.recurrence} onChange={(recurrence) => set({ recurrence })} options={[{ value: "monthly", label: "Todo mês" }, { value: "weekly", label: "Toda semana (conta 4 vezes)" }, { value: "yearly", label: "Uma vez por ano (dividida em 12)" }, { value: "one_time", label: `Só em ${monthName(month)}` }]} /></Field>
    </FormDialog>
  );
};

export const SplitDialog = ({ store, open, onClose, onSave }: { store: CoupleStore; open: boolean; onClose: () => void; onSave: (s: CoupleSplit) => Promise<boolean> }) => {
  const [s, setS] = useState<CoupleSplit>(store.data.split);
  const [saving, setSaving] = useState(false);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (open) setS(store.data.split); }, [open]);
  const info: Record<SplitMode, string> = { equal: "Cada um fica com metade.", income: "Quem ganha mais paga uma parte maior, na proporção da renda de cada mês.", custom: "Vocês escolhem a porcentagem." };
  return (
    <FormDialog open={open} onClose={onClose} title="Como vocês dividem" hint="Vale para todas as contas. Dá para mudar em uma conta específica." saving={saving}
      submit={async () => { setSaving(true); const ok = await onSave(s); setSaving(false); if (ok) onClose(); }}>
      <div role="radiogroup" aria-label="Divisão" className="space-y-2">
        {(Object.keys(SPLIT_LABEL) as SplitMode[]).map((k) => (
          <button key={k} type="button" role="radio" aria-checked={s.mode === k} onClick={() => setS({ ...s, mode: k })} className={cn("flex w-full items-center gap-3 rounded-xl bg-secondary/60 p-4 text-left transition", s.mode === k && "ring-2 ring-primary")}>
            <span className={cn("grid h-5 w-5 shrink-0 place-items-center rounded-full", s.mode === k ? "bg-primary text-primary-foreground" : "bg-foreground/10")}>{s.mode === k && <Check className="h-3 w-3" strokeWidth={3} />}</span>
            <span><span className="block text-[14.5px] font-medium">{SPLIT_LABEL[k]}</span><span className="block text-[13px] text-muted-foreground">{info[k]}</span></span>
          </button>
        ))}
      </div>
      {s.mode === "custom" && <SplitPct store={store} value={s.owner_pct} onChange={(owner_pct) => setS({ ...s, owner_pct })} />}
    </FormDialog>
  );
};

type Personal = { id: string; name: string; amount: number; day: number; category: string; start: string; yearly: boolean; varies: boolean; website: string | null; kind: "sub" | "fixed" };
/** Traz assinaturas e gastos fixos do Meu espaço. O que não for marcado continua só da pessoa. */
export const ImportDialog = ({ store, month, open, onClose, onSave }: { store: CoupleStore; month: string; open: boolean; onClose: () => void; onSave: Save }) => {
  const { user } = useAuth();
  const [picked, setPicked] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  useEffect(() => { if (open) setPicked([]); }, [open]);
  const { data: list = [], isLoading, isError } = useQuery({
    queryKey: ["couple-import", user?.id], enabled: open && !!user && !store.demo,
    queryFn: async (): Promise<Personal[]> => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const db = supabase as any;
      const [subs, fixed] = await Promise.all([
        db.from("subscriptions").select("id, name, value, frequency, renewal_date, website").eq("user_id", user!.id).eq("is_active", true),
        db.from("fixed_expenses").select("id, name, category, amount, due_day, varies").eq("user_id", user!.id).is("end_month", null),
      ]);
      if (subs.error || fixed.error) throw subs.error ?? fixed.error;
      type S = { id: string; name: string; value: number; frequency: string; renewal_date: string; website: string | null };
      type F = { id: string; name: string; category: string; amount: number; due_day: number; varies: boolean };
      return [
        ...(subs.data as S[]).map((s): Personal => ({ id: s.id, name: s.name, amount: Number(s.value), day: Number(s.renewal_date.slice(8, 10)), category: "Assinaturas", yearly: ["annual", "yearly"].includes(s.frequency), start: `${s.renewal_date.slice(0, 8)}01`, varies: false, website: s.website, kind: "sub" })),
        ...(fixed.data as F[]).map((f): Personal => ({ id: f.id, name: f.name, amount: Number(f.amount), day: f.due_day, category: f.category, yearly: false, start: month, varies: f.varies, website: null, kind: "fixed" })),
      ];
    },
  });
  const fresh = list.filter((i) => !store.data.bills.some((b) => b.source_id === i.id && !b.end_month));
  const submit = async () => {
    if (!picked.length) return;
    setSaving(true);
    const chosen = fresh.filter((i) => picked.includes(i.id));
    const ok = await onSave(chosen.map((i) => ({ op: "insert", in: "bills", row: {
      name: i.name.slice(0, 60), category: i.category, amount: i.amount, due_day: i.day, varies: i.varies, start_month: i.yearly ? i.start : month, end_month: null, every_months: i.yearly ? 12 : 1,
      payer: store.me?.id ?? null, split: null, owner_pct: null, source_id: i.id, website: i.website,
    } })), chosen.length === 1 ? "1 conta trazida" : `${chosen.length} contas trazidas`, { action: `trouxe ${chosen.length} ${chosen.length === 1 ? "conta" : "contas"} do Meu espaço` });
    setSaving(false);
    if (ok) onClose();
  };
  return (
    <FormDialog open={open} onClose={onClose} title="Trazer do Meu espaço" hint="Só o que você marcar fica visível para os dois. É uma cópia: mudar aqui não muda lá." saving={saving || picked.length === 0} submit={submit} action={picked.length ? `Trazer ${picked.length}` : "Trazer"}>
      {isLoading ? <p className="py-8 text-center text-sm text-muted-foreground">Carregando...</p> : isError ? <FormError>Não deu para carregar agora. Tente de novo.</FormError>
        : fresh.length === 0 ? <p className="rounded-xl bg-secondary/60 p-4 text-[14px] text-muted-foreground">Não há assinatura ou gasto fixo para trazer.</p> : (
          <ul className="max-h-[46dvh] space-y-1 overflow-y-auto">
            {fresh.map((i) => {
              const on = picked.includes(i.id);
              return (
                <li key={i.id}><button type="button" role="checkbox" aria-checked={on} onClick={() => setPicked(on ? picked.filter((x) => x !== i.id) : [...picked, i.id])}
                  className={cn("flex w-full items-center gap-3 rounded-xl p-2.5 text-left transition-colors", on ? "bg-primary/10" : "hover:bg-secondary/60")}>
                  <span className={cn("grid h-5 w-5 shrink-0 place-items-center rounded-md", on ? "bg-primary text-primary-foreground" : "bg-secondary")}>{on && <Check className="h-3.5 w-3.5" />}</span>
                  {i.kind === "sub" ? <SubscriptionLogo name={i.name} website={i.website} size={36} /> : <FixedIcon category={i.category} />}
                  <span className="min-w-0 flex-1"><span className="block truncate text-[14.5px] font-medium">{i.name}</span><span className="block text-[12.5px] text-muted-foreground">{i.kind === "sub" ? "Assinatura" : "Gasto fixo"}{i.yearly ? " anual" : ""}</span></span>
                  <span className="text-[14px] font-semibold tabular-nums">{brl(i.amount)}</span>
                </button></li>
              );
            })}
          </ul>
        )}
    </FormDialog>
  );
};
