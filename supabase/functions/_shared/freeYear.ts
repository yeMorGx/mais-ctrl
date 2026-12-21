/**
 * Ano grátis no lançamento do app: quem PAGA o Premium antes do corte ganha 1 ano (cupom de 100% por 12 meses,
 * aplicado no lançamento). Só pagamento real do Stripe conta; dar Premium pelo painel admin não gera pagamento.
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
