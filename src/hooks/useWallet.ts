import { askCouple, fromInvestment } from "@/lib/coupleOffer";
import { useEffect, useMemo, useRef } from "react";
import { useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useLiveCrypto } from "@/hooks/useLiveCrypto";
import { useMarketData } from "@/hooks/useMarketData";
import type { InvestmentDraft } from "@/components/investments/InvestmentDialog";
import type { AssetDetail, AssetDividend, HistoryPoint } from "@/lib/assets";
import { binancePair, typeInfo, valueOf, WATCH_CRYPTO, WATCH_STOCKS, type Investment, type MarketData, type Valued } from "@/lib/investments";
import { incomeOf, usesTrades, type Income, type Trade, type TradeDraft } from "@/lib/wallet";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabase as any;
export type Target = { type: string; pct: number };
export type WalletAsset = Valued & { created_at?: string };
/** Prévia local (/__ui) e testes: tudo pronto, sem banco. */
export type WalletDemo = {
  items: Investment[]; trades: Trade[]; targets: Target[]; market: MarketData;
  histories: Record<string, HistoryPoint[]>; dividends: Record<string, AssetDividend[]>;
};

const symbolOf = (i: Investment) => i.ticker?.trim().toUpperCase() ?? "";
const pairOf = (i: Investment) => (i.ticker ? binancePair(i.ticker.trim().toLowerCase()) : null);
export const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };

const history = async (symbol: string, range: "1y" | "max") => {
  const { data, error } = await supabase.functions.invoke("asset-detail", { body: { action: "history", symbol, range } });
  if (error || data?.error) throw error ?? new Error(data.error);
  return data as { points: HistoryPoint[] };
};

/** Guarda um ativo novo com a primeira compra. Se ele já está na carteira, só entra mais um lançamento. */
export const saveHolding = async (userId: string, draft: InvestmentDraft, trade?: TradeDraft) => {
  if (!trade || !usesTrades(draft.type)) {
    const { error } = await db.from("investments").insert({ ...draft, user_id: userId });
    if (error) throw error;
    askCouple(fromInvestment(draft));
    return;
  }
  const { data: same, error: e1 } = await db.from("investments").select("id").eq("user_id", userId).eq("type", draft.type).eq("ticker", draft.ticker).limit(1);
  if (e1) throw e1;
  let id = same?.[0]?.id as string | undefined;
  const created = !id;
  if (!id) {
    const { data, error } = await db.from("investments").insert({ ...draft, user_id: userId }).select("id").single();
    if (error) throw error;
    id = data.id;
  }
  const { error } = await db.from("investment_trades").insert({ ...trade, investment_id: id, user_id: userId });
  if (error) {
    if (created) await db.from("investments").delete().eq("id", id);
    throw error;
  }
  if (created) askCouple(fromInvestment(draft));
};

