// Preços atuais do +Premium (iguais a src/lib/planPrices.ts e aos price IDs novos do Stripe).
export const PREMIUM_MONTHLY = 39.9;
export const PREMIUM_ANNUAL = 239.9;
export const PREMIUM_ANNUAL_PER_MONTH = PREMIUM_ANNUAL / 12; // R$ 19,99

type Period = { current_period_start?: string | null; current_period_end?: string | null };

/** Assinatura anual = período de cobrança com mais de 45 dias. */
export const isAnnualPeriod = (r: Period) =>
  !!r.current_period_start && !!r.current_period_end &&
  new Date(r.current_period_end).getTime() - new Date(r.current_period_start).getTime() > 45 * 864e5;

/** Receita mensal (MRR) de uma assinatura premium ativa. */
export const premiumMonthlyValue = (r: Period) => (isAnnualPeriod(r) ? PREMIUM_ANNUAL_PER_MONTH : PREMIUM_MONTHLY);

/** Valor cobrado por ciclo (mensal 29,90 ou anual 179,90). */
export const premiumChargeValue = (r: Period) => (isAnnualPeriod(r) ? PREMIUM_ANNUAL : PREMIUM_MONTHLY);

export const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
