import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import { Pencil, Plus, Trash2, Wallet } from "lucide-react";
import { Field, Segment } from "@/components/cards/CardFields";
import { useConfirm } from "@/components/hero/ConfirmDialog";
import { DateInput } from "@/components/hero/DateInput";
import { serif } from "@/components/story/chapters";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { LifeStore } from "@/hooks/useCoupleLife";
import type { CoupleStore, Person } from "@/hooks/useCoupleMoney";
import { daysBetween, drawPool, outingsIn, pick, type Draw, type Drawn, type Outing, type Place, type PlaceKind } from "@/lib/coupleLife";
import { cn } from "@/lib/utils";
import { CORAL } from "./CoupleLove";
import { FormDialog, type Save } from "./CoupleDialogs";
import { PremiumAsk } from "./gift";
import type { SaveLife } from "./life";
import { brl, day, Face, monthName, Panel, PersonPick, timeMask, timeOk } from "./parts";
import { Picture } from "./scenes";
import { ScratchCard } from "./ScratchCard";
import { useNovo } from "./useNovo";
import { VisitDialog } from "./VisitDialog";

type Draft = { editing: Outing | null; title: string; place: Place | null };
const PREMIUM = "Marcar encontros é do +Premium.";

/** Encontros: a raspadinha que escolhe por vocês, os ingressos dos próximos e quanto já foi no mês. */
export const OutingsTab = ({ store, life, today, save, saveMoney }: { store: CoupleStore; life: LifeStore; today: string; save: SaveLife; saveMoney: Save }) => {
  const [params] = useSearchParams();
  const { outings, places, budget } = life.data;
  const [form, setForm] = useState<Draft | null>(null);
  const [visit, setVisit] = useState<{ outing: Outing; place: Place | null } | null>(null);
  const [money, setMoney] = useState(false);
  const [ask, setAsk] = useState<string | null>(null);
  const month = outingsIn(outings, budget, today);
  const placeOf = (o: Outing) => places.find((p) => p.id === o.place_id) ?? null;
  const next = outings.filter((o) => !o.done_at).sort((a, b) => a.scheduled_on.localeCompare(b.scheduled_on));
  const done = outings.filter((o) => o.done_at).sort((a, b) => b.scheduled_on.localeCompare(a.scheduled_on));
  const plan = (d: Draft) => (life.premium ? setForm(d) : setAsk(PREMIUM));
  useNovo({ encontro: () => { const place = places.find((p) => p.id === params.get("lugar")) ?? null; plan({ editing: null, title: place?.name ?? "", place }); } });

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2 xl:items-start">
        <Lottery life={life} me={store.me?.id ?? ""} left={month.left} onPlan={(c) => plan({ editing: null, title: c.title, place: c.place })} />
        <div className="space-y-3">
          <Budget used={month.used} budget={budget} today={today} onEdit={() => (life.premium ? setMoney(true) : setAsk(PREMIUM))} />
          <Panel title="Próximos encontros" action={<Button size="sm" onClick={() => plan({ editing: null, title: "", place: null })}><Plus className="mr-1.5 h-4 w-4" />Marcar</Button>}>
            {next.length === 0 ? <p className="text-[14.5px] text-muted-foreground">Nada marcado. Raspe o cartão e deixe a sorte escolher.</p> : (
              <ul className="space-y-4">{next.map((o) => <li key={o.id}><TicketCard outing={o} place={placeOf(o)} photo={life.photo(placeOf(o)?.image_path ?? null)} payer={store.person(o.payer)} people={store.people} today={today} save={save} onDone={() => setVisit({ outing: o, place: placeOf(o) })} onEdit={() => setForm({ editing: o, title: o.title, place: placeOf(o) })} /></li>)}</ul>
            )}
          </Panel>
        </div>
      </div>

      {done.length > 0 && (
        <Panel title="Já viveram">
          <ul className="flex gap-3 overflow-x-auto pb-1">
            {done.map((o) => (
              <li key={o.id} className="w-[170px] shrink-0">
                <Picture kind={placeOf(o)?.kind ?? "visit"} seed={o.place_id ?? o.id} name={placeOf(o)?.name ?? o.title} src={life.photo(placeOf(o)?.image_path ?? null)} className="h-[110px] w-full rounded-2xl" />
                <p className="mt-2 truncate text-[14.5px] font-medium">{o.title}</p>
                <p className="text-[13px] text-muted-foreground">{day(o.scheduled_on)}{Number(o.amount) > 0 && <span className="tabular-nums">, {brl(Number(o.amount))}</span>}</p>
              </li>
            ))}
          </ul>
        </Panel>
      )}

      <OutingForm draft={form} store={store} today={today} left={month.left} save={save} onClose={() => setForm(null)} />
      <BudgetForm open={money} budget={budget} life={life} save={save} onClose={() => setMoney(false)} />
      <VisitDialog what={visit} store={store} today={today} save={save} saveMoney={saveMoney} onClose={() => setVisit(null)} />
      <PremiumAsk what={ask} onClose={() => setAsk(null)} />
    </div>
  );
};

