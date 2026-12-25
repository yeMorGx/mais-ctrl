import { coupleCtx, fromFixed } from "@/lib/coupleOffer";
import { tv } from "@/i18n/values";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { ChevronLeft, ChevronRight, Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { PayCheck } from "@/components/cards/PayCheck";
import { useConfirm } from "@/components/hero/ConfirmDialog";
import { useToast } from "@/hooks/use-toast";
import { useCardActivity, type Change } from "@/hooks/useCardActivity";
import { useUserCards } from "@/hooks/useUserCards";
import { monthOf, shiftMonth, type CardActivity } from "@/lib/cardMonth";
import { FIXED_IDEAS, fixedIn, payFixed, removeFixed, type FixedRow } from "@/lib/fixedExpenses";
import { dueInMonth, type UserCard } from "@/lib/userCards";
import { cn } from "@/lib/utils";
import { FixedDialog } from "./FixedDialog";
import { FixedIcon } from "./FixedIcon";

const brl = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
type Demo = { cards: UserCard[]; activity: CardActivity; onActivity: (c: Change[]) => Promise<void> };

/** Tela Gastos fixos: as contas de todo mês, com o que já foi pago. `demo` é só da prévia local (/__ui). */
export const FixedTab = ({ demo }: { demo?: Demo }) => {
  const live = useCardActivity(!demo);
  const mine = useUserCards();
  const confirm = useConfirm();
  const { toast } = useToast();
  const [month, setMonth] = useState(() => monthOf(new Date()));
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<FixedRow | null>(null);
  const [idea, setIdea] = useState<(typeof FIXED_IDEAS)[number] | null>(null);

  const data = demo?.activity ?? live.data;
  const cards = demo?.cards ?? mine.cards;
  const change = demo?.onActivity ?? live.change;
  const label = format(parseISO(month), "MMMM 'de' yyyy", { locale: ptBR });
  const monthName = format(parseISO(month), "MMMM", { locale: ptBR });
  const today = format(new Date(), "yyyy-MM-dd");

  const rows = data.fixed.flatMap((row) => {
    const now = fixedIn(row, data.fixedMonths, month);
    return now ? [{ row, ...now, due: dueInMonth(parseISO(month), row.due_day) }] : [];
  }).sort((a, b) => a.due.localeCompare(b.due) || a.row.name.localeCompare(b.row.name));
  const total = rows.reduce((s, r) => s + r.amount, 0);
  const paid = rows.filter((r) => r.paid).reduce((s, r) => s + r.amount, 0);
  const left = Math.round((total - paid) * 100) / 100;
  const byCategory = [...rows.reduce((m, r) => m.set(r.row.category, (m.get(r.row.category) ?? 0) + r.amount), new Map<string, number>())].sort((a, b) => b[1] - a[1]);

  const run = async (changes: Change[], done?: string) => {
    try { await change(changes); if (done) toast({ title: done }); return true; }
    catch { toast({ title: "Não deu para salvar", description: "Confira a internet e tente de novo.", variant: "destructive" }); return false; }
  };
  const start = (row: FixedRow | null, from: (typeof FIXED_IDEAS)[number] | null = null) => { setEditing(row); setIdea(from); setOpen(true); };
  const remove = async (row: FixedRow) => {
    const first = row.start_month.slice(0, 7) >= month.slice(0, 7);
    if (!(await confirm({ title: `Excluir "${row.name}"?`, description: first ? "Ele some de todos os meses." : `Ele sai de ${monthName} em diante. Os meses anteriores continuam.`, confirmLabel: "Excluir" }))) return;
    run([removeFixed(row, month, shiftMonth(month, -1))], "Gasto excluído");
  };

  if (!demo && live.loading) return <div className="space-y-3"><Skeleton className="h-40 rounded-[20px]" /><Skeleton className="h-64 rounded-[20px]" /></div>;
  if (!demo && live.failed) return <p className="rounded-[20px] bg-card p-6 text-sm text-muted-foreground">Não deu para carregar seus gastos agora. Atualize a página para tentar de novo.</p>;

  return (
    <>
      <div className="grid grid-cols-1 items-start gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.55fr)]">
        <div className="space-y-3">
          <div className="rounded-[20px] bg-card p-6">
            <p className="text-[13px] text-muted-foreground">Gastos fixos de {monthName}</p>
            <p className="mt-1.5 text-[2.3rem] font-semibold leading-none tracking-tight tabular-nums">{brl(total)}</p>
            <div className="mt-5 h-2.5 overflow-hidden rounded-full bg-secondary" role="progressbar" aria-label="Quanto já foi pago" aria-valuemin={0} aria-valuemax={100} aria-valuenow={total ? Math.round((paid / total) * 100) : 0}>
              <motion.div className="h-full rounded-full bg-primary" initial={false} animate={{ width: `${total ? (paid / total) * 100 : 0}%` }} transition={{ type: "spring", stiffness: 160, damping: 24 }} />
            </div>
            <div className="mt-3 flex justify-between text-[13px] tabular-nums text-muted-foreground"><span>{brl(paid)} pago</span><span>{total > 0 && left === 0 ? "Tudo pago" : `Falta ${brl(left)}`}</span></div>
          </div>
          {byCategory.length > 1 && (
            <div className="rounded-[20px] bg-card p-6">
              <p className="text-[13px] text-muted-foreground">Por categoria</p>
              <ul className="mt-4 space-y-3.5">
                {byCategory.map(([name, value]) => (
                  <li key={name} className="flex items-center gap-3">
                    <FixedIcon category={name} />
                    <span className="min-w-0 flex-1 truncate text-[14px]">{tv(name)}</span>
                    <span className="text-[14px] font-semibold tabular-nums">{brl(value)}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="rounded-[20px] bg-card p-3 sm:p-4">
          <div className="flex items-center justify-between gap-2 pb-2 pt-1">
            <div className="flex items-center">
              <Button variant="ghost" size="icon" className="h-9 w-9" aria-label="Mês anterior" onClick={() => setMonth(shiftMonth(month, -1))}><ChevronLeft className="h-4 w-4" /></Button>
              <h2 className="min-w-[156px] text-center text-[16px] font-semibold first-letter:uppercase">{label}</h2>
              <Button variant="ghost" size="icon" className="h-9 w-9" aria-label="Próximo mês" onClick={() => setMonth(shiftMonth(month, 1))}><ChevronRight className="h-4 w-4" /></Button>
            </div>
            <Button size="sm" onClick={() => start(null)}><Plus className="h-4 w-4 sm:mr-1" /><span className="sr-only sm:not-sr-only">Gasto fixo</span></Button>
          </div>

          {rows.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <p className="text-[17px] font-semibold">Quais contas você paga todo mês?</p>
              <p className="mt-1.5 text-[14px] text-muted-foreground">Assinaturas e parcelas já têm a tela delas. Aqui entram as outras.</p>
              <div className="mx-auto mt-6 flex max-w-md flex-wrap justify-center gap-2">
                {FIXED_IDEAS.map((i) => (
                  <button key={i.name} type="button" onClick={() => start(null, i)} className="inline-flex h-10 items-center gap-2 rounded-full bg-secondary px-4 text-[14px] font-medium transition-colors hover:bg-foreground/15"><Plus className="h-3.5 w-3.5 text-primary" />{i.name}</button>
                ))}
              </div>
            </div>
          ) : (
            <ul>
              <AnimatePresence initial={false}>
                {rows.map(({ row, amount, paid: done, due }) => {
                  const late = !done && due < today;
                  const card = cards.find((c) => c.id === row.card_id);
                  return (
                    <motion.li key={row.id} {...coupleCtx(row.end_month ? null : fromFixed(row))} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                      className="flex items-center gap-x-1 rounded-2xl p-2 transition-colors hover:bg-secondary/40 sm:gap-x-2">
                      <PayCheck paid={done} label={`${row.name}: ${done ? "pago" : "em aberto"}`} onClick={() => run([payFixed(row, data.fixedMonths, month, !done)])} />
                      <span className="hidden sm:block"><FixedIcon category={row.category} /></span>
                      <span className={cn("min-w-0 flex-1 pl-1 transition-opacity", done && "opacity-60")}>
                        <span className={cn("block truncate text-[15px] font-medium", done && "line-through decoration-foreground/40")}>{row.name}</span>
                        <span className="block truncate text-[13px] text-muted-foreground">
                          <span className={cn(late && "text-warning")}>{done ? "Pago" : late ? `Venceu dia ${Number(due.slice(8))}` : `Vence dia ${Number(due.slice(8))}`}</span>
                          {card ? ` · ${card.name}` : ""}{row.varies ? " · valor varia" : ""}
                        </span>
                      </span>
                      <span className={cn("text-[15px] font-semibold tabular-nums", done && "text-muted-foreground")}>{brl(amount)}</span>
                      <span className="flex shrink-0">
                        <Button variant="ghost" size="icon" className="h-9 w-8 text-muted-foreground sm:w-9" aria-label={`Editar ${row.name}`} onClick={() => start(row)}><Pencil className="h-4 w-4" /></Button>
                        <Button variant="ghost" size="icon" className="h-9 w-8 text-muted-foreground sm:w-9" aria-label={`Excluir ${row.name}`} onClick={() => remove(row)}><Trash2 className="h-4 w-4" /></Button>
                      </span>
                    </motion.li>
                  );
                })}
              </AnimatePresence>
            </ul>
          )}
        </div>
      </div>
      <FixedDialog open={open} onClose={() => setOpen(false)} editing={editing} idea={idea} month={month} monthName={monthName} months={data.fixedMonths} cards={cards} onSave={run} />
    </>
  );
};
