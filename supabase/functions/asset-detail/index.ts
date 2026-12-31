// +Invest: detalhe de um ativo (cotação, indicadores, proventos, sobre), histórico de preços e busca de ativos.
// Só +Premium. Dados da brapi.dev (segredo BRAPI_TOKEN), guardados em public.market_quotes.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

const SYMBOL = /^\^?[A-Z0-9.]{3,12}$/;
// Período do gráfico → intervalo das velas e validade do cache.
const RANGES: Record<string, { interval: string; ttl: number }> = {
  "1mo": { interval: "1d", ttl: 60 * 60_000 },
  "6mo": { interval: "1d", ttl: 6 * 60 * 60_000 },
  ytd: { interval: "1d", ttl: 6 * 60 * 60_000 },
  "1y": { interval: "1d", ttl: 6 * 60 * 60_000 },
  "5y": { interval: "1wk", ttl: 12 * 60 * 60_000 },
  max: { interval: "1mo", ttl: 24 * 60 * 60_000 },
};

const marketOpen = () => {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: "America/Sao_Paulo", weekday: "short", hour: "numeric", hour12: false }).formatToParts(new Date());
  const wd = parts.find((p) => p.type === "weekday")?.value;
  const h = Number(parts.find((p) => p.type === "hour")?.value);
  return wd !== "Sat" && wd !== "Sun" && h >= 10 && h < 18;
};

const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null);
const str = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null);

/** Formato próprio do +Ctrl a partir da resposta da brapi. */
export const normalizeDetail = (r: any) => {
  const ks = r.defaultKeyStatistics ?? {};
  const fd = r.financialData ?? {};
  const sp = r.summaryProfile ?? {};
  const cash = (r.dividendsData?.cashDividends ?? []) as any[];
  return {
    symbol: r.symbol,
    name: str(r.longName) ?? str(r.shortName) ?? r.symbol,
    shortName: str(r.shortName),
    logo: str(r.logourl) ?? str(sp.logoUrl),
    currency: str(r.currency) ?? "BRL",
    price: num(r.regularMarketPrice),
    change: num(r.regularMarketChange),
    changePct: num(r.regularMarketChangePercent),
    previousClose: num(r.regularMarketPreviousClose),
    open: num(r.regularMarketOpen),
    dayHigh: num(r.regularMarketDayHigh),
    dayLow: num(r.regularMarketDayLow),
    high52: num(r.fiftyTwoWeekHigh),
    low52: num(r.fiftyTwoWeekLow),
    volume: num(r.regularMarketVolume),
    marketCap: num(r.marketCap) ?? num(ks.marketCap),
    time: str(r.regularMarketTime),
    stats: {
      pl: num(r.priceEarnings) ?? num(ks.trailingPE),
      pvp: num(ks.priceToBook),
      lpa: num(r.earningsPerShare) ?? num(ks.trailingEps),
      vpa: num(ks.bookValue),
      evEbitda: num(ks.enterpriseToEbitda),
      evEbit: num(ks.enterpriseToEbit),
      enterpriseValue: num(ks.enterpriseValue),
      beta: num(ks.beta),
      change52w: num(ks["52WeekChange"]),
      roe: num(fd.returnOnEquity),
      roa: num(fd.returnOnAssets),
      roic: num(fd.returnOnInvestedCapital),
      grossMargin: num(fd.grossMargins),
      ebitdaMargin: num(fd.ebitdaMargins),
      operatingMargin: num(fd.operatingMargins),
      netMargin: num(fd.profitMargins) ?? num(ks.profitMargins),
      debtToEquity: num(fd.debtToEquity),
      netDebtToEbitda: num(fd.netDebtToEbitda),
      netDebtToEquity: num(fd.netDebtToEquity),
      currentRatio: num(fd.currentRatio),
      revenueGrowth: num(fd.revenueGrowth),
      earningsGrowth: num(fd.earningsGrowth),
      totalRevenue: num(fd.totalRevenue),
      netIncome: num(ks.netIncomeToCommon),
      ebitda: num(fd.ebitda),
      freeCashflow: num(fd.freeCashflow),
      totalDebt: num(fd.totalDebt),
      totalCash: num(fd.totalCash),
      sharesOutstanding: num(ks.sharesOutstanding),
    },
    profile: {
      sector: str(sp.sectorDisp) ?? str(sp.sector),
      industry: str(sp.industryDisp) ?? str(sp.industry),
      summary: str(sp.longBusinessSummary),
      website: str(sp.website),
      employees: num(sp.fullTimeEmployees),
      cnpj: str(sp.cnpj),
      listingSegment: str(sp.listingSegment),
      administrator: str(sp.administratorName),
    },
    dividends: cash
      .map((d) => ({
        label: str(d.label) ?? "Provento",
        rate: num(d.rate),
        exDate: str(d.lastDatePrior)?.slice(0, 10) ?? null,
        paymentDate: str(d.paymentDate)?.slice(0, 10) ?? null,
        relatedTo: str(d.relatedTo),
      }))
      .filter((d) => d.rate != null)
      .sort((a, b) => (b.exDate ?? b.paymentDate ?? "").localeCompare(a.exDate ?? a.paymentDate ?? ""))
      .slice(0, 300),
  };
};

