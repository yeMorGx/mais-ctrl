import { useEffect, useState } from "react";
import { Bell, Car, MapPin, type LucideIcon } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { phoneDo } from "@/hooks/usePhone";
import { isNativeApp } from "@/lib/native";
import { Phone, savePush } from "@/lib/deviceApp";

const ASKED = "ctrl.phone.asked";
export const phoneAsked = () => { if (!isNativeApp()) return true; try { return localStorage.getItem(ASKED) === "1"; } catch { return true; } };

/** Primeira vez no app: a pessoa escolhe o que ele pode usar, antes das perguntas do Android. */
export const PhoneWelcome = ({ couple, onDone }: { /** Tem um par no Couple: ligar a localização leva ao mapa, onde está o aceite. */ couple: boolean; onDone: () => void }) => {
  const navigate = useNavigate();
  const [on, setOn] = useState({ alerts: true, couple: false, driver: false });
  const [busy, setBusy] = useState(false);
  useEffect(() => { document.body.style.overflow = "hidden"; return () => { document.body.style.overflow = ""; }; }, []);
  const finish = () => { try { localStorage.setItem(ASKED, "1"); } catch { /* pergunta de novo na próxima */ } onDone(); };
  const go = async () => {
    setBusy(true);
    try {
      if (on.alerts) { const s = await phoneDo(Phone.ask({ what: "notifications" })); if (s.notifications) await savePush(true); }
      else await savePush(false);
      if (on.couple || on.driver) await phoneDo(Phone.ask({ what: "location" }));
    } catch { /* o resto do app funciona igual */ }
    finish();
    if (on.couple && couple) navigate("/mais2/lugares?ligar=1");
  };
  return (
    <div role="dialog" aria-modal="true" aria-labelledby="phone-title" className="fixed inset-0 z-[70] flex flex-col overflow-y-auto bg-background px-4 pb-[calc(20px+env(safe-area-inset-bottom))] pt-[calc(16px+env(safe-area-inset-top))]">
      <div className="mx-auto flex w-full max-w-[460px] flex-1 flex-col">
        <Logo />
        <h1 id="phone-title" className="mt-9 text-[1.8rem] font-semibold leading-[1.12] tracking-tight">O que o app pode usar no seu celular</h1>
        <p className="mt-2 text-[15px] text-muted-foreground">Você escolhe agora e muda quando quiser em Configurações.</p>
        <div className="mt-6 space-y-5 rounded-[20px] bg-card p-5">
          <Choice id="ph-alerts" icon={Bell} title="Avisos no celular" text="Conta perto de vencer, renovação e recado do seu par" on={on.alerts} set={(alerts) => setOn({ ...on, alerts })} />
          <Choice id="ph-couple" icon={MapPin} title="Localização no Couple" text="Você e seu par se veem no mapa, mesmo com o app fechado" on={on.couple} set={(v) => setOn({ ...on, couple: v })} />
          <Choice id="ph-driver" icon={Car} title="Localização no +Driver" text="Conta os km e as horas enquanto você roda" on={on.driver} set={(driver) => setOn({ ...on, driver })} />
        </div>
        <p className="mt-4 text-[14px] leading-relaxed text-muted-foreground">O Android pergunta de novo ao confirmar cada uma. Sem permitir, o resto do app funciona igual.</p>
        <div className="mt-auto pt-8">
          <Button type="button" disabled={busy} onClick={go} className="h-[52px] w-full rounded-full text-[16px] font-semibold">Continuar</Button>
          <Button type="button" variant="ghost" disabled={busy} onClick={finish} className="mt-1 h-12 w-full rounded-full text-[15px] text-muted-foreground">Agora não</Button>
        </div>
      </div>
    </div>
  );
};

const Choice = ({ id, icon: Icon, title, text, on, set }: { id: string; icon: LucideIcon; title: string; text: string; on: boolean; set: (v: boolean) => void }) => (
  <label htmlFor={id} className="flex items-center gap-4">
    <Icon className="h-5 w-5 shrink-0 text-muted-foreground" aria-hidden />
    <span className="min-w-0 flex-1"><span className="block text-[15.5px] font-medium">{title}</span><span className="mt-0.5 block text-[14px] leading-snug text-muted-foreground">{text}</span></span>
    <Switch id={id} checked={on} onCheckedChange={set} />
  </label>
);
