import { useEffect, useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Field, Segment } from "@/components/cards/CardFields";
import { DateInput } from "@/components/hero/DateInput";
import { useConfirm } from "@/components/hero/ConfirmDialog";
import { today, type WalletAsset } from "@/hooks/useWallet";
import { brl } from "@/lib/investments";
import { oversold, positionAt, type Trade, type TradeDraft } from "@/lib/wallet";
import { cn } from "@/lib/utils";

const num = (s: string) => { const n = Number(s.replace(",", ".")); return s.trim() === "" || !Number.isFinite(n) ? null : n; };
const qty = (n: number) => n.toLocaleString("pt-BR", { maximumFractionDigits: 8 });
const day = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`;
type Form = { side: "buy" | "sell"; date: string; quantity: string; price: string; fees: string };

/** Compras e vendas de um ativo. Abre já no formulário quando a pessoa pediu um lançamento novo. */
export const TradesDialog = ({ asset, trades, startWithForm, onClose, onSave, onRemove }: {
  /** null = fechado */
  asset: WalletAsset | null; trades: Trade[]; startWithForm: boolean; onClose: () => void;
  onSave: (t: TradeDraft, id?: string) => Promise<boolean>; onRemove: (id: string) => Promise<boolean>;
}) => {
  const confirm = useConfirm();
  const [editing, setEditing] = useState<Trade | null>(null);
  const [form, setForm] = useState<Form | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const price = asset?.quote?.price;
  const blank = (): Form => ({ side: "buy", date: today(), quantity: "", price: price != null ? String(price) : "", fees: "" });

  useEffect(() => {
    setEditing(null); setError(null);
    setForm(asset && startWithForm ? blank() : null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [asset?.id, startWithForm]);
  if (!asset) return null;

  const position = positionAt(trades);
  const set = (p: Partial<Form>) => { setForm((f) => f && { ...f, ...p }); setError(null); };
  const edit = (t: Trade) => { setEditing(t); setError(null); setForm({ side: t.side, date: t.traded_on, quantity: String(t.quantity), price: String(t.price), fees: t.fees ? String(t.fees) : "" }); };
  const close = () => { if (startWithForm && !editing) onClose(); else { setForm(null); setEditing(null); setError(null); } };

  const submit = async () => {
    if (!form) return;
    const [q, p, f] = [num(form.quantity), num(form.price), num(form.fees) ?? 0];
    if (!form.date) return setError("Informe a data.");
    if (form.date > today()) return setError("A data não pode ser no futuro.");
    if (q == null || q <= 0) return setError("Informe a quantidade.");
    if (p == null || p < 0) return setError("Informe o preço por unidade.");
    if (f < 0) return setError("Confira as taxas.");
    const draft: TradeDraft = { side: form.side, traded_on: form.date, quantity: q, price: p, fees: f };
    const after = [...trades.filter((t) => t.id !== editing?.id), { ...draft, id: editing?.id ?? "novo", investment_id: asset.id, estimated: false, created_at: editing?.created_at ?? "9999" }];
    if (oversold(after)) return setError("Com isso, alguma venda fica maior do que a quantidade que você tinha na data.");
    setSaving(true);
    const ok = await onSave(draft, editing?.id);
    setSaving(false);
    if (ok) close();
  };
  const remove = async (t: Trade) => {
    if (oversold(trades.filter((x) => x.id !== t.id))) return setError("Não dá para excluir esta compra: há uma venda depois dela que usa essas unidades.");
    if (await confirm({ title: `Excluir esta ${t.side === "buy" ? "compra" : "venda"}?`, description: `${qty(t.quantity)} por ${brl(t.price)}, em ${day(t.traded_on)}.`, confirmLabel: "Excluir" })) onRemove(t.id);
  };
  const total = form ? (num(form.quantity) ?? 0) * (num(form.price) ?? 0) + (form.side === "buy" ? 1 : -1) * (num(form.fees) ?? 0) : 0;

  return (
    <Dialog open onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>{form ? (editing ? "Editar lançamento" : "Novo lançamento") : "Lançamentos"} de {asset.name}</DialogTitle>
          <DialogDescription>{position.qty > 0 ? `Você tem ${qty(position.qty)}, com preço médio de ${brl(position.cost / position.qty)}.` : "Você não tem mais unidades deste ativo."}</DialogDescription>
        </DialogHeader>

        {form ? (
          <form noValidate className="space-y-4 pt-1" onSubmit={(e) => { e.preventDefault(); submit(); }}>
            <Segment<"buy" | "sell"> label="Operação" value={form.side} onChange={(side) => set({ side })} options={[["buy", "Compra"], ["sell", "Venda"]]} />
            <div className="grid grid-cols-2 gap-3">
              <Field label="Data" htmlFor="trade-date"><DateInput id="trade-date" aria-label="Data da operação" value={form.date} max={today()} onChange={(e) => set({ date: e.target.value })} /></Field>
              <Field label="Quantidade" htmlFor="trade-qty"><Input id="trade-qty" type="number" step="any" min={0} value={form.quantity} onChange={(e) => set({ quantity: e.target.value })} /></Field>
              <Field label="Preço por unidade (R$)" htmlFor="trade-price"><Input id="trade-price" type="number" step="any" min={0} value={form.price} onChange={(e) => set({ price: e.target.value })} /></Field>
              <Field label="Taxas (R$)" htmlFor="trade-fees"><Input id="trade-fees" type="number" step="0.01" min={0} placeholder="Opcional" value={form.fees} onChange={(e) => set({ fees: e.target.value })} /></Field>
            </div>
            <p className="flex justify-between rounded-xl bg-secondary/60 px-4 py-3 text-[14px]"><span className="text-muted-foreground">{form.side === "buy" ? "Total pago" : "Total recebido"}</span><b className="font-semibold tabular-nums">{brl(total)}</b></p>
            {error && <p role="alert" className="rounded-xl bg-destructive/10 px-3.5 py-2.5 text-[13.5px]">{error}</p>}
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={close}>Cancelar</Button>
              <Button type="submit" disabled={saving}>{saving ? "Salvando..." : "Salvar"}</Button>
            </div>
          </form>
        ) : (
          <>
            {error && <p role="alert" className="rounded-xl bg-destructive/10 px-3.5 py-2.5 text-[13.5px]">{error}</p>}
            <ul className="space-y-1">
              {[...trades].sort((a, b) => b.traded_on.localeCompare(a.traded_on)).map((t) => (
                <li key={t.id} className="flex items-center gap-3 rounded-xl py-2 pl-3 pr-1 hover:bg-secondary/40">
                  <span className="min-w-0 flex-1">
                    <span className={cn("block text-[14.5px] font-medium", t.side === "sell" && "text-warning")}>{t.side === "buy" ? "Compra" : "Venda"} de {qty(t.quantity)}</span>
                    <span className="block text-[12.5px] text-muted-foreground">{day(t.traded_on)}{t.estimated ? " · confira a data" : ""} · {brl(t.price)} cada{t.fees > 0 ? ` · ${brl(t.fees)} de taxas` : ""}</span>
                  </span>
                  <span className="text-[14px] font-semibold tabular-nums">{brl(t.quantity * t.price)}</span>
                  <span className="flex">
                    <Button variant="ghost" size="icon" className="h-9 w-9 text-muted-foreground" aria-label="Editar lançamento" onClick={() => edit(t)}><Pencil className="h-4 w-4" /></Button>
                    <Button variant="ghost" size="icon" className="h-9 w-9 text-muted-foreground" aria-label="Excluir lançamento" onClick={() => remove(t)}><Trash2 className="h-4 w-4" /></Button>
                  </span>
                </li>
              ))}
            </ul>
            <div className="flex justify-end"><Button onClick={() => { setError(null); setForm(blank()); }}><Plus className="mr-1 h-4 w-4" /> Lançamento</Button></div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
};
