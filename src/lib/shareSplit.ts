type Covering = { covers?: string[] | null };
/** Quantas pessoas a parte cobre: quem paga, mais as que essa pessoa paga (que podem nem estar no app). */
const units = (p: Covering) => 1 + (p.covers?.length ?? 0);
export const splitPeople = (partners: Covering[]) => partners.reduce((n, p) => n + units(p), 0);
export const coversText = (covers?: string[] | null) =>
  !covers?.length ? null
    : covers.every((c) => c.trim()) ? `Paga também por ${covers.length > 1 ? `${covers.slice(0, -1).join(", ")} e ${covers[covers.length - 1]}` : covers[0]}`
    : `Paga por ${covers.length + 1} pessoas`;

/** Divide o total igualmente por pessoa coberta. Os centavos que sobram ficam com o dono (igual ao banco). */
export function equalSplitCents<T extends Covering & { id: string; user_id?: string | null }>(
  totalCents: number,
  partners: T[],
  ownerId?: string | null,
): Record<string, number> {
  const n = splitPeople(partners);
  if (n === 0) return {};
  const base = Math.floor(totalCents / n);
  const rest = totalCents - base * n;
  const ownerIdx = Math.max(0, partners.findIndex((p) => !!ownerId && p.user_id === ownerId));
  return Object.fromEntries(partners.map((p, i) => [p.id, base * units(p) + (i === ownerIdx ? rest : 0)]));
}

export const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
