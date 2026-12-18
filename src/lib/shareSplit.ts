/** Divide o total igualmente entre os participantes. Os centavos que sobram ficam com o dono (igual ao banco). */
export function equalSplitCents<T extends { id: string; user_id?: string | null }>(
  totalCents: number,
  partners: T[],
  ownerId?: string | null,
): Record<string, number> {
  const n = partners.length;
  if (n === 0) return {};
  const base = Math.floor(totalCents / n);
  const rest = totalCents - base * n;
  const ownerIdx = Math.max(0, partners.findIndex((p) => !!ownerId && p.user_id === ownerId));
  return Object.fromEntries(partners.map((p, i) => [p.id, base + (i === ownerIdx ? rest : 0)]));
}

export const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
