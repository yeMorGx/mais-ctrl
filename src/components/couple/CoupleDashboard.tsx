import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import { Skeleton } from "@/components/ui/skeleton";
import type { Couple } from "@/hooks/useCouple";
import { moneyOf, useCoupleMoney, type CoupleDemo } from "@/hooks/useCoupleMoney";
import { useToast } from "@/hooks/use-toast";
import { monthOf } from "@/lib/cardMonth";
import { coupleMonth, type CoupleItem } from "@/lib/couple";
import { cn } from "@/lib/utils";
import { BillsTab } from "./BillsTab";
import type { Save } from "./CoupleDialogs";
import { CoupleSettings } from "./CoupleSettings";
import { DreamsTab } from "./DreamsTab";
import { MonthTab } from "./MonthTab";
import { Face, MonthNav } from "./parts";
import { WealthTab } from "./WealthTab";

const TABS = [["mes", "Nosso mês"], ["contas", "Contas"], ["sonhos", "Sonhos"], ["patrimonio", "Patrimônio"]] as const;
type Tab = (typeof TABS)[number][0];

/** Espaço +2: o mês e o acerto, as contas, os sonhos e o patrimônio dos dois. */
export const CoupleDashboard = ({ couple, demo }: { couple: Couple; demo?: CoupleDemo }) => {
  const store = useCoupleMoney(couple, demo);
  const { toast } = useToast();
  const [params, setParams] = useSearchParams();
  const [month, setMonth] = useState(() => monthOf(new Date()));
  const wanted = params.get("mais2");
  const tab: Tab = TABS.find(([k]) => k === wanted)?.[0] ?? "mes";
  const go = (t: Tab) => { const next = new URLSearchParams(params); if (t === "mes") next.delete("mais2"); else next.set("mais2", t); setParams(next); };
  const d = new Date();
  const today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const now = coupleMonth(moneyOf(store.data), store.pair, month);

  const save: Save = async (changes, done, log) => {
    try { await store.change(changes, log); if (done) toast({ title: done }); return true; }
    catch { toast({ title: "Não deu para salvar", description: "Confira a internet e tente de novo.", variant: "destructive" }); return false; }
  };
  const mark = (i: CoupleItem, paidBy: string | null) => {
    const entry = store.data.months.find((m) => m.bill_id === i.bill.id && m.month.slice(0, 7) === month.slice(0, 7));
    // Ao pagar, guarda o valor pago: mudar o preço depois não altera o que já passou.
    const row = paidBy ? { paid_at: entry?.paid_at ?? new Date().toISOString(), paid_by: paidBy, amount: i.amount } : { paid_at: null, paid_by: null };
    return save([entry ? { op: "update", in: "months", id: entry.id, row } : { op: "insert", in: "months", row: { bill_id: i.bill.id, month, amount: null, ...row } }], "",
      paidBy && !i.paid ? { action: "marcou como paga", name: i.bill.name, amount: i.amount } : undefined);
  };
  const pay = (i: CoupleItem) => mark(i, i.paid ? null : i.bill.payer ?? store.me?.id ?? null);

  if (store.loading) return <div className="space-y-3"><Skeleton className="h-24 rounded-[20px]" /><div className="grid gap-3 lg:grid-cols-2"><Skeleton className="h-72 rounded-[20px]" /><Skeleton className="h-72 rounded-[20px]" /></div></div>;
  if (store.failed) return <p className="rounded-[20px] bg-card p-6 text-sm text-muted-foreground">Não deu para carregar o espaço de vocês agora. Atualize a página para tentar de novo.</p>;

  const names = store.people.map((p) => p.name).join(" e ");
  return (
    <div className="space-y-5">
      <header className="flex items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-4">
          <span className="flex -space-x-3">{store.people.map((p) => <span key={p.id} className="rounded-full bg-background p-[3px]"><Face person={p} size={48} /></span>)}</span>
          <div className="min-w-0"><h1 className="truncate text-[1.6rem] font-semibold leading-tight tracking-tight">{couple.couple_name || names}</h1>{couple.couple_name && <p className="truncate text-[14px] text-muted-foreground">{names}</p>}</div>
        </div>
        {!demo && <CoupleSettings couple={couple} />}
      </header>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav aria-label="Seções do +2" className="flex w-full overflow-x-auto rounded-2xl bg-card p-1 [scrollbar-width:none] sm:w-auto">
          {TABS.map(([k, label]) => (
            <button key={k} type="button" aria-current={tab === k ? "page" : undefined} onClick={() => go(k)}
              className={cn("relative h-10 flex-1 whitespace-nowrap rounded-xl px-3 text-[14px] font-medium transition-colors sm:px-5", tab === k ? "text-foreground" : "text-muted-foreground hover:text-foreground")}>
              {tab === k && <motion.span layoutId="mais2-aba" className="absolute inset-0 rounded-xl bg-secondary" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
              <span className="relative">{label}</span>
            </button>
          ))}
        </nav>
        {(tab === "mes" || tab === "contas") && <MonthNav month={month} onChange={setMonth} />}
      </div>

      {tab === "mes" && <MonthTab store={store} month={month} now={now} today={today} onPay={pay} onGo={() => go("contas")} save={save} />}
      {tab === "contas" && <BillsTab store={store} month={month} now={now} today={today} onPay={pay} onPayer={(i, id) => mark(i, id)} save={save} />}
      {tab === "sonhos" && <DreamsTab store={store} today={today} save={save} />}
      {tab === "patrimonio" && <WealthTab store={store} save={save} />}
    </div>
  );
};
