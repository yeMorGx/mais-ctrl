/** Preços do Stripe que o site vende e os dias grátis de cada um. */
const TRIAL_DAYS = new Map<unknown, number>([
  ["price_1UpD4HRx6z0kwL9SeqXFYPeK", 14], // +Premium anual
  ["price_1SEa8gRx6z0kwL9Sc54pVBXG", 0], // +Premium mensal
  ["price_1UnyyRRx6z0kwL9SH1kmueK5", 0], // +Essential anual
  ["price_1UnyyQRx6z0kwL9SZJnC7Y6p", 0], // +Essential mensal
]);

/** Dias grátis do preço, ou null quando ele não é de um dos nossos planos. */
export const trialDaysOf = (priceId: unknown): number | null => TRIAL_DAYS.get(priceId) ?? null;
