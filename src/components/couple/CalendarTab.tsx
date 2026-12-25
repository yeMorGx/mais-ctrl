import { useMemo, useRef, useState, type DragEvent, type KeyboardEvent } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { ChevronLeft, ChevronRight, Heart, MapPin, Pencil, Plus, Repeat, Ticket } from "lucide-react";
import { couplePath, type CoupleSectionKey } from "@/components/dashboard/shell/sections";
import { serif } from "@/components/story/chapters";
import { Button } from "@/components/ui/button";
import type { Couple } from "@/hooks/useCouple";
import type { LifeStore } from "@/hooks/useCoupleLife";
import type { CoupleStore, Person } from "@/hooks/useCoupleMoney";
import { shiftMonth } from "@/lib/cardMonth";
import { addDays, ahead, freeWeekendDay, itemsOn, monthGrid, moveTo, type AgendaItem } from "@/lib/coupleCalendar";
import { daysBetween } from "@/lib/coupleLife";
import { cn } from "@/lib/utils";
import { billsOn, Bubbles, lookOf, marksOf, type Look } from "./agenda";
import { CORAL } from "./CoupleLove";
import { EventDialog, type EventDraft } from "./EventDialog";
import type { SaveLife } from "./life";
import { inDays } from "./OutingsTab";
import { brl, day as dayLabel, Face, monthName } from "./parts";
import { Picture } from "./scenes";
import { useDateParam, useNovo } from "./useNovo";

type Tone = "both" | "me" | "other" | "date" | "bill";
/** Tudo que é marcado fica salmão: quem diz de quem é são os rostos. */
const PILL = { background: CORAL, color: "#2B0B08" };
const LOOK: Record<Tone, { background: string; color: string }> = {
  both: PILL, me: PILL, other: PILL, date: { background: "#3F1C15", color: "#FFC4B5" }, bill: { background: "hsl(0 0% 17%)", color: "hsl(0 0% 76%)" },
};
const SHOW = "ctrl.couple.calendar.off";
const readOff = (): Tone[] => { try { return JSON.parse(localStorage.getItem(SHOW) ?? "null") ?? ["bill"]; } catch { return ["bill"]; } };
const goes = "focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#FF8E78]";

