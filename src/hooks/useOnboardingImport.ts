import { useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import { PENDING_KEY, incomeMid, nextDate, type OnboardingAnswers } from "@/components/onboarding/data";
import { importSignupPhoto } from "@/lib/signupPhoto";

/**
 * Depois do cadastro, leva pro banco o que a pessoa respondeu no onboarding:
 * as assinaturas marcadas, com quantos dias de antecedência quer o aviso e as respostas
 * (renda, guardar, dividir) em user_dashboard_prefs, pra personalizar o painel. A foto vai pro perfil.
 * Só importa se a conta ainda não tem assinaturas, pra nunca duplicar.
 */
export const useOnboardingImport = (userId: string | undefined, onDone?: () => void) => {
  const running = useRef(false);
  const qc = useQueryClient();

  useEffect(() => {
    if (!userId || running.current) return;
    const raw = localStorage.getItem(PENDING_KEY);
    if (!raw) return;
    running.current = true;

    (async () => {
      try {
        const a = JSON.parse(raw) as OnboardingAnswers & { email?: string };
        const { data: auth } = await supabase.auth.getUser();
        // sem conseguir confirmar a conta agora, fica guardado e tenta na próxima vez que o painel abrir
        if (!auth.user) return;
        // só importa na conta criada com este onboarding
        if (a.email && auth.user.email && a.email.toLowerCase() !== auth.user.email.toLowerCase()) return;

        // respostas vão pra user_dashboard_prefs (RLS: só a própria pessoa lê) e ficam neste aparelho como cópia
        const { email: _email, ...answers } = a;
        localStorage.setItem(`maisctrl_onboarding_answers_${userId}`, JSON.stringify(answers));
        const { error: prefsError } = await supabase
          .from("user_dashboard_prefs")
          .upsert({ user_id: userId, answers: { ...answers, at: new Date().toISOString() } as unknown as Json }, { onConflict: "user_id" });
        // se a tabela ainda não existir no banco, segue só com a cópia local
        if (prefsError) console.warn("user_dashboard_prefs:", prefsError.message);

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

        // Por último: sem a foto, o resto do cadastro continua valendo.
        const photo = await importSignupPhoto(auth.user).catch((e) => { console.error("Signup photo failed:", e); return "failed" as const; });
        if (photo === true) await qc.invalidateQueries({ queryKey: ["profile"] });
        else if (photo === false) toast.error("A foto do cadastro não foi aceita. Você pode escolher outra no perfil.");
        else if (photo === "failed") toast.error("Não deu para salvar a foto do cadastro. Escolha de novo no perfil.");
      } catch (e) {
        console.error("Onboarding import failed:", e);
      } finally {
        running.current = false;
      }
    })();
  }, [userId, onDone, qc]);
};
