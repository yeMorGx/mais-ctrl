import { useState } from "react";
import { Link } from "react-router-dom";
import { Mail, Phone } from "lucide-react";
import { pathTo } from "@/components/dashboard/shell/sections";
import { WhatsAppIcon } from "@/components/icons/WhatsAppIcon";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { useAuth } from "@/hooks/useAuth";
import { useNotificationPrefs, type NotificationPrefs } from "@/hooks/useNotificationPrefs";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";
import { PhoneAlerts, PhoneChannel, usePhoneAlerts } from "./PhoneAlerts";
import { Box, Panel, SettingRow } from "./parts";

const DAYS = [7, 3, 2, 1];
const CHANNEL: Record<string, string> = { email: "E-mail", sms: "SMS", whatsapp: "WhatsApp", push: "Neste celular" };
type Result = { channel: string; success: boolean };

export const AlertsPanel = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const { prefs, failed, save } = useNotificationPrefs();
  const phone = usePhoneAlerts();
  const [testing, setTesting] = useState(false);
  const [results, setResults] = useState<Result[]>([]);

  const change = async (patch: Partial<NotificationPrefs>) => {
    setResults([]);
    try { await save(patch); }
    catch { toast({ title: "Não deu para salvar", description: "Confira a internet e tente de novo.", variant: "destructive" }); }
  };

  const test = async () => {
    if (!prefs || !user?.email) return;
    setTesting(true); setResults([]);
    try {
      const { data: profile } = await supabase.from("profiles").select("full_name").eq("id", user.id).maybeSingle();
      const { data, error } = await supabase.functions.invoke("send-test-notification", {
        body: {
          channels: { email: prefs.email_enabled, sms: prefs.sms_enabled, whatsapp: prefs.whatsapp_enabled, push: phone.on },
          email: user.email, phone_number: prefs.phone_number ?? "", name: profile?.full_name || "Cliente",
        },
      });
      if (error) throw error;
      setResults(data?.results ?? []);
    } catch { toast({ title: "Não deu para enviar o teste", description: "Tente de novo daqui a pouco.", variant: "destructive" }); }
    finally { setTesting(false); }
  };

  if (failed) return <Panel title="Avisos"><Box><p className="text-sm text-muted-foreground">Não deu para carregar agora.</p></Box></Panel>;
  const noPhone = !!prefs && !prefs.phone_number;
  const any = !!prefs && (prefs.email_enabled || prefs.sms_enabled || prefs.whatsapp_enabled || phone.on);
  const phoneHint = noPhone ? <Link to={pathTo("account", "profile")} className="text-primary hover:underline">Cadastre o telefone no Perfil</Link> : prefs?.phone_number;

  return (
    <Panel title="Avisos" hint="Lembretes do que vai vencer. No celular, chegam espalhados ao longo do dia. Os outros saem às 8h.">
      <Box className="space-y-3">
        <PhoneChannel phone={phone} />
        <SettingRow icon={Mail} label="E-mail" hint={<span className="block truncate">{user?.email}</span>} htmlFor="alert-email">
          <Switch id="alert-email" disabled={!prefs} checked={!!prefs?.email_enabled} onCheckedChange={(v) => change({ email_enabled: v })} />
        </SettingRow>
        <SettingRow icon={Phone} label="SMS" hint={phoneHint} htmlFor="alert-sms">
          <Switch id="alert-sms" disabled={!prefs || (noPhone && !prefs.sms_enabled)} checked={!!prefs?.sms_enabled} onCheckedChange={(v) => change({ sms_enabled: v })} />
        </SettingRow>
        <SettingRow icon={WhatsAppIcon} label="WhatsApp" hint={phoneHint} htmlFor="alert-whatsapp">
          <Switch id="alert-whatsapp" disabled={!prefs || (noPhone && !prefs.whatsapp_enabled)} checked={!!prefs?.whatsapp_enabled} onCheckedChange={(v) => change({ whatsapp_enabled: v })} />
        </SettingRow>
      </Box>
      <PhoneAlerts phone={phone} prefs={prefs} onChange={change} />
      <Box>
        <p id="alert-days" className="text-[15px] font-medium">Quantos dias antes</p>
        <div role="group" aria-labelledby="alert-days" className="mt-3 flex flex-wrap gap-2">
          {DAYS.map((d) => {
            const on = !!prefs?.reminder_days.includes(d);
            return (
              <button key={d} type="button" aria-pressed={on} disabled={!prefs}
                onClick={() => change({ reminder_days: on ? prefs!.reminder_days.filter((x) => x !== d) : [...prefs!.reminder_days, d].sort((a, b) => b - a) })}
                className={cn("min-h-11 rounded-full px-4 text-sm font-medium transition-colors", on ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground hover:text-foreground")}>
                {d === 1 ? "1 dia" : `${d} dias`}
              </button>
            );
          })}
        </div>
        {prefs && !prefs.reminder_days.length && <p className="mt-3 text-sm text-muted-foreground">Sem nenhum dia marcado, você não recebe aviso antes do vencimento.</p>}
      </Box>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <Button variant="outline" className="rounded-full" disabled={!any || testing} onClick={test}>{testing ? "Enviando..." : "Enviar um teste"}</Button>
        <div role="status" className="flex flex-wrap gap-x-4 text-sm">
          {results.map((r) => <span key={r.channel} className={r.success ? "text-primary" : "text-destructive"}>{CHANNEL[r.channel] ?? r.channel}: {r.success ? "enviado" : "não foi enviado"}</span>)}
        </div>
      </div>
    </Panel>
  );
};