/** Calendário do casal: o mês inteiro, e a folhinha do dia escolhido do lado. */
export const CalendarTab = ({ couple, store, life, today, save }: { couple: Couple; store: CoupleStore; life: LifeStore; today: string; save: SaveLife }) => {
  const navigate = useNavigate();
  const still = useReducedMotion();
  const [picked, setPicked] = useState(today);
  const [month, setMonth] = useState(`${today.slice(0, 7)}-01`);
  /** Para que lado a folha vira. */
  const [way, setWay] = useState(1);
  const [form, setForm] = useState<EventDraft | null>(null);
  const [off, setOff] = useState<Tone[]>(readOff);
  const [over, setOver] = useState<string | null>(null);
  const drag = useRef<{ item: AgendaItem; from: string } | null>(null);
  const grid = useRef<HTMLDivElement>(null), leaf = useRef<HTMLDivElement>(null);
  const me = store.me?.id, other = store.people.find((p) => !p.me) ?? null;
  const { events, outings, dates } = life.data;

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const marks = useMemo(() => marksOf(couple, dates), [couple.started_at, couple.created_at, dates]);
  const days = useMemo(() => monthGrid(month), [month]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const bills = useMemo(() => (off.includes("bill") ? [] : billsOn(store, [...days, picked])), [off, days, picked, store.data, store.pair]);
  const toneOf = (i: AgendaItem): Tone => (i.kind === "bill" ? "bill" : i.kind === "date" ? "date" : i.kind === "event" && i.event.member_id ? (i.event.member_id === me ? "me" : "other") : "both");
  const on = (d: string) => itemsOn(d, { events, outings }, marks, bills).filter((i) => !off.includes(toneOf(i)));
  const free = useMemo(() => freeWeekendDay({ events, outings }, today), [events, outings, today]);
  // Os próximos compromissos e encontros, cada um uma vez.
  const next = useMemo(() => ahead({ events, outings }, [], [], today, 61, 4), [events, outings, today]);
  const look = (i: AgendaItem) => lookOf(i, store, life);

  const pick = (d: string, focus = false) => {
    if (d !== picked) setWay(d > picked ? 1 : -1);
    setPicked(d);
    setMonth(`${d.slice(0, 7)}-01`);
    if (focus) requestAnimationFrame(() => requestAnimationFrame(() => grid.current?.querySelector<HTMLButtonElement>(`[data-day="${d}"]`)?.focus()));
  };
  useDateParam("dia", pick);
  const turn = (by: number) => { const m = shiftMonth(month, by); setWay(by); setMonth(m); setPicked(m.slice(0, 7) === today.slice(0, 7) ? today : m); };
  const add = (d: string) => { pick(d); setForm({ editing: null, day: d }); };
  useNovo({ compromisso: () => setForm({ editing: null, day: picked }) });
  const toggle = (t: Tone) => { const list = off.includes(t) ? off.filter((x) => x !== t) : [...off, t]; setOff(list); try { localStorage.setItem(SHOW, JSON.stringify(list)); } catch { /* modo privado */ } };
  const go = (to: CoupleSectionKey) => { navigate(couplePath(to)); window.scrollTo({ top: 0 }); };
  const open = (i: AgendaItem) => (i.kind === "event" ? setForm({ editing: i.event, day: i.event.starts_on }) : go(i.kind === "outing" ? "outings" : i.kind === "date" ? "dates" : "bills"));

  /** O que dá para arrastar: encontro ainda por fazer e compromisso que não se repete. */
  const loose = (i: AgendaItem) => (i.kind === "outing" ? !i.outing.done_at : i.kind === "event" && i.event.repeats === "none");
  const drop = (d: string) => {
    const it = drag.current;
    drag.current = null; setOver(null);
    if (!it || it.from === d) return;
    const done = `${it.item.title}: agora em ${dayLabel(d)}`;
    if (it.item.kind === "event") save([{ op: "update", in: "events", id: it.item.event.id, row: moveTo(it.item.event, d, it.from) }], done);
    else if (it.item.kind === "outing") save([{ op: "update", in: "outings", id: it.item.outing.id, row: { scheduled_on: d } }], done);
    pick(d);
  };
  const keys = (e: KeyboardEvent) => {
    const by = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
    if (by) { e.preventDefault(); pick(addDays(picked, by), true); }
  };

  const legend: [Tone, string, Person[]][] = [["both", "Dos dois", store.people], ["me", store.me?.name ?? "Você", store.me ? [store.me] : []], ...(other ? [["other", other.name, [other]] as [Tone, string, Person[]]] : []), ["date", "Datas", []], ["bill", "Contas", []]];
  return (
    <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_360px] xl:items-start">
      <section aria-label="Mês" className="rounded-[24px] bg-card p-3 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 px-1 pt-1 sm:px-0 sm:pt-0">
          <h2 aria-live="polite" className="text-[2.3rem] leading-none first-letter:uppercase sm:text-[3.1rem]" style={serif}>{monthName(month)} <span className="text-muted-foreground">{month.slice(0, 4)}</span></h2>
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="icon" className="h-11 w-11 rounded-full" aria-label="Mês anterior" onClick={() => turn(-1)}><ChevronLeft className="h-5 w-5" /></Button>
            <Button variant="ghost" className="h-11 rounded-full px-4" onClick={() => pick(today)}>Hoje</Button>
            <Button variant="ghost" size="icon" className="h-11 w-11 rounded-full" aria-label="Próximo mês" onClick={() => turn(1)}><ChevronRight className="h-5 w-5" /></Button>
            <Button className="ml-1 h-11 rounded-full px-4 sm:px-5" style={{ background: CORAL, color: "#2B0B08" }} onClick={() => setForm({ editing: null, day: picked })}><Plus className="h-4 w-4 sm:mr-1.5" /><span className="sr-only sm:not-sr-only">Compromisso</span></Button>
          </div>
        </div>
        <div role="group" aria-label="O que mostrar" className="mt-4 flex gap-1.5 overflow-x-auto px-1 [scrollbar-width:none] sm:flex-wrap sm:px-0">
          {legend.map(([t, name, people]) => (
            <button key={t} type="button" aria-pressed={!off.includes(t)} onClick={() => toggle(t)} className={cn("flex h-9 shrink-0 items-center gap-2 rounded-full bg-secondary/70 text-[13.5px] font-medium transition active:scale-95", goes, people.length ? "pl-1.5 pr-3.5" : "px-3.5", off.includes(t) && "text-muted-foreground line-through opacity-60")}>
              {people.length ? <span aria-hidden className="flex -space-x-2">{people.map((p) => <Face key={p.id} person={p} size={24} className="ring-2 ring-[#1c1c1c] !bg-[#2B0B08]" />)}</span> : <span aria-hidden className="h-3 w-3 rounded-full" style={{ background: t === "date" ? "#8E3A2C" : "hsl(0 0% 45%)" }} />}{name}
            </button>
          ))}
        </div>

        <div aria-hidden className="mt-5 grid grid-cols-7 pb-2 text-center text-[13px] text-muted-foreground sm:text-left">
          {days.slice(0, 7).map((d) => <span key={d} className="sm:pl-3"><span className="sm:hidden">{monthName(d, "EEEE").slice(0, 3)}</span><span className="hidden sm:inline">{monthName(d, "EEEE").replace("-feira", "")}</span></span>)}
        </div>
        <motion.div ref={grid} key={month} initial={still ? false : { opacity: 0, x: way * 28 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }} onKeyDown={keys} className="grid grid-cols-7 gap-1 sm:gap-1.5">
          {days.map((d) => {
            const list = on(d), out = d.slice(0, 7) !== month.slice(0, 7), now = d === today, sel = d === picked;
            // Um só, com lugar: a foto toma o quadrado. Mais de um, cada um vira uma etiqueta.
            const alone = list.length === 1 ? look(list[0]) : null, cover = alone?.place ? alone : null;
            const grab = (i: AgendaItem) => ({
              draggable: loose(i), title: loose(i) ? "Arraste para mudar de dia" : undefined, onDragEnd: () => { drag.current = null; setOver(null); },
              onDragStart: (e: DragEvent) => { drag.current = { item: i, from: d }; e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", i.title); },
            });
            return (
              <div key={d} onClick={() => pick(d)} onDoubleClick={() => add(d)}
                onDragOver={(e) => { if (drag.current) { e.preventDefault(); if (over !== d) setOver(d); } }} onDragLeave={() => setOver((x) => (x === d ? null : x))} onDrop={(e) => { e.preventDefault(); drop(d); }}
                className={cn("group/day relative flex min-h-[62px] cursor-pointer flex-col overflow-hidden rounded-[14px] p-1 transition-colors sm:min-h-[132px] sm:rounded-[18px] sm:p-1.5",
                  sel ? "bg-[#3A1712]" : over === d ? "bg-[#5A2A20]" : out ? "bg-transparent" : "bg-secondary/45 hover:bg-secondary/80")}>
                {cover && (
                  <span aria-hidden {...grab(list[0])} className={cn("absolute inset-0 overflow-hidden rounded-[inherit]", loose(list[0]) && "cursor-grab active:cursor-grabbing", out && "opacity-50")}>
                    <Picture kind={cover.place!.kind} seed={cover.place!.id} name={cover.place!.name} src={cover.photo} className="absolute inset-0 h-full w-full transition-transform duration-500 group-hover/day:scale-105 motion-reduce:transition-none" />
                    <span className="absolute inset-0 bg-gradient-to-t from-[#1c0806]/60 to-transparent sm:from-[#1c0806]/95 sm:via-[#1c0806]/40" />
                    <Bubbles look={cover} place={false} size={18} ring="#FF8E78" className="absolute inset-x-0 bottom-1.5 justify-center sm:hidden" />
                    <span className="absolute inset-x-2.5 bottom-2.5 hidden sm:block">
                      <Bubbles look={cover} place={false} size={24} ring="#FF8E78" className="mb-2 pl-0.5" />
                      <span className="line-clamp-2 text-[13.5px] font-semibold leading-[1.2] text-white [overflow-wrap:anywhere]">{list[0].title}</span>
                    </span>
                  </span>
                )}
                {(sel || over === d) && cover && <span aria-hidden className="pointer-events-none absolute inset-0 z-10 rounded-[inherit] shadow-[inset_0_0_0_3px_#FF8E78]" />}
                <button type="button" data-day={d} tabIndex={sel ? 0 : -1} aria-pressed={sel} aria-current={now ? "date" : undefined}
                  aria-label={`${dayLabel(d)}${list.length ? `: ${list.map((i) => i.title).join(", ")}` : ""}`}
                  className={cn("relative mx-auto grid h-8 w-8 shrink-0 place-items-center rounded-full text-[15px] font-semibold tabular-nums sm:mx-0", goes, cover && !now && "bg-[#1c0806]/60 text-white", out && !now && !cover && "text-muted-foreground/50")} style={now ? PILL : undefined}>{+d.slice(8, 10)}</button>
                <button type="button" tabIndex={-1} aria-label={`Marcar em ${dayLabel(d)}`} onClick={(e) => { e.stopPropagation(); add(d); }} className={cn("absolute right-1.5 top-1.5 hidden h-8 w-8 place-items-center rounded-full opacity-0 transition group-hover/day:opacity-100 sm:grid", cover ? "bg-[#1c0806]/60 text-white hover:bg-[#1c0806]" : "text-muted-foreground hover:bg-foreground/10 hover:text-foreground")}><Plus className="h-4 w-4" /></button>
                {!cover && list.length > 0 && <span aria-hidden className={cn("mt-1 flex justify-center -space-x-1 sm:hidden", out && "opacity-50")}>{list.slice(0, list.length > 2 ? 2 : 1).map((i) => <Bubbles key={i.key} look={look(i)} place={false} size={18} max={list.length > 1 ? 1 : 2} ring={sel ? "#3A1712" : "#171717"} />)}{list.length > 1 && <span className="z-10 grid h-[18px] min-w-[18px] place-items-center rounded-full px-1 text-[11px] font-bold leading-none" style={PILL}>{list.length}</span>}</span>}
                {!cover && (
                  <span aria-hidden className={cn("mt-auto hidden min-w-0 flex-col sm:flex", list.length > 2 ? "gap-1" : "gap-0.5", out && "opacity-50")}>
                    {list.slice(0, list.length > 3 ? 2 : 3).map((i) => {
                      const tone = LOOK[toneOf(i)], small = list.length > 2, paid = i.kind === "bill" && i.due.paid;
                      return small ? (
                        <span key={i.key} {...grab(i)} className={cn("flex h-6 min-w-0 items-center gap-1.5 rounded-full pl-1 pr-2 text-[12px] font-semibold", loose(i) && "cursor-grab active:cursor-grabbing", paid && "line-through opacity-60")} style={tone}>
                          <Bubbles look={look(i)} size={17} max={2} ring={tone.background} /><span className="truncate">{i.title}</span>
                        </span>
                      ) : (
                        <span key={i.key} {...grab(i)} className={cn("relative block min-w-0 pt-[15px]", loose(i) && "cursor-grab active:cursor-grabbing", paid && "line-through opacity-60")}>
                          <Bubbles look={look(i)} size={23} ring={tone.background} className="absolute left-1/2 top-0.5 z-[1] -translate-x-1/2" />
                          <span className="block rounded-[15px] px-1 pb-[7px] pt-[11px] text-center text-[11.5px] min-[1400px]:px-1.5 min-[1400px]:text-[12.5px] font-semibold leading-[15px]" style={tone}><span className={list.length > 1 ? "block truncate" : "line-clamp-2 hyphens-auto [overflow-wrap:anywhere]"}>{i.title}</span></span>
                        </span>
                      );
                    })}
                    {list.length > 3 && <span className="pl-2 text-[12px] text-muted-foreground">{`mais ${list.length - 2}`}</span>}
                  </span>
                )}
              </div>
            );
          })}
        </motion.div>
      </section>

      <div className="space-y-5 md:grid md:grid-cols-2 md:gap-5 md:space-y-0 xl:block xl:space-y-5">
        <div ref={leaf} className="relative pb-3">
          {/* As folhas que ainda vêm, embaixo. */}
          <span aria-hidden className="absolute inset-x-4 bottom-0 h-10 rounded-b-[22px] bg-[#8E7565]" /><span aria-hidden className="absolute inset-x-2 bottom-1.5 h-10 rounded-b-[24px] bg-[#CDB6A3]" />
          <div className="relative" style={{ perspective: 1200 }}>
            <AnimatePresence initial={false} custom={way} mode="popLayout">
              <motion.section key={picked} aria-label={dayLabel(picked)} custom={way}
                variants={{
                  in: (w: number) => (still ? { opacity: 0 } : w > 0 ? { opacity: 1, scale: 0.985 } : { y: -46, rotateX: 38, opacity: 0 }),
                  rest: { y: 0, x: 0, rotate: 0, rotateX: 0, scale: 1, opacity: 1, zIndex: 1 },
                  // Para a frente, a folha é arrancada; para trás, a de cima volta.
                  out: (w: number) => (still ? { opacity: 0 } : w > 0 ? { y: 190, x: 46, rotate: 13, opacity: 0, zIndex: 2, transition: { duration: 0.5, ease: [0.45, 0, 0.9, 0.5] } } : { opacity: 0, zIndex: 0, transition: { duration: 0.2 } }),
                }}
                initial="in" animate="rest" exit="out" transition={{ type: "spring", stiffness: 260, damping: 28 }}
                className="relative min-h-[420px] origin-top overflow-hidden rounded-[24px] bg-[#FBF0E1] text-[#2B0B08]">
                <Leaf day={picked} today={today} list={on(picked)} store={store} life={life} onOpen={open} onAdd={() => setForm({ editing: null, day: picked })} onDay={(by) => pick(addDays(picked, by))} />
              </motion.section>
            </AnimatePresence>
          </div>
        </div>

        <section className="rounded-[24px] bg-card p-5">
          <h2 className="text-[17px] font-semibold">A seguir</h2>
          {next.length === 0 ? <p className="mt-3 text-[14.5px] text-muted-foreground">Nada marcado nos próximos dois meses.</p> : (
            <ul className="-mx-2 mt-2">{next.map(({ day, item }) => (
              <li key={item.key}><button type="button" onClick={() => { pick(day); leaf.current?.scrollIntoView({ block: "nearest", behavior: still ? "auto" : "smooth" }); }} className={cn("flex w-full items-center gap-3 rounded-2xl p-2 text-left transition hover:bg-secondary/60", goes)}>
                <NextDay day={day} look={look(item)} />
                <span className="min-w-0 flex-1"><span className="block truncate text-[15px] font-medium">{item.title}</span><span className="block text-[13px] text-muted-foreground">{inDays(daysBetween(today, day))}{item.time && `, às ${item.time}`}</span></span>
                <Bubbles look={look(item)} place={false} size={26} ring="hsl(var(--card))" />
              </button></li>
            ))}</ul>
          )}
          {free && (
            <button type="button" onClick={() => pick(free)} className={cn("mt-3 flex w-full items-center gap-3 rounded-2xl p-3 text-left transition hover:brightness-110", goes)} style={{ background: "#3A1712" }}>
              <Heart className="h-5 w-5 shrink-0" style={{ color: CORAL }} fill="currentColor" />
              <span className="text-[14.5px]"><span className="block font-medium first-letter:uppercase">{`${monthName(free, "EEEE")}, ${dayLabel(free)}, está livre`}</span><span className="block text-[13px] text-[#E9B7AA]">O próximo dia de fim de semana sem nada marcado</span></span>
            </button>
          )}
        </section>
      </div>
      <EventDialog draft={form} store={store} life={life} save={save} onClose={() => setForm(null)} onSaved={(d) => pick(d)} />
    </div>
  );
};

const NextDay = ({ day, look }: { day: string; look: Look }) => (
  <span className="relative grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-[16px] text-[20px] font-semibold leading-none tabular-nums" style={PILL}>
    {look.place && <><Picture kind={look.place.kind} seed={look.place.id} name={look.place.name} src={look.photo} className="absolute inset-0 h-full w-full" /><span className="absolute inset-0 bg-[#1c0806]/50" /></>}
    <span className={cn("relative", look.place && "text-white")}>{+day.slice(8, 10)}</span>
  </span>
);

/** A folha do dia, como na folhinha de parede. */
const Leaf = ({ day, today, list, store, life, onOpen, onAdd, onDay }: { day: string; today: string; list: AgendaItem[]; store: CoupleStore; life: LifeStore; onOpen: (i: AgendaItem) => void; onAdd: () => void; onDay: (by: number) => void }) => {
  const n = daysBetween(today, day);
  const nav = "grid h-11 w-11 place-items-center rounded-full transition hover:bg-[#2B0B08]/10 active:scale-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#2B0B08]";
  return (
    <>
      <div className="relative flex h-14 items-center justify-center text-[16px] font-semibold" style={{ background: CORAL }}>
        {["left-10", "right-10"].map((x) => <span key={x} aria-hidden className={cn("absolute top-3 h-3.5 w-3.5 rounded-full bg-[#0a0a0a]", x)} />)}
        <span className="first-letter:uppercase">{monthName(day, "MMMM 'de' yyyy")}</span>
      </div>
      <div className="flex items-center justify-between px-3 pt-4">
        <button type="button" className={nav} aria-label="Dia anterior" onClick={() => onDay(-1)}><ChevronLeft className="h-5 w-5" /></button>
        <p className="text-center"><span className="block text-[7.2rem] font-semibold leading-[.82] tracking-[-.06em] tabular-nums">{+day.slice(8, 10)}</span></p>
        <button type="button" className={nav} aria-label="Próximo dia" onClick={() => onDay(1)}><ChevronRight className="h-5 w-5" /></button>
      </div>
      <p className="mt-4 text-center text-[1.6rem] leading-none first-letter:uppercase" style={serif}>{monthName(day, "EEEE")}</p>
      <p className="mt-1.5 text-center text-[13.5px] text-[#7A5A4D]">{n < -1 ? `Há ${-n} dias` : n === -1 ? "Ontem" : inDays(n)}</p>
      <div className="px-3 pb-4 pt-4">
        {list.length === 0 ? <p className="px-2 pb-3 text-center text-[15px] text-[#7A5A4D]">{n < 0 ? "Nada marcado neste dia." : "Dia livre para vocês."}</p> : (
          <ul className="mb-3 divide-y divide-[#2B0B08]/12">{list.map((i) => <li key={i.key}><Line item={i} store={store} life={life} onOpen={() => onOpen(i)} /></li>)}</ul>
        )}
        <Button className="h-12 w-full rounded-full bg-[#2B0B08] text-[15.5px] text-[#FBF0E1] hover:bg-[#45150F]" onClick={onAdd}><Plus className="mr-1.5 h-4 w-4" />Marcar neste dia</Button>
      </div>
    </>
  );
};

const Line = ({ item: i, store, life, onOpen }: { item: AgendaItem; store: CoupleStore; life: LifeStore; onOpen: () => void }) => {
  const { people, place, photo, icon } = lookOf(i, store, life);
  const Icon = i.kind === "outing" ? Ticket : icon;
  const more = i.kind === "event" ? i.event.note : i.kind === "bill" ? `${brl(i.due.amount)}${i.due.paid ? ", paga" : ""}` : i.kind === "outing" ? "Encontro" : null;
  return (
    <button type="button" onClick={onOpen} aria-label={i.kind === "event" ? `Editar ${i.title}` : `Ver ${i.title}`} className="group flex w-full flex-wrap items-start gap-3 rounded-2xl px-2 py-3 text-left transition hover:bg-[#2B0B08]/[.06] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#2B0B08]">
      {place && <Picture kind={place.kind} seed={place.id} name={place.name} src={photo} className="h-36 w-full rounded-[16px]" />}
      <span className="grid h-6 w-12 shrink-0 place-items-center text-[14.5px] font-semibold tabular-nums">{i.time ?? (Icon ? <Icon className="h-5 w-5" /> : <span className="h-2.5 w-2.5 rounded-full bg-[#C9574A]" />)}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-[16px] font-semibold leading-6">{i.title}</span>
        {i.kind === "event" && i.event.place && <span className="mt-0.5 flex items-start gap-1 text-[13.5px] text-[#7A5A4D]"><MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" />{i.event.place}</span>}
        {more && <span className="mt-0.5 block text-[13.5px] text-[#7A5A4D]">{more}</span>}
        {i.kind === "event" && i.event.ends_on && <span className="mt-0.5 block text-[13.5px] text-[#7A5A4D]">{`De ${dayLabel(i.event.starts_on)} a ${dayLabel(i.event.ends_on)}`}</span>}
        {i.kind === "event" && i.event.repeats !== "none" && <span className="mt-0.5 flex items-center gap-1 text-[13.5px] text-[#7A5A4D]"><Repeat className="h-3.5 w-3.5" />{{ weekly: "Toda semana", monthly: "Todo mês", yearly: "Todo ano" }[i.event.repeats]}</span>}
      </span>
      <span className="flex shrink-0 items-center gap-1.5">
        {people.length > 0 && <span className="flex -space-x-2">{people.map((p) => <Face key={p.id} person={p} size={26} className="ring-2 ring-[#FBF0E1] !bg-[#2B0B08]" />)}</span>}
        {i.kind === "event" && <Pencil aria-hidden className="h-4 w-4 opacity-45 transition group-hover:opacity-100" />}
      </span>
    </button>
  );
};
