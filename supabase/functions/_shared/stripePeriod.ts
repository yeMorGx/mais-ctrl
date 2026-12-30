// Desde a versão 2025-03-31 (basil) da API, o Stripe guarda o período no item, não mais na assinatura.
// deno-lint-ignore no-explicit-any
export function stripePeriod(sub: any): { start: number | null; end: number | null } {
  const item = sub?.items?.data?.[0];
  return { start: item?.current_period_start ?? sub?.current_period_start ?? null, end: item?.current_period_end ?? sub?.current_period_end ?? null };
}
