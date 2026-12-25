import { coupleCtx, fromFixed, fromInstallmentRow, fromSubscription } from "@/lib/coupleOffer";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { format, parseISO, startOfDay } from "date-fns";
import { ptBR } from "date-fns/locale";
import { ArrowLeft, ChevronLeft, ChevronRight, CreditCard, Link2Off, Minus, Pencil, Plus, Receipt } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { SubscriptionLogo } from "@/components/dashboard/SubscriptionLogo";
import { useToast } from "@/hooks/use-toast";
import type { Change } from "@/hooks/useCardActivity";
import { cardMonth, monthOf, paidCount, shiftMonth, withPaid, type CardActivity, type InstallmentRow, type MonthItem } from "@/lib/cardMonth";
import { isCredit, type UserCard } from "@/lib/userCards";
import { cn } from "@/lib/utils";
import { AddToCardDialog, type AddTab } from "./AddToCardDialog";
import { CardFace } from "./CardFace";
import { PayCheck } from "./PayCheck";
import { FixedIcon } from "@/components/fixed/FixedIcon";
import { payFixed } from "@/lib/fixedExpenses";

const brl = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

const Stepper = ({ row, onSet }: { row: InstallmentRow; onSet: (paid: number) => void }) => {
  const n = paidCount(row);
  const button = "grid h-8 w-8 place-items-center rounded-full bg-secondary text-foreground transition-colors hover:bg-foreground/15 disabled:opacity-35";
  return (
    <span className="flex basis-full items-center gap-1 pl-11 sm:pl-[104px] text-[13px] text-muted-foreground">
      <button type="button" aria-label={`Menos uma parcela paga de ${row.name}`} disabled={n === 0} onClick={() => onSet(n - 1)} className={button}><Minus className="h-3.5 w-3.5" /></button>
      <span className="min-w-[104px] text-center tabular-nums"><b className="font-semibold text-foreground">{n}</b> de {row.total_installments} pagas</span>
      <button type="button" aria-label={`Mais uma parcela paga de ${row.name}`} disabled={n >= row.total_installments} onClick={() => onSet(n + 1)} className={button}><Plus className="h-3.5 w-3.5" /></button>
    </span>
  );
};

const UNLINK = { installment: "installments", subscription: "subscriptions", fixed: "fixed" } as const;

/** Paga o item no mês. Na parcela, marcar a 5ª também dá as anteriores como pagas. */
const payItem = (item: MonthItem, month: string, data: CardActivity): Change => (item.kind === "fixed" ? payFixed(item.row, data.fixedMonths, month, true)
  : item.kind === "installment"
  ? { op: "update", in: "installments", id: item.row.id, row: withPaid(item.row.total_installments, Math.max(paidCount(item.row), item.number)) }
  : { op: "insert", in: "payments", row: { subscription_id: item.row.id, month } });

