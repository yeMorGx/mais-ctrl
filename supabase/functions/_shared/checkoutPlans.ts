/** Preços do Stripe que o site vende e os dias grátis de cada um. */
const TRIAL_DAYS = new Map<unknown, number>([
  ["price_1UtEFMRx6z0kwL9S6jEHPNTV", 14], // +Premium anual R$ 239,90
  ["price_1UtEFKRx6z0kwL9SELjImxhq", 0], // +Premium mensal R$ 39,90
  ["price_1UtEFJRx6z0kwL9SGBzRI0v7", 0], // +Essential anual R$ 149,90
  ["price_1UtEFJRx6z0kwL9SlfXK8dyX", 0], // +Essential mensal R$ 16,90
  // Preços antigos (assinaturas que já existem continuam neles):
  ["price_1UpD4HRx6z0kwL9SeqXFYPeK", 14], // +Premium anual R$ 179,90
  ["price_1SEa8gRx6z0kwL9Sc54pVBXG", 0], // +Premium mensal R$ 29,90
  ["price_1UnyyRRx6z0kwL9SH1kmueK5", 0], // +Essential anual R$ 99,90
  ["price_1UnyyQRx6z0kwL9SZJnC7Y6p", 0], // +Essential mensal R$ 12,90
]);

/** Dias grátis do preço, ou null quando ele não é de um dos nossos planos. */
export const trialDaysOf = (priceId: unknown): number | null => TRIAL_DAYS.get(priceId) ?? null;