export const normalizeHistory = (r: any) =>
  ((r.historicalDataPrice ?? []) as any[])
    .filter((p) => num(p.close) != null && num(p.date) != null)
    .map((p) => ({ t: p.date * 1000, c: p.close as number }));

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) return json({ error: "Unauthorized" }, 401);
    const url = Deno.env.get("SUPABASE_URL")!;
    const asUser = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: authHeader } } });
    const { data: { user } } = await asUser.auth.getUser();
    if (!user) return json({ error: "Unauthorized" }, 401);

    const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
    const { data: plan } = await admin.from("user_subscriptions").select("plan, status, current_period_end").eq("user_id", user.id).maybeSingle();
    const notExpired = !plan?.current_period_end || new Date(plan.current_period_end) > new Date();
    const premium = !!plan && (
      (plan.plan === "lifetime" && plan.status === "active") ||
      (plan.plan === "premium" && (plan.status === "active" || (plan.status === "canceled" && notExpired)))
    );
    if (!premium) return json({ error: "O +Invest faz parte do +Premium." }, 403);

    const token = Deno.env.get("BRAPI_TOKEN");
    if (!token) return json({ error: "Cotações indisponíveis no momento." }, 503);
    const brapi = async (path: string) => {
      const res = await fetch(`https://brapi.dev/api/${path}${path.includes("?") ? "&" : "?"}token=${token}`);
      const body = await res.json().catch(() => null);
      if (!res.ok) throw new Error(body?.message || `brapi ${res.status}`);
      return body;
    };

    // Cache em market_quotes.payload: devolve o guardado se ainda vale; se a brapi falhar, devolve o antigo.
    const cached = async (key: string, ttl: number, load: () => Promise<unknown>) => {
      const { data: row } = await admin.from("market_quotes").select("payload, updated_at").eq("key", key).maybeSingle();
      if (row?.payload && Date.now() - Date.parse(row.updated_at) < ttl) return { data: row.payload, stale: false };
      try {
        const payload = await load();
        await admin.from("market_quotes").upsert({ key, payload, updated_at: new Date().toISOString() }, { onConflict: "key" });
        return { data: payload, stale: false };
      } catch (e) {
        if (row?.payload) return { data: row.payload, stale: true };
        throw e;
      }
    };

    const body = await req.json().catch(() => ({}));
    const action = String(body?.action ?? "detail");

    if (action === "search") {
      const q = String(body?.q ?? "").trim().toUpperCase().replace(/[^A-Z0-9 ]/g, "").slice(0, 30);
      if (q.length < 2) return json({ results: [] });
      const r = await cached(`search:${q}`, 24 * 60 * 60_000, async () => {
        const j = await brapi(`quote/list?search=${encodeURIComponent(q)}&limit=10`);
        return ((j?.stocks ?? []) as any[]).map((s) => ({
          symbol: s.stock, name: s.name, logo: s.logo ?? null, price: num(s.close), changePct: num(s.change),
          type: s.type ?? null, sector: s.sector ?? null,
        }));
      });
      return json({ results: r.data });
    }

    const symbol = String(body?.symbol ?? "").trim().toUpperCase();
    if (!SYMBOL.test(symbol)) return json({ error: "Código inválido." }, 400);

    if (action === "history") {
      const range = RANGES[String(body?.range)] ? String(body.range) : "1y";
      const { interval, ttl } = RANGES[range];
      const r = await cached(`history:${symbol}:${range}`, ttl, async () => {
        const j = await brapi(`quote/${encodeURIComponent(symbol)}?range=${range}&interval=${interval}`);
        const res = j?.results?.[0];
        if (!res) throw new Error("Ativo não encontrado.");
        return normalizeHistory(res);
      });
      return json({ range, points: r.data, stale: r.stale });
    }

    // detail
    const ttl = marketOpen() ? 5 * 60_000 : 30 * 60_000;
    const r = await cached(`detail:${symbol}`, ttl, async () => {
      const j = await brapi(`quote/${encodeURIComponent(symbol)}?dividends=true&modules=summaryProfile,defaultKeyStatistics,financialData`);
      const res = j?.results?.[0];
      if (!res) throw new Error("Ativo não encontrado.");
      return normalizeDetail(res);
    });
    return json({ ...(r.data as object), stale: r.stale, marketOpen: marketOpen() });
  } catch (e) {
    console.error("asset-detail error", e);
    return json({ error: e instanceof Error ? e.message : "Erro desconhecido" }, 500);
  }
});
