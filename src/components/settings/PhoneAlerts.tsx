import { useState } from "react";
import { BatteryCharging, CalendarClock, Fuel, Heart, MapPin, Repeat, Smartphone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import type { NotificationPrefs } from "@/hooks/useNotificationPrefs";
import { phoneDo, usePhone } from "@/hooks/usePhone";
import { Phone, pushOff, savePush } from "@/lib/deviceApp";
import { AppAlerts } from "./AppAlerts";
import { CoupleAlerts, TellPartner } from "./CoupleAlerts";
import { Box, SettingRow } from "./parts";

/** Avisos na barra do celular. Só existe no app Android; no site, some. */
export const usePhoneAlerts = () => {
  const state = usePhone();
  const { toast } = useToast();
  const [off, setOff] = useState(pushOff);
  const [busy, setBusy] = useState(false);
  const change = async (on: boolean) => {
    setBusy(true);
    try {
      if (on && !(await phoneDo(Phone.ask({ what: "notifications" }))).notifications) {
        toast({ title: "Os avisos estão bloqueados", description: "Permita as notificações do MaisCtrl nos ajustes do celular." });
        await Phone.settings();
      } else if (await savePush(on)) setOff(!on);
      else toast({ title: "Não deu para salvar", description: "Confira a internet e tente de novo.", variant: "destructive" });
    } catch { toast({ title: "Não deu para salvar", description: "Confira a internet e tente de novo.", variant: "destructive" }); }
    setBusy(false);
  };
  return { state, busy, on: !!state?.notifications && !off, change };
};
type PhoneStore = ReturnType<typeof usePhoneAlerts>;

export const PhoneChannel = ({ phone }: { phone: PhoneStore }) => phone.state && (
  <SettingRow icon={Smartphone} label="Neste celular" hint="Notificação do app" htmlFor="alert-push">
    <Switch id="alert-push" disabled={phone.busy} checked={phone.on} onCheckedChange={phone.change} />
  </SettingRow>
);

const WHAT = [
  { key: "push_bills", icon: CalendarClock, label: "Contas e faturas", hint: "Antes de vencer, às 8h" },
  { key: "push_subscriptions", icon: Repeat, label: "Renovação de assinatura", hint: "E fim de teste grátis" },
  { key: "push_couple", icon: Heart, label: "+Couple", hint: "Datas, contas, carinhos e o mapa" },
  { key: "push_driver", icon: Fuel, label: "+Driver", hint: "Pagamentos, meta e resumo do dia" },
] as const;

/** O que avisar no celular, e as permissões que mantêm a localização ligada. */
export const PhoneAlerts = ({ phone, prefs, onChange }: { phone: PhoneStore; prefs: NotificationPrefs | null; onChange: (p: Partial<NotificationPrefs>) => void }) => {
  const s = phone.state;
  if (!s) return null;
  const ask = (what: "location" | "background" | "battery") => async () => { const next = await phoneDo(Phone.ask({ what })); if (what !== "battery" && !next[what]) await Phone.settings(); };
  return (
    <>
      <div>
        <h3 className="mb-3 text-[15px] text-muted-foreground">O que avisar no celular</h3>
        <Box className="space-y-3">
          {WHAT.map((w) => (
            <SettingRow key={w.key} icon={w.icon} label={w.label} hint={w.hint} htmlFor={w.key}>
              <Switch id={w.key} disabled={!prefs || !phone.on} checked={!!prefs?.[w.key]} onCheckedChange={(v) => onChange({ [w.key]: v })} />
            </SettingRow>
          ))}
          <CoupleAlerts prefs={prefs} off={!phone.on} onChange={onChange} />
          <AppAlerts prefs={prefs} off={!phone.on} onChange={onChange} />
        </Box>
      </div>
      <div>
        <h3 className="mb-3 text-[15px] text-muted-foreground">Localização no mapa do +Couple e no +Driver</h3>
        <Box className="space-y-3">
          <Allow icon={MapPin} label="Localização" hint={s.location ? "Você liga e para em cada tela" : "Sem ela, o mapa e a contagem de km não funcionam"} done={s.location} onClick={ask("location")} />
          {s.location && <Allow icon={MapPin} label="Permitir o tempo todo" hint="Volta sozinha quando o celular reinicia" done={s.background} onClick={ask("background")} />}
          <Allow icon={BatteryCharging} label="Fora da economia de bateria" hint="Para o celular não fechar o app sozinho" done={s.battery} onClick={ask("battery")} />
          <TellPartner prefs={prefs} onChange={onChange} />
          <button type="button" onClick={() => Phone.settings()} className="min-h-10 text-sm font-medium text-primary hover:underline">Abrir os ajustes do celular</button>
        </Box>
      </div>
    </>
  );
};
const Allow = ({ icon, label, hint, done, onClick }: { icon: typeof MapPin; label: string; hint: string; done: boolean; onClick: () => void }) => (
  <SettingRow icon={icon} label={label} hint={hint}>{done ? <span className="text-sm text-primary">Permitido</span> : <Button type="button" variant="outline" size="sm" className="h-10 rounded-full px-4" onClick={onClick}>Permitir</Button>}</SettingRow>
);
