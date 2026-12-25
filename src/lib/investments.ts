// Tipos e contas da carteira de investimentos (painel e Couple usam o mesmo formato).

export type RateMode = "cdi" | "selic" | "pre" | "ipca";

export type Investment = {
  id: string;
  name: string;
  type: string;
  institution: string | null;
  ticker: string | null;
  quantity: number | null;
  avg_price: number | null;
  invested_amount: number;
  current_amount: number;
  rate_mode: RateMode | null;
  rate_value: number | null;
  start_date: string | null;
  maturity_date: string | null;
  notes?: string | null;
};

/** Como o valor atual é obtido. */
export type Pricing = "market" | "crypto" | "fixed" | "manual";

export const INVESTMENT_TYPES: { id: string; label: string; pricing: Pricing; color: string }[] = [
  { id: "acao", label: "Ações", pricing: "market", color: "#1FD18A" },
  { id: "fii", label: "FIIs", pricing: "market", color: "#E8C77A" },
  { id: "etf", label: "ETFs", pricing: "market", color: "#6CB4EE" },
  { id: "bdr", label: "BDRs", pricing: "market", color: "#B8E6D0" },
  { id: "cripto", label: "Cripto", pricing: "crypto", color: "#FF8A3D" },
  { id: "cdb", label: "CDB", pricing: "fixed", color: "#8FD3B6" },
  { id: "lci_lca", label: "LCI / LCA", pricing: "fixed", color: "#C9A27E" },
  { id: "tesouro", label: "Tesouro Direto", pricing: "fixed", color: "#A3B8AE" },
  { id: "poupanca", label: "Poupança", pricing: "manual", color: "#5E6B65" },
  { id: "caixinha", label: "Caixinha / conta", pricing: "fixed", color: "#7FA894" },
  { id: "reserva", label: "Reserva", pricing: "manual", color: "#D9E4DE" },
  { id: "fundos", label: "Fundos", pricing: "manual", color: "#9AA5A0" },
  { id: "previdencia", label: "Previdência", pricing: "manual", color: "#C4CEC9" },
  { id: "outro", label: "Outro", pricing: "manual", color: "#6F7A75" },
];
const TYPE_MAP = new Map(INVESTMENT_TYPES.map((t) => [t.id, t]));
export const typeInfo = (id: string) => TYPE_MAP.get(id) ?? TYPE_MAP.get("outro")!;

export const RATE_MODES: { id: RateMode; label: string; hint: string }[] = [
  { id: "cdi", label: "% do CDI", hint: "ex.: 110" },
  { id: "selic", label: "% da Selic", hint: "ex.: 100" },
  { id: "pre", label: "Prefixado (% a.a.)", hint: "ex.: 12,5" },
  { id: "ipca", label: "IPCA + (% a.a.)", hint: "ex.: 6,2" },
];

export type Quote = { price: number | null; changePct: number | null; name: string | null; logo: string | null; updatedAt: string; live?: boolean };
export type MarketData = {
  quotes: Record<string, Quote>;
  factors: Record<string, number | null>;
  indices: { cdi: number | null; selic: number | null; ipca12m: number | null };
  brapiToken?: boolean;
  marketOpen?: boolean;
};

/** Preço ao vivo de um par da Binance. */
export type LiveTick = { price: number; changePct: number; at: number };

export const quoteKey = (inv: Investment) => {
  const p = typeInfo(inv.type).pricing;
  if (!inv.ticker) return null;
  if (p === "market") return `stock:${inv.ticker.trim().toUpperCase()}`;
  if (p === "crypto") return `crypto:${inv.ticker.trim().toLowerCase()}`;
  return null;
};

/** Pedido para a função market-quotes a partir da carteira. */
export const marketRequest = (items: Investment[]) => {
  const stocks = new Set<string>();
  const cryptos = new Set<string>();
  const fixed: { id: string; mode: RateMode; rate: number; start: string }[] = [];
  for (const i of items) {
    const p = typeInfo(i.type).pricing;
    if (p === "market" && i.ticker) stocks.add(i.ticker.trim().toUpperCase());
    if (p === "crypto" && i.ticker) cryptos.add(i.ticker.trim().toLowerCase());
    if (p === "fixed" && i.rate_mode && i.rate_value != null && i.start_date) {
      fixed.push({ id: i.id, mode: i.rate_mode, rate: Number(i.rate_value), start: i.start_date });
    }
  }
  return { stocks: [...stocks].sort(), cryptos: [...cryptos].sort(), fixed };
};

export type Valued = Investment & {
  /** Valor de hoje. */
  value: number;
  /** De onde veio o valor de hoje. */
  source: "quote" | "estimate" | "manual";
  quote: Quote | null;
};

