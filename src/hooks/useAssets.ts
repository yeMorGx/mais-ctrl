import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./useAuth";
import type { AssetDetail, HistoryPoint, Range, SearchResult } from "@/lib/assets";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabase as any;

const call = async <T,>(body: Record<string, unknown>): Promise<T> => {
  const { data, error } = await supabase.functions.invoke("asset-detail", { body });
  if (error) throw error;
  if (data?.error) throw new Error(data.error);
  return data as T;
};

export const useAssetDetail = (symbol: string | null, enabled = true) =>
  useQuery<AssetDetail>({
    queryKey: ["asset-detail", symbol],
    enabled: enabled && !!symbol,
    staleTime: 60_000,
    refetchInterval: 5 * 60_000,
    retry: 1,
    queryFn: () => call<AssetDetail>({ action: "detail", symbol }),
  });

export const useAssetHistory = (symbol: string | null, range: Range, enabled = true) =>
  useQuery<{ range: Range; points: HistoryPoint[] }>({
    queryKey: ["asset-history", symbol, range],
    enabled: enabled && !!symbol,
    staleTime: 10 * 60_000,
    retry: 1,
    queryFn: () => call({ action: "history", symbol, range }),
  });

export const useAssetSearch = (q: string, enabled = true) =>
  useQuery<{ results: SearchResult[] }>({
    queryKey: ["asset-search", q.trim().toUpperCase()],
    enabled: enabled && q.trim().length >= 2,
    staleTime: 60 * 60_000,
    queryFn: () => call({ action: "search", q }),
  });

export type WatchRow = { id: string; symbol: string; created_at: string };
export type TargetRow = { id: string; symbol: string; target_price: number; direction: "above" | "below"; alert_enabled: boolean; triggered_at: string | null };

/** Favoritos e preços-alvo do usuário, com as ações de salvar. */
export const useWatchlist = (enabled = true) => {
  const { user } = useAuth();
  const qc = useQueryClient();
  const watch = useQuery<WatchRow[]>({
    queryKey: ["asset-watchlist", user?.id],
    enabled: enabled && !!user,
    queryFn: async () => {
      const { data, error } = await db.from("asset_watchlist").select("id, symbol, created_at").order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });
  const targets = useQuery<TargetRow[]>({
    queryKey: ["price-targets", user?.id],
    enabled: enabled && !!user,
    queryFn: async () => {
      const { data, error } = await db.from("price_targets").select("id, symbol, target_price, direction, alert_enabled, triggered_at");
      if (error) throw error;
      return (data ?? []).map((t: TargetRow) => ({ ...t, target_price: Number(t.target_price) }));
    },
  });
  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["asset-watchlist", user?.id] });
    qc.invalidateQueries({ queryKey: ["price-targets", user?.id] });
  };

  const isWatched = (s: string) => !!watch.data?.some((w) => w.symbol === s);
  const toggleWatch = async (s: string) => {
    if (!user) return;
    const { error } = isWatched(s)
      ? await db.from("asset_watchlist").delete().eq("user_id", user.id).eq("symbol", s)
      : await db.from("asset_watchlist").insert({ user_id: user.id, symbol: s });
    if (error) throw error;
    refresh();
  };
  const targetFor = (s: string) => targets.data?.find((t) => t.symbol === s) ?? null;
  /** Salva o alvo e arma o aviso de novo. */
  const saveTarget = async (s: string, price: number, direction: "above" | "below", alert: boolean) => {
    if (!user) return;
    const { error } = await db.from("price_targets").upsert(
      { user_id: user.id, symbol: s, target_price: price, direction, alert_enabled: alert, triggered_at: null },
      { onConflict: "user_id,symbol" },
    );
    if (error) throw error;
    // Quem define alvo quer acompanhar: entra nos favoritos também.
    if (!isWatched(s)) await db.from("asset_watchlist").insert({ user_id: user.id, symbol: s });
    refresh();
  };
  const removeTarget = async (s: string) => {
    if (!user) return;
    const { error } = await db.from("price_targets").delete().eq("user_id", user.id).eq("symbol", s);
    if (error) throw error;
    refresh();
  };

  return { watch, targets, isWatched, toggleWatch, targetFor, saveTarget, removeTarget };
};
