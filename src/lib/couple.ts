/** Contas do Couple: as do mês ficam junto do servidor (coupleMoney); aqui, os nomes, os sonhos e o tempo juntos. */
import { cents, index, type Pair, type SplitMode } from "../../supabase/functions/_shared/coupleMoney";

export { billIn, coupleMonth, incomeIn, isOnce, ownerShare } from "../../supabase/functions/_shared/coupleMoney";
export type * from "../../supabase/functions/_shared/coupleMoney";

export const COUPLE_CATEGORIES = ["Moradia", "Contas da casa", "Mercado", "Restaurante", "Transporte", "Saúde", "Assinaturas", "Lazer", "Filhos e pets", "Outros"];
export const SPLIT_LABEL: Record<SplitMode, string> = { equal: "Meio a meio", income: "Pela renda", custom: "Outra divisão" };

export type Dream = { id: string; name: string; target_amount: number; current_amount: number; deadline: string | null; image_url: string | null; url?: string | null; created_by?: string };
export type Contribution = { id: string; dream_id: string; member_id: string; amount: number; contributed_on: string };
/** Guardado, por pessoa, e quanto falta por mês até o prazo (contando o mês atual). */
export const dreamProgress = (d: Dream, list: Contribution[], pair: Pair, today: string) => {
  const mine = list.filter((c) => c.dream_id === d.id);
  const by = (id: string) => cents(mine.filter((c) => c.member_id === id).reduce((s, c) => s + Number(c.amount), 0));
  const saved = cents(mine.reduce((s, c) => s + Number(c.amount), 0));
  const missing = Math.max(0, cents(Number(d.target_amount) - saved));
  const months = d.deadline ? index(d.deadline) - index(today) + 1 : null;
  return { saved, missing, owner: by(pair.owner), partner: by(pair.partner), done: missing === 0 && saved > 0, late: months != null && months < 1 && missing > 0, perMonth: months != null && months >= 1 && missing > 0 ? cents(missing / months) : null };
};

/** "3 anos e 2 meses". Só quando o casal informou uma data anterior à criação do espaço; a data padrão não diz nada. */
export const togetherFor = (started: string | null, created: string, now: Date): string | null => {
  if (!started || started.slice(0, 10) >= created.slice(0, 10)) return null;
  const [y, m, d] = started.slice(0, 10).split("-").map(Number);
  const months = (now.getFullYear() - y) * 12 + now.getMonth() + 1 - m - (now.getDate() < d ? 1 : 0);
  if (months < 1) return null;
  const [years, rest] = [Math.floor(months / 12), months % 12];
  return [years ? `${years} ${years === 1 ? "ano" : "anos"}` : "", rest ? `${rest} ${rest === 1 ? "mês" : "meses"}` : ""].filter(Boolean).join(" e ");
};

/** Dias juntos e quanto falta para o próximo aniversário de namoro. Mesma regra do "juntos há": só com data informada. */
export const coupleTime = (started: string | null, created: string, now: Date) => {
  if (!started || started.slice(0, 10) >= created.slice(0, 10)) return null;
  const [y, m, d] = started.slice(0, 10).split("-").map(Number);
  const day = (a: Date) => Date.UTC(a.getFullYear(), a.getMonth(), a.getDate()) / 864e5;
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const days = day(today) - day(new Date(y, m - 1, d));
  if (days < 1) return null;
  let years = today.getFullYear() - y;
  let next = new Date(today.getFullYear(), m - 1, d);
  if (next < today) { next = new Date(today.getFullYear() + 1, m - 1, d); years += 1; }
  return { days, years, until: day(next) - day(today) };
};