/** Valor investido: o digitado, ou quantidade × preço médio. */
export const investedOf = (i: Investment) => {
  const typed = Number(i.invested_amount) || 0;
  if (typed > 0) return typed;
  if (i.quantity != null && i.avg_price != null) return Number(i.quantity) * Number(i.avg_price);
  return 0;
};

export const valueOf = (i: Investment, data: MarketData | undefined, live?: Record<string, LiveTick>): Valued => {
  const p = typeInfo(i.type).pricing;
  const key = quoteKey(i);
  let quote = key && data ? data.quotes[key] ?? null : null;
  // Cripto: o preço ao vivo da Binance vence a cotação guardada.
  const pair = p === "crypto" && i.ticker ? binancePair(i.ticker.trim().toLowerCase()) : null;
  const tick = pair && live ? live[pair] : undefined;
  if (tick) quote = { price: tick.price, changePct: tick.changePct, name: quote?.name ?? null, logo: quote?.logo ?? null, updatedAt: new Date(tick.at).toISOString(), live: true };
  if ((p === "market" || p === "crypto") && quote?.price != null && i.quantity != null) {
    return { ...i, value: Number(i.quantity) * quote.price, source: "quote", quote };
  }
  if (p === "fixed" && data && data.factors[i.id] != null) {
    return { ...i, value: investedOf(i) * Number(data.factors[i.id]), source: "estimate", quote: null };
  }
  const manual = Number(i.current_amount) || investedOf(i);
  return { ...i, value: manual, source: "manual", quote };
};

export const summarize = (items: Valued[]) => {
  const invested = items.reduce((s, i) => s + investedOf(i), 0);
  const current = items.reduce((s, i) => s + i.value, 0);
  const byType = new Map<string, number>();
  for (const i of items) byType.set(i.type, (byType.get(i.type) || 0) + i.value);
  return {
    invested, current, result: current - invested,
    resultPct: invested > 0 ? ((current - invested) / invested) * 100 : 0,
    byType: [...byType.entries()].map(([type, value]) => ({ type, value })).sort((a, b) => b.value - a.value),
  };
};

/** Tipos antigos do Couple (antes desta tela) → tipos novos. */
export const LEGACY_TYPE: Record<string, string> = { reserva: "reserva", tesouro: "tesouro", cdb: "cdb", etf: "etf", fundos: "fundos", caixinha: "caixinha", cripto: "cripto", outro: "outro" };

export const brl = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
export const pct = (n: number) => `${n >= 0 ? "+" : ""}${n.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`;

/** Criptos mais comuns: id da CoinGecko (usado como "ticker") e par em real na Binance (preço ao vivo). */
export const CRYPTO_IDS: { name: string; id: string; symbol: string; binance: string }[] = [
  { name: "Bitcoin", id: "bitcoin", symbol: "BTC", binance: "BTCBRL" },
  { name: "Ethereum", id: "ethereum", symbol: "ETH", binance: "ETHBRL" },
  { name: "Solana", id: "solana", symbol: "SOL", binance: "SOLBRL" },
  { name: "USDT (Tether)", id: "tether", symbol: "USDT", binance: "USDTBRL" },
  { name: "USDC", id: "usd-coin", symbol: "USDC", binance: "USDCBRL" },
  { name: "BNB", id: "binancecoin", symbol: "BNB", binance: "BNBBRL" },
  { name: "XRP", id: "ripple", symbol: "XRP", binance: "XRPBRL" },
  { name: "Cardano", id: "cardano", symbol: "ADA", binance: "ADABRL" },
  { name: "Dogecoin", id: "dogecoin", symbol: "DOGE", binance: "DOGEBRL" },
  { name: "Litecoin", id: "litecoin", symbol: "LTC", binance: "LTCBRL" },
  { name: "Polygon (POL)", id: "polygon-ecosystem-token", symbol: "POL", binance: "POLBRL" },
  { name: "Chainlink", id: "chainlink", symbol: "LINK", binance: "LINKBRL" },
  { name: "Avalanche", id: "avalanche-2", symbol: "AVAX", binance: "AVAXBRL" },
  { name: "Polkadot", id: "polkadot", symbol: "DOT", binance: "DOTBRL" },
];
export const binancePair = (coingeckoId: string) => CRYPTO_IDS.find((c) => c.id === coingeckoId)?.binance ?? null;

/** Ações que sempre aparecem na faixa de cotações (sem chave da brapi, só as 4 primeiras atualizam). */
export const WATCH_STOCKS = ["PETR4", "VALE3", "ITUB4", "MGLU3", "BBDC4", "BBAS3", "WEGE3", "ABEV3"];
export const FREE_STOCKS = new Set(["PETR4", "VALE3", "ITUB4", "MGLU3"]);
/** Criptos que sempre aparecem na faixa. */
export const WATCH_CRYPTO = ["BTCBRL", "ETHBRL", "SOLBRL", "USDTBRL"];
