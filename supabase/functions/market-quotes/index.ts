// Cotações e rendimentos para a carteira de investimentos (só +Premium).
// Ações/FIIs/ETFs/BDRs: brapi.dev (segredo BRAPI_TOKEN). Cripto: CoinGecko. Renda fixa: séries do Banco Central (SGS).
// Guarda tudo em public.market_quotes para não estourar o limite das APIs.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

type Quote = { price: number | null; changePct: number | null; name: string | null; logo: string | null; updatedAt: string };
type Fixed = { id: string; mode: "cdi" | "selic" | "pre" | "ipca"; rate: number; start: string };

// Bolsa aberta (dias úteis, 10h–18h de Brasília): cotação nova a cada STOCK_TTL_SECONDS (padrão 5 min).
// Fechada: 30 min, porque o preço não muda. O plano grátis da brapi tem limite mensal de chamadas.
const marketOpen = () => {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: "America/Sao_Paulo", weekday: "short", hour: "numeric", hour12: false }).formatToParts(new Date());
  const wd = parts.find((p) => p.type === "weekday")?.value;
  const h = Number(parts.find((p) => p.type === "hour")?.value);
  return wd !== "Sat" && wd !== "Sun" && h >= 10 && h < 18;
};
const STOCK_TTL = () => (marketOpen() ? Number(Deno.env.get("STOCK_TTL_SECONDS") || 300) * 1000 : 30 * 60_000);
const CRYPTO_TTL = 2 * 60_000;
const FX_TTL = 60_000;
const SERIES_TTL = 6 * 60 * 60_000;

