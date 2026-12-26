/** Renda da pessoa: quanto recebe, em que dia cai e quanto já caiu no mês. Contas puras, sem banco. */
export type Work = "clt" | "pj" | "autonomo" | "beneficio" | "outro";
/** Quinto dia útil ou um dia fixo do mês. */
export type PayWhen = { on: "fifth" } | { on: "day"; day: number };
export type Pay = { amount: number; when: PayWhen };
export type IncomeSetup = {
  work: Work;
  pays: Pay[];
  /** O total muda de um mês para o outro. */
  varies: boolean;
  /** Total que caiu (ou vai cair) em um mês diferente do normal. Chave "aaaa-mm". */
  months: Record<string, number>;
};

export const WORK_LABEL: Record<Work, string> = { clt: "CLT", pj: "PJ", autonomo: "Autônomo", beneficio: "Aposentadoria ou benefício", outro: "Outro" };

const cents = (n: number) => Math.round(n * 100) / 100;
const pad = (n: number) => String(n).padStart(2, "0");
export const incomeKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;

/** Domingo de Páscoa (algoritmo de Meeus), para achar a Sexta-feira Santa. */
const easter = (y: number) => {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4;
  const g = Math.floor((8 * b + 13) / 25), h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const n = h + l - 7 * m + 114;
  return new Date(y, Math.floor(n / 31) - 1, (n % 31) + 1);
};
const HOLIDAYS = new Set(["01-01", "04-21", "05-01", "09-07", "10-12", "11-02", "11-15", "11-20", "12-25"]);
export const isHoliday = (d: Date) => {
  if (HOLIDAYS.has(`${pad(d.getMonth() + 1)}-${pad(d.getDate())}`)) return true;
  const good = easter(d.getFullYear());
  good.setDate(good.getDate() - 2);
  return good.getMonth() === d.getMonth() && good.getDate() === d.getDate();
};

/**
 * Quinto dia útil do salário. Na CLT o sábado conta como dia útil; domingo e feriado nacional não.
 * Se cair num sábado, o depósito é antecipado para o último dia de banco antes dele.
 */
export const fifthBusinessDay = (year: number, month: number) => {
  const d = new Date(year, month, 1);
  for (let n = 0; ; d.setDate(d.getDate() + 1)) {
    if (d.getDay() !== 0 && !isHoliday(d)) n++;
    if (n === 5) break;
  }
  while (d.getDay() === 6 || d.getDay() === 0 || isHoliday(d)) d.setDate(d.getDate() - 1);
  return d;
};

export const payDate = (when: PayWhen, month: Date) => {
  const [y, m] = [month.getFullYear(), month.getMonth()];
  if (when.on === "fifth") return fifthBusinessDay(y, m);
  return new Date(y, m, Math.min(Math.max(when.day, 1), new Date(y, m + 1, 0).getDate()));
};

export const usualTotal = (s: IncomeSetup) => cents(s.pays.reduce((t, p) => t + p.amount, 0));

/** O que entra no mês de `today`: total, quanto já caiu e o que ainda vai cair. */
export const incomeIn = (s: IncomeSetup, today: Date) => {
  const usual = usualTotal(s);
  const total = s.months[incomeKey(today)] ?? usual;
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  // Com um total próprio do mês, cada pagamento guarda a mesma proporção.
  const pays = s.pays.map((p) => ({ date: payDate(p.when, today), amount: usual > 0 ? (p.amount / usual) * total : 0 }))
    .sort((a, b) => a.date.getTime() - b.date.getTime());
  const next = pays.find((p) => p.date > start) ?? null;
  const pending = cents(pays.filter((p) => p.date > start).reduce((t, p) => t + p.amount, 0));
  return { total, pending, received: cents(total - pending), next: next && { date: next.date, amount: cents(next.amount) } };
};

/** O que ficou salvo pode vir de outra versão: só aceita o que dá para usar. */
export const readSetup = (raw: unknown): IncomeSetup | null => {
  const r = raw as Partial<IncomeSetup> | null | undefined;
  if (!r || typeof r !== "object" || !Array.isArray(r.pays)) return null;
  const pays = r.pays.filter((p): p is Pay => !!p && Number(p.amount) > 0 && (p.when?.on === "fifth" || (p.when?.on === "day" && Number(p.when.day) >= 1 && Number(p.when.day) <= 31)));
  if (!pays.length) return null;
  const months = Object.fromEntries(Object.entries(r.months ?? {}).filter(([k, v]) => /^\d{4}-\d{2}$/.test(k) && Number(v) >= 0));
  return { work: r.work && r.work in WORK_LABEL ? r.work : "outro", pays, varies: !!r.varies, months };
};
