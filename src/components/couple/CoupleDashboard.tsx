import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { COUPLE_SECTIONS, couplePath, type CoupleSectionKey } from "@/components/dashboard/shell/sections";
import { Skeleton } from "@/components/ui/skeleton";
import type { Couple } from "@/hooks/useCouple";
import { moneyOf, useCoupleMoney, type CoupleDemo } from "@/hooks/useCoupleMoney";
import { useToast } from "@/hooks/use-toast";
import { monthOf } from "@/lib/cardMonth";
import { coupleMonth, type CoupleItem } from "@/lib/couple";
import { BillsTab } from "./BillsTab";
import { CoupleBanner } from "./CoupleBanner";
import type { Save } from "./CoupleDialogs";
import { CoupleSettings } from "./CoupleSettings";
import { DreamsTab } from "./DreamsTab";
import { MonthTab } from "./MonthTab";
import { MonthNav } from "./parts";
import { WealthTab } from "./WealthTab";

/** Espaço Couple: cada tela tem o seu endereço e o seu item no menu. O mês escolhido vale para Nosso mês e Contas. */
export const CoupleDashboard = ({ couple, section, demo }: { couple: Couple; section: CoupleSectionKey; demo?: CoupleDemo }) => {
  const store = useCoupleMoney(couple, demo);
  const { toast } = useToast();
  const navigate = useNavigate();
  const [month, setMonth] = useState(() => monthOf(new Date()));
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

  const monthNav = (
    <div className="flex w-full justify-center rounded-[18px] bg-card p-1.5 sm:w-fit"><MonthNav month={month} onChange={setMonth} /></div>
  );

  return (
    <div className="space-y-5">
      {section === "month" ? <CoupleBanner couple={couple} people={store.people} demo={!!demo} /> : <h1 className="sr-only">{COUPLE_SECTIONS[section].label}</h1>}
      {(section === "month" || section === "bills") && monthNav}

      {section === "month" && <MonthTab store={store} month={month} now={now} today={today} onPay={pay} onGo={() => { navigate(couplePath("bills")); window.scrollTo({ top: 0 }); }} save={save} />}
      {section === "bills" && <BillsTab store={store} month={month} now={now} today={today} onPay={pay} onPayer={(i, id) => mark(i, id)} save={save} />}
      {section === "dreams" && <DreamsTab store={store} today={today} save={save} />}
      {section === "wealth" && <WealthTab store={store} save={save} />}
      {section === "settings" && <CoupleSettings couple={couple} />}
    </div>
  );
};
