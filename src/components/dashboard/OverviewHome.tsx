import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  addDays, eachDayOfInterval, endOfMonth, format, isSameDay, isToday, isTomorrow, startOfDay, startOfMonth, startOfWeek, endOfWeek, isSameMonth,
} from "date-fns";
import { ptBR } from "date-fns/locale";
import { ArrowRight, CalendarClock, CreditCard, Landmark, ListChecks, Plus, Repeat } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { SubscriptionLogo } from "@/components/dashboard/SubscriptionLogo";
import { serif } from "@/components/story/chapters";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";
import { CardStackPanel } from "@/components/cards/CardStackPanel";
import { useUserCards } from "@/hooks/useUserCards";
import { PurchasesPanel } from "@/components/purchases/PurchasesPanel";
import { usePurchases } from "@/hooks/usePurchases";
import type { Purchase } from "@/lib/purchases";
import { useMonthCharges } from "@/hooks/useMonthCharges";
import { monthTotal, type ChargeKind, type MonthCharge, type MonthSubscription } from "@/lib/monthTotal";
import { useCardActivity } from "@/hooks/useCardActivity";
import { cardSummary, type CardSummary } from "@/lib/cardMonth";
import type { UserCard } from "@/lib/userCards";
import { KIND_META, type BillKind, type UnifiedBill } from "./UnifiedBills";

const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const brl = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

/** Cores do mês: verde de destaque em tons, aviso só para dívida. */
const KIND_COLOR: Record<ChargeKind, string> = {
  subscription: "hsl(var(--c-primary))",
  card: "hsl(var(--c-primary) / .62)",
  installment: "hsl(var(--c-primary) / .38)",
  purchase: "hsl(var(--c-foreground) / .85)",
  financing: "hsl(var(--c-foreground) / .45)",
  loan: "hsl(var(--c-foreground) / .25)",
  debt: "hsl(var(--c-warning))",
};
const KIND_ORDER: ChargeKind[] = ["subscription", "card", "installment", "purchase", "financing", "loan", "debt"];
const KIND_PLURAL: Record<ChargeKind, string> = {
  subscription: "Assinaturas", card: "Faturas", installment: "Parcelas", purchase: "Compras online", financing: "Financiamentos", loan: "Empréstimos", debt: "Dívidas",
};

type Props = {
  bills: UnifiedBill[];
  subscriptions: MonthSubscription[];
  subscriptionCount: number;
  onGo: (tab: string, sub?: string, cardId?: string) => void;
  onAddSubscription: () => void;
  /** Só da prévia local (/__ui). */
  demoCards?: { cards: UserCard[]; summaryOf: (id: string) => CardSummary };
  demoPurchases?: Purchase[];
  demoCharges?: MonthCharge[];
};

