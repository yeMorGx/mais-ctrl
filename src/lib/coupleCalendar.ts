/** Calendário do casal: junta compromissos, encontros, datas e contas em dias. Só contas, sem tela. */
import { addDays, fallsOn, weekdayOf, type Repeats, type Series } from "../../supabase/functions/_shared/calendar";
import type { CoupleLife, Moment, Outing, Place } from "./coupleLife";

export { addDays, fallsOn, monthGrid, weekdayOf } from "../../supabase/functions/_shared/calendar";
export type { Repeats };
export type CoupleEvent = Series & {
  id: string; created_by: string | null; /** De quem é. Vazio: dos dois. */ member_id: string | null; title: string; ends_on: string | null; at_time: string | null;
  place: string | null; note: string | null; /** E-mail quantos dias antes. */ remind: 0 | 1 | 7 | null;
};
/** Um dia que volta todo ano (ou não), já com nome. */
export type Mark = { id: string; title: string; kind: Moment["kind"]; day: string; yearly: boolean };
export type Due = { id: string; title: string; day: string; amount: number; paid: boolean };
export type AgendaItem = { key: string; title: string; time: string | null } & (
  | { kind: "event"; event: CoupleEvent } | { kind: "outing"; outing: Outing } | { kind: "date"; mark: Mark } | { kind: "bill"; due: Due });

/** Dia inteiro primeiro, depois pela hora. Contas por último. */
const rank = (i: AgendaItem) => (i.kind === "bill" ? "3" : i.kind === "date" ? "0" : i.time ? `2${i.time}` : "1");

export const itemsOn = (day: string, life: Pick<CoupleLife, "events" | "outings">, marks: Mark[], bills: Due[]): AgendaItem[] => [
  ...life.events.filter((e) => fallsOn(e, day)).map((event): AgendaItem => ({ kind: "event", key: event.id, title: event.title, time: event.at_time?.slice(0, 5) ?? null, event })),
  ...life.outings.filter((o) => o.scheduled_on.slice(0, 10) === day).map((outing): AgendaItem => ({ kind: "outing", key: outing.id, title: outing.title, time: outing.at_time?.slice(0, 5) ?? null, outing })),
  ...marks.filter((m) => fallsOn({ starts_on: m.day, repeats: m.yearly ? "yearly" : "none" }, day)).map((mark): AgendaItem => ({ kind: "date", key: mark.id, title: mark.title, time: null, mark })),
  ...bills.filter((b) => b.day === day).map((due): AgendaItem => ({ kind: "bill", key: due.id, title: due.title, time: null, due })),
].sort((a, b) => rank(a).localeCompare(rank(b)) || a.title.localeCompare(b.title));

/** O próximo sábado ou domingo, depois de hoje, sem nada marcado nas próximas oito semanas. Datas e contas não ocupam o dia. */
export const freeWeekendDay = (life: Pick<CoupleLife, "events" | "outings">, today: string): string | null => {
  for (let i = 1; i <= 56; i++) {
    const day = addDays(today, i);
    if (weekdayOf(day) % 6 === 0 && itemsOn(day, life, [], []).length === 0) return day;
  }
  return null;
};

const plain = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").trim().toLowerCase();
/** O lugar salvo onde isso acontece: pelo encontro, ou pelo nome escrito em Onde ou no título do compromisso. */
export const placeOf = (item: AgendaItem, places: Place[]): Place | null => {
  if (item.kind === "outing") return places.find((p) => p.id === item.outing.place_id) ?? null;
  if (item.kind !== "event") return null;
  const by = (text: string | null) => (text ? places.find((p) => plain(p.name) === plain(text)) : undefined);
  return by(item.event.place) ?? by(item.event.title) ?? null;
};

/** O que vem de `today` em diante, cada coisa uma vez, no primeiro dia em que cai. Sem o que já foi feito ou pago. */
export const ahead = (life: Pick<CoupleLife, "events" | "outings">, marks: Mark[], bills: Due[], today: string, days: number, max = Infinity) => {
  const seen = new Set<string>(), out: { day: string; item: AgendaItem }[] = [];
  for (let i = 0; i < days && out.length < max; i++) {
    const day = addDays(today, i);
    for (const item of itemsOn(day, life, marks, bills)) {
      if (out.length >= max || seen.has(item.key) || (item.kind === "outing" && item.outing.done_at) || (item.kind === "bill" && item.due.paid)) continue;
      seen.add(item.key);
      out.push({ day, item });
    }
  }
  return out;
};

/** Leva o compromisso para outro dia, com a mesma duração. */
export const moveTo = (e: CoupleEvent, day: string, from = e.starts_on): Pick<CoupleEvent, "starts_on" | "ends_on"> => {
  const by = (Date.parse(`${day}T00:00:00Z`) - Date.parse(`${from.slice(0, 10)}T00:00:00Z`)) / 864e5;
  return { starts_on: addDays(e.starts_on, by), ends_on: e.ends_on && addDays(e.ends_on, by) };
};
