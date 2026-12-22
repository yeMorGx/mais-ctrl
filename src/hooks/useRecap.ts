import { format } from "date-fns";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { buildRecap, RECAP_YEAR, type Recap, type RecapSnapshot } from "@/lib/recap";

/** Fotos mensais do ano (só as da própria pessoa) já somadas. */
export const useRecap = (enabled: boolean) => {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["recap", RECAP_YEAR, user?.id],
    queryFn: async (): Promise<Recap> => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { data, error } = await (supabase as any).from("recap_months").select("month, data").eq("user_id", user!.id).gte("month", `${RECAP_YEAR}-01-01`).lte("month", `${RECAP_YEAR}-12-01`);
      if (error) throw error;
      return buildRecap((data ?? []) as RecapSnapshot[], RECAP_YEAR, format(new Date(), "yyyy-MM"));
    },
    enabled: enabled && !!user?.id,
    staleTime: 10 * 60_000,
  });
};