const Lottery = ({ life, me, left, onPlan }: { life: LifeStore; me: string; left: number | null; onPlan: (c: Drawn) => void }) => {
  const [mode, setMode] = useState<Draw>("any");
  const [round, setRound] = useState(0);
  const [open, setOpen] = useState(false);
  const [last, setLast] = useState<string | null>(null);
  // O cartão só muda quando pedem outro: um dado novo do par não troca o que está embaixo da tinta.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const card = useMemo(() => pick(drawPool(life.data, me, mode, left), last), [mode, round]);
  const again = () => { setLast(card?.id ?? null); setOpen(false); setRound((r) => r + 1); };
  if (!card) return null;
  return (
    <Panel>
      <h2 className="text-[2.1rem] leading-none" style={serif}>O que vamos fazer?</h2>
      <p className="mb-4 mt-2 text-[14.5px] text-muted-foreground">O que os dois querem tem mais chance de sair.</p>
      <div className="mb-4"><Segment label="Quanto gastar" value={mode} onChange={(m) => { setMode(m); setLast(null); setOpen(false); }} options={[["any", "Tanto faz"], ["free", "Sem gastar"], ...(left !== null ? [["fits", "Cabe no mês"] as [Draw, string]] : [])]} /></div>
      <ScratchCard key={`${mode}${round}`} card={card} photo={life.photo(card.place?.image_path ?? null)} onReveal={() => setOpen(true)} />
      {open && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mt-4 flex gap-2">
          <Button className="h-12 flex-1 text-[16px]" style={{ background: CORAL, color: "#2B0B08" }} onClick={() => onPlan(card)}>É esse. Marcar</Button>
          <Button variant="outline" className="h-12" onClick={again}>Outro cartão</Button>
        </motion.div>
      )}
    </Panel>
  );
};

const Budget = ({ used, budget, today, onEdit }: { used: number; budget: number | null; today: string; onEdit: () => void }) => {
  if (budget === null) return (
    <button type="button" onClick={onEdit} className="flex w-full items-center gap-4 rounded-[20px] bg-card p-5 text-left transition hover:bg-secondary/60">
      <Wallet className="h-6 w-6 shrink-0" style={{ color: CORAL }} />
      <span><span className="block text-[15.5px] font-semibold">Combinar quanto gastar por mês</span><span className="block text-[13.5px] text-muted-foreground">Aí mostramos quanto sobra a cada encontro.</span></span>
    </button>
  );
  const over = used > budget;
  return (
    <Panel>
      <div className="flex items-start justify-between gap-3">
        <div><p className="text-[13.5px] text-muted-foreground">{over ? "Passou do combinado" : `Sobra para encontros em ${monthName(today)}`}</p><p className={cn("mt-1.5 text-[2.2rem] font-semibold leading-none tracking-tight tabular-nums", over && "text-warning")}>{brl(Math.abs(budget - used))}</p></div>
        <Button variant="ghost" size="icon" aria-label="Mudar quanto gastar por mês" className="text-muted-foreground" onClick={onEdit}><Pencil className="h-4 w-4" /></Button>
      </div>
      <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-secondary"><motion.div className="h-full rounded-full" style={{ background: CORAL }} initial={false} animate={{ width: `${Math.min(100, (used / budget) * 100)}%` }} transition={{ type: "spring", stiffness: 160, damping: 24 }} /></div>
      <p className="mt-2.5 text-[13.5px] text-muted-foreground tabular-nums">{brl(used)} de {brl(budget)}, contando o que já está marcado</p>
    </Panel>
  );
};

