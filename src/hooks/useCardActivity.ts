import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { EMPTY_ACTIVITY, type CardActivity } from "@/lib/cardMonth";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabase as any;
const TABLE = {
  bills: "credit_card_bills", installments: "card_installments", subscriptions: "subscriptions", payments: "subscription_payments",
  fixed: "fixed_expenses", fixedMonths: "fixed_expense_months",
} as const;

export type Bucket = keyof CardActivity;
type Row = Record<string, unknown>;
/** Uma mudança em uma linha. Um clique pode gerar várias (ex.: pagar a fatura marca os itens dela). */
export type Change =
  | { op: "insert"; in: Bucket; row: Row }
  | { op: "update"; in: Bucket; id: string; row: Row }
  | { op: "delete"; in: Bucket; id: string };

/** Aplica as mudanças na cópia local, para o clique responder na hora. */
export const applyChanges = (data: CardActivity, changes: Change[]): CardActivity => {
  const next = { ...data } as Record<Bucket, Row[]>;
  for (const c of changes) {
    if (c.op === "insert") next[c.in] = [...next[c.in], { id: crypto.randomUUID(), ...c.row }];
    else if (c.op === "update") next[c.in] = next[c.in].map((r) => (r.id === c.id ? { ...r, ...c.row } : r));
    else next[c.in] = next[c.in].filter((r) => r.id !== c.id);
  }
  return next as unknown as CardActivity;
};

/** Faturas, parcelas, assinaturas, gastos fixos e marcações de pago da pessoa, para montar o mês de cada cartão. */
export const useCardActivity = (enabled = true) => {
  const { user } = useAuth();
  const qc = useQueryClient();
  const key = ["card_activity", user?.id];
  const query = useQuery({
    queryKey: key,
    queryFn: async (): Promise<CardActivity> => {
      const mine = (t: string) => db.from(t).select("*").eq("user_id", user!.id);
      const [bills, installments, subscriptions, payments, fixed, fixedMonths] = await Promise.all([
        mine(TABLE.bills), mine(TABLE.installments), mine(TABLE.subscriptions).eq("is_active", true), mine(TABLE.payments), mine(TABLE.fixed), mine(TABLE.fixedMonths),
      ]);
      for (const r of [bills, installments, subscriptions, payments, fixed, fixedMonths]) if (r.error) throw r.error;
      return { bills: bills.data, installments: installments.data, subscriptions: subscriptions.data, payments: payments.data, fixed: fixed.data, fixedMonths: fixedMonths.data };
    },
    enabled: !!user?.id && enabled,
  });

  const change = async (list: Change[]) => {
    // O id nasce aqui: clicar de novo antes da resposta mexe na mesma linha.
    const changes = list.map((c) => (c.op === "insert" ? { ...c, row: { id: crypto.randomUUID(), ...c.row } } : c));
    await qc.cancelQueries({ queryKey: key });
    qc.setQueryData<CardActivity>(key, (d) => (d ? applyChanges(d, changes) : d));
    try {
      for (const c of changes) {
        const t = db.from(TABLE[c.in]);
        const { error } = await (c.op === "insert" ? t.insert({ ...c.row, user_id: user!.id }) : c.op === "update" ? t.update(c.row).eq("id", c.id) : t.delete().eq("id", c.id));
        if (error) throw error;
      }
    } finally {
      for (const k of ["card_activity", "credit_card_bills", "card_installments", "all-subscriptions"]) qc.invalidateQueries({ queryKey: [k] });
    }
  };

  return { data: query.data ?? EMPTY_ACTIVITY, loading: query.isLoading, failed: query.isError, change };
};
