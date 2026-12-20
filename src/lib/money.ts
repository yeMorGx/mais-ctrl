// Moeda e formato de número do app inteiro (foco em inglês/dólar desde 20/12/2026).
export const LOCALE = "en-US";
export const CURRENCY = "USD";

const fmt = new Intl.NumberFormat(LOCALE, { style: "currency", currency: CURRENCY });
const fmt0 = new Intl.NumberFormat(LOCALE, { style: "currency", currency: CURRENCY, maximumFractionDigits: 0 });

/** $1,234.56 */
export const money = (v: number) => fmt.format(Number(v) || 0);
/** $1,235 (sem centavos) */
export const money0 = (v: number) => fmt0.format(Number(v) || 0);
/** 1,234.56 (sem símbolo) */
export const num = (v: number, digits = 2) =>
  (Number(v) || 0).toLocaleString(LOCALE, { minimumFractionDigits: digits, maximumFractionDigits: digits });