export const OverviewHome = ({ bills, subscriptions, subscriptionCount, onGo, onAddSubscription, demoCards, demoPurchases, demoCharges }: Props) => {
  const { user } = useAuth();
  const mine = useUserCards();
  const bought = usePurchases(!demoPurchases);
  const purchasesPanel = <PurchasesPanel purchases={demoPurchases ?? bought.purchases} onOpen={() => onGo("purchases")} />;
  const activity = useCardActivity(!demoCards);
  const real = useMonthCharges(subscriptions, activity, bought, !demoCharges);
  const month = demoCharges ? { charges: demoCharges, loading: false, failed: false } : real;
  const cardsPanel = demoCards ? <CardStackPanel {...demoCards} onGo={onGo} />
    : mine.loading || mine.failed || activity.loading || activity.failed ? null
    : <CardStackPanel cards={mine.cards} summaryOf={(id) => cardSummary(id, activity.data, new Date())} onGo={onGo} />;
  const { data: tasks = [] } = useQuery({
    queryKey: ["tasks", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase.from("tasks").select("*").eq("user_id", user!.id).order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: !!user?.id,
  });

  const today = startOfDay(new Date());
  const monthStart = startOfMonth(today);
  const monthEnd = endOfMonth(today);

  const m = useMemo(() => {
    const spend = bills.filter((b) => !b.receivable);
    const next30 = spend.filter((b) => b.dueDate >= today && b.dueDate <= addDays(today, 30));
    const overdue = spend.filter((b) => b.dueDate < today);
    const receivable = bills.filter((b) => b.receivable).reduce((s, b) => s + b.value, 0);
    const perKindMonthly = (k: BillKind) => spend.filter((b) => b.kind === k).reduce((s, b) => s + b.value, 0);
    return {
      next30, receivable, overdue,
      subsMonthly: perKindMonthly("subscription"),
      installmentsMonthly: perKindMonthly("installment"),
      installmentsCount: spend.filter((b) => b.kind === "installment").length,
      owe: perKindMonthly("debt") + perKindMonthly("financing"),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bills]);

  const sum = monthTotal(month.charges, today);
  const byKind = KIND_ORDER.map((kind) => ({ kind, total: month.charges.filter((c) => c.kind === kind).reduce((s, c) => s + c.value, 0) })).filter((x) => x.total > 0);

  const pendingTasks = tasks.filter((t) => !t.completed);
  const monthName = cap(format(today, "MMMM 'de' yyyy", { locale: ptBR }));
  const empty = bills.length === 0;

  return (
    <div className="space-y-3">
      {/* ---------- o mês ---------- */}
      <section className="grid grid-cols-1 gap-3 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <div className="flex flex-col rounded-[20px] bg-card p-6 sm:p-8">
          <p className="text-[13px] font-medium text-muted-foreground">Total de {monthName.toLowerCase()}</p>
          <h1 className="mt-4 text-[3.2rem] leading-[0.95] tracking-[-0.02em] tabular-nums sm:text-[4.2rem]" style={serif}>
            {month.failed ? "—" : month.loading ? <Skeleton className="h-[1em] w-[5ch]" /> : brl(sum.total)}
          </h1>
          <p className="mt-3 text-[15px] text-muted-foreground">
            {month.failed ? "Não deu para somar o mês agora. Atualize a página para tentar de novo."
              : month.loading ? "Somando o mês..."
              : sum.total === 0 ? "Nenhum gasto registrado neste mês."
              : sum.left === 0 ? <>Nada mais vence até {format(monthEnd, "d/MM")}.</>
              : <><b className="font-medium text-foreground">{brl(sum.gone)}</b> já passou e <b className="font-medium text-foreground">{brl(sum.left)}</b> ainda {sum.upcoming === 1 ? "vence" : "vencem"} até {format(monthEnd, "d/MM")}, em {sum.upcoming} {sum.upcoming === 1 ? "cobrança" : "cobranças"}.</>}
          </p>

          {!month.loading && !month.failed && byKind.length > 0 && (
            <div className="mt-auto">
              <div className="mt-8 flex h-3 gap-[3px] overflow-hidden rounded-full" role="img" aria-label="Divisão do total do mês por tipo">
                {byKind.map((x) => (
                  <div key={x.kind} style={{ width: `${(x.total / sum.total) * 100}%`, background: KIND_COLOR[x.kind] }} />
                ))}
              </div>
              <ul className="mt-5 grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-3">
                {byKind.map((x) => (
                  <li key={x.kind} className="flex items-start gap-2.5">
                    <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: KIND_COLOR[x.kind] }} />
                    <span>
                      <span className="block text-[13px] text-muted-foreground">{KIND_PLURAL[x.kind]}</span>
                      <span className="block text-[15px] font-semibold tabular-nums">{brl(x.total)}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {m.overdue.length > 0 && (
            <button type="button" onClick={() => onGo("bills", "calendar")}
              className="mt-7 flex w-full items-center justify-between rounded-2xl bg-warning/10 px-4 py-3 text-left text-[14px]">
              <span><b className="font-semibold">{m.overdue.length} {m.overdue.length === 1 ? "conta atrasada" : "contas atrasadas"}</b>
                <span className="text-muted-foreground"> somando </span><b className="font-semibold tabular-nums">{brl(m.overdue.reduce((s, b) => s + b.value, 0))}</b></span>
              <ArrowRight className="h-4 w-4 text-muted-foreground" />
            </button>
          )}

          {m.receivable > 0 && (
            <button type="button" onClick={() => onGo("debts", "debto")}
              className="mt-3 flex w-full items-center justify-between rounded-2xl bg-secondary px-4 py-3 text-left text-[14px] transition-colors hover:bg-secondary/70">
              <span><span className="text-muted-foreground">Te devem </span><b className="font-semibold tabular-nums">{brl(m.receivable)}</b><span className="text-muted-foreground"> (não entra na conta acima)</span></span>
              <ArrowRight className="h-4 w-4 text-muted-foreground" />
            </button>
          )}
        </div>

        <MonthDots bills={month.charges} today={today} onOpen={() => onGo("bills", "calendar")} />
      </section>

      {empty ? (
        <section className={cn("grid grid-cols-1 items-start gap-3", cardsPanel && "lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]")}>
          <div className="min-w-0 space-y-3">
            <EmptyStart onAddSubscription={onAddSubscription} onGo={onGo} />
            {purchasesPanel}
          </div>
          {cardsPanel}
        </section>
      ) : (
        <section className="grid grid-cols-1 gap-3 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
          {/* ---------- próximas cobranças e compras ---------- */}
          <div className="min-w-0 space-y-3">
          <div className="rounded-[20px] bg-card">
            <div className="flex items-center justify-between px-6 pb-2 pt-5">
              <h2 className="text-[17px] font-semibold">Próximos 30 dias</h2>
              <button type="button" onClick={() => onGo("bills", "calendar")} className="inline-flex items-center gap-1 text-[13px] font-medium text-primary hover:underline">
                Ver todos <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
            {m.next30.length === 0 ? (
              <p className="px-6 pb-6 pt-2 text-sm text-muted-foreground">Nenhuma cobrança nos próximos 30 dias.</p>
            ) : (
              <UpcomingList bills={m.next30.slice(0, 8)} />
            )}
          </div>
          {purchasesPanel}
          </div>

          {/* ---------- cartões e atalhos ---------- */}
          <div className="min-w-0 space-y-3 self-start">
          {cardsPanel}
          <div className="grid grid-cols-2 gap-3">
            <Tile wide icon={Repeat} label="Assinaturas" value={brl(m.subsMonthly)} note={`${subscriptionCount} ${subscriptionCount === 1 ? "ativa" : "ativas"} · por mês`} onClick={() => onGo("subscriptions")} />
            <Tile icon={CreditCard} label="Parcelas" value={brl(m.installmentsMonthly)} note={`${m.installmentsCount} ${m.installmentsCount === 1 ? "compra" : "compras"} · por mês`} onClick={() => onGo("cards", "installments")} />
            <Tile icon={Landmark} label="Dívidas" value={brl(m.owe)} note="você paga por mês" onClick={() => onGo("debts")} />
            <Tile icon={ListChecks} label="Tarefas" value={String(pendingTasks.length)} note={pendingTasks[0]?.title ?? "nenhuma pendente"} onClick={() => onGo("tasks")} />
          </div>
          </div>
        </section>
      )}
    </div>
  );
};

/* ---------- peças ---------- */

const dayLabel = (d: Date) => (isToday(d) ? "Hoje" : isTomorrow(d) ? "Amanhã" : cap(format(d, "EEEE, d 'de' MMMM", { locale: ptBR })));

const UpcomingList = ({ bills }: { bills: UnifiedBill[] }) => {
  const groups: { day: Date; items: UnifiedBill[] }[] = [];
  bills.forEach((b) => {
    const g = groups.find((x) => isSameDay(x.day, b.dueDate));
    if (g) g.items.push(b); else groups.push({ day: b.dueDate, items: [b] });
  });
  return (
    <div className="pb-3">
      {groups.map((g) => (
        <div key={g.day.toISOString()}>
          <p className="px-6 pb-1 pt-4 text-[12px] font-medium text-muted-foreground">{dayLabel(g.day)}</p>
          <ul>
            {g.items.map((b) => (
              <li key={b.id} className="flex items-center gap-3.5 px-6 py-2.5">
                {b.kind === "subscription" ? <SubscriptionLogo name={b.name} website={b.website} size={36} /> : (
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-secondary text-muted-foreground">{KIND_META[b.kind].icon}</span>
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[15px] font-medium">{b.name}</p>
                  <p className="truncate text-[13px] text-muted-foreground">{KIND_META[b.kind].label}{b.meta ? ` · ${b.meta}` : ""}</p>
                </div>
                <p className="text-[15px] font-semibold tabular-nums">{brl(b.value)}</p>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
};

const MonthDots = ({ bills, today, onOpen }: { bills: MonthCharge[]; today: Date; onOpen: () => void }) => {
  const days = eachDayOfInterval({ start: startOfWeek(startOfMonth(today)), end: endOfWeek(endOfMonth(today)) });
  const byDay = (d: Date) => bills.filter((b) => isSameDay(b.dueDate, d));
  const busiest = Math.max(1, ...days.map((d) => byDay(d).reduce((s, b) => s + b.value, 0)));
  return (
    <div className="rounded-[20px] bg-card p-6">
      <div className="flex items-center justify-between">
        <h2 className="text-[17px] font-semibold">Gastos por dia</h2>
        <button type="button" onClick={onOpen} className="grid h-8 w-8 place-items-center rounded-lg text-muted-foreground hover:bg-secondary hover:text-foreground" aria-label="Abrir calendário">
          <CalendarClock className="h-4 w-4" />
        </button>
      </div>
      <div className="mt-5 grid grid-cols-7 gap-1.5 text-center">
        {["D", "S", "T", "Q", "Q", "S", "S"].map((d, i) => (
          <span key={i} className="pb-1 text-[11px] font-medium text-muted-foreground/70">{d}</span>
        ))}
        {days.map((d) => {
          const list = byDay(d);
          const sum = list.reduce((s, b) => s + b.value, 0);
          const inMonth = isSameMonth(d, today);
          const past = d < today;
          return (
            <div key={d.toISOString()} title={list.length ? `${format(d, "d/MM")}: ${list.map((b) => b.name).join(", ")} · ${brl(sum)}` : undefined}
              className={cn(
                "relative grid aspect-square place-items-center rounded-lg text-[13px] tabular-nums",
                !inMonth && "opacity-0",
                past && "text-muted-foreground/40",
                isToday(d) && "ring-1 ring-foreground/40",
              )}
              style={list.length ? { background: `hsl(var(--c-primary) / ${0.12 + 0.5 * (sum / busiest)})`, color: "hsl(var(--c-foreground))", fontWeight: 600 } : undefined}>
              {format(d, "d")}
            </div>
          );
        })}
      </div>
      <p className="mt-4 text-[13px] text-muted-foreground">Quanto mais forte o verde, mais sai naquele dia.</p>
    </div>
  );
};

const Tile = ({ icon: Icon, label, value, note, onClick, wide }: { wide?: boolean; icon: typeof Repeat; label: string; value: string; note: string; onClick: () => void }) => (
  <button type="button" onClick={onClick}
    className={cn("group flex min-h-[132px] flex-col rounded-[20px] bg-card p-5 text-left transition-colors hover:bg-secondary", wide && "col-span-2")}>
    <span className="flex items-center justify-between">
      <span className="flex items-center gap-2 text-[13px] font-medium text-muted-foreground"><Icon className="h-4 w-4" /> {label}</span>
      <ArrowRight className="h-4 w-4 -translate-x-1 text-muted-foreground opacity-0 transition group-hover:translate-x-0 group-hover:opacity-100" />
    </span>
    <span className="mt-auto pt-4 text-[1.45rem] font-semibold leading-tight tracking-tight tabular-nums">{value}</span>
    <span className="mt-0.5 truncate text-[12.5px] text-muted-foreground">{note}</span>
  </button>
);

const EmptyStart = ({ onAddSubscription, onGo }: { onAddSubscription: () => void; onGo: (tab: string, sub?: string) => void }) => (
  <section className="rounded-[20px] border border-dashed border-border p-8">
    <h2 className="text-[1.9rem] leading-tight" style={serif}>Cadastre o que você paga todo mês</h2>
    <p className="mt-2 max-w-xl text-[15px] text-muted-foreground">
      Com as assinaturas e as parcelas do cartão aqui, o painel mostra quanto ainda sai no mês e avisa antes de cada cobrança.
    </p>
    <div className="mt-6 flex flex-wrap gap-2">
      <button type="button" onClick={onAddSubscription} className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-primary px-4 text-[14px] font-semibold text-primary-foreground">
        <Plus className="h-4 w-4" /> Assinatura
      </button>
      <button type="button" onClick={() => onGo("cards", "installments")} className="inline-flex h-10 items-center rounded-xl px-4 text-[14px] font-medium hover:bg-secondary bg-secondary/60">
        Compra parcelada
      </button>
      <button type="button" onClick={() => onGo("debts")} className="inline-flex h-10 items-center rounded-xl px-4 text-[14px] font-medium hover:bg-secondary bg-secondary/60">
        Dívida
      </button>
    </div>
  </section>
);
