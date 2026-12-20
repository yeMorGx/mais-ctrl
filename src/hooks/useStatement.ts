import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./useAuth";
import { monthKey, type StatementRow } from "@/lib/statement";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabase as any;

export type StatementTx = {
  id: string; source: string; posted_on: string; description: string; amount: number; category: string;
};

export const useStatement = (enabled = true) => {
  const { user } = useAuth();
  const qc = useQueryClient();
  const key = ["bank-transactions", user?.id];
  const query = useQuery<StatementTx[]>({
    queryKey: key,
    enabled: enabled && !!user,
    queryFn: async () => {
      const { data, error } = await db.from("bank_transactions").select("id, source, posted_on, description, amount, category")
        .order("posted_on", { ascending: false }).limit(5000);
      if (error) throw error;
      return (data ?? []).map((r: StatementTx) => ({ ...r, amount: Number(r.amount) }));
    },
  });

  /** Which hashes already exist (to show how many rows are new before confirming). */
  const existingHashes = async (hashes: string[]) => {
    const found = new Set<string>();
    for (let i = 0; i < hashes.length; i += 200) {
      const { data, error } = await db.from("bank_transactions").select("hash").in("hash", hashes.slice(i, i + 200));
      if (error) throw error;
      for (const r of data ?? []) found.add(r.hash);
    }
    return found;
  };

  const save = async (rows: StatementRow[], source: string) => {
    if (!user || !rows.length) return 0;
    const payload = rows.map((r) => ({ user_id: user.id, source, posted_on: r.posted_on, description: r.description, amount: r.amount, category: r.category, fitid: r.fitid, hash: r.hash }));
    let saved = 0;
    for (let i = 0; i < payload.length; i += 500) {
      const { error, count } = await db.from("bank_transactions").upsert(payload.slice(i, i + 500), { onConflict: "user_id,hash", ignoreDuplicates: true, count: "exact" });
      if (error) throw error;
      saved += count ?? 0;
    }
    qc.invalidateQueries({ queryKey: key });
    return saved;
  };

  const remove = async (id: string) => { await db.from("bank_transactions").delete().eq("id", id); qc.invalidateQueries({ queryKey: key }); };
  const removeSource = async (source: string) => { await db.from("bank_transactions").delete().eq("source", source); qc.invalidateQueries({ queryKey: key }); };
  const setCategory = async (id: string, category: string) => { await db.from("bank_transactions").update({ category }).eq("id", id); qc.invalidateQueries({ queryKey: key }); };

  return { ...query, items: query.data ?? [], existingHashes, save, remove, removeSource, setCategory };
};

/**
 * Average spending over the last closed months of the imported statement (money out only, without transfers between your own accounts
 * that the person categorized as "Transfers"). null if there is less than 1 full month.
 */
export const averageMonthlySpend = (items: { posted_on: string; amount: number; category: string }[]) => {
  const now = monthKey(new Date().toISOString());
  const byMonth = new Map<string, number>();
  for (const t of items) {
    const m = monthKey(t.posted_on);
    if (m >= now || t.amount >= 0 || t.category === "Transfers") continue;
    byMonth.set(m, (byMonth.get(m) || 0) - t.amount);
  }
  const last = [...byMonth.entries()].sort((a, b) => b[0].localeCompare(a[0])).slice(0, 3);
  if (!last.length) return null;
  return { value: last.reduce((s, [, v]) => s + v, 0) / last.length, months: last.length };
};
