import { useRef } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

export type NotificationPrefs = { email_enabled: boolean; sms_enabled: boolean; whatsapp_enabled: boolean; phone_number: string | null; reminder_days: number[] };
/** O mesmo que o servidor usa para quem nunca mexeu nos avisos. */
const DEFAULTS: NotificationPrefs = { email_enabled: true, sms_enabled: false, whatsapp_enabled: false, phone_number: null, reminder_days: [7, 3, 2, 1] };

/** Avisos de vencimento. Cada mudança é salva na hora; se falhar, a tela volta ao que está salvo. */
export const useNotificationPrefs = () => {
  const { user } = useAuth();
  const qc = useQueryClient();
  const key = ["notification-prefs", user?.id];
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const query = useQuery({
    queryKey: key, enabled: !!user?.id,
    queryFn: async (): Promise<NotificationPrefs> => {
      const { data, error } = await supabase.from("user_notification_preferences")
        .select("email_enabled, sms_enabled, whatsapp_enabled, phone_number, reminder_days").eq("user_id", user!.id).maybeSingle();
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
      const { error } = await supabase.from("user_notification_preferences").upsert({ user_id: user!.id, ...row }, { onConflict: "user_id" });
      if (error) throw error;
    });
    queue.current = run;
    try { await run; if (!loaded) await qc.invalidateQueries({ queryKey: key }); } catch (e) { await qc.invalidateQueries({ queryKey: key }); throw e; }
  };
  return { prefs: query.data ?? null, failed: query.isError, save };
};
