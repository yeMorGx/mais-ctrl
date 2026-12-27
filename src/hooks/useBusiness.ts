import { useQuery, useQueryClient } from "@tanstack/react-query";
import { isDemo } from "@/demo/install";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { payDateOf } from "@/lib/businessPj";
import { alreadyPaid, fixedDue, type BizContract, type BizData, type BizDraw, type BizEntry, type BizFixed, type BizProfile, type BizSave, type BizSwap, type OpenBill } from "@/lib/business";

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
      const [entries, fixed, draws, swaps, sent, contracts, saves] = await Promise.all([
        readAll<BizEntry>("business_entries", id), readAll<BizFixed>("business_fixed", id), readAll<BizDraw>("business_draws", id),
        readAll<BizSwap>("business_swaps", id), readAll<BizData["sent"][number]>("business_months", id),
        readAll<BizContract>("business_contracts", id), readAll<BizSave>("business_saves", id),
      ]);
      return { profile: profile.data, entries, fixed, draws, swaps, sent, contracts, saves };
    },
  });

  const run = async (request: PromiseLike<{ error: unknown }>) => {
    const { error } = await request;
    if (error) throw error;
    await qc.invalidateQueries({ queryKey: key });
  };
  const mine = <T extends object>(row: T) => ({ ...row, user_id: user!.id });
  /** Grava um lançamento que só pode existir uma vez. Devolve o id, ou null se ele já estava lá. */
  const once = async (row: Partial<BizEntry>): Promise<string | null> => {
    const id = crypto.randomUUID();
    try { await run(db.from("business_entries").insert(mine({ id, ...row }))); return id; }
    catch (error) {
      if (!alreadyPaid(error)) throw error;
      await qc.invalidateQueries({ queryKey: key });
      return null;
    }
  };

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
    payBill: (b: OpenBill, paidOn: string, amount: number) => once({
      kind: "out", title: b.title, category: b.category, amount, due_on: b.fixed ? fixedDue(b.fixed, b.month!) : b.due_on, paid_on: paidOn,
      ...(b.fixed ? { fixed_id: b.fixed.id, fixed_month: b.month } : { tax: b.tax, tax_month: b.month }),
    }),
    /** Nota de um contrato: entra em A receber, com vencimento no dia em que o cliente paga. */
    issueNote: (c: BizContract, month: string, on: string, detail: string) => once({
      kind: "in", title: c.client, detail, category: "Clientes", amount: Number(c.amount), sold_on: on, due_on: payDateOf(c, month), paid_on: null, phone: c.phone, contract_id: c.id, contract_month: month,
    }),
    saveContract: ({ id, ...c }: Omit<BizContract, "id"> & { id?: string }) =>
      run(id ? db.from("business_contracts").update(c).eq("id", id) : db.from("business_contracts").insert(mine(c))),
    removeContract: (id: string) => run(db.from("business_contracts").delete().eq("id", id)),
    /** Com `month`, cada mês tem uma linha só: guardar de novo troca o valor. */
    addSave: (s: Omit<BizSave, "id">) => run(s.month ? db.from("business_saves").upsert(mine(s), { onConflict: "user_id,month" }) : db.from("business_saves").insert(mine(s))),
    removeSave: (id: string) => run(db.from("business_saves").delete().eq("id", id)),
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