/** "hoje", "amanhã", "em 4 dias". */
export const inDays = (n: number) => (n === 0 ? "Hoje" : n === 1 ? "Amanhã" : `Em ${n} dias`);

/** Ingresso do encontro, com o picote e o canhoto. */
const TicketCard = ({ outing, place, photo, payer, people, today, save, onDone, onEdit }: {
  outing: Outing; place: Place | null; photo: string | null; payer: Person | null; people: Person[]; today: string; save: SaveLife; onDone: () => void; onEdit: () => void;
}) => {
  const confirm = useConfirm();
  const n = daysBetween(today, outing.scheduled_on), past = n <= 0;
  const cut = "radial-gradient(circle 11px at calc(100% - 104px) 0, transparent 10.5px, #000 11px) top/100% 51% no-repeat, radial-gradient(circle 11px at calc(100% - 104px) 100%, transparent 10.5px, #000 11px) bottom/100% 51% no-repeat";
  return (
    <div>
      <div className="relative flex h-[142px] overflow-hidden rounded-[20px] bg-[#FBF0E1] text-[#2B0B08]" style={{ mask: cut, WebkitMask: cut }}>
        <Picture kind={(place?.kind ?? "visit") as PlaceKind} seed={outing.place_id ?? outing.id} name={place?.name ?? outing.title} src={photo} className="hidden h-full w-[112px] shrink-0 sm:block" />
        <div className="flex min-w-0 flex-1 flex-col p-4">
          <p className="line-clamp-2 text-[1.5rem] leading-[1.03]" style={serif}>{outing.title}</p>
          <p className="mt-auto flex items-center gap-2 text-[13px] font-medium">
            {payer ? <><Face person={payer} size={24} className="bg-[#2B0B08]" />{payer.name} paga</> : <><span className="flex -space-x-2">{people.map((p) => <Face key={p.id} person={p} size={24} className="bg-[#2B0B08]" />)}</span>Os dois pagam</>}
            {Number(outing.amount) > 0 && <span className="ml-auto pr-1 font-semibold tabular-nums">{brl(Number(outing.amount))}</span>}
          </p>
        </div>
        <div className="flex w-[104px] shrink-0 flex-col items-center justify-center border-l-2 border-dashed border-[#2B0B08]/30" style={{ background: CORAL }}>
          <span className="text-[2.6rem] font-semibold leading-none tabular-nums">{Number(outing.scheduled_on.slice(8, 10))}</span>
          <span className="text-[14px] font-semibold">{monthName(outing.scheduled_on, "MMM")}</span>
          {outing.at_time && <span className="mt-1 text-[14px] font-medium tabular-nums">{outing.at_time.slice(0, 5)}</span>}
        </div>
      </div>
      <div className="mt-2 flex items-center gap-1 px-1">
        <span className="mr-auto text-[13.5px] font-medium" style={{ color: CORAL }}>{n < 0 ? "Já passou" : inDays(n)}</span>
        {past && <Button size="sm" onClick={onDone}>Como foi?</Button>}
        <Button variant="ghost" size="icon" className="h-9 w-9 text-muted-foreground" aria-label={`Editar ${outing.title}`} onClick={onEdit}><Pencil className="h-4 w-4" /></Button>
        <Button variant="ghost" size="icon" className="h-9 w-9 text-muted-foreground" aria-label={`Desmarcar ${outing.title}`} onClick={async () => { if (await confirm({ title: `Desmarcar "${outing.title}"?`, description: "O ingresso some para vocês dois.", confirmLabel: "Desmarcar" })) save([{ op: "delete", in: "outings", id: outing.id }], "Encontro desmarcado"); }}><Trash2 className="h-4 w-4" /></Button>
      </div>
    </div>
  );
};

