// Compras online (+Ctrl Extension e cadastro manual).

export type Purchase = {
  id: string;
  store: string;
  item: string;
  amount: number;
  purchased_on: string; // AAAA-MM-DD
  kind: "purchase" | "subscription";
  billing_cycle: "monthly" | "yearly" | null;
  category: string;
  url: string | null;
  /** Quando deve chegar, se a pessoa informou. */
  arrives_on?: string | null;
  source: "extension" | "manual";
};

/** Dia local em AAAA-MM-DD (toISOString usaria UTC e viraria o dia às 21h no Brasil). */
export const isoDay = (d: Date = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

const round = (n: number) => Math.round(n * 100) / 100;

const ranked = <K extends string>(map: Map<string, number>, key: K) =>
  [...map.entries()]
    .map(([name, total]) => ({ [key]: name, total: round(total) }) as Record<K, string> & { total: number })
    .sort((a, b) => b.total - a.total);

/** Resumo de um mês ("AAAA-MM"): total, quantidade e maiores lojas e categorias. */
export function monthSummary(rows: Purchase[], month: string) {
  const inMonth = rows.filter((r) => r.purchased_on.slice(0, 7) === month);
  const byStore = new Map<string, number>();
  const byCategory = new Map<string, number>();
  let total = 0;
  for (const r of inMonth) {
    total += r.amount;
    byStore.set(r.store, (byStore.get(r.store) ?? 0) + r.amount);
    byCategory.set(r.category, (byCategory.get(r.category) ?? 0) + r.amount);
  }
  return { total: round(total), count: inMonth.length, byStore: ranked(byStore, "store"), byCategory: ranked(byCategory, "category") };
}
