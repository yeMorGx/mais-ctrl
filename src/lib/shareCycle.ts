/** +Share: qual vencimento está em jogo agora e há quantos dias passou. Datas são "aaaa-mm-dd". O servidor usa as mesmas contas. */
const DAY = 86_400_000;
const ms = (iso: string) => Date.parse(`${iso.slice(0, 10)}T00:00:00Z`);

/** O vencimento mais perto de hoje, mas nunca um de antes de a pessoa entrar na divisão (`since`). */
export const shareCycle = (renewal: string, frequency: string, today: string, since: string): string => {
  const [year, month, day] = renewal.slice(0, 10).split("-").map(Number), yearly = frequency === "yearly" || frequency === "annual";
  // Dia 31 vira o último dia dos meses curtos.
  const on = (y: number, m: number) => new Date(Date.UTC(y, m, Math.min(day, new Date(Date.UTC(y, m + 1, 0)).getUTCDate()))).toISOString().slice(0, 10);
  const at = (n: number) => (yearly ? on(+today.slice(0, 4) + n, month - 1) : on(+today.slice(0, 4), +today.slice(5, 7) - 1 + n));
  const near = [-1, 0, 1].map(at).sort((a, b) => Math.abs(ms(a) - ms(today)) - Math.abs(ms(b) - ms(today)))[0];
  if (!year || near >= since.slice(0, 10)) return near;
  return [0, 1, 2].map(at).find((d) => d >= since.slice(0, 10)) ?? near;
};

/** Dias de atraso. No próprio dia ainda não atrasou. */
export const lateDays = (due: string, today: string) => Math.max(0, Math.round((ms(today) - ms(due)) / DAY));
/** Mês em que o pagamento daquele vencimento fica marcado. */
export const paidMonth = (due: string) => `${due.slice(0, 7)}-01`;

export type ShareState = "open" | "late" | "waiting" | "paid";
/** `payment`: a marca do mês. Sem o campo de confirmação é marca antiga, que já valia como paga. */
export const shareState = (payment: { confirmed_at?: string | null } | null | undefined, due: string, today: string): ShareState =>
  payment ? (payment.confirmed_at === null ? "waiting" : "paid") : lateDays(due, today) ? "late" : "open";

/** Quanto o dono já recebeu das outras partes. Só o confirmado desconta. */
export const shareReceived = (parts: { value: number; state: ShareState }[]) => {
  const cents = (l: typeof parts) => l.reduce((s, p) => s + Math.round((Number(p.value) || 0) * 100), 0);
  const total = cents(parts), got = cents(parts.filter((p) => p.state === "paid"));
  return { total: total / 100, got: got / 100, left: (total - got) / 100 };
};
