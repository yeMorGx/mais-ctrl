import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Skeleton } from "@/components/ui/skeleton";
import type { Couple } from "@/hooks/useCouple";
import { moneyOf, useCoupleMoney, type CoupleDemo } from "@/hooks/useCoupleMoney";
import { useToast } from "@/hooks/use-toast";
import { monthOf } from "@/lib/cardMonth";
import { coupleMonth, type CoupleItem } from "@/lib/couple";
import { cn } from "@/lib/utils";
import { BillsTab } from "./BillsTab";
import { CoupleBanner } from "./CoupleBanner";
import type { Save } from "./CoupleDialogs";
import { CoupleSettings } from "./CoupleSettings";
import { DreamsTab } from "./DreamsTab";
import { MonthTab } from "./MonthTab";
import { MonthNav } from "./parts";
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

  const narrow = typeof window !== "undefined" && window.matchMedia("(max-width: 639px)").matches;
  const hidden = narrow ? { opacity: 0, x: 0, y: "-70%" } : { opacity: 0, x: "-70%", y: 0 };
  const navBlock = (
      <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="flex flex-col sm:flex-row sm:items-center">
        <nav aria-label="Seções do +2" className="relative z-10 flex w-full overflow-x-auto rounded-[18px] bg-card p-1.5 shadow-[0_0_0_1px_hsl(var(--c-background))] [scrollbar-width:none] sm:w-auto">
          {TABS.map(([k, label]) => (
            <button key={k} type="button" aria-current={tab === k ? "page" : undefined} onClick={() => go(k)}
              className={cn("relative h-10 flex-1 whitespace-nowrap rounded-xl px-3 text-[14px] font-medium transition-colors sm:px-5", tab === k ? "text-foreground" : "text-muted-foreground hover:text-foreground")}>
              {tab === k && <motion.span layoutId="mais2-aba" className="absolute inset-0 rounded-xl bg-secondary" transition={{ type: "spring", stiffness: 380, damping: 32 }} />}
              <span className="relative">{label}</span>
            </button>
          ))}
        </nav>
        <AnimatePresence initial={false} mode="popLayout">
          {(tab === "mes" || tab === "contas") && (
            // Sai de trás das abas: fica embaixo delas (z menor) e desliza para fora.
            <motion.div key="mes" initial={hidden} animate={{ opacity: 1, x: 0, y: 0 }} exit={hidden} transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
              className="z-0 -mt-4 flex justify-center rounded-b-[18px] bg-card/60 px-1.5 pb-1.5 pt-5 backdrop-blur-md sm:-ml-5 sm:mt-0 sm:rounded-b-none sm:rounded-r-[18px] sm:py-1.5 sm:pl-6 sm:pr-1.5">
              <MonthNav month={month} onChange={setMonth} />
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
  );

  return (
    <div className="space-y-5">
      <CoupleBanner couple={couple} people={store.people} settings={demo ? undefined : <CoupleSettings couple={couple} />} demo={!!demo} />

      {navBlock}

      {tab === "mes" && <MonthTab store={store} month={month} now={now} today={today} onPay={pay} onGo={() => go("contas")} save={save} />}
      {tab === "contas" && <BillsTab store={store} month={month} now={now} today={today} onPay={pay} onPayer={(i, id) => mark(i, id)} save={save} />}
      {tab === "sonhos" && <DreamsTab store={store} today={today} save={save} />}
      {tab === "patrimonio" && <WealthTab store={store} save={save} />}
    </div>
  );
};
