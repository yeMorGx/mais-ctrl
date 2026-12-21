import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./useAuth";

export interface CombinedSubscription {
  id: string;
  name: string;
  value: number;
  frequency: string;
  payment_method: string;
  renewal_date: string;
  is_shared?: boolean;
  total_value?: number;
  trial_end_date?: string | null;
  website?: string | null;
  plan_to_cancel?: boolean;
  next_value?: number | null;
  card_id?: string | null;
}

export const useAllSubscriptions = () => {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["all-subscriptions", user?.id],
    queryFn: async () => {
      if (!user) return [];

      // Buscar assinaturas normais
      const { data: normalSubs, error: normalError } = await supabase
        .from("subscriptions")
        .select("*")
        .eq("user_id", user.id)
        .eq("is_active", true);

      if (normalError) throw normalError;

      // Buscar assinaturas compartilhadas onde o usuário é dono
      const { data: ownedShared, error: ownedError } = await supabase
        .from("shared_subscriptions")
        .select("*")
        .eq("user_id", user.id)
        .eq("is_active", true);

      if (ownedError) {
        console.error('Error fetching owned shared subs:', ownedError);
      }

      // Buscar parceiros das assinaturas compartilhadas
      const { data: partners, error: partnersError } = await supabase
        .from("shared_subscription_partners")
        .select("*")
        .in("shared_subscription_id", ownedShared?.map(s => s.id) || []);

      if (partnersError) {
        console.error('Error fetching partners:', partnersError);
      }

      // Buscar assinaturas compartilhadas onde o usuário é parceiro
      const { data: partnerLinks, error: partnerError } = await supabase
        .from("shared_subscription_partners")
        .select("*")
        .eq("user_id", user.id);

      if (partnerError) {
        console.error('Error fetching partner links:', partnerError);
      }

      // Buscar detalhes das assinaturas compartilhadas onde é parceiro
      const { data: partnerSharedSubs, error: partnerSharedError } = await supabase
        .from("shared_subscriptions")
        .select("*")
        .in("id", partnerLinks?.map(p => p.shared_subscription_id) || []);

      if (partnerSharedError) {
        console.error('Error fetching partner shared subs:', partnerSharedError);
      }

      const combined: CombinedSubscription[] = [];

      // Adicionar assinaturas normais
      if (normalSubs) {
        combined.push(...normalSubs.map(sub => ({
          id: sub.id,
          name: sub.name,
          value: Number(sub.value),
          frequency: sub.frequency,
          payment_method: sub.payment_method,
          renewal_date: sub.renewal_date,
          is_shared: false,
          trial_end_date: sub.trial_end_date,
          website: sub.website,
          plan_to_cancel: sub.plan_to_cancel,
          next_value: sub.next_value != null ? Number(sub.next_value) : null,
          card_id: (sub as { card_id?: string | null }).card_id ?? null
        })));
      }

      // Assinaturas compartilhadas onde é dono: uma linha só, com a parte do dono.
      // O app grava o dono como participante ao criar; sem essa linha, usa o valor total.
      if (ownedShared) {
        combined.push(...ownedShared.map(sub => {
          const ownRow = (partners || []).find(
            p => p.shared_subscription_id === sub.id && p.user_id === user.id
          );
          return {
            id: `shared-${sub.id}`,
            name: sub.name,
            value: ownRow ? Number(ownRow.value) || 0 : Number(sub.total_value) || 0,
            frequency: sub.frequency,
            payment_method: sub.payment_method,
            renewal_date: sub.renewal_date,
            is_shared: true,
            total_value: Number(sub.total_value)
          };
        }));
      }

      // Adicionar assinaturas compartilhadas onde é parceiro (valor = o que ele paga)
      if (partnerLinks && partnerSharedSubs) {
        const ownedIds = new Set((ownedShared || []).map(s => s.id));
        combined.push(...partnerLinks
          .filter(partner => !ownedIds.has(partner.shared_subscription_id)) // a linha do dono já entrou acima
          .map(partner => {
          const sharedSub = partnerSharedSubs.find(s => s.id === partner.shared_subscription_id);
          if (!sharedSub) return null;
          
          return {
            id: `partner-${partner.id}`,
            name: sharedSub.name,
            value: Number(partner.value), // Valor que o parceiro paga
            frequency: sharedSub.frequency,
            payment_method: sharedSub.payment_method,
            renewal_date: sharedSub.renewal_date,
            is_shared: true,
            total_value: Number(sharedSub.total_value)
          };
        }).filter(Boolean) as CombinedSubscription[]);
      }

      return combined;
    },
    enabled: !!user,
  });
};
