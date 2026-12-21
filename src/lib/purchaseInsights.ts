import { tv } from "@/i18n/values";
import { monthSummary, type Purchase } from "./purchases";

export type Insight = { id: string; text: string };

const brl = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const prevMonth = (m: string) => {
  const [y, mo] = m.split("-").map(Number);
  return mo === 1 ? `${y - 1}-12` : `${y}-${String(mo - 1).padStart(2, "0")}`;
};
const monthName = (m: string) => new Date(`${m}-15T12:00:00`).toLocaleDateString("pt-BR", { month: "long" });

/** Insights do mês ("AAAA-MM") por regras simples sobre as compras registradas. No máximo 5; vazio se não há compras. */
export function monthInsights(rows: Purchase[], month: string): Insight[] {
  const cur = monthSummary(rows, month);
  if (cur.count === 0) return [];
  const out: Insight[] = [];

  const before = prevMonth(month);
  const prev = monthSummary(rows, before);
  if (prev.total > 0) {
    const pct = Math.round(((cur.total - prev.total) / prev.total) * 100);
    out.push({
      id: "compare",
      text: pct === 0
        ? `Você gastou o mesmo que em ${monthName(before)}: ${brl(cur.total)}.`
        : `Você gastou ${Math.abs(pct)}% ${pct > 0 ? "a mais" : "a menos"} que em ${monthName(before)} (${brl(cur.total)} contra ${brl(prev.total)}).`,
    });
  }

  const inMonth = rows.filter((r) => r.purchased_on.slice(0, 7) === month);
  const biggest = inMonth.reduce((a, b) => (b.amount > a.amount ? b : a));
  out.push({ id: "biggest", text: `Maior compra do mês: ${biggest.item} (${biggest.store}), ${brl(biggest.amount)}.` });

  const top = cur.byStore[0];
  out.push({ id: "store", text: `A loja que mais pesou foi ${top.store}, com ${brl(top.total)} (${Math.round((top.total / cur.total) * 100)}% do mês).` });

  const earlier = new Set(rows.filter((r) => r.kind === "subscription" && r.purchased_on.slice(0, 7) < month).map((r) => r.store));
  const fresh = [...new Set(inMonth.filter((r) => r.kind === "subscription" && !earlier.has(r.store)).map((r) => r.store))];
  if (fresh.length) out.push({ id: "subscriptions", text: `Assinatura nova: ${fresh.join(", ")}. Confira se ainda vale a pena.` });

  const cat = cur.byCategory[0];
  if (cat && cur.byCategory.length > 1) out.push({ id: "category", text: `A categoria com mais gasto foi ${tv(cat.category)}: ${brl(cat.total)}.` });

  return out.slice(0, 5);
}

/** Mostra os insights quando o mês já acabou ou estamos nos últimos 3 dias dele. */
export function insightsReady(month: string, now: Date = new Date()): boolean {
  const [y, m] = month.split("-").map(Number);
  const current = now.getFullYear() * 12 + now.getMonth();
  const target = y * 12 + (m - 1);
  if (target < current) return true;
  if (target > current) return false;
  const daysInMonth = new Date(y, m, 0).getDate();
  return now.getDate() >= daysInMonth - 2;
}
