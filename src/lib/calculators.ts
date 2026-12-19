// Contas das calculadoras do +Invest. Taxa constante, aporte no fim de cada mês, sem IR nem inflação.

/** Taxa ao mês a partir da taxa informada (% ao ano ou % ao mês). */
export const monthlyRate = (ratePct: number, per: "year" | "month") =>
  per === "month" ? ratePct / 100 : Math.pow(1 + ratePct / 100, 1 / 12) - 1;

/** Valor depois de n meses: o inicial rende e cada aporte entra no fim do mês. */
export const futureValue = (initial: number, monthly: number, i: number, n: number) => {
  if (n <= 0) return initial;
  if (i === 0) return initial + monthly * n;
  const g = Math.pow(1 + i, n);
  return initial * g + monthly * ((g - 1) / i);
};

export type Point = { month: number; invested: number; total: number };

/** Evolução mês a mês (para o gráfico). */
export const growth = (initial: number, monthly: number, i: number, n: number): Point[] => {
  const out: Point[] = [{ month: 0, invested: initial, total: initial }];
  let total = initial;
  for (let m = 1; m <= n; m++) {
    total = total * (1 + i) + monthly;
    out.push({ month: m, invested: initial + monthly * m, total });
  }
  return out;
};

/** Meses até chegar à meta (null se não chega em 100 anos). */
export const monthsToGoal = (initial: number, monthly: number, i: number, goal: number): number | null => {
  if (initial >= goal) return 0;
  let total = initial;
  for (let m = 1; m <= 1200; m++) {
    total = total * (1 + i) + monthly;
    if (total >= goal) return m;
  }
  return null;
};

/** Aporte mensal para chegar à meta em n meses (0 se o valor inicial já basta). */
export const monthlyForGoal = (initial: number, i: number, goal: number, n: number) => {
  if (n <= 0) return null;
  const g = i === 0 ? 1 : Math.pow(1 + i, n);
  const missing = goal - initial * g;
  if (missing <= 0) return 0;
  return i === 0 ? missing / n : (missing * i) / (g - 1);
};

/** Cotas de FII para o rendimento mensal comprar uma cota nova. */
export const magicNumber = (price: number, incomePerShare: number) =>
  price > 0 && incomePerShare > 0 ? Math.ceil(price / incomePerShare) : null;

export const brl = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

/** "3 anos e 4 meses". */
export const duration = (months: number) => {
  const y = Math.floor(months / 12), m = months % 12;
  const ys = y ? `${y} ${y === 1 ? "ano" : "anos"}` : "";
  const ms = m ? `${m} ${m === 1 ? "mês" : "meses"}` : "";
  return [ys, ms].filter(Boolean).join(" e ") || "0 meses";
};

/** Lê número digitado em pt-BR ou com ponto ("1.234,56", "1234.56", "12,5"). */
export const parseNum = (s: string) => {
  const t = s.trim();
  if (!t) return 0;
  const norm = t.includes(",") ? t.replace(/\./g, "").replace(",", ".") : t;
  const n = Number(norm);
  return Number.isFinite(n) ? n : 0;
};

/** Financiamento. Price: parcela fixa. SAC: amortização fixa, parcela começa maior e cai. Sem seguros nem tarifas. */
export const financingPlan = (principal: number, i: number, n: number, system: "price" | "sac") => {
  if (principal <= 0 || n <= 0) return null;
  if (system === "price") {
    const pmt = i === 0 ? principal / n : (principal * i) / (1 - Math.pow(1 + i, -n));
    return { first: pmt, last: pmt, total: pmt * n, interest: pmt * n - principal };
  }
  const amort = principal / n;
  const interest = i * amort * ((n * (n + 1)) / 2);
  return { first: amort + principal * i, last: amort + amort * i, total: principal + interest, interest };
};

/** Divide a renda em essenciais, desejos e investir. */
export const split503020 = (income: number) => ({ needs: income * 0.5, wants: income * 0.3, savings: income * 0.2 });
