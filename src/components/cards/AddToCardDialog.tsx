import { useEffect, useState } from "react";
import { parseISO } from "date-fns";
import { Check, CreditCard, Receipt } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { DateInput } from "@/components/hero/DateInput";
import { SubscriptionLogo } from "@/components/dashboard/SubscriptionLogo";
import type { Change } from "@/hooks/useCardActivity";
import { monthOf, shiftMonth, withPaid, type BillRow, type CardActivity } from "@/lib/cardMonth";
import { dueInMonth, isCredit, type UserCard } from "@/lib/userCards";
import { cn } from "@/lib/utils";
import { Field, Segment } from "./CardFields";
import { fromCardBill, fromInstallments, type OfferItem, offerToCouple } from "@/lib/coupleOffer";

const brl = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
export type AddTab = "bill" | "installment" | "existing";

/** Coloca no cartão a fatura do mês, uma compra parcelada (nova ou em andamento) ou algo que já estava cadastrado. */
export const AddToCardDialog = ({ tab: initial, onClose, card, month, monthLabel, bill, data, onChange }: {
  /** null = fechado */
  tab: AddTab | null; onClose: () => void; card: UserCard; month: string; monthLabel: string; bill: BillRow | null; data: CardActivity;
  onChange: (changes: Change[], done: string) => Promise<boolean>;
}) => {
  const [tab, setTab] = useState<AddTab>("bill");
  const [amount, setAmount] = useState("");
  const [due, setDue] = useState("");
  const [name, setName] = useState("");
  const [value, setValue] = useState("");
  const [total, setTotal] = useState("");
  const [paid, setPaid] = useState("");
  const [day, setDay] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const credit = isCredit(card);

  useEffect(() => {
    if (!initial) return;
    setTab(credit ? initial : "existing");
    setAmount(bill ? String(bill.amount) : "");
    setDue(bill?.due_date ?? (card.due_day ? dueInMonth(parseISO(month), card.due_day) : ""));
    setName(""); setValue(""); setTotal(""); setPaid(""); setDay(card.due_day ? String(card.due_day) : ""); setPicked([]); setError(null);
    // Preenche só quando a janela abre.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initial]);

  const loose = [
    ...data.subscriptions.filter((s) => !s.card_id)
      .map((s) => ({ key: s.id, in: "subscriptions" as const, name: s.name, note: "Assinatura", amount: Number(s.value), website: s.website })),
    ...data.fixed.filter((f) => !f.card_id && !f.end_month).map((f) => ({ key: f.id, in: "fixed" as const, name: f.name, note: "Gasto fixo", amount: Number(f.amount), website: null })),
    ...(credit ? data.installments.filter((i) => !i.card_id && i.is_active) : [])
      .map((i) => ({ key: i.id, in: "installments" as const, name: i.name, note: `Parcela ${i.current_installment} de ${i.total_installments}`, amount: Number(i.installment_value), website: null })),
    ...(credit ? data.bills.filter((b) => !b.card_id) : [])
      .map((b) => ({ key: b.id, in: "bills" as const, name: b.card_name, note: `Fatura de ${b.reference_month.slice(5, 7)}/${b.reference_month.slice(0, 4)}`, amount: Number(b.amount), website: null })),
  ];

  /** Mudanças e mensagem de sucesso, ou o texto do erro. */
  const build = (): { changes: Change[]; done: string; offer?: OfferItem | null } | string => {
    const id = crypto.randomUUID();
    if (tab === "bill") {
      const n = Number(amount);
      if (!(n > 0)) return "Informe o valor da fatura.";
      const row = { amount: n, due_date: due || null };
      return bill
        ? { changes: [{ op: "update", in: "bills", id: bill.id, row }], done: "Fatura atualizada" }
        : {
          changes: [{ op: "insert", in: "bills", row: { id, ...row, card_id: card.id, card_name: card.name, reference_month: month, is_paid: false } }], done: "Fatura adicionada",
          offer: fromCardBill({ id, ...row, card_name: card.name, reference_month: month, is_paid: false }),
        };
    }
    if (tab === "installment") {
      const [v, t, p, d] = [Number(value), Number(total), Number(paid || 0), Number(day)];
      if (!name.trim()) return "Diga o que foi comprado.";
      if (!(v > 0)) return "Informe o valor de cada parcela.";
      if (!Number.isInteger(t) || t < 1 || t > 120) return "O número de parcelas vai de 1 a 120.";
      if (!Number.isInteger(p) || p < 0 || p >= t) return `As pagas vão de 0 a ${t - 1}.`;
      if (!Number.isInteger(d) || d < 1 || d > 31) return "O dia do vencimento vai de 1 a 31.";
      // A próxima a pagar cai no mês que está aberto na tela.
      const start_date = dueInMonth(parseISO(shiftMonth(month, -p)), d);
      return {
        changes: [{ op: "insert", in: "installments", row: {
          id, name: name.trim(), installment_value: v, total_value: Math.round(v * t * 100) / 100, total_installments: t, ...withPaid(t, p),
          due_day: d, start_date, card_id: card.id, card_name: card.name, alert_enabled: true,
        } }],
        done: "Compra parcelada adicionada",
        offer: fromInstallments({ id, name, amount: v, due_day: d, start_date, total: t, paid: p }, monthOf(new Date())),
      };
    }
    if (picked.length === 0) return "Marque o que é cobrado neste cartão.";
    return {
      changes: loose.filter((l) => picked.includes(l.key)).map((l) => ({
        op: "update", in: l.in, id: l.key, row: l.in === "subscriptions" || l.in === "fixed" ? { card_id: card.id } : { card_id: card.id, card_name: card.name },
      })),
      done: picked.length === 1 ? "1 item ligado ao cartão" : `${picked.length} itens ligados ao cartão`,
    };
  };

  const submit = async () => {
    const r = build();
    if (typeof r === "string") { setError(r); return; }
    setSaving(true);
    const ok = await onChange(r.changes, r.done);
    setSaving(false);
    if (ok) { onClose(); offerToCouple(r.offer ?? null); }
  };
  const field = (set: (v: string) => void) => (e: { target: { value: string } }) => { set(e.target.value); setError(null); };

  return (
    <Dialog open={!!initial} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle>Adicionar ao cartão {card.name}</DialogTitle>
          <DialogDescription className="first-letter:uppercase">{monthLabel}</DialogDescription>
        </DialogHeader>
        <form noValidate className="space-y-4 pt-1" onSubmit={(e) => { e.preventDefault(); submit(); }}>
          {credit && (
            <Segment<AddTab> label="O que adicionar" value={tab} onChange={(t) => { setTab(t); setError(null); }}
              options={[["bill", bill ? "Editar fatura" : "Fatura"], ["installment", "Parcelada"], ["existing", "Já cadastrado"]]} />
          )}
          {tab === "bill" && (
            <div className="grid grid-cols-2 gap-3">
              <Field label="Valor total (R$)" htmlFor="bill-amount">
                <Input id="bill-amount" type="number" step="0.01" min={0} placeholder="0,00" value={amount} onChange={field(setAmount)} />
              </Field>
              <Field label="Vencimento" htmlFor="bill-due"><DateInput id="bill-due" value={due} onChange={field(setDue)} /></Field>
            </div>
          )}
          {tab === "installment" && (
            <>
              <Field label="O que foi comprado" htmlFor="inst-name">
                <Input id="inst-name" maxLength={80} placeholder="Ex.: Geladeira" value={name} onChange={field(setName)} />
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Valor da parcela (R$)" htmlFor="inst-value">
                  <Input id="inst-value" type="number" step="0.01" min={0} placeholder="0,00" value={value} onChange={field(setValue)} />
                </Field>
                <Field label="Vence dia" htmlFor="inst-day">
                  <Input id="inst-day" type="number" min={1} max={31} placeholder="10" value={day} onChange={field(setDay)} />
                </Field>
                <Field label="Total de parcelas" htmlFor="inst-total">
                  <Input id="inst-total" type="number" min={1} max={120} placeholder="12" value={total} onChange={field(setTotal)} />
                </Field>
                <Field label="Quantas já pagou" htmlFor="inst-paid">
                  <Input id="inst-paid" type="number" min={0} placeholder="0" value={paid} onChange={field(setPaid)} />
                </Field>
              </div>
            </>
          )}
          {tab === "existing" && (loose.length === 0 ? (
            <p className="rounded-xl bg-secondary/60 p-4 text-[14px] text-muted-foreground">Não há nada cadastrado sem cartão.</p>
          ) : (
            <ul className="max-h-[320px] space-y-1 overflow-y-auto">
              {loose.map((l) => {
                const on = picked.includes(l.key);
                return (
                  <li key={l.key}>
                    <button type="button" role="checkbox" aria-checked={on}
                      onClick={() => { setPicked(on ? picked.filter((k) => k !== l.key) : [...picked, l.key]); setError(null); }}
                      className={cn("flex w-full items-center gap-3 rounded-xl p-2.5 text-left transition-colors", on ? "bg-primary/10" : "hover:bg-secondary/60")}>
                      <span className={cn("grid h-5 w-5 shrink-0 place-items-center rounded-md transition-colors", on ? "bg-primary text-primary-foreground" : "bg-secondary")}>
                        {on && <Check className="h-3.5 w-3.5" />}
                      </span>
                      {l.in === "subscriptions" ? <SubscriptionLogo name={l.name} website={l.website} size={34} /> : (
                        <span className="grid h-[34px] w-[34px] shrink-0 place-items-center rounded-xl bg-secondary text-muted-foreground">
                          {l.in === "bills" ? <Receipt className="h-4 w-4" /> : <CreditCard className="h-4 w-4" />}
                        </span>
                      )}
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[14.5px] font-medium">{l.name}</span>
                        <span className="block text-[12.5px] text-muted-foreground">{l.note}</span>
                      </span>
                      <span className="text-[14px] font-semibold tabular-nums">{brl(l.amount)}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          ))}
          {error && <p role="alert" className="rounded-xl bg-destructive/10 px-3.5 py-2.5 text-[13.5px]">{error}</p>}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={onClose}>Cancelar</Button>
            <Button type="submit" disabled={saving || (tab === "existing" && loose.length === 0)}>
              {saving ? "Salvando..." : tab === "existing" ? "Ligar ao cartão" : "Salvar"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
