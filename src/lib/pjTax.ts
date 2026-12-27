/** Impostos de quem trabalha PJ. Funções puras, sem dados da pessoa. Tabelas conferidas em 26/12/2026. */
export type Annex = "III" | "V";
/** Receita em 12 meses até, alíquota nominal e parcela a deduzir (LC 123/2006, redação da LC 155/2016). */
const SIMPLES: Record<Annex, [number, number, number][]> = {
  III: [[180000, 0.06, 0], [360000, 0.112, 9360], [720000, 0.135, 17640], [1800000, 0.16, 35640], [3600000, 0.21, 125640], [4800000, 0.33, 648000]],
  V: [[180000, 0.155, 0], [360000, 0.18, 4500], [720000, 0.195, 9900], [1800000, 0.205, 17100], [3600000, 0.23, 62100], [4800000, 0.305, 540000]],
};
/** Alíquota efetiva. Acima do limite do Simples, segue a última faixa. */
export const simplesRate = (annex: Annex, year: number) => {
  const table = SIMPLES[annex], [, rate, less] = table.find(([limit]) => year <= limit) ?? table[table.length - 1];
  return less ? (year * rate - less) / year : rate;
};

/* ---- tabelas de 2026: trocar aqui quando saírem as de 2027 ---- */
export const TABLE_YEAR = 2026;
export const MIN_WAGE = 1621;
const INSS_TOP = 8475.55;
const INSS: [number, number][] = [[1621, 0.075], [2902.84, 0.09], [4354.27, 0.12], [INSS_TOP, 0.14]];
const IR: [number, number, number][] = [[2428.8, 0, 0], [2826.65, 0.075, 182.16], [3751.05, 0.15, 394.16], [4664.68, 0.225, 675.49], [Infinity, 0.275, 908.73]];
const IR_SIMPLE = 607.2;

const cents = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
/** Imposto de Renda do mês, já com a isenção até R$ 5.000 e a redução até R$ 7.350. */
const incomeTax = (gross: number, inss: number) => {
  const base = gross - Math.max(inss, IR_SIMPLE), [, rate, less] = IR.find(([limit]) => base <= limit)!;
  const full = Math.max(0, base * rate - less), cut = gross <= 5000 ? full : gross <= 7350 ? 978.62 - 0.133145 * gross : 0;
  return Math.max(0, full - cut);
};
const cltInss = (salary: number) => INSS.reduce((t, [limit, rate], i) => t + Math.max(0, Math.min(salary, limit) - (i ? INSS[i - 1][0] : 0)) * rate, 0);
const cltNet = (salary: number) => { const inss = cltInss(salary); return salary - inss - incomeTax(salary, inss); };

/** O que sai do pró-labore: INSS do sócio (11%, até o teto) e Imposto de Renda. */
export const laboreTax = (labore: number) => {
  const inss = cents(Math.min(labore, INSS_TOP) * 0.11);
  return { inss, ir: cents(incomeTax(labore, inss)) };
};

/** Quanto a CLT vale por mês, com 13º, um terço de férias e FGTS divididos em 12. */
export const cltMonth = (salary: number, benefits: number) => {
  const net = cltNet(salary), leave = (net + cltNet((salary * 4) / 3) - net) / 12, fgts = (salary * 0.08 * (13 + 1 / 3)) / 12;
  return { net, leave, fgts, benefits, total: net + leave + fgts + benefits };
};

export type Offer = { salary: number; benefits: number; note: number; /** Contador e ferramentas, por mês. */ costs: number; /** Fora do fator R. */ fixedRate: number | null };
/** Onze notas no ano, para também ter um mês de férias. O pró-labore é o menor que mantém os 6%. */
const pjMonth = ({ note, costs, fixedRate }: Pick<Offer, "note" | "costs" | "fixedRate">) => {
  const labore = fixedRate === null ? Math.max(MIN_WAGE, Math.ceil((0.28 * note) / 100 - 1e-9) * 100) : MIN_WAGE;
  const { inss, ir } = laboreTax(labore), tax = note * (fixedRate ?? simplesRate("III", 12 * note));
  return (11 * (note - tax - inss - ir - costs) - (inss + costs)) / 12;
};
export const comparePj = (o: Offer) => {
  const clt = cltMonth(o.salary, o.benefits), pj = pjMonth(o);
  let even = 10;
  // Passos de R$ 10: a tela mostra um valor redondo.
  while (even < 200000 && pjMonth({ ...o, note: even }) < clt.total) even += 10;
  return { clt, pj, diff: pj - clt.total, even };
};
