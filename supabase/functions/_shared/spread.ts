// Espalha os avisos do dia. Cada tipo tem a sua faixa de horário (Brasília) e cada pessoa recebe em um minuto diferente, que muda a cada dia.
// Só contas, sem banco, para rodar também nos testes. O banco (claim_push_queue) garante o intervalo entre dois avisos da mesma pessoa.
import type { Note } from "./push.ts";

/** Minutos desde a meia-noite. */
export type Band = "early" | "morning" | "lunch" | "afternoon" | "dusk" | "night";
export const BANDS: Record<Band, [number, number]> = {
  early: [8 * 60, 9 * 60], morning: [9 * 60 + 30, 11 * 60 + 30], lunch: [12 * 60, 13 * 60 + 30],
  afternoon: [14 * 60 + 30, 16 * 60 + 30], dusk: [17 * 60 + 30, 19 * 60], night: [19 * 60 + 30, 20 * 60 + 30],
};
export const ORDER = Object.keys(BANDS) as Band[];

/** O que não está aqui sai de manhã. */
const KIND_BAND: Record<string, Band> = {
  // O que é para fazer ou lembrar hoje.
  me_salary: "early", me_today: "early", me_task: "early", me_arrives: "early", in_exdate: "early",
  me_summary: "morning", me_debt: "morning", me_invoice: "morning", me_lastpart: "morning", me_over: "morning", in_dividend: "morning", in_contrib: "morning", sh_remind: "morning",
  me_bestday: "lunch", me_pricier: "lunch", me_closed: "lunch", me_limit: "lunch", sh_late: "lunch", dr_fuel: "lunch", dr_bestday: "lunch",
  me_return: "afternoon", me_similar: "afternoon", me_statement: "afternoon", me_more: "afternoon", me_less: "afternoon", sh_pending: "afternoon", in_maturity: "afternoon", dr_oil: "afternoon", ac_recap: "afternoon",
  sh_due: "dusk", me_away: "dusk",
  me_tip: "night", me_unused: "night",
};
/** No +Couple a faixa também depende do dia: o que é hoje sai cedo; o que é amanhã, no fim da tarde. */
const COUPLE_BAND: Record<string, Band> = { holiday: "early", morning: "early", bill: "morning", settle: "lunch", milestone: "lunch", memory: "afternoon", after: "afternoon", nodate: "dusk" };
export const bandOf = (kind: string): Band => KIND_BAND[kind] ?? "morning";
export const coupleBand = (kind: string, note: Note): Band => {
  if (COUPLE_BAND[kind] && kind !== "bill") return COUPLE_BAND[kind];
  const text = `${note.pt.title} ${note.pt.body}`;
  if (/amanhã/i.test(text)) return "dusk";
  if (/\bem \d+ dias\b/i.test(text)) return "afternoon";
  return kind === "bill" ? "morning" : "early";
};
/** Contas e renovações: atrasada ou de hoje, de manhã; de amanhã, no fim da tarde; mais longe, no almoço ou à tarde. */
export const dueBand = (days: number): Band => (days <= 0 ? "morning" : days === 1 ? "dusk" : days <= 3 ? "lunch" : "afternoon");

/** Número entre 0 e 1 sempre igual para o mesmo texto. */
export const chance = (text: string) => {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b); h = Math.imul(h ^ (h >>> 16), 0x45d9f3b);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
/** Dia e minuto de Brasília em horário universal. O Brasil não tem horário de verão. */
const at = (today: string, minute: number) => new Date(Date.parse(`${today}T00:00:00-03:00`) + minute * 60_000).toISOString();
/** Quando mandar. Se a faixa já passou (a rotina atrasou), sai agora. */
export const sendAt = (band: Band, seed: string, today: string, now = new Date()) => {
  const [from, to] = BANDS[band], when = at(today, from + Math.floor(chance(`${seed}:${today}:${band}`) * (to - from)));
  return when > now.toISOString() ? when : now.toISOString();
};

export type Queued = { user_id: string; key: string; note: Note; send_at: string };
/** Os avisos da mesma faixa saem juntos, em um toque só. */
export const plan = <T extends { note: Note }>(list: T[], bandFor: (a: T) => Band, join: (l: T[], band: Band) => Note | null, user: string, source: string, today: string, now = new Date()): Queued[] =>
  ORDER.flatMap((band) => {
    const note = join(list.filter((a) => bandFor(a) === band), band);
    return note ? [{ user_id: user, key: `${source}:${band}:${today}`, note, send_at: sendAt(band, `${user}:${source}`, today, now) }] : [];
  });
