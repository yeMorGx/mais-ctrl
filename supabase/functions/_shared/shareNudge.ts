// +Share: o dono avisa quem ainda não pagou. Quem pode avisar, quando, e o que dizer. Sem banco.
import { lateDays, paidMonth, shareCycle } from "../../../src/lib/shareCycle.ts";
import type { Note } from "./push.ts";

export type NudgeFacts = {
  caller: string; /** Hoje no Brasil. */ today: string;
  sub: { user_id: string; name: string; renewal_date: string; frequency: string; is_active: boolean; created_at: string };
  partner: { id: string; user_id: string | null; status: string; value: number; created_at: string };
  paidMonths: string[];
};
type Answer = { ok: true; due: string; key: string } | { ok: false; status: number; error: string };
const no = (status: number, error: string): Answer => ({ ok: false, status, error });

export const nudge = ({ caller, today, sub, partner, paidMonths }: NudgeFacts): Answer => {
  if (sub.user_id !== caller || !sub.is_active) return no(404, "Divisão não encontrada");
  if (partner.user_id === caller) return no(400, "Esta parte é sua");
  if (!partner.user_id || partner.status !== "active") return no(409, "Esta pessoa ainda não entrou na divisão");
  if (!(Number(partner.value) > 0)) return no(409, "Esta pessoa não tem valor a pagar");
  const since = partner.created_at > sub.created_at ? partner.created_at : sub.created_at;
  const due = shareCycle(sub.renewal_date, sub.frequency, today, since);
  if (!lateDays(due, today)) return no(409, "Ainda não venceu");
  if (paidMonths.includes(paidMonth(due))) return no(409, "Esta parte já foi paga");
  return { ok: true, due, key: `nudge:${partner.id}:${today}` };
};

export const money = (v: number, l: "pt-BR" | "en-US" = "pt-BR") => `R$ ${Number(v).toLocaleString(l, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
export const dayText = (iso: string, l: "pt-BR" | "en-US" = "pt-BR") => new Date(`${iso}T12:00:00Z`).toLocaleDateString(l, { day: "numeric", month: "long", timeZone: "UTC" });

export const nudgeNote = (from: string, name: string, value: number, due: string, sub: string): Note => ({
  pt: { title: `Falta sua parte do ${name}`, body: `${from} está esperando ${money(value)}, que venceu em ${dayText(due)}.` },
  en: { title: `Your ${name} share is due`, body: `${from} is waiting for ${money(value, "en-US")}, due on ${dayText(due, "en-US")}.` },
  path: "/divididas", tag: `atraso-${sub}`,
});
