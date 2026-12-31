/** Números do painel admin, calculados só com o que existe no banco. */

type Sub = { plan?: string | null; status?: string | null; stripe_subscription_id?: string | null };

/** Assinatura paga: tem cobrança no Stripe ligada à conta. As liberadas pelo admin não têm. */
export const isPaidSub = (s: Sub) => !!s.stripe_subscription_id;

/** +Premium ativo, dividido em pago (Stripe) e liberado sem cobrança. */
export const splitPremium = <T extends Sub>(rows: T[]) => {
  const active = rows.filter((r) => r.plan === "premium" && r.status === "active");
  return { paid: active.filter(isPaidSub), granted: active.filter((r) => !isPaidSub(r)) };
};

const MONTHS = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];

/** Os últimos n meses até o mês de `now`, do mais antigo ao atual. */
export const lastMonths = (n: number, now: Date = new Date()) =>
  Array.from({ length: n }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (n - 1 - i), 1);
    return { key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`, label: MONTHS[d.getMonth()], start: d.getTime() };
  });

/** Quantas datas caem em cada mês da lista. */
export const countByMonth = (dates: (string | null | undefined)[], months: ReturnType<typeof lastMonths>) =>
  months.map((m, i) => {
    const end = i + 1 < months.length ? months[i + 1].start : Infinity;
    return dates.filter((d) => {
      if (!d) return false;
      const t = new Date(d).getTime();
      return t >= m.start && t < end;
    }).length;
  });

/** Total acumulado de usuários ao fim de cada mês da lista. */
export const cumulativeByMonth = (dates: (string | null | undefined)[], months: ReturnType<typeof lastMonths>) =>
  months.map((m, i) => {
    const end = i + 1 < months.length ? months[i + 1].start : Infinity;
    return dates.filter((d) => d && new Date(d).getTime() < end).length;
  });
