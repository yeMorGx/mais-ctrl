import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./useAuth";

/** Premium ativo (ou vitalícia), com a mesma regra do painel: cancelado vale até o fim do período. */
export const usePremiumStatus = () => {
  const { user } = useAuth();
  const { data } = useQuery({
    queryKey: ["premium-status", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data } = await supabase.from("user_subscriptions").select("plan, status, current_period_end").eq("user_id", user!.id).maybeSingle();
      return data;
    },
  });
  if (!data) return false;
  const notExpired = !data.current_period_end || new Date(data.current_period_end) > new Date();
  return (data.plan === "lifetime" && data.status === "active") ||
    (data.plan === "premium" && (data.status === "active" || (data.status === "canceled" && notExpired)));
};
