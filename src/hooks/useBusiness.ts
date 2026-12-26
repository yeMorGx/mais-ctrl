import { useQuery, useQueryClient } from "@tanstack/react-query";
import { isDemo } from "@/demo/install";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { alreadyPaid, fixedDue, type BizData, type BizDraw, type BizEntry, type BizFixed, type BizProfile, type BizSwap } from "@/lib/business";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabase as any;
const files = () => supabase.storage.from("business-files");
const PAGE = 1000;
export const RECEIPT_TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "application/pdf": "pdf" };
export const RECEIPT_MAX = 5 * 1024 * 1024;

/** Lê a tabela inteira da pessoa, de mil em mil: o caixa precisa de tudo desde o primeiro dia. */
const readAll = async <T,>(table: string, userId: string): Promise<T[]> => {
  const rows: T[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await db.from(table).select("*").eq("user_id", userId).order("id").range(from, from + PAGE - 1);
    if (error) throw error;
    rows.push(...data);
    if (data.length < PAGE) return rows;
  }
};

/** Meu negócio: cadastro, lançamentos, contas fixas, retiradas, contas trocadas e meses enviados. `data` null: ainda sem cadastro. */
export const useBusiness = (enabled = true) => {
  const { user } = useAuth();
  const qc = useQueryClient();
  const key = ["business", user?.id];
  const query = useQuery({
    queryKey: key, enabled: !!user?.id && enabled,
    queryFn: async (): Promise<BizData | null> => {
      const id = user!.id;
      const profile = await db.from("business_profiles").select("*").eq("user_id", id).maybeSingle();
      if (profile.error) throw profile.error;
      if (!profile.data) return null;
      const [entries, fixed, draws, swaps, sent] = await Promise.all([
        readAll<BizEntry>("business_entries", id), readAll<BizFixed>("business_fixed", id), readAll<BizDraw>("business_draws", id),
        readAll<BizSwap>("business_swaps", id), readAll<BizData["sent"][number]>("business_months", id),
      ]);
      return { profile: profile.data, entries, fixed, draws, swaps, sent };
    },
  });

  const run = async (request: PromiseLike<{ error: unknown }>) => {
    const { error } = await request;
    if (error) throw error;
    await qc.invalidateQueries({ queryKey: key });
  };
  const mine = <T extends object>(row: T) => ({ ...row, user_id: user!.id });

  return {
    data: query.data ?? null, loading: enabled && query.isPending, failed: query.isError, retry: () => query.refetch(),
    saveProfile: (p: Omit<BizProfile, "user_id">) => run(db.from("business_profiles").upsert(mine(p), { onConflict: "user_id" })),
    addEntries: (list: Omit<BizEntry, "id">[]) => run(db.from("business_entries").insert(list.map(mine))),
    editEntry: (id: string, patch: Partial<BizEntry>) => run(db.from("business_entries").update(patch).eq("id", id)),
    removeEntry: async (e: Pick<BizEntry, "id" | "receipt_path">) => {
      await run(db.from("business_entries").delete().eq("id", e.id));
      if (e.receipt_path && !isDemo) await files().remove([e.receipt_path]);
    },
    /** Devolve o id do pagamento, ou null se a conta daquele mês já estava paga. */
    payFixed: async (f: BizFixed, month: string, paidOn: string, amount: number): Promise<string | null> => {
      const id = crypto.randomUUID(), due = fixedDue(f, month);
      try {
        await run(db.from("business_entries").insert(mine({
          id, kind: "out", title: f.name, detail: null, category: f.category, amount, sold_on: null, due_on: due, paid_on: paidOn, phone: null,
          fixed_id: f.id, fixed_month: month, part: null, parts: null, receipt_path: null,
        })));
        return id;
      } catch (error) {
        if (!alreadyPaid(error)) throw error;
        await qc.invalidateQueries({ queryKey: key });
        return null;
      }
    },
    saveFixed: ({ id, ...f }: Omit<BizFixed, "id"> & { id?: string }) =>
      run(id ? db.from("business_fixed").update(f).eq("id", id) : db.from("business_fixed").insert(mine(f))),
    endFixed: (id: string, lastMonth: string) => run(db.from("business_fixed").update({ end_month: lastMonth }).eq("id", id)),
    addDraw: (d: Omit<BizDraw, "id">) => run(db.from("business_draws").insert(mine(d))),
    removeDraw: (id: string) => run(db.from("business_draws").delete().eq("id", id)),
    addSwap: (s: Omit<BizSwap, "id">) => run(db.from("business_swaps").insert(mine(s))),
    removeSwap: (id: string) => run(db.from("business_swaps").delete().eq("id", id)),
    settleSwaps: (ids: string[], on: string | null) => run(db.from("business_swaps").update({ settled_on: on }).in("id", ids)),
    markSent: (month: string, on: string) => run(db.from("business_months").upsert(mine({ month, sent_on: on }), { onConflict: "user_id,month" })),
    /** Guarda o comprovante e só depois apaga o que ele substituiu. */
    attach: async (e: Pick<BizEntry, "id" | "receipt_path">, file: File) => {
      let path = URL.createObjectURL(file);
      if (!isDemo) {
        URL.revokeObjectURL(path);
        path = `${user!.id}/${crypto.randomUUID()}.${RECEIPT_TYPES[file.type]}`;
        const { error } = await files().upload(path, file, { contentType: file.type });
        if (error) throw error;
      }
      try { await run(db.from("business_entries").update({ receipt_path: path }).eq("id", e.id)); }
      catch (error) { if (!isDemo) await files().remove([path]); throw error; }
      if (e.receipt_path && !isDemo) await files().remove([e.receipt_path]);
    },
    receiptUrl: async (path: string) => {
      if (path.startsWith("blob:")) return path;
      const { data, error } = await files().createSignedUrl(path, 600);
      if (error) throw error;
      return data.signedUrl;
    },
  };
};
export type Business = ReturnType<typeof useBusiness>;