const OutingForm = ({ draft, store, today, left, save, onClose }: { draft: Draft | null; store: CoupleStore; today: string; left: number | null; save: SaveLife; onClose: () => void }) => {
  const [f, setF] = useState({ title: "", on: "", time: "", amount: "", payer: null as string | null });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!draft) return;
    const e = draft.editing;
    setError(null);
    setF({ title: draft.title, on: e?.scheduled_on ?? "", time: e?.at_time?.slice(0, 5) ?? "", amount: e ? (e.amount === null ? "" : String(e.amount)) : draft.place?.price ? String(draft.place.price) : "", payer: e ? e.payer : store.me?.id ?? null });
    // Preenche só quando a janela abre.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft]);
  const set = (p: Partial<typeof f>) => { setF((x) => ({ ...x, ...p })); setError(null); };
  const amount = f.amount === "" ? null : Number(f.amount.replace(",", "."));
  const same = f.on.slice(0, 7) === today.slice(0, 7);
  const after = left !== null && amount !== null && same ? left + (draft?.editing?.scheduled_on.slice(0, 7) === today.slice(0, 7) ? Number(draft.editing.amount ?? 0) : 0) - amount : null;
  const submit = async () => {
    if (!f.title.trim()) return setError("Diga o que vocês vão fazer.");
    if (!f.on) return setError("Escolha o dia.");
    if (!draft?.editing && f.on < today) return setError("Escolha um dia de hoje em diante.");
    if (!timeOk(f.time)) return setError("A hora vai de 00:00 a 23:59.");
    if (amount !== null && !(amount >= 0)) return setError("O valor precisa ser um número.");
    const row = { title: f.title.trim(), scheduled_on: f.on, at_time: f.time || null, amount, payer: f.payer, place_id: draft?.place?.id ?? null };
    setBusy(true);
    const ok = await save([draft?.editing ? { op: "update", in: "outings", id: draft.editing.id, row } : { op: "insert", in: "outings", row }], draft?.editing ? "Encontro atualizado" : "Encontro marcado");
    setBusy(false);
    if (ok) onClose();
  };
  return (
    <FormDialog open={!!draft} onClose={onClose} title={draft?.editing ? "Editar encontro" : "Marcar encontro"} error={error} saving={busy} submit={submit} action={draft?.editing ? "Salvar" : "Marcar"}>
      <Field label="O que vão fazer" htmlFor="co-title"><Input id="co-title" maxLength={80} placeholder="Ex.: Jantar na cantina" value={f.title} onChange={(e) => set({ title: e.target.value })} /></Field>
      <div className="grid grid-cols-[1fr_120px] gap-3">
        <Field label="Dia" htmlFor="co-on"><DateInput id="co-on" aria-label="Dia" min={draft?.editing ? undefined : today} value={f.on} onChange={(e) => set({ on: e.target.value })} /></Field>
        <Field label="Hora" htmlFor="co-time"><Input id="co-time" inputMode="numeric" maxLength={5} placeholder="20:00" value={f.time} onChange={(e) => set({ time: timeMask(e.target.value) })} /></Field>
      </div>
      <Field label="Quanto deve dar (R$)" htmlFor="co-amount" hint={after === null ? undefined : after >= 0 ? `Ainda sobram ${brl(after)} para encontros neste mês.` : `Passa ${brl(-after)} do que vocês combinaram.`}><Input id="co-amount" type="number" step="0.01" min={0} placeholder="0,00" value={f.amount} onChange={(e) => set({ amount: e.target.value })} /></Field>
      <Field label="Quem paga"><PersonPick label="Quem paga" people={store.people} value={f.payer} onChange={(payer) => set({ payer })} none="Os dois" /></Field>
    </FormDialog>
  );
};

const BudgetForm = ({ open, budget, life, save, onClose }: { open: boolean; budget: number | null; life: LifeStore; save: SaveLife; onClose: () => void }) => {
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (open) { setValue(budget === null ? "" : String(budget)); setError(null); } }, [open, budget]);
  const submit = async () => {
    const n = value.trim() === "" ? null : Number(value.replace(",", "."));
    if (n !== null && !(n > 0)) return setError("Informe um valor maior que zero, ou deixe vazio para tirar o limite.");
    setBusy(true);
    const ok = await save(() => life.setBudget(n), n === null ? "Limite tirado" : "Combinado");
    setBusy(false);
    if (ok) onClose();
  };
  return (
    <FormDialog open={open} onClose={onClose} title="Quanto gastar com encontros" hint="Vale para todo mês e aparece para vocês dois." error={error} saving={busy} submit={submit}>
      <Field label="Por mês (R$)" htmlFor="co-budget"><Input id="co-budget" type="number" step="0.01" min={0} placeholder="0,00" value={value} onChange={(e) => { setValue(e.target.value); setError(null); }} /></Field>
    </FormDialog>
  );
};
