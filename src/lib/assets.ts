// +Invest: página de ativo (formato que a função asset-detail devolve) e contas em cima dele.

export type AssetDividend = { label: string; rate: number; exDate: string | null; paymentDate: string | null; relatedTo: string | null };

export type AssetStats = {
  pl: number | null; pvp: number | null; lpa: number | null; vpa: number | null;
  evEbitda: number | null; evEbit: number | null; enterpriseValue: number | null; beta: number | null; change52w: number | null;
  roe: number | null; roa: number | null; roic: number | null;
  grossMargin: number | null; ebitdaMargin: number | null; operatingMargin: number | null; netMargin: number | null;
  debtToEquity: number | null; netDebtToEbitda: number | null; netDebtToEquity: number | null; currentRatio: number | null;
  revenueGrowth: number | null; earningsGrowth: number | null;
  totalRevenue: number | null; netIncome: number | null; ebitda: number | null; freeCashflow: number | null;
  totalDebt: number | null; totalCash: number | null; sharesOutstanding: number | null;
};

export type AssetDetail = {
  symbol: string; name: string; shortName: string | null; logo: string | null; currency: string;
  price: number | null; change: number | null; changePct: number | null; previousClose: number | null; open: number | null;
  dayHigh: number | null; dayLow: number | null; high52: number | null; low52: number | null;
  volume: number | null; marketCap: number | null; time: string | null;
  stats: AssetStats;
  profile: {
    sector: string | null; industry: string | null; summary: string | null; website: string | null;
    employees: number | null; cnpj: string | null; listingSegment: string | null; administrator: string | null;
  };
  dividends: AssetDividend[];
  stale?: boolean;
  marketOpen?: boolean;
};

export type HistoryPoint = { t: number; c: number };
export type Range = "1mo" | "6mo" | "ytd" | "1y" | "5y" | "max";
export const RANGES: { id: Range; label: string }[] = [
  { id: "1mo", label: "1M" }, { id: "6mo", label: "6M" }, { id: "ytd", label: "This year" },
  { id: "1y", label: "1A" }, { id: "5y", label: "5A" }, { id: "max", label: "Máx." },
];

export type SearchResult = { symbol: string; name: string; logo: string | null; price: number | null; changePct: number | null; type: string | null; sector: string | null };

const day = (iso: string | null) => (iso ? iso.slice(0, 10) : null);
const isoMinusDays = (d: number) => new Date(Date.now() - d * 86_400_000).toISOString().slice(0, 10);

/** Proventos com data com (ou pagamento) nos últimos 12 meses. */
export const last12m = (divs: AssetDividend[]) => {
  const from = isoMinusDays(365);
  return divs.filter((d) => (day(d.exDate) ?? day(d.paymentDate) ?? "") >= from);
};

/** DY dos últimos 12 meses: soma dos proventos / preço de hoje. */
export const dy12m = (a: Pick<AssetDetail, "price" | "dividends">) => {
  if (!a.price) return null;
  const sum = last12m(a.dividends).reduce((s, d) => s + d.rate, 0);
  return sum > 0 ? (sum / a.price) * 100 : 0;
};

/** Soma de proventos por ano (para o gráfico), últimos `years` anos. */
export const dividendsByYear = (divs: AssetDividend[], years = 10) => {
  const map = new Map<number, number>();
  for (const d of divs) {
    const y = Number((day(d.exDate) ?? day(d.paymentDate) ?? "").slice(0, 4));
    if (y) map.set(y, (map.get(y) || 0) + d.rate);
  }
  const now = new Date().getFullYear();
  return [...map.entries()].filter(([y]) => y > now - years).sort((a, b) => a[0] - b[0]).map(([year, total]) => ({ year: String(year), total }));
};

/** Variação no período do gráfico. */
export const rangeChange = (pts: HistoryPoint[]) => {
  if (pts.length < 2) return null;
  const first = pts[0].c, last = pts[pts.length - 1].c;
  return first ? ((last - first) / first) * 100 : null;
};

/** É FII? (código termina em 11 e a brapi diz que é fundo imobiliário). */
export const isFii = (a: Pick<AssetDetail, "symbol" | "profile">) =>
  /11$/.test(a.symbol) && /imobili/i.test(`${a.profile.sector ?? ""} ${a.profile.industry ?? ""}`);

/** Distância até o preço-alvo, em % do preço de hoje (positivo = alvo acima). */
export const targetDistance = (price: number | null, target: number | null) =>
  price && target ? ((target - price) / price) * 100 : null;

/* ---------- formatos ---------- */

export const brl = (n: number) => n.toLocaleString("en-US", { style: "currency", currency: "BRL" });
export const fmtNum = (n: number | null, digits = 2) => (n == null ? "—" : n.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits }));
/** Fração → % (0,068 → 6,80%). */
export const fmtFracPct = (n: number | null) => (n == null ? "—" : `${(n * 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`);
export const fmtPct = (n: number | null, sign = false) =>
  n == null ? "—" : `${sign && n > 0 ? "+" : ""}${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`;
/** R$ 2,3 tri / R$ 328,1 bi / R$ 12,7 mi. */
export const fmtBig = (n: number | null) => {
  if (n == null) return "—";
  const a = Math.abs(n);
  const f = (v: number, s: string) => `R$ ${(n < 0 ? "-" : "")}${v.toLocaleString("en-US", { maximumFractionDigits: 1 })} ${s}`;
  if (a >= 1e12) return f(a / 1e12, "tri");
  if (a >= 1e9) return f(a / 1e9, "bi");
  if (a >= 1e6) return f(a / 1e6, "mi");
  return brl(n);
};
export const fmtDate = (iso: string | null) => (iso ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` : "—");
