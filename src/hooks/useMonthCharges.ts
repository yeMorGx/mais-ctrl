import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import type { useCardActivity } from "@/hooks/useCardActivity";
import type { usePurchases } from "@/hooks/usePurchases";
import { monthOf } from "@/lib/cardMonth";
import { monthCharges, type MonthSources, type MonthSubscription } from "@/lib/monthTotal";

type Extra = "financings" | "loans" | "debts";

/** Tabela inteira da pessoa. A chave começa igual à das telas, então salvar lá atualiza aqui. */
const useMine = <K extends Extra>(table: K, enabled: boolean) => {
  const { user } = useAuth();
  return useQuery({
    queryKey: [table, user?.id, "mes"],
    queryFn: async () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      let q = (supabase as any).from(table).select("*").eq("user_id", user!.id);
      q = table === "debts" ? q.eq("type", "i_owe") : q.eq("status", "active");
      const { data, error } = await q;
      if (error) throw error;
      return data as MonthSources[K];
    },
    enabled: !!user?.id && enabled,
  });
};

/** Todas as cobranças do mês atual, já pagas ou não. */
export const useMonthCharges = (
  subscriptions: MonthSubscription[], activity: ReturnType<typeof useCardActivity>, purchases: ReturnType<typeof usePurchases>, enabled = true,
) => {
  const financings = useMine("financings", enabled);
  const loans = useMine("loans", enabled);
  const debts = useMine("debts", enabled);
  const month = monthOf(new Date());
  const charges = useMemo(() => monthCharges({
    subscriptions, payments: activity.data.payments, bills: activity.data.bills, installments: activity.data.installments, fixed: activity.data.fixed, fixedMonths: activity.data.fixedMonths, purchases: purchases.purchases,
    financings: financings.data ?? [], loans: loans.data ?? [], debts: debts.data ?? [],
  }, month), [subscriptions, activity.data, purchases.purchases, financings.data, loans.data, debts.data, month]);
  const extra = [financings, loans, debts];
  return {
    charges,
    loading: activity.loading || purchases.isLoading || extra.some((q) => q.isLoading),
    /** Faltou alguma parte: melhor avisar do que mostrar um total menor. */
    failed: activity.failed || purchases.failed || extra.some((q) => q.isError),
  };
};
