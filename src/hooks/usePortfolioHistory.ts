import { useQueries, useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { binancePair, typeInfo, type Valued } from "@/lib/investments";

type Pt = { t: number; c: number };
const dayKey = (t: number) => new Date(t).toISOString().slice(0, 10);

/**
 * Evolução da carteira nos últimos 30 dias, com as quantidades de hoje.
 * Ações/FIIs/ETFs/BDRs: histórico da brapi (função asset-detail). Cripto: velas diárias da Binance.
 * Renda fixa e valores digitados entram pelo valor de hoje (linha reta), porque não têm histórico diário.
 */
export const usePortfolioHistory = (items: Valued[], enabled: boolean) => {
  const stocks = [...new Set(items.filter((i) => typeInfo(i.type).pricing === "market" && i.ticker).map((i) => i.ticker!.trim().toUpperCase()))];
  const pairs = [...new Set(items.filter((i) => typeInfo(i.type).pricing === "crypto" && i.ticker)
    .map((i) => binancePair(i.ticker!.trim().toLowerCase())).filter((p): p is string => !!p))];

  const stockQ = useQueries({
    queries: stocks.map((s) => ({
      queryKey: ["asset-history", s, "1mo"],
      enabled,
      staleTime: 30 * 60_000,
      queryFn: async () => {
        const { data, error } = await supabase.functions.invoke("asset-detail", { body: { action: "history", symbol: s, range: "1mo" } });
        if (error || data?.error) throw error ?? new Error(data.error);
        return data as { points: Pt[] };
      },
    })),
  });
  const cryptoQ = useQuery({
    queryKey: ["binance-30d", pairs],
    enabled: enabled && pairs.length > 0,
    staleTime: 30 * 60_000,
    queryFn: async () => {
      const out: Record<string, Pt[]> = {};
      await Promise.all(pairs.map(async (p) => {
        const r = await fetch(`https://api.binance.com/api/v3/klines?symbol=${p}&interval=1d&limit=31`);
        const rows = r.ok ? (await r.json()) as [number, string, string, string, string][] : [];
        out[p] = rows.map((k) => ({ t: k[0], c: Number(k[4]) }));
      }));
      return out;
    },
  });

  const loading = stockQ.some((q) => q.isLoading) || cryptoQ.isLoading;
  if (!enabled || loading || (!stocks.length && !pairs.length)) return { points: [] as { t: number; v: number }[], loading };

  // Dias com pregão (ações) ou, sem ações, os dias da cripto.
  const series: Record<string, Map<string, number>> = {};
  stocks.forEach((s, i) => { series[`s:${s}`] = new Map((stockQ[i].data?.points ?? []).map((p) => [dayKey(p.t), p.c])); });
  pairs.forEach((p) => { series[`c:${p}`] = new Map((cryptoQ.data?.[p] ?? []).map((x) => [dayKey(x.t), x.c])); });
  const days = [...new Set(Object.values(series).flatMap((m) => [...m.keys()]))].sort().slice(-30);
  if (days.length < 2) return { points: [], loading: false };

  const flat = items.filter((i) => {
    const p = typeInfo(i.type).pricing;
    if (p === "market") return !i.ticker || !series[`s:${i.ticker.trim().toUpperCase()}`]?.size;
    if (p === "crypto") { const pair = i.ticker ? binancePair(i.ticker.trim().toLowerCase()) : null; return !pair || !series[`c:${pair}`]?.size; }
    return true;
  }).reduce((s, i) => s + i.value, 0);

  // Começa cada ativo pelo primeiro preço conhecido, para não "sumir" nos primeiros dias.
  const last: Record<string, number> = {};
  for (const [k, m] of Object.entries(series)) {
    const first = [...m.entries()].sort((a, b) => a[0].localeCompare(b[0]))[0];
    if (first) last[k] = first[1];
  }
  const points = days.map((d) => {
    let v = flat;
    for (const i of items) {
      const p = typeInfo(i.type).pricing;
      const key = p === "market" && i.ticker ? `s:${i.ticker.trim().toUpperCase()}`
        : p === "crypto" && i.ticker ? `c:${binancePair(i.ticker.trim().toLowerCase())}` : null;
      const m = key ? series[key] : undefined;
      if (!key || !m?.size || i.quantity == null) continue;
      const price = m.get(d) ?? last[key]; // dia sem pregão: repete o último preço
      if (price != null) { last[key] = price; v += price * Number(i.quantity); }
    }
    return { t: Date.parse(`${d}T12:00:00Z`), v };
  });
  // O último ponto é o valor de agora (cotação mais recente).
  points[points.length - 1] = { ...points[points.length - 1], v: items.reduce((s, i) => s + i.value, 0) };
  return { points, loading: false };
};