/** Carteira pessoal: ativos, lançamentos, metas, cotações, histórico de preços e proventos. */
export const useWallet = (userId: string, demo?: WalletDemo) => {
  const qc = useQueryClient();
  const on = !demo;
  const key = ["investments", userId];
  const list = <T,>(table: string, order: string) => ({
    queryKey: [table, userId], enabled: on,
    queryFn: async () => {
      const { data, error } = await db.from(table).select("*").eq("user_id", userId).order(order, { ascending: true });
      if (error) throw error;
      return data as T[];
    },
  });
  const rows = useQuery(list<Investment & { created_at?: string }>("investments", "created_at"));
  const tradesQ = useQuery(list<Trade>("investment_trades", "traded_on"));
  const targetsQ = useQuery(list<Target>("investment_targets", "type"));

  const items = useMemo(() => demo?.items ?? rows.data ?? [], [demo, rows.data]);
  const trades = useMemo(() => (demo?.trades ?? tradesQ.data ?? []).map((t) => ({ ...t, quantity: Number(t.quantity), price: Number(t.price), fees: Number(t.fees) })), [demo, tradesQ.data]);
  const targets = useMemo(() => (demo?.targets ?? targetsQ.data ?? []).map((t) => ({ type: t.type, pct: Number(t.pct) })), [demo, targetsQ.data]);

  const pairs = useMemo(() => [...new Set(items.filter((i) => typeInfo(i.type).pricing === "crypto").map(pairOf).filter((p): p is string => !!p))], [items]);
  const symbols = useMemo(() => [...new Set(items.filter((i) => typeInfo(i.type).pricing === "market").map(symbolOf).filter(Boolean))], [items]);
  const market = useMarketData(items, on, { stocks: ["^BVSP", ...WATCH_STOCKS], fx: true });
  const { ticks } = useLiveCrypto(useMemo(() => [...new Set([...WATCH_CRYPTO, ...pairs])], [pairs]), on);
  const valued: WalletAsset[] = useMemo(() => items.map((i) => valueOf(i, demo?.market ?? market.data, ticks)), [items, demo, market.data, ticks]);

  // Preço diário de 12 meses; o mensal completo só quando há compra mais antiga que isso.
  const old = trades.some((t) => t.traded_on < `${Number(today().slice(0, 4)) - 1}${today().slice(4)}`);
  const daily = useQueries({ queries: symbols.map((s) => ({ queryKey: ["asset-history", s, "1y"], enabled: on, staleTime: 60 * 60_000, retry: 1, queryFn: () => history(s, "1y") })) });
  const monthly = useQueries({ queries: symbols.map((s) => ({ queryKey: ["asset-history", s, "max"], enabled: on && old, staleTime: 6 * 60 * 60_000, retry: 1, queryFn: () => history(s, "max") })) });
  const details = useQueries({
    queries: symbols.map((s) => ({
      queryKey: ["asset-detail", s], enabled: on, staleTime: 5 * 60_000, retry: 1,
      queryFn: async () => {
        const { data, error } = await supabase.functions.invoke("asset-detail", { body: { action: "detail", symbol: s } });
        if (error || data?.error) throw error ?? new Error(data.error);
        return data as AssetDetail;
      },
    })),
  });
  const crypto = useQuery({
    queryKey: ["binance-days", pairs], enabled: on && pairs.length > 0, staleTime: 60 * 60_000,
    queryFn: async () => Object.fromEntries(await Promise.all(pairs.map(async (p) => {
      const r = await fetch(`https://api.binance.com/api/v3/klines?symbol=${p}&interval=1d&limit=1000`);
      const k = r.ok ? ((await r.json()) as [number, string, string, string, string][]) : [];
      return [p, k.map((x) => ({ t: x[0], c: Number(x[4]) }))] as const;
    }))) as Record<string, HistoryPoint[]>,
  });

  const historyOf = (i: Investment): HistoryPoint[] | undefined => {
    if (typeInfo(i.type).pricing === "crypto") { const p = pairOf(i); return p ? (demo?.histories[p] ?? crypto.data?.[p]) : undefined; }
    const s = symbolOf(i), at = symbols.indexOf(s);
    if (demo) return demo.histories[s];
    if (at < 0) return undefined;
    const recent = daily[at].data?.points ?? [];
    const before = (monthly[at].data?.points ?? []).filter((p) => !recent.length || p.t < recent[0].t);
    return [...before, ...recent];
  };
  const tradesOf = useMemo(() => {
    const map = new Map<string, Trade[]>();
    for (const t of trades) map.set(t.investment_id, [...(map.get(t.investment_id) ?? []), t]);
    return (id: string) => map.get(id) ?? [];
  }, [trades]);
  const incomes = (i: Investment): Income[] => {
    if (typeInfo(i.type).pricing !== "market") return [];
    const s = symbolOf(i);
    const divs = demo ? demo.dividends[s] : details[symbols.indexOf(s)]?.data?.dividends;
    return divs ? incomeOf(s, tradesOf(i.id), divs, today()) : [];
  };

  const refresh = () => { for (const k of ["investments", "investment_trades", "investment_targets"]) qc.invalidateQueries({ queryKey: [k, userId] }); };

  // Guarda o último valor calculado, para outras telas (calculadoras) usarem o mesmo número.
  const synced = useRef(new Map<string, number>());
  useEffect(() => {
    if (!on) return;
    const stale = valued.filter((v) => v.source !== "manual" && Math.abs(v.value - Number(v.current_amount)) > Math.max(1, v.value * 0.005)
      && synced.current.get(v.id) !== Math.round(v.value * 100));
    if (!stale.length) return;
    stale.forEach((v) => synced.current.set(v.id, Math.round(v.value * 100)));
    Promise.all(stale.map((v) => db.from("investments").update({ current_amount: Math.round(v.value * 100) / 100 }).eq("id", v.id)))
      .then(() => qc.invalidateQueries({ queryKey: key }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [valued]);

  const must = async (p: PromiseLike<{ error: unknown }>) => { const { error } = await p; if (error) throw error; refresh(); };
  return {
    items: valued, trades, targets, tradesOf, historyOf, incomes,
    loading: on && (rows.isLoading || tradesQ.isLoading || targetsQ.isLoading),
    failed: on && (rows.isError || tradesQ.isError || targetsQ.isError),
    /** Histórico e proventos ainda chegando, ou que não vieram para algum ativo. */
    historyLoading: on && [...daily, ...details, crypto].some((q) => q.isLoading),
    historyMissing: on && [...daily, ...details].some((q) => q.isError),
    quotes: { failed: on && market.isError, busy: market.isFetching, at: valued.map((v) => v.quote?.updatedAt).filter(Boolean).sort().pop() ?? null, run: () => { market.refetch(); } },
    add: async (draft: InvestmentDraft, trade?: TradeDraft) => { await saveHolding(userId, draft, trade); refresh(); },
    update: (id: string, patch: Partial<InvestmentDraft>) => must(db.from("investments").update(patch).eq("id", id)),
    remove: (id: string) => must(db.from("investments").delete().eq("id", id)),
    saveTrade: (assetId: string, t: TradeDraft, id?: string) => must(id
      ? db.from("investment_trades").update({ ...t, estimated: false }).eq("id", id)
      : db.from("investment_trades").insert({ ...t, investment_id: assetId, user_id: userId })),
    removeTrade: (id: string) => must(db.from("investment_trades").delete().eq("id", id)),
    saveTargets: async (list: Target[]) => {
      const gone = targets.filter((t) => !list.some((x) => x.type === t.type)).map((t) => t.type);
      if (gone.length) await must(db.from("investment_targets").delete().eq("user_id", userId).in("type", gone));
      if (list.length) await must(db.from("investment_targets").upsert(list.map((t) => ({ ...t, user_id: userId })), { onConflict: "user_id,type" }));
    },
  };
};
export type Wallet = ReturnType<typeof useWallet>;