/** Tela de um cartão: tudo que cai nele no mês, com o que já foi pago. */
export const CardPage = ({ card, data, loading, failed, onBack, onEdit, onChange }: {
  card: UserCard; data: CardActivity; loading?: boolean; failed?: boolean;
  onBack: () => void; onEdit: () => void; onChange: (changes: Change[]) => Promise<void>;
}) => {
  const { toast } = useToast();
  const [month, setMonth] = useState(() => monthOf(new Date()));
  const [adding, setAdding] = useState<AddTab | null>(null);
  const m = cardMonth(card.id, data, month);
  const label = format(parseISO(month), "MMMM 'de' yyyy", { locale: ptBR });
  const credit = isCredit(card);
  const overdue = !!m.bill && !m.bill.is_paid && !!m.bill.due_date && parseISO(m.bill.due_date) < startOfDay(new Date());
  const progress = m.total > 0 ? m.paid / m.total : 0;

  const run = async (changes: Change[], done?: string) => {
    try {
      await onChange(changes);
      if (done) toast({ title: done });
      return true;
    } catch (e) {
      toast({
        title: "Não deu para salvar",
        description: (e as { code?: string }).code === "23505" ? "Já existe uma fatura deste cartão nesse mês." : "Confira a internet e tente de novo.",
        variant: "destructive",
      });
      return false;
    }
  };

  const toggleItem = (item: MonthItem) => {
    if (!item.paid) return run([payItem(item, month, data)]);
    if (item.kind === "installment") {
      return run([{ op: "update", in: "installments", id: item.row.id, row: withPaid(item.row.total_installments, item.number - 1) }]);
    }
    if (item.kind === "fixed") return run([payFixed(item.row, data.fixedMonths, month, false)]);
    return run(data.payments.filter((p) => p.subscription_id === item.row.id && p.month.slice(0, 7) === month.slice(0, 7))
      .map((p) => ({ op: "delete", in: "payments", id: p.id })));
  };

  const toggleBill = () => {
    if (!m.bill) return;
    const wasPaid = m.bill.is_paid;
    // Pagar a fatura paga também o que está dentro dela.
    const inside = wasPaid ? [] : m.items.filter((i) => !i.paid);
    run([
      { op: "update", in: "bills", id: m.bill.id, row: { is_paid: !wasPaid, paid_at: wasPaid ? null : new Date().toISOString() } },
      ...inside.map((i) => payItem(i, month, data)),
    ], inside.length === 0 ? undefined : `Fatura paga. ${inside.length === 1 ? "1 item dela também foi marcado" : `${inside.length} itens dela também foram marcados`}`);
  };

  const setPaid = (row: InstallmentRow, n: number) =>
    run([{ op: "update", in: "installments", id: row.id, row: withPaid(row.total_installments, n) }], n >= row.total_installments ? `${row.name}: todas as parcelas pagas` : undefined);

  const unlink = (item: MonthItem) =>
    run([{ op: "update", in: UNLINK[item.kind], id: item.row.id, row: { card_id: null } }], `${item.name} saiu do cartão`);

  return (
    <div>
      <button type="button" onClick={onBack} className="mb-4 inline-flex h-9 items-center gap-2 text-[14px] text-muted-foreground transition-colors hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> Meus cartões
      </button>
      <div className="grid grid-cols-1 items-start gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.55fr)]">
        <div className="space-y-3">
          <motion.div initial={{ opacity: 0, y: 24, rotateX: 18 }} animate={{ opacity: 1, y: 0, rotateX: 0 }}
            transition={{ type: "spring", stiffness: 220, damping: 22 }} style={{ transformPerspective: 900 }} className="rounded-[20px] bg-card p-5">
            <CardFace card={card} />
            <Button variant="ghost" size="sm" className="mt-3 w-full" onClick={onEdit}><Pencil className="mr-2 h-4 w-4" /> Editar cartão</Button>
          </motion.div>
          <div className="rounded-[20px] bg-card p-6">
            <p className="text-[13px] text-muted-foreground">{m.left > 0 ? "Falta pagar" : m.total > 0 ? "Mês todo pago" : "Nada neste mês"}</p>
            <p className="mt-1 text-[2.1rem] font-semibold leading-none tracking-tight tabular-nums">{brl(m.left)}</p>
            <div className="mt-5 h-2.5 overflow-hidden rounded-full bg-secondary" role="progressbar" aria-label="Quanto do mês já foi pago"
              aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress * 100)}>
              <motion.div className="h-full rounded-full bg-primary" initial={false} animate={{ width: `${progress * 100}%` }} transition={{ type: "spring", stiffness: 160, damping: 24 }} />
            </div>
            <div className="mt-3 flex justify-between text-[13px] tabular-nums text-muted-foreground"><span>{brl(m.paid)} pago</span><span>{brl(m.total)} no mês</span></div>
          </div>
        </div>

        <div className="rounded-[20px] bg-card p-3 sm:p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 pt-1">
            <div className="flex items-center">
              <Button variant="ghost" size="icon" className="h-9 w-9" aria-label="Mês anterior" onClick={() => setMonth(shiftMonth(month, -1))}><ChevronLeft className="h-4 w-4" /></Button>
              <h2 className="min-w-[156px] text-center text-[16px] font-semibold first-letter:uppercase">{label}</h2>
              <Button variant="ghost" size="icon" className="h-9 w-9" aria-label="Próximo mês" onClick={() => setMonth(shiftMonth(month, 1))}><ChevronRight className="h-4 w-4" /></Button>
            </div>
            <Button size="sm" disabled={loading || failed} onClick={() => setAdding(credit ? (m.bill ? "installment" : "bill") : "existing")}>
              <Plus className="h-4 w-4 sm:mr-1" /><span className="sr-only sm:not-sr-only">Adicionar</span>
            </Button>
          </div>

          {failed ? <p className="p-4 text-sm text-muted-foreground">Não deu para carregar agora. Atualize a página para tentar de novo.</p>
            : loading ? <div className="space-y-2 p-2">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-16 rounded-xl" />)}</div> : (
              <>
                {m.bill && (
                  <div className={cn("flex items-center gap-2 rounded-2xl p-2", overdue ? "bg-warning/10" : "bg-secondary/60")}>
                    <PayCheck paid={m.bill.is_paid} label={`Fatura de ${label}: ${m.bill.is_paid ? "paga" : "em aberto"}`} onClick={toggleBill} />
                    <span className="hidden h-10 w-10 shrink-0 place-items-center rounded-xl bg-secondary sm:grid text-primary"><Receipt className="h-4 w-4" /></span>
                    <span className="min-w-0 flex-1 pl-1">
                      <span className="block truncate text-[15px] font-medium">Fatura do mês</span>
                      <span className={cn("block text-[13px]", overdue ? "text-warning" : "text-muted-foreground")}>
                        {m.bill.is_paid ? "Paga" : m.bill.due_date ? `${overdue ? "Venceu" : "Vence"} ${format(parseISO(m.bill.due_date), "d 'de' MMM", { locale: ptBR })}` : "Sem vencimento"}
                      </span>
                    </span>
                    <span className="text-[15px] font-semibold tabular-nums">{brl(Number(m.bill.amount))}</span>
                    <Button variant="ghost" size="icon" className="h-9 w-9" aria-label="Editar fatura" onClick={() => setAdding("bill")}><Pencil className="h-4 w-4" /></Button>
                  </div>
                )}
                {m.bill && m.items.length > 0 && <p className="px-3 pb-1 pt-4 text-[13px] text-muted-foreground">Dentro da fatura</p>}
                <ul>
                  <AnimatePresence initial={false}>
                    {m.items.map((item) => (
                      <motion.li key={item.key} {...coupleCtx(item.kind === "subscription" ? fromSubscription(item.row) : item.kind === "fixed" ? fromFixed(item.row) : fromInstallmentRow(item.row))} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                        className="flex flex-wrap items-center gap-x-1 rounded-2xl p-2 sm:gap-x-2 transition-colors hover:bg-secondary/40">
                        <PayCheck paid={item.paid} label={`${item.name}: ${item.paid ? "pago" : "em aberto"}`} onClick={() => toggleItem(item)} />
                        {item.kind === "subscription" ? <SubscriptionLogo name={item.name} website={item.website} size={40} />
                          : item.kind === "fixed" ? <span className="hidden sm:block"><FixedIcon category={item.row.category} /></span>
                          : <span className="hidden h-10 w-10 shrink-0 place-items-center rounded-xl bg-secondary sm:grid text-muted-foreground"><CreditCard className="h-4 w-4" /></span>}
                        <span className={cn("min-w-0 flex-1 pl-1 transition-opacity", item.paid && "opacity-60")}>
                          <span className={cn("block truncate text-[15px] font-medium", item.paid && "line-through decoration-foreground/40")}>{item.name}</span>
                          <span className="block text-[13px] text-muted-foreground">{item.kind === "subscription" ? "Assinatura" : item.kind === "fixed" ? "Gasto fixo" : `Parcela ${item.number} de ${item.row.total_installments}`}</span>
                        </span>
                        <span className={cn("text-[15px] font-semibold tabular-nums", item.paid && "text-muted-foreground")}>{brl(item.amount)}</span>
                        <Button variant="ghost" size="icon" className="h-9 w-8 shrink-0 text-muted-foreground sm:w-9" aria-label={`Tirar ${item.name} do cartão`} title="Tirar do cartão" onClick={() => unlink(item)}>
                          <Link2Off className="h-4 w-4" />
                        </Button>
                        {item.kind === "installment" && <Stepper row={item.row} onSet={(n) => setPaid(item.row, n)} />}
                      </motion.li>
                    ))}
                  </AnimatePresence>
                </ul>
                {m.items.length > 0 && m.other > 0 && (
                  <p className="flex justify-between px-3 py-3 text-[13.5px] text-muted-foreground"><span>Outras compras da fatura</span><span className="tabular-nums">{brl(m.other)}</span></p>
                )}
                {m.bill && m.known > m.total && (
                  <p className="mx-2 mt-2 rounded-xl bg-warning/10 px-3.5 py-2.5 text-[13.5px]">Os itens somam {brl(m.known)}, mais do que a fatura. Confira os valores.</p>
                )}
                {!m.bill && m.items.length === 0 && (
                  <p className="px-6 py-14 text-center text-[15px] text-muted-foreground">{credit ? "Nenhuma fatura, parcela ou assinatura neste mês." : "Nenhuma assinatura neste cartão neste mês."}</p>
                )}
              </>
            )}
        </div>
      </div>
      <AddToCardDialog tab={adding} onClose={() => setAdding(null)} card={card} month={month} monthLabel={label} bill={m.bill} data={data} onChange={run} />
    </div>
  );
};
