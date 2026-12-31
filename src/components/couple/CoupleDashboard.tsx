import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { COUPLE_SECTIONS, couplePath, type CoupleSectionKey } from "@/components/dashboard/shell/sections";
import { Skeleton } from "@/components/ui/skeleton";
import type { Couple } from "@/hooks/useCouple";
import { moneyOf, useCoupleMoney, type CoupleDemo } from "@/hooks/useCoupleMoney";
import { useCoupleLife } from "@/hooks/useCoupleLife";
import { useToast } from "@/hooks/use-toast";
import { monthOf } from "@/lib/cardMonth";
import { coupleMonth, type CoupleItem } from "@/lib/couple";
import { BillsTab } from "./BillsTab";
import { CalendarTab } from "./CalendarTab";
import { CoupleBanner } from "./CoupleBanner";
import type { Save } from "./CoupleDialogs";
import { CoupleSettings } from "./CoupleSettings";
import { DatesTab } from "./DatesTab";
import { DreamsTab } from "./DreamsTab";
import type { SaveLife } from "./life";
import { LifeStrip } from "./LifeStrip";
import { MonthTab } from "./MonthTab";
import { OutingsTab } from "./OutingsTab";
import { MonthNav } from "./parts";
import { useDateParam } from "./useNovo";
import { PlacesTab } from "./PlacesTab";
import { WealthTab } from "./WealthTab";
import { WishesTab } from "./WishesTab";

/** O banco recusou por limite do grátis (ver couple_life_limits). */
const LIMIT = /premium_(wishes|places|outings|vault)/;
const LIFE = new Set<CoupleSectionKey>(["wishes", "places", "outings", "dates", "calendar"]);

/** Espaço Couple: cada tela tem o seu endereço e o seu item no menu. O mês escolhido vale para Nosso mês e Contas. */
export const CoupleDashboard = ({ couple, section, demo }: { couple: Couple; section: CoupleSectionKey; demo?: CoupleDemo }) => {
  const store = useCoupleMoney(couple, demo);
  const life = useCoupleLife(couple, !!demo, store.data.dreams.map((x) => x.image_url));
  const { toast } = useToast();
  // Fotos que ainda estão no endereço do Google ganham uma cópia, uma por vez.
  const { places } = life.data;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { void (async () => { for (const p of places) await life.keepPhoto(p); })(); }, [places]);
  const navigate = useNavigate();
  const [month, setMonth] = useState(() => monthOf(new Date()));
  useDateParam("mes", (date) => setMonth(`${date.slice(0, 7)}-01`));
  const d = new Date();
  const today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const now = coupleMonth(moneyOf(store.data), store.pair, month);

  const save: Save = async (changes, done, log) => {
    try { await store.change(changes, log); if (done) toast({ title: done }); return true; }
    catch { toast({ title: "Não deu para salvar", description: "Confira a internet e tente de novo.", variant: "destructive" }); return false; }
  };
  // Nada daqui entra em "Últimas atividades": estragaria a surpresa.
  const saveLife: SaveLife = async (job, done) => {
    try { await (typeof job === "function" ? job() : life.change(job)); if (done) toast({ title: done }); return true; }
    catch (e) {
      const limit = LIMIT.test((e as { message?: string })?.message ?? "");
      toast(limit ? { title: "Isso é do +Premium", description: "Um assina e os dois usam." } : { title: "Não deu para salvar", description: "Confira a internet e tente de novo.", variant: "destructive" });
      return false;
    }
  };
  const mark = (i: CoupleItem, paidBy: string | null) => {
    const entry = store.data.months.find((m) => m.bill_id === i.bill.id && m.month.slice(0, 7) === month.slice(0, 7));
    // Ao pagar, guarda o valor pago: mudar o preço depois não altera o que já passou.
    const row = paidBy ? { paid_at: entry?.paid_at ?? new Date().toISOString(), paid_by: paidBy, amount: i.amount } : { paid_at: null, paid_by: null };
    return save([entry ? { op: "update", in: "months", id: entry.id, row } : { op: "insert", in: "months", row: { bill_id: i.bill.id, month, amount: null, ...row } }], "",
      paidBy && !i.paid ? { action: "marcou como paga", name: i.bill.name, amount: i.amount } : undefined);
  };
  const pay = (i: CoupleItem) => mark(i, i.paid ? null : i.bill.payer ?? store.me?.id ?? null);

  if (store.loading || (LIFE.has(section) && life.loading)) return <div className="space-y-3"><Skeleton className="h-24 rounded-[20px]" /><div className="grid gap-3 lg:grid-cols-2"><Skeleton className="h-72 rounded-[20px]" /><Skeleton className="h-72 rounded-[20px]" /></div></div>;
  if (store.failed || (LIFE.has(section) && life.failed)) return <p className="rounded-[20px] bg-card p-6 text-sm text-muted-foreground">Não deu para carregar o espaço de vocês agora. Atualize a página para tentar de novo.</p>;

  const monthNav = (
    <div className="flex w-full justify-center rounded-[18px] bg-card p-1.5 sm:w-fit"><MonthNav month={month} onChange={setMonth} /></div>
  );

  return (
    <div className="space-y-5">
      {section === "month" ? <CoupleBanner couple={couple} people={store.people} demo={!!demo} /> : <h1 className="sr-only">{COUPLE_SECTIONS[section].label}</h1>}
      {section === "month" && <LifeStrip couple={couple} store={store} life={life} today={today} />}
      {(section === "month" || section === "bills") && monthNav}

      {section === "month" && <MonthTab store={store} month={month} now={now} today={today} onPay={pay} onGo={() => { navigate(couplePath("bills")); window.scrollTo({ top: 0 }); }} save={save} />}
      {section === "bills" && <BillsTab store={store} month={month} now={now} today={today} onPay={pay} onPayer={(i, id) => mark(i, id)} save={save} />}
      {section === "dreams" && <DreamsTab store={store} life={life} today={today} save={save} />}
      {section === "wealth" && <WealthTab store={store} save={save} />}
      {section === "wishes" && <WishesTab store={store} life={life} save={saveLife} />}
      {section === "places" && <PlacesTab store={store} life={life} today={today} save={saveLife} saveMoney={save} />}
      {section === "outings" && <OutingsTab store={store} life={life} today={today} save={saveLife} saveMoney={save} />}
      {section === "dates" && <DatesTab couple={couple} store={store} life={life} today={today} save={saveLife} />}
      {section === "calendar" && <CalendarTab couple={couple} store={store} life={life} today={today} save={saveLife} />}
      {section === "settings" && <CoupleSettings couple={couple} />}
    </div>
  );
};
