/**
 * Ano grátis no lançamento do app: quem PAGA o +Premium antes do corte ganha 1 ano (cupom de 100% por 12 meses,
 * aplicado no lançamento). Só pagamento real do Stripe conta; dar +Premium pelo painel admin não gera pagamento.
 */
export type FreeYearInput = {
  /** Valor pago na fatura, em centavos. */
  amountPaid: number;
  /** Já existe um registro para esta assinatura do Stripe? Só a primeira fatura paga conta. */
  alreadyClaimed: boolean;
  /** Data do pagamento (ms). */
  paidAt: number;
  /** Corte configurado (ms). Vazio = aberto até o lançamento. */
  cutoff: number | null;
};

export const isFreeYearClaim = (i: FreeYearInput): boolean => {
  if (!(i.amountPaid > 0)) return false;          // fatura de R$ 0 (teste grátis, cupom) não é pagamento
  if (i.alreadyClaimed) return false;             // só a primeira cobrança paga da assinatura
  if (i.cutoff != null && i.paidAt > i.cutoff) return false;
  return true;
};

/** Corte no formato ISO vindo de site_settings.value.cutoff; inválido = aberto. */
export const parseCutoff = (raw: unknown): number | null => {
  if (typeof raw !== "string") return null;
  const t = Date.parse(raw);
  return Number.isFinite(t) ? t : null;
};

/** Preços do +Essential. Qualquer outro preço pago é +Premium (mesma regra da check-subscription). */
export const BASIC_PRICE_IDS = new Set([
  "price_1UtEFJRx6z0kwL9SlfXK8dyX", "price_1UtEFJRx6z0kwL9SGBzRI0v7", // +Essential novos
  "price_1UnyyQRx6z0kwL9SZJnC7Y6p", "price_1UnyyRRx6z0kwL9SH1kmueK5", // +Essential antigos
]);

const idOf = (x: unknown): string | null => (typeof x === "string" ? x : (x as { id?: string } | null | undefined)?.id ?? null);

/**
 * Assinatura e plano de uma fatura do Stripe. O formato mudou nas versões "basil" (2025): a assinatura foi
 * para `parent` e o preço para `pricing`. O aviso chega na versão configurada no Stripe, então lê os dois.
 */
// deno-lint-ignore no-explicit-any
export const readInvoice = (invoice: any): { subscriptionId: string | null; premium: boolean } => {
  const subscriptionId = idOf(invoice?.parent?.subscription_details?.subscription) ?? idOf(invoice?.subscription);
  // deno-lint-ignore no-explicit-any
  const prices = (invoice?.lines?.data ?? []).filter((l: any) => l?.amount > 0).map((l: any) => idOf(l?.pricing?.price_details?.price) ?? idOf(l?.price)).filter(Boolean) as string[];
  return { subscriptionId, premium: prices.some((p) => !BASIC_PRICE_IDS.has(p)) };
};
