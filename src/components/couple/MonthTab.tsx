import { tv } from "@/i18n/values";
import { useState } from "react";
import { motion } from "framer-motion";
import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";
import { ArrowRight, Check, Heart, Pencil, Plus, SlidersHorizontal, Trash2, Undo2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PayCheck } from "@/components/cards/PayCheck";
import { FixedIcon } from "@/components/fixed/FixedIcon";
import { useConfirm } from "@/components/hero/ConfirmDialog";
import type { CoupleStore } from "@/hooks/useCoupleMoney";
import { incomeIn, SPLIT_LABEL, type CoupleIncome, type CoupleItem, type CoupleMonth } from "@/lib/couple";
import { cn } from "@/lib/utils";
import { CORAL } from "./CoupleLove";
import { IncomeDialog, SplitDialog, type Save } from "./CoupleDialogs";
import { brl, day, Face, monthName, Panel } from "./parts";

/** Nosso mês: entrou, saiu, o que falta e quem passa quanto para quem. */
export const MonthTab = ({ store, month, now, today, onPay, onGo, save }: {
  store: CoupleStore; month: string; now: CoupleMonth; today: string; onPay: (i: CoupleItem) => void; onGo: () => void; save: Save;
}) => {
  const [income, setIncome] = useState<{ editing: CoupleIncome | null } | null>(null);
  const [split, setSplit] = useState(false);
  const confirm = useConfirm();
  const open = now.items.filter((i) => !i.paid);
  const incomes = store.data.incomes.filter((i) => incomeIn(i, month) > 0);
  const [a, b] = store.people;
  const top = [...now.items.reduce((m, i) => m.set(i.bill.category, (m.get(i.bill.category) ?? 0) + i.amount), new Map<string, number>())].sort((x, y) => y[1] - x[1]).slice(0, 3);

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        <Panel className="flex flex-col">
          <p className="text-[13px] text-muted-foreground">{now.income.total === 0 ? "Contas do mês" : now.rest >= 0 ? "Sobra no mês" : "Falta no mês"}</p>
          <p className={cn("mt-2 text-[2.6rem] font-semibold leading-none tracking-tight tabular-nums", now.income.total > 0 && now.rest < 0 && "text-warning")}>{brl(now.income.total === 0 ? now.total : Math.abs(now.rest))}</p>
          {top.length > 0 && (
            <ul className="my-auto space-y-3 py-6">
              {top.map(([name, value]) => (
                <li key={name} className="flex items-center gap-3">
                  <FixedIcon category={name} />
                  <span className="min-w-0 flex-1 truncate text-[14.5px]">{name}</span>
                  <span className="text-[14.5px] font-medium tabular-nums">{brl(value)}</span>
                </li>
              ))}
            </ul>
          )}
          <div className="mt-auto h-2.5 overflow-hidden rounded-full bg-secondary" role="progressbar" aria-label="Quanto das contas já foi pago" aria-valuemin={0} aria-valuemax={100} aria-valuenow={now.total ? Math.round((now.paid / now.total) * 100) : 0}>
            <motion.div className="h-full rounded-full bg-primary" initial={false} animate={{ width: `${now.total ? (now.paid / now.total) * 100 : 0}%` }} transition={{ type: "spring", stiffness: 160, damping: 24 }} />
          </div>
          <dl className="grid grid-cols-3 gap-3 pt-5">
            {[["Entrou", now.income.total], ["Contas", now.total], ["Falta pagar", now.left]].map(([k, v]) => (
              <div key={k}><dt className="text-[12.5px] text-muted-foreground">{k}</dt><dd className="mt-0.5 text-[15.5px] font-semibold tabular-nums">{brl(v as number)}</dd></div>
            ))}
          </dl>
        </Panel>
        <Settle store={store} month={month} now={now} onRule={() => setSplit(true)} save={save} />
      </div>

      <div className="grid grid-cols-1 items-start gap-3 lg:grid-cols-2">
        <Panel title="Falta pagar" action={<button type="button" onClick={onGo} className="inline-flex items-center gap-1 text-[13px] font-medium text-primary hover:underline">Ver contas <ArrowRight className="h-3.5 w-3.5" /></button>}>
          {open.length === 0 ? <p className="text-[14px] text-muted-foreground">{now.items.length ? "Todas as contas deste mês estão pagas." : "Nenhuma conta neste mês ainda."}</p> : (
            <ul className="-mx-2 -my-1">
              {open.slice(0, 5).map((i) => (
                <li key={i.bill.id} className="flex items-center gap-2 rounded-2xl p-1.5 hover:bg-secondary/40">
                  <PayCheck paid={false} label={`${i.bill.name}: em aberto`} onClick={() => onPay(i)} />
                  <span className="min-w-0 flex-1"><span className="block truncate text-[15px] font-medium">{i.bill.name}</span><span className={cn("block text-[13px]", i.due < today ? "text-warning" : "text-muted-foreground")}>{i.due < today ? "Venceu" : "Vence"} {day(i.due)}</span></span>
                  <span className="pr-2 text-[15px] font-semibold tabular-nums">{brl(i.amount)}</span>
                </li>
              ))}
            </ul>
          )}
          {open.length > 5 && <p className="mt-3 text-[13px] text-muted-foreground">e mais {open.length - 5}</p>}
        </Panel>

        <div className="space-y-3">
          <Panel title="Renda" action={<Button variant="outline" size="sm" onClick={() => setIncome({ editing: null })}><Plus className="mr-1 h-4 w-4" />Renda</Button>}>
            {incomes.length === 0 ? <p className="text-[14px] text-muted-foreground">Cadastre a renda dos dois para ver quanto sobra e dividir pela renda.</p> : (
              <ul className="-mx-2 -my-1">
                {incomes.map((i) => (
                  <li key={i.id} className="flex items-center gap-3 rounded-2xl p-2 hover:bg-secondary/40">
                    <Face person={store.person(i.member_id)} size={36} />
                    <span className="min-w-0 flex-1"><span className="block truncate text-[15px] font-medium">{i.name}</span><span className="block text-[13px] text-muted-foreground">{store.person(i.member_id)?.name}</span></span>
                    <span className="text-[15px] font-semibold tabular-nums">{brl(incomeIn(i, month))}</span>
                    <span className="flex">
                      <Button variant="ghost" size="icon" className="h-9 w-8 text-muted-foreground" aria-label={`Editar ${i.name}`} onClick={() => setIncome({ editing: i })}><Pencil className="h-4 w-4" /></Button>
                      <Button variant="ghost" size="icon" className="h-9 w-8 text-muted-foreground" aria-label={`Excluir ${i.name}`} onClick={async () => { if (await confirm({ title: `Excluir "${i.name}"?`, description: "Ela sai de todos os meses, e a divisão pela renda muda.", confirmLabel: "Excluir" })) save([{ op: "delete", in: "incomes", id: i.id }], "Renda excluída", { action: "excluiu a renda", name: i.name }); }}><Trash2 className="h-4 w-4" /></Button>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
          {store.activities.length > 0 && (
            <Panel title="Últimas atividades">
              <ul className="space-y-3">
                {store.activities.slice(0, 4).map((x) => (
                  <li key={x.id} className="flex items-center gap-3 text-[13.5px]">
                    <Face person={store.person(x.actor_id)} size={28} />
                    <span className="min-w-0 flex-1 truncate"><b className="font-medium">{store.person(x.actor_id)?.name ?? "Alguém"}</b> <span className="text-muted-foreground">{tv(x.action)}{x.metadata?.name ? ` ${x.metadata.name}` : ""}</span></span>
                    <span className="shrink-0 text-[12px] text-muted-foreground">{formatDistanceToNow(new Date(x.created_at), { locale: ptBR, addSuffix: true })}</span>
                  </li>
                ))}
              </ul>
            </Panel>
          )}
        </div>
      </div>
      <IncomeDialog store={store} month={month} open={!!income} editing={income?.editing ?? null} onClose={() => setIncome(null)} onSave={save} />
      {a && b && <SplitDialog store={store} open={split} onClose={() => setSplit(false)} onSave={async (s) => { try { await store.setSplit(s); return true; } catch { return false; } }} />}
    </div>
  );
};

const Settle = ({ store, month, now, onRule, save }: { store: CoupleStore; month: string; now: CoupleMonth; onRule: () => void; save: Save }) => {
  const s = now.settle;
  const [a, b] = store.people;
  const [from, to] = [store.person(s.from), store.person(s.to)];
  const counted = s.paidOwner + s.paidPartner;
  const settled = store.data.settlements.filter((x) => x.month.slice(0, 7) === month.slice(0, 7));
  const last = settled[settled.length - 1];
  const verb = from?.me ? "Você passa" : `${from?.name} passa`;
  const target = to?.me ? "para você" : `para ${to?.name}`;

  return (
    <section className="relative flex flex-col overflow-hidden rounded-[20px] p-5 sm:p-6" style={{ background: `linear-gradient(150deg, ${CORAL}2b, ${CORAL}0d 55%), hsl(var(--c-card))` }}>
      <div className="flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-[17px] font-semibold"><Heart className="h-4 w-4" fill={CORAL} color={CORAL} /> Acerto de {monthName(month)}</h2>
        <button type="button" onClick={onRule} className="inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-foreground/[.07] px-3.5 text-[13px] font-medium transition-colors hover:bg-foreground/[.12]"><SlidersHorizontal className="h-3.5 w-3.5" />{store.data.split.mode === "custom" ? `${store.data.split.owner_pct}% / ${100 - store.data.split.owner_pct}%` : SPLIT_LABEL[store.data.split.mode]}</button>
      </div>

      {counted === 0 ? (
        <p className="my-auto max-w-sm py-8 text-[15px] leading-relaxed text-muted-foreground">Marque as contas pagas e quem pagou. Aqui aparece quanto um precisa passar para o outro.</p>
      ) : s.amount < 0.01 ? (
        <div className="my-auto flex items-center gap-4 py-7">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full text-[#111]" style={{ background: CORAL }}><Check className="h-6 w-6" strokeWidth={2.6} /></span>
          <div><p className="text-[1.35rem] font-semibold leading-tight">Tudo certo entre vocês</p>
            {last && <p className="mt-1 text-[13.5px] text-muted-foreground">{store.person(last.from_user)?.name} passou {brl(Number(last.amount))} para {store.person(last.to_user)?.name}.</p>}</div>
        </div>
      ) : (
        <div className="my-auto py-6">
          <div className="flex items-center gap-3">
            <Face person={from} size={52} />
            <motion.span aria-hidden initial={{ x: -4 }} animate={{ x: 4 }} transition={{ duration: 0.9, repeat: 3, repeatType: "reverse", ease: "easeInOut" }} style={{ color: CORAL }}><ArrowRight className="h-6 w-6" /></motion.span>
            <Face person={to} size={52} />
          </div>
          <p className="mt-4 text-[15px] text-muted-foreground">{verb}</p>
          <p className="text-[2.1rem] font-semibold leading-tight tracking-tight tabular-nums">{brl(s.amount)}</p>
          <p className="text-[15px] text-muted-foreground">{target}</p>
        </div>
      )}

      {counted > 0 && (
        <>
          <div className="grid grid-cols-2 gap-3 text-[13px]">
            {[[a, s.paidOwner, s.partOwner], [b, s.paidPartner, s.partPartner]].map(([p, paid, part]) => {
              const person = p as typeof a;
              return person ? <p key={person.id} className="rounded-xl bg-foreground/[.05] px-3.5 py-2.5"><span className="block font-medium">{person.name} pagou {brl(paid as number)}</span><span className="text-muted-foreground">parte: {brl(part as number)}</span></p> : null;
            })}
          </div>
          {(s.amount >= 0.01 || last) && (
            <div className="mt-4 flex gap-2">
              {s.amount >= 0.01 && (
                <Button className="flex-1 font-semibold text-[#111] hover:opacity-90" style={{ background: CORAL }}
                  onClick={() => save([{ op: "insert", in: "settlements", row: { month, from_user: s.from, to_user: s.to, amount: s.amount } }], "Mês acertado", { action: `marcou o acerto de ${monthName(month)}`, amount: s.amount })}>
                  <Check className="mr-2 h-4 w-4" />Já acertamos
                </Button>
              )}
              {last && <Button variant="ghost" className="text-muted-foreground" onClick={() => save([{ op: "delete", in: "settlements", id: last.id }], "Acerto desfeito", { action: `desfez o acerto de ${monthName(month)}` })}><Undo2 className="mr-2 h-4 w-4" />Desfazer</Button>}
            </div>
          )}
        </>
      )}
    </section>
  );
};
