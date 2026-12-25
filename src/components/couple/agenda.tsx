import { Cake, Gift, Heart, Receipt, Star, type LucideIcon } from "lucide-react";
import type { Couple } from "@/hooks/useCouple";
import type { LifeStore } from "@/hooks/useCoupleLife";
import { moneyOf, type CoupleStore, type Person } from "@/hooks/useCoupleMoney";
import { coupleMonth, coupleTime } from "@/lib/couple";
import { placeOf, type AgendaItem, type Due, type Mark } from "@/lib/coupleCalendar";
import type { CoupleDate, Place } from "@/lib/coupleLife";
import { cn } from "@/lib/utils";
import { HOLIDAYS } from "./DatesTab";
import { Face } from "./parts";
import { Picture } from "./scenes";

/** Datas que viram marca no calendário: namoro, feriados de casal e as que vocês criaram. */
export const marksOf = (couple: Couple, dates: CoupleDate[]): Mark[] => [
  ...(coupleTime(couple.started_at, couple.created_at, new Date()) ? [{ id: "together", title: "Aniversário de namoro", kind: "together" as const, day: couple.started_at.slice(0, 10), yearly: true }] : []),
  ...HOLIDAYS.map((h) => ({ id: h.id, title: h.title, kind: "holiday" as const, day: `2000-${h.day}`, yearly: true })),
  ...dates.map((d) => ({ id: d.id, title: d.title, kind: d.member_id ? "birthday" as const : "own" as const, day: d.day.slice(0, 10), yearly: d.yearly })),
];
/** Contas do casal que vencem nos meses destes dias. */
export const billsOn = (store: CoupleStore, days: string[]): Due[] =>
  [...new Set(days.map((d) => `${d.slice(0, 7)}-01`))].flatMap((m) => coupleMonth(moneyOf(store.data), store.pair, m).items.map((i) => ({ id: `${i.bill.id}${m}`, title: i.bill.name, day: i.due, amount: i.amount, paid: i.paid })));

export const MARK: Record<Mark["kind"], LucideIcon> = { together: Heart, birthday: Cake, holiday: Gift, own: Star };
/** De quem é: os dois, um só, ou ninguém (data e conta). */
export const whoOf = (i: AgendaItem, people: Person[]): Person[] => (i.kind === "outing" ? people : i.kind === "event" ? people.filter((p) => !i.event.member_id || p.id === i.event.member_id) : []);

export type Look = { people: Person[]; place: Place | null; photo: string | null; icon: LucideIcon | null };
export const lookOf = (i: AgendaItem, store: CoupleStore, life: LifeStore): Look => {
  const place = placeOf(i, life.data.places);
  return { people: whoOf(i, store.people), place, photo: life.photo(place?.image_path ?? null), icon: i.kind === "bill" ? Receipt : i.kind === "date" ? MARK[i.mark.kind] : null };
};

/** Rostinhos de quem vai, encostados um no outro. Com lugar salvo, a foto dele vem junto. `ring`: a cor de trás. */
export const Bubbles = ({ look, size, ring, place = true, max = 3, className }: { look: Look; size: number; ring: string; place?: boolean; max?: number; className?: string }) => {
  const { icon: Icon } = look, line = size >= 26 ? 2.5 : 2;
  const all = [
    ...(place && look.place ? [<Picture key="place" kind={look.place.kind} seed={look.place.id} src={look.photo} className="h-full w-full" />] : []),
    ...look.people.map((p) => <Face key={p.id} person={p} size={size} className="!bg-[#2B0B08]" />),
    ...(Icon ? [<span key="icon" className="grid h-full w-full place-items-center bg-[#5A2A20] text-[#FFD9CC]"><Icon style={{ width: size * 0.56, height: size * 0.56 }} strokeWidth={2.2} /></span>] : []),
  ].slice(0, max);
  return (
    <span aria-hidden className={cn("flex shrink-0", className)}>
      {all.map((x, i) => <span key={i} className="shrink-0 overflow-hidden rounded-full" style={{ width: size, height: size, marginLeft: i ? -size * 0.28 : 0, boxShadow: `0 0 0 ${line}px ${ring}` }}>{x}</span>)}
    </span>
  );
};