const ISO = /^\d{4}-\d{2}-\d{2}$/;
const BR_DAY = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit" });
const todayIso = () => BR_DAY.format(new Date());
const toBr = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`;
const fromBr = (br: string) => `${br.slice(6, 10)}-${br.slice(3, 5)}-${br.slice(0, 2)}`;
const daysBetween = (a: string, b: string) => (Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000;
const isoMinusYears = (iso: string, years: number) => `${Number(iso.slice(0, 4)) - years}${iso.slice(4)}`;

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

    // Só +Premium (ou vitalícia) consome as APIs.
    const { data: plan } = await admin.from("user_subscriptions").select("plan, status, current_period_end").eq("user_id", user.id).maybeSingle();
    const notExpired = !plan?.current_period_end || new Date(plan.current_period_end) > new Date();
    const premium = !!plan && (
      (plan.plan === "lifetime" && plan.status === "active") ||
      (plan.plan === "premium" && (plan.status === "active" || (plan.status === "canceled" && notExpired)))
    );
    if (!premium) return json({ error: "O +Invest faz parte do +Premium." }, 403);

    const body = await req.json().catch(() => ({}));
    const stocks = [...new Set((Array.isArray(body?.stocks) ? body.stocks : [])
      .map((s: unknown) => String(s).trim().toUpperCase()).filter((s: string) => /^\^?[A-Z0-9.]{3,12}$/.test(s)))].slice(0, 40) as string[];
    const wantFx = body?.fx === true;
    const cryptos = [...new Set((Array.isArray(body?.cryptos) ? body.cryptos : [])
      .map((s: unknown) => String(s).trim().toLowerCase()).filter((s: string) => /^[a-z0-9-]{2,60}$/.test(s)))].slice(0, 30) as string[];
    const fixed = (Array.isArray(body?.fixed) ? body.fixed : [])
      .filter((f: Fixed) => f && typeof f.id === "string" && ["cdi", "selic", "pre", "ipca"].includes(f.mode)
        && Number.isFinite(Number(f.rate)) && typeof f.start === "string" && ISO.test(f.start))
      .slice(0, 60) as Fixed[];

    // ---------- cache ----------
    const keys = [...stocks.map((s) => `stock:${s}`), ...cryptos.map((c) => `crypto:${c}`), ...(wantFx ? ["fx:USD", "fx:EUR"] : [])];
    const cached = new Map<string, { price: number | null; change_pct: number | null; name: string | null; logo_url: string | null; updated_at: string; payload: unknown }>();
    if (keys.length) {
      const { data } = await admin.from("market_quotes").select("key, price, change_pct, name, logo_url, updated_at, payload").in("key", keys);
      for (const r of data || []) cached.set(r.key, r);
    }
    const fresh = (key: string, ttl: number) => {
      const r = cached.get(key);
      return r && Date.now() - Date.parse(r.updated_at) < ttl ? r : null;
    };
    const toQuote = (r: { price: number | null; change_pct: number | null; name: string | null; logo_url: string | null; updated_at: string }): Quote => ({
      price: r.price != null ? Number(r.price) : null, changePct: r.change_pct != null ? Number(r.change_pct) : null,
      name: r.name, logo: r.logo_url, updatedAt: r.updated_at,
    });
    const upserts: Record<string, unknown>[] = [];
    const quotes: Record<string, Quote> = {};

    // ---------- ações (brapi, um ativo por chamada no plano grátis) ----------
    const token = Deno.env.get("BRAPI_TOKEN");
    await Promise.all(stocks.map(async (s) => {
      const hit = fresh(`stock:${s}`, STOCK_TTL());
      if (hit) { quotes[`stock:${s}`] = toQuote(hit); return; }
      try {
        const res = await fetch(`https://brapi.dev/api/quote/${encodeURIComponent(s)}${token ? `?token=${token}` : ""}`);
        const r = res.ok ? (await res.json())?.results?.[0] : null;
        if (r && Number.isFinite(Number(r.regularMarketPrice))) {
          const row = {
            key: `stock:${s}`, price: Number(r.regularMarketPrice), change_pct: Number(r.regularMarketChangePercent ?? 0),
            name: r.longName || r.shortName || s, logo_url: r.logourl || null, payload: null, updated_at: new Date().toISOString(),
          };
          upserts.push(row);
          quotes[`stock:${s}`] = toQuote(row);
          return;
        }
      } catch (_) { /* cai no cache antigo */ }
      const old = cached.get(`stock:${s}`);
      if (old) quotes[`stock:${s}`] = toQuote(old);
    }));

    // ---------- cripto (CoinGecko) ----------
    const needCrypto = cryptos.filter((c) => {
      const hit = fresh(`crypto:${c}`, CRYPTO_TTL);
      if (hit) quotes[`crypto:${c}`] = toQuote(hit);
      return !hit;
    });
    if (needCrypto.length) {
      try {
        const res = await fetch(`https://api.coingecko.com/api/v3/coins/markets?vs_currency=brl&ids=${needCrypto.join(",")}`);
        const list = res.ok ? await res.json() : [];
        for (const c of Array.isArray(list) ? list : []) {
          const row = {
            key: `crypto:${c.id}`, price: Number(c.current_price), change_pct: Number(c.price_change_percentage_24h ?? 0),
            name: c.name, logo_url: c.image || null, payload: null, updated_at: new Date().toISOString(),
          };
          upserts.push(row);
          quotes[`crypto:${c.id}`] = toQuote(row);
        }
      } catch (_) { /* cai no cache antigo */ }
      for (const c of needCrypto) if (!quotes[`crypto:${c}`] && cached.get(`crypto:${c}`)) quotes[`crypto:${c}`] = toQuote(cached.get(`crypto:${c}`)!);
    }

    // ---------- dólar e euro (AwesomeAPI) ----------
    if (wantFx) {
      const hits = ["USD", "EUR"].map((c) => fresh(`fx:${c}`, FX_TTL));
      if (hits.every(Boolean)) {
        hits.forEach((h, i) => { quotes[`fx:${["USD", "EUR"][i]}`] = toQuote(h!); });
      } else {
        try {
          const res = await fetch("https://economia.awesomeapi.com.br/json/last/USD-BRL,EUR-BRL");
          const j = res.ok ? await res.json() : {};
          for (const c of ["USD", "EUR"]) {
            const r = j?.[`${c}BRL`];
            if (r && Number.isFinite(Number(r.bid))) {
              const row = { key: `fx:${c}`, price: Number(r.bid), change_pct: Number(r.pctChange ?? 0), name: c === "USD" ? "Dólar" : "Euro", logo_url: null, payload: null, updated_at: new Date().toISOString() };
              upserts.push(row);
              quotes[`fx:${c}`] = toQuote(row);
            } else if (cached.get(`fx:${c}`)) quotes[`fx:${c}`] = toQuote(cached.get(`fx:${c}`)!);
          }
        } catch (_) {
          for (const c of ["USD", "EUR"]) if (cached.get(`fx:${c}`)) quotes[`fx:${c}`] = toQuote(cached.get(`fx:${c}`)!);
        }
      }
    }

    // ---------- séries do Banco Central ----------
    // 12 = CDI diário (% a.d.), 11 = Selic diária (% a.d.), 433 = IPCA mensal (%).
    // 4389 = CDI anualizado, 432 = meta Selic, 13522 = IPCA 12 meses.
    const seriesCache = new Map<string, { from: string; data: [string, number][] }>();
    const loadSeries = async (code: number, from: string): Promise<[string, number][]> => {
      const key = `series:${code}`;
      if (!seriesCache.has(key)) {
        const { data: row } = await admin.from("market_quotes").select("payload, updated_at").eq("key", key).maybeSingle();
        const p = row?.payload as { from: string; data: [string, number][] } | undefined;
        if (p && p.from <= from && Date.now() - Date.parse(row!.updated_at) < SERIES_TTL) seriesCache.set(key, p);
      }
      const hit = seriesCache.get(key);
      if (hit && hit.from <= from) return hit.data;
      // A API do BC aceita no máximo 10 anos por chamada nas séries diárias.
      const start = from < isoMinusYears(todayIso(), 10) ? isoMinusYears(todayIso(), 10) : from;
      const res = await fetch(`https://api.bcb.gov.br/dados/serie/bcdata.sgs.${code}/dados?formato=json&dataInicial=${toBr(start)}&dataFinal=${toBr(todayIso())}`);
      if (!res.ok) return hit?.data ?? [];
      const list = await res.json() as { data: string; valor: string }[];
      const data = list.map((x) => [fromBr(x.data), Number(x.valor)] as [string, number]).filter((x) => Number.isFinite(x[1]));
      const payload = { from: start, data };
      seriesCache.set(key, payload);
      upserts.push({ key, price: null, change_pct: null, name: null, logo_url: null, payload, updated_at: new Date().toISOString() });
      return data;
    };
    const lastValue = async (code: number) => {
      const key = `index:${code}`;
      const { data: row } = await admin.from("market_quotes").select("price, updated_at").eq("key", key).maybeSingle();
      if (row?.price != null && Date.now() - Date.parse(row.updated_at) < SERIES_TTL) return Number(row.price);
      try {
        const res = await fetch(`https://api.bcb.gov.br/dados/serie/bcdata.sgs.${code}/dados/ultimos/1?formato=json`);
        const v = res.ok ? Number((await res.json())?.[0]?.valor) : NaN;
        if (Number.isFinite(v)) {
          upserts.push({ key, price: v, change_pct: null, name: null, logo_url: null, payload: null, updated_at: new Date().toISOString() });
          return v;
        }
      } catch (_) { /* usa o antigo */ }
      return row?.price != null ? Number(row.price) : null;
    };

    // Fator de rendimento bruto desde a data de início (1.10 = +10%). Estimativa: sem IR, IOF nem taxas.
    const factors: Record<string, number | null> = {};
    const minStart = (mode: Fixed["mode"]) => fixed.filter((f) => f.mode === mode).map((f) => f.start).sort()[0];
    const cdi = minStart("cdi") ? await loadSeries(12, minStart("cdi")!) : [];
    const selic = minStart("selic") ? await loadSeries(11, minStart("selic")!) : [];
    const ipca = minStart("ipca") ? await loadSeries(433, minStart("ipca")!.slice(0, 8) + "01") : [];
    const today = todayIso();
    for (const f of fixed) {
      const rate = Number(f.rate);
      if (f.start > today) { factors[f.id] = 1; continue; }
      if (f.mode === "cdi" || f.mode === "selic") {
        const s = f.mode === "cdi" ? cdi : selic;
        if (!s.length) { factors[f.id] = null; continue; }
        let k = 1;
        for (const [d, v] of s) if (d >= f.start && d < today) k *= 1 + (v / 100) * (rate / 100);
        factors[f.id] = k;
      } else if (f.mode === "pre") {
        factors[f.id] = Math.pow(1 + rate / 100, daysBetween(f.start, today) / 365);
      } else {
        // IPCA dos meses cheios desde o início + taxa fixa ao ano.
        if (!ipca.length) { factors[f.id] = null; continue; }
        let k = 1;
        for (const [d, v] of ipca) if (d >= f.start.slice(0, 8) + "01" && d.slice(0, 7) > f.start.slice(0, 7)) k *= 1 + v / 100;
        factors[f.id] = k * Math.pow(1 + rate / 100, daysBetween(f.start, today) / 365);
      }
    }

    const indices = {
      cdi: await lastValue(4389),
      selic: await lastValue(432),
      ipca12m: await lastValue(13522),
    };

    if (upserts.length) await admin.from("market_quotes").upsert(upserts, { onConflict: "key" });

    return json({ quotes, factors, indices, brapiToken: !!token, marketOpen: marketOpen() });
  } catch (e) {
    console.error("market-quotes error", e);
    return json({ error: e instanceof Error ? e.message : "Erro desconhecido" }, 500);
  }
});
