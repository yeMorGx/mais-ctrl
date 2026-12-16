import { useEffect, useRef } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { PENDING_KEY, incomeMid, nextDate, type OnboardingAnswers } from "@/components/onboarding/data";

/**
 * Depois do cadastro, leva pro banco o que a pessoa respondeu no onboarding:
 * as assinaturas marcadas e com quantos dias de antecedência quer o aviso.
 * Só importa se a conta ainda não tem assinaturas, pra nunca duplicar.
 */
export const useOnboardingImport = (userId: string | undefined, onDone?: () => void) => {
  const running = useRef(false);

  useEffect(() => {
    if (!userId || running.current) return;
    const raw = localStorage.getItem(PENDING_KEY);
    if (!raw) return;
    running.current = true;

    (async () => {
      try {
        const a = JSON.parse(raw) as OnboardingAnswers & { email?: string };
        const { data: auth } = await supabase.auth.getUser();
        // só importa na conta criada com este onboarding
        if (a.email && auth.user?.email && a.email.toLowerCase() !== auth.user.email.toLowerCase()) return;

        // guarda as respostas neste aparelho (também ficam no perfil de login) pra personalizar o painel
        localStorage.setItem(`maisctrl_onboarding_answers_${userId}`, JSON.stringify(a));

        // renda informada vira o ponto de partida do Planejador (sem sobrescrever o que já existe)
        const mid = incomeMid(a.income);
        const budgetKey = `budgetPlanner_${userId}`;
        if (mid && !localStorage.getItem(budgetKey)) {
          localStorage.setItem(budgetKey, JSON.stringify({ income: mid, method: "50_30_20", custom: { needs: 60, wants: 20, savings: 20 } }));
        }

        if (a.remindDays) {
          await supabase.from("user_notification_preferences").upsert(
            { user_id: userId, reminder_days: a.remindDays === 1 ? [1] : [a.remindDays, 1] },
            { onConflict: "user_id" },
          );
        }

        if (a.subs?.length) {
          const { count } = await supabase.from("subscriptions").select("id", { count: "exact", head: true }).eq("user_id", userId);
          if (!count) {
            const rows = a.subs.slice(0, 5).map((s) => ({
              user_id: userId,
              name: s.name,
              value: s.value,
              frequency: "monthly",
              payment_method: a.payment ?? "credit",
              renewal_date: nextDate(s.day),
            }));
            const { error } = await supabase.from("subscriptions").insert(rows);
            if (error) throw error;
            toast.success(`${rows.length} assinatura${rows.length > 1 ? "s" : ""} do seu cadastro já estão no painel.`);
            onDone?.();
          }
        }
        localStorage.removeItem(PENDING_KEY);
      } catch (e) {
        console.error("Onboarding import failed:", e);
      } finally {
        running.current = false;
      }
    })();
  }, [userId, onDone]);
};
