// Calendário do Couple: em que dias cada coisa cai e o que avisar por e-mail. Sem APIs do Deno, para rodar também no site e nos testes.

export type Repeats = "none" | "weekly" | "monthly" | "yearly";
export type Series = { starts_on: string; ends_on?: string | null; repeats: Repeats };

const p2 = (n: number) => String(n).padStart(2, "0");
const ms = (iso: string) => Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10));
export const addDays = (iso: string, n: number) => new Date(ms(iso) + n * 864e5).toISOString().slice(0, 10);
export const daysUntil = (from: string, to: string) => Math.round((ms(to) - ms(from)) / 864e5);
/** 0 é domingo. */
export const weekdayOf = (iso: string) => new Date(ms(iso)).getUTCDay();
/** Segunda-feira da semana. */
export const weekStart = (iso: string) => addDays(iso, -((weekdayOf(iso) + 6) % 7));

/** Cai neste dia? Dia 31 vira o último dia nos meses curtos, e 29/02 vira 28/02 em ano comum. */
export const fallsOn = (s: Series, day: string): boolean => {
  const start = s.starts_on.slice(0, 10);
  if (day < start) return false;
  if (s.repeats === "none") return day <= (s.ends_on?.slice(0, 10) ?? start);
  if (s.repeats === "weekly") return daysUntil(start, day) % 7 === 0;
  if (s.repeats === "yearly" && day.slice(5, 7) !== start.slice(5, 7)) return false;
  const last = new Date(Date.UTC(+day.slice(0, 4), +day.slice(5, 7), 0)).getUTCDate();
  return +day.slice(8, 10) === Math.min(+start.slice(8, 10), last);
};

/** A próxima vez que começa, de `from` até `within` dias depois. */
export const nextStart = (s: Series, from: string, within: number): string | null => {
  const start = s.starts_on.slice(0, 10);
  if (s.repeats === "none") return start >= from && daysUntil(from, start) <= within ? start : null;
  for (let i = 0; i <= within; i++) { const day = addDays(from, i); if (fallsOn(s, day)) return day; }
  return null;
};

/** As semanas da folha do mês, começando no domingo. `month`: AAAA-MM-01. */
export const monthGrid = (month: string): string[] => {
  const first = `${month.slice(0, 7)}-01`, from = addDays(first, -weekdayOf(first));
  const last = new Date(Date.UTC(+first.slice(0, 4), +first.slice(5, 7), 0)).toISOString().slice(0, 10);
  return Array.from({ length: Math.ceil((daysUntil(from, last) + 1) / 7) * 7 }, (_, i) => addDays(from, i));
};

/* ---------- avisos por e-mail ---------- */

export type Remindable = Series & {
  id: string; kind: "event" | "outing" | "date"; title: string; at_time?: string | null; place?: string | null;
  /** Quem recebe. */
  to: string[];
  /** Quantos dias antes avisa. */
  leads: number[];
};
export type Reminder = { key: string; user: string; on: string; days: number; title: string; at_time: string | null; place: string | null; kind: Remindable["kind"] };

/**
 * O que avisar hoje. Usa o aviso mais próximo que já chegou: algo marcado em cima da hora ainda é avisado na manhã seguinte,
 * e um aviso perdido sai no dia seguinte em vez de sumir. `key` impede que o mesmo aviso saia duas vezes.
 */
export const remindersFor = (items: Remindable[], today: string): Reminder[] =>
  items.flatMap((i) => {
    if (!i.leads.length) return [];
    const on = nextStart(i, today, Math.max(...i.leads));
    if (!on) return [];
    const days = daysUntil(today, on);
    const lead = Math.min(...i.leads.filter((l) => l >= days));
    return i.to.map((user) => ({ key: `${i.kind}:${i.id}:${on}:${lead}`, user, on, days, title: i.title, at_time: i.at_time?.slice(0, 5) ?? null, place: i.place ?? null, kind: i.kind }));
  }).sort((a, b) => a.on.localeCompare(b.on) || (a.at_time ?? "").localeCompare(b.at_time ?? "") || a.title.localeCompare(b.title));
