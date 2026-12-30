import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./useAuth";
import { deliverToken } from "@/lib/extensionLink";
import type { Purchase } from "@/lib/purchases";
import { fromPurchase, offerToCouple } from "@/lib/coupleOffer";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabase as any;

export type ExtensionKey = { id: string; label: string; created_at: string; last_used_at: string | null };
export type NewPurchase = Omit<Purchase, "id" | "source" | "url">;

export const usePurchases = (enabled = true) => {
  const { user } = useAuth();
  const qc = useQueryClient();
  const purchasesKey = ["web-purchases", user?.id];
  const keysKey = ["extension-keys", user?.id];

  const list = useQuery<Purchase[]>({
    queryKey: purchasesKey,
    enabled: enabled && !!user,
    queryFn: async () => {
      const { data, error } = await db
        .from("web_purchases")
        .select("id, store, item, amount, purchased_on, kind, billing_cycle, category, url, source, arrives_on")
        .order("purchased_on", { ascending: false })
        .limit(5000);
      if (error) throw error;
      return (data ?? []).map((r: Purchase) => ({ ...r, amount: Number(r.amount) }));
    },
  });

  const keys = useQuery<ExtensionKey[]>({
    queryKey: keysKey,
    enabled: enabled && !!user,
    queryFn: async () => {
      const { data, error } = await db
        .from("extension_tokens")
        .select("id, label, created_at, last_used_at")
        .is("revoked_at", null)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });

  const add = async (p: NewPurchase) => {
    if (!user) return;
    const id = crypto.randomUUID();
    const { error } = await db.from("web_purchases").insert({
      id, user_id: user.id, store: p.store, item: p.item, amount: p.amount, purchased_on: p.purchased_on, kind: p.kind,
      billing_cycle: p.billing_cycle, category: p.category, arrives_on: p.arrives_on ?? null, source: "manual", hash: crypto.randomUUID(),
    });
    if (error) throw error;
    qc.invalidateQueries({ queryKey: purchasesKey });
    offerToCouple(fromPurchase({ id, ...p }));
  };

  const setArrival = async (id: string, arrives_on: string | null) => {
    const { error } = await db.from("web_purchases").update({ arrives_on }).eq("id", id);
    if (error) throw error;
    qc.invalidateQueries({ queryKey: purchasesKey });
  };

  const remove = async (id: string) => {
    const { error } = await db.from("web_purchases").delete().eq("id", id);
    if (error) throw error;
    qc.invalidateQueries({ queryKey: purchasesKey });
  };

  /** Cria a chave e entrega à extensão. false = extensão não encontrada aqui (a chave criada é revogada). */
  const connect = async (): Promise<boolean> => {
    const { data, error } = await supabase.functions.invoke("extension-connect", { body: { label: "Chrome" } });
    if (error || !data?.token) throw error ?? new Error("Não foi possível criar a chave");
    const ok = await deliverToken(data.token);
    if (!ok) await revoke(data.id);
    qc.invalidateQueries({ queryKey: keysKey });
    return ok;
  };

  const revoke = async (id: string) => {
    const { error } = await db.from("extension_tokens").update({ revoked_at: new Date().toISOString() }).eq("id", id);
    if (error) throw error;
    qc.invalidateQueries({ queryKey: keysKey });
  };

  return { purchases: list.data ?? [], isLoading: list.isLoading, failed: list.isError, keys: keys.data ?? [], add, setArrival, remove, connect, revoke };
};
