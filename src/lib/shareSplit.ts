type Covering = { covers?: string[] | null };
/** Quantas pessoas a parte cobre: quem paga, mais as que essa pessoa paga (que podem nem estar no app). */
const units = (p: Covering) => 1 + (p.covers?.length ?? 0);
export const splitPeople = (partners: Covering[]) => partners.reduce((n, p) => n + units(p), 0);
export const coversText = (covers?: string[] | null) =>
  !covers?.length ? null
    : covers.every((c) => c.trim()) ? `Paga também por ${covers.length > 1 ? `${covers.slice(0, -1).join(", ")} e ${covers[covers.length - 1]}` : covers[0]}`
    : `Paga por ${covers.length + 1} pessoas`;

/**
 * Parte igual, em centavos: o mesmo valor para todos. Quando a conta não é exata, arredonda para cima
 * (a soma pode passar alguns centavos do total). O banco faz a mesma conta ao aceitar um convite.
 */
export const equalShareCents = (totalCents: number, people: number) => (people > 0 ? Math.ceil(totalCents / people) : 0);

/** Divide igualmente por pessoa: quem paga por duas paga duas partes. */
export const equalSplitCents = <T extends Covering & { id: string }>(totalCents: number, partners: T[]): Record<string, number> => {
  const base = equalShareCents(totalCents, splitPeople(partners));
  return Object.fromEntries(partners.map((p) => [p.id, base * units(p)]));
};

/** Quanto falta (positivo) ou passa (negativo) do total. Na divisão igual, os centavos do arredondamento não contam. */
export const splitGap = (totalCents: number, sumCents: number, equal: boolean, people: number) => {
  const gap = totalCents - sumCents;
  return equal && gap < 0 && -gap < people ? 0 : gap;
};

export const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
