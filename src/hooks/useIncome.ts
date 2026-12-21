import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import { useAuth } from "@/hooks/useAuth";
import { patchBudget, readBudget } from "@/hooks/useMonthlyIncome";
import { readSetup, usualTotal, type IncomeSetup } from "@/lib/income";

/**
 * Renda cadastrada, guardada na conta (user_dashboard_prefs.answers.salary: só a própria pessoa lê).
 * O total também alimenta o Planejador e as calculadoras, que guardam a renda neste aparelho.
 */
export const useIncome = (enabled = true) => {
  const { user } = useAuth();
  const qc = useQueryClient();
  const key = ["income", user?.id];
  const query = useQuery({
    queryKey: key,
    queryFn: async () => {
      const { data, error } = await supabase.from("user_dashboard_prefs").select("answers").eq("user_id", user!.id).maybeSingle();
      if (error) throw error;
      return readSetup((data?.answers as Record<string, unknown> | null)?.salary);
    },
    enabled: !!user?.id && enabled,
  });

  const setup = query.data ?? null;
  useEffect(() => {
    if (user?.id && setup && !Number(readBudget(user.id).income)) patchBudget(user.id, { income: usualTotal(setup) });
  }, [user?.id, setup]);

  const save = async (next: IncomeSetup | null) => {
    // Lê de novo para não apagar as outras respostas guardadas na mesma linha.
    const { data, error } = await supabase.from("user_dashboard_prefs").select("answers").eq("user_id", user!.id).maybeSingle();
    if (error) throw error;
    const answers = { ...((data?.answers as Record<string, unknown> | null) ?? {}) };
    if (next) answers.salary = next; else delete answers.salary;
    const saved = await supabase.from("user_dashboard_prefs").upsert({ user_id: user!.id, answers: answers as unknown as Json }, { onConflict: "user_id" });
    if (saved.error) throw saved.error;
    qc.setQueryData(key, next);
    if (next) patchBudget(user!.id, { income: usualTotal(next) });
  };

  return { setup, loading: query.isLoading, failed: query.isError, save };
};
