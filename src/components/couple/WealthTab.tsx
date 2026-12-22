import { useEffect, useState } from "react";
import { Banknote, Car, House, Laptop, Pencil, Plus, Shapes, Trash2, TrendingUp, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/cards/CardFields";
import { HeroSelect } from "@/components/hero/HeroSelect";
import { useConfirm } from "@/components/hero/ConfirmDialog";
import { useCoupleList } from "@/hooks/useCouple";
import type { CoupleAsset, CoupleStore } from "@/hooks/useCoupleMoney";
import { FormDialog, type Save } from "./CoupleDialogs";
import { brl, Panel } from "./parts";
import { useNovo } from "./useNovo";
import { InvestmentsSection } from "./sections/InvestmentsSection";

const KINDS: Record<string, { label: string; icon: LucideIcon }> = {
  imovel: { label: "Imóvel", icon: House }, veiculo: { label: "Veículo", icon: Car }, dinheiro: { label: "Dinheiro guardado", icon: Banknote },
  eletronico: { label: "Eletrônico", icon: Laptop }, investimento: { label: "Investimento", icon: TrendingUp }, outro: { label: "Outro", icon: Shapes },
};

/** Patrimônio: bens e investimentos do casal, somados. */
export const WealthTab = ({ store, save }: { store: CoupleStore; save: Save }) => {
  const [form, setForm] = useState<{ editing: CoupleAsset | null } | null>(null);
  useNovo({ bem: () => setForm({ editing: null }) });
  const confirm = useConfirm();
  const { data: investments = [] } = useCoupleList<{ current_amount: number }>("couple_investments", store.demo ? undefined : store.couple.id);
  const invested = investments.reduce((s, i) => s + Number(i.current_amount), 0);
  const assets = [...store.data.assets].sort((a, b) => Number(b.value) - Number(a.value));
  const goods = assets.reduce((s, a) => s + Number(a.value), 0);

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 items-start gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.55fr)]">
        <Panel>
          <p className="text-[13px] text-muted-foreground">Patrimônio de vocês</p>
          <p className="mt-2 text-[2.3rem] font-semibold leading-none tracking-tight tabular-nums">{brl(goods + invested)}</p>
          <dl className="mt-6 space-y-2 text-[14px]">
            <div className="flex justify-between"><dt className="text-muted-foreground">Bens e dinheiro</dt><dd className="font-medium tabular-nums">{brl(goods)}</dd></div>
            <div className="flex justify-between"><dt className="text-muted-foreground">Investimentos</dt><dd className="font-medium tabular-nums">{brl(invested)}</dd></div>
          </dl>
        </Panel>
        <Panel title="Bens" action={<Button variant="outline" size="sm" onClick={() => setForm({ editing: null })}><Plus className="mr-1 h-4 w-4" />Bem</Button>}>
          {assets.length === 0 ? <p className="text-[14px] text-muted-foreground">Casa, carro, dinheiro guardado. Coloque o valor de hoje.</p> : (
            <ul className="-mx-2 -my-1">
              {assets.map((a) => {
                const { label, icon: Icon } = KINDS[a.category] ?? KINDS.outro;
                return (
                  <li key={a.id} className="flex items-center gap-3 rounded-2xl p-2 hover:bg-secondary/40">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-secondary text-muted-foreground"><Icon className="h-4 w-4" /></span>
                    <span className="min-w-0 flex-1"><span className="block truncate text-[15px] font-medium">{a.name}</span><span className="block text-[13px] text-muted-foreground">{label}</span></span>
                    <span className="text-[15px] font-semibold tabular-nums">{brl(Number(a.value))}</span>
                    <span className="flex">
                      <Button variant="ghost" size="icon" className="h-9 w-8 text-muted-foreground" aria-label={`Editar ${a.name}`} onClick={() => setForm({ editing: a })}><Pencil className="h-4 w-4" /></Button>
                      <Button variant="ghost" size="icon" className="h-9 w-8 text-muted-foreground" aria-label={`Excluir ${a.name}`} onClick={async () => { if (await confirm({ title: `Excluir "${a.name}"?`, confirmLabel: "Excluir" })) save([{ op: "delete", in: "assets", id: a.id }], "Bem excluído", { action: "excluiu o bem", name: a.name }); }}><Trash2 className="h-4 w-4" /></Button>
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>
      </div>
      {!store.demo && <div className="pt-4"><h2 className="mb-4 text-[17px] font-semibold">Investimentos</h2><InvestmentsSection coupleId={store.couple.id} /></div>}
      <AssetForm open={!!form} editing={form?.editing ?? null} onClose={() => setForm(null)} onSave={save} />
    </div>
  );
};

const AssetForm = ({ open, editing, onClose, onSave }: { open: boolean; editing: CoupleAsset | null; onClose: () => void; onSave: Save }) => {
  const [f, setF] = useState({ category: "imovel", name: "", value: "" });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (open) { setError(null); setF(editing ? { category: editing.category, name: editing.name, value: String(editing.value) } : { category: "imovel", name: "", value: "" }); } }, [open, editing]);
  const set = (p: Partial<typeof f>) => { setF({ ...f, ...p }); setError(null); };
  const submit = async () => {
    const value = Number(f.value.replace(",", "."));
    if (!f.name.trim()) return setError("Dê um nome ao bem.");
    if (!(value > 0)) return setError("Informe o valor de hoje.");
    const row = { category: f.category, name: f.name.trim().slice(0, 80), value };
    setBusy(true);
    const ok = await onSave([editing ? { op: "update", in: "assets", id: editing.id, row } : { op: "insert", in: "assets", row }], editing ? "Bem atualizado" : "Bem adicionado", { action: editing ? "editou o bem" : "adicionou o bem", name: row.name });
    setBusy(false);
    if (ok) onClose();
  };
  return (
    <FormDialog open={open} onClose={onClose} title={editing ? "Editar bem" : "Novo bem"} error={error} saving={busy} submit={submit} action={editing ? "Salvar" : "Adicionar"}>
      <Field label="Tipo"><HeroSelect aria-label="Tipo" value={f.category} onChange={(category) => set({ category })} options={Object.entries(KINDS).map(([value, k]) => ({ value, label: k.label }))} /></Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Nome" htmlFor="ca-name"><Input id="ca-name" maxLength={80} placeholder="Ex.: Apartamento" value={f.name} onChange={(e) => set({ name: e.target.value })} /></Field>
        <Field label="Valor de hoje (R$)" htmlFor="ca-value"><Input id="ca-value" type="number" step="0.01" min={0} placeholder="0,00" value={f.value} onChange={(e) => set({ value: e.target.value })} /></Field>
      </div>
    </FormDialog>
  );
};
