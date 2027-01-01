/** Preços e limites dos planos. A página de planos e os Termos leem daqui, para nunca dizerem coisas diferentes. */
export type PlanId = "basic" | "premium";
export const PRICES: Record<PlanId, { monthly: number; annualTotal: number }> = {
  basic: { monthly: 16.9, annualTotal: 149.9 },
  premium: { monthly: 39.9, annualTotal: 239.9 },
};
/** Dias grátis do +Premium anual. Quem aplica é o servidor (_shared/checkoutPlans.ts). */
export const TRIAL_DAYS = 14;
export const FREE_LIMIT = 2;
export const BASIC_LIMIT = 10;
export const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
