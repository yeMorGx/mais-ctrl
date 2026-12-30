import { useRef } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

// Colunas novas ainda fora dos tipos gerados.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabase as any;
export type AlertGoals = { driver_day?: number; net_worth?: number; invest_day?: number; oil_km?: number };
export type NotificationPrefs = { email_enabled: boolean; sms_enabled: boolean; whatsapp_enabled: boolean; phone_number: string | null; reminder_days: number[]; push_bills: boolean; push_subscriptions: boolean; push_couple: boolean; push_driver: boolean; push_off: string[]; alert_goals: AlertGoals; tell_where: boolean };
/** O mesmo que o servidor usa para quem nunca mexeu nos avisos. */
const DEFAULTS: NotificationPrefs = { email_enabled: true, sms_enabled: false, whatsapp_enabled: false, phone_number: null, reminder_days: [7, 3, 2, 1], push_bills: true, push_subscriptions: true, push_couple: true, push_driver: false, push_off: [], alert_goals: {}, tell_where: false };

/** Avisos de vencimento. Cada mudança é salva na hora; se falhar, a tela volta ao que está salvo. */
export const useNotificationPrefs = () => {
  const { user } = useAuth();
  const qc = useQueryClient();
  const key = ["notification-prefs", user?.id];
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const query = useQuery({
    queryKey: key, enabled: !!user?.id,
    queryFn: async (): Promise<NotificationPrefs> => {
      const { data, error } = await db.from("user_notification_preferences")
        .select("email_enabled, sms_enabled, whatsapp_enabled, phone_number, reminder_days, push_bills, push_subscriptions, push_couple, push_driver, push_off, tell_where, alert_goals").eq("user_id", user!.id).maybeSingle();
      if (error) throw error;
      return data ? { ...data, reminder_days: data.reminder_days ?? DEFAULTS.reminder_days } : DEFAULTS;
    },
  });

  const save = async (patch: Partial<NotificationPrefs>) => {
    await qc.cancelQueries({ queryKey: key });
    // Vai a linha inteira: quem ainda não tem uma recebe o que a tela mostra. Se nada carregou, só a mudança, para não apagar o que está salvo.
    const loaded = qc.getQueryData<NotificationPrefs>(key);
    const row = loaded ? { ...loaded, ...patch } : patch;
    if (loaded) qc.setQueryData<NotificationPrefs>(key, { ...loaded, ...patch });
    // Em fila: dois toques seguidos chegam ao banco na ordem certa.
    const run = queue.current.catch(() => {}).then(async () => {
      const { error } = await db.from("user_notification_preferences").upsert({ user_id: user!.id, ...row }, { onConflict: "user_id" });
      if (error) throw error;
    });
    queue.current = run;
    try { await run; if (!loaded) await qc.invalidateQueries({ queryKey: key }); } catch (e) { await qc.invalidateQueries({ queryKey: key }); throw e; }
  };
  return { prefs: query.data ?? null, failed: query.isError, save };
};
