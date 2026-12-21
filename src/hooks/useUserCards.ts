import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import type { CardDraft, UserCard } from "@/lib/userCards";

// Tabela nova, ainda fora dos tipos gerados do Supabase.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabase as any;
const LINKED = ["credit_card_bills", "card_installments"] as const;

export const useUserCards = () => {
  const { user } = useAuth();
  const qc = useQueryClient();
  const query = useQuery({
    queryKey: ["user_cards", user?.id],
    queryFn: async () => {
      const { data, error } = await db.from("user_cards").select("*").eq("user_id", user!.id).order("created_at", { ascending: true });
      if (error) throw error;
      return data as UserCard[];
    },
    enabled: !!user?.id,
  });

  const refresh = () => {
    for (const key of ["user_cards", "card_activity", ...LINKED]) qc.invalidateQueries({ queryKey: [key] });
  };

  /** Salva e devolve o id. Ao trocar o apelido, os lançamentos ligados acompanham o nome novo. */
  const save = async (draft: CardDraft, editing?: UserCard | null): Promise<string> => {
    const row = { ...draft, name: draft.name.trim() };
    if (!editing) {
      const { data, error } = await db.from("user_cards").insert({ ...row, user_id: user!.id }).select("id").single();
      if (error) throw error;
      refresh();
      return data.id;
    }
    const { error } = await db.from("user_cards").update({ ...row, updated_at: new Date().toISOString() }).eq("id", editing.id);
    if (error) throw error;
    if (row.name !== editing.name) {
      for (const table of LINKED) {
        const r = await db.from(table).update({ card_name: row.name }).eq("card_id", editing.id);
        if (r.error) throw r.error;
      }
    }
    refresh();
    return editing.id;
  };

  const remove = async (id: string) => {
    const { error } = await db.from("user_cards").delete().eq("id", id);
    if (error) throw error;
    refresh();
  };

  /** Lançamentos antigos, com o nome digitado igual ao do cartão e ainda sem ligação. */
  const findLoose = async (name: string) => {
    const wanted = name.trim().toLowerCase();
    const found: { table: (typeof LINKED)[number]; ids: string[] }[] = [];
    for (const table of LINKED) {
      const { data } = await db.from(table).select("id, card_name").eq("user_id", user!.id).is("card_id", null);
      const ids = ((data ?? []) as { id: string; card_name: string | null }[])
        .filter((r) => r.card_name?.trim().toLowerCase() === wanted).map((r) => r.id);
      if (ids.length) found.push({ table, ids });
    }
    return found;
  };
  const link = async (cardId: string, found: Awaited<ReturnType<typeof findLoose>>) => {
    for (const f of found) {
      const { error } = await db.from(f.table).update({ card_id: cardId }).in("id", f.ids);
      if (error) throw error;
    }
    refresh();
  };

  return { cards: query.data ?? [], loading: query.isLoading, failed: query.isError, save, remove, findLoose, link };
};
