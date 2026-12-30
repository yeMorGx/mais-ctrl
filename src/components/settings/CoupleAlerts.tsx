import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Briefcase, ChevronDown, Navigation } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { useAuth } from "@/hooks/useAuth";
import { useMyPlace } from "@/hooks/useMyPlace";
import type { NotificationPrefs } from "@/hooks/useNotificationPrefs";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";
import type { Kind } from "../../../supabase/functions/_shared/coupleAlerts";
import { SettingRow } from "./parts";

// Tabela nova, ainda fora dos tipos gerados.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabase as any;

const GROUPS: { title: string; list: { key: Kind; label: string; hint: string }[] }[] = [
  { title: "Datas e encontros", list: [
    { key: "anniversary", label: "Aniversário de namoro", hint: "Na véspera e no dia" },
    { key: "birthday", label: "Aniversário do par", hint: "7 dias antes, na véspera e no dia" },
    { key: "plans", label: "Encontros e compromissos", hint: "Na véspera e no dia" },
    { key: "after", label: "Como foi o encontro", hint: "Na manhã seguinte" },
    { key: "milestone", label: "Marcos", hint: "100, 500, 1.000 dias juntos" },
    { key: "holiday", label: "Datas do ano", hint: "Namorados, Natal e Ano Novo" },
    { key: "memory", label: "Lembranças", hint: "Há 1 ano vocês foram neste lugar" },
    { key: "nodate", label: "Tempo sem encontro", hint: "Depois de 3 semanas, com uma ideia" },
    { key: "morning", label: "Bom dia", hint: "Os dias juntos, quando não há outro aviso" },
  ] },
  { title: "Casa e dinheiro", list: [
    { key: "bill", label: "Conta vencendo", hint: "Na véspera e no dia" },
    { key: "paid", label: "Conta paga pelo par", hint: "Na hora" },
    { key: "settle", label: "Acerto do mês", hint: "No dia 1, quem passa quanto" },
    { key: "dream", label: "Sonhos", hint: "Sonho novo, dinheiro guardado, metade e completo" },
  ] },
  { title: "De um para o outro", list: [
    { key: "hug", label: "Pensando em você", hint: "Quando o par manda um carinho" },
    { key: "gift", label: "Presente", hint: "Sem contar o que é" },
    { key: "wish", label: "Desejo novo", hint: "O que o par colocou na lista" },
    { key: "place", label: "Lugar novo", hint: "Para você dizer se também quer" },
    { key: "joined", label: "Par entrou no +Couple", hint: "Quando aceita o convite" },
  ] },
  { title: "No mapa", list: [
    { key: "arrive", label: "Par chegou", hint: "Em casa ou no trabalho" },
    { key: "left", label: "Par saiu do trabalho", hint: "Só se o par deixou avisar" },
    { key: "near", label: "Vocês estão perto", hint: "Só se os dois deixaram avisar" },
    { key: "battery", label: "Par com pouca bateria", hint: "Abaixo de 15%" },
  ] },
];

/** O que cada um recebe do par, e o que deixa o par saber. */
export const CoupleAlerts = ({ prefs, off, onChange }: { prefs: NotificationPrefs | null; /** Avisos desligados neste celular. */ off: boolean; onChange: (p: Partial<NotificationPrefs>) => void }) => {
  const [open, setOpen] = useState(false);
  const muted = prefs?.push_off ?? [];
  return (
    <div className="space-y-3">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex min-h-11 w-full items-center justify-between gap-3 text-left text-[15px] font-medium text-primary">
        Escolher os avisos do +Couple<ChevronDown className={cn("h-5 w-5 shrink-0 transition-transform", open && "rotate-180")} />
      </button>
      {open && GROUPS.map((g) => (
        <div key={g.title} className="space-y-3 border-t border-foreground/10 pt-4">
          <h4 className="text-[13px] text-muted-foreground">{g.title}</h4>
          {g.list.map((k) => (
            <SettingRow key={k.key} label={k.label} hint={k.hint} htmlFor={`couple-${k.key}`}>
              <Switch id={`couple-${k.key}`} disabled={!prefs || off || !prefs.push_couple} checked={!muted.includes(k.key)} onCheckedChange={(v) => onChange({ push_off: v ? muted.filter((x) => x !== k.key) : [...muted, k.key] })} />
            </SettingRow>
          ))}
        </div>
      ))}
    </div>
  );
};

/** Aceite da pessoa: sem ele, o par não recebe nada sobre onde ela está. */
export const TellPartner = ({ prefs, onChange }: { prefs: NotificationPrefs | null; onChange: (p: Partial<NotificationPrefs>) => void }) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const { locate } = useMyPlace();
  const qc = useQueryClient(), key = ["user-work", user?.id];
  const [busy, setBusy] = useState(false);
  const { data: work } = useQuery({ queryKey: key, enabled: !!user?.id && !!prefs?.tell_where, queryFn: async () => { const { data, error } = await db.from("user_work").select("lat").maybeSingle(); if (error) throw error; return !!data; } });
  const run = async (job: () => Promise<{ error: unknown }>, done: string) => {
    const { error } = await job();
    if (error) toast({ title: "Não deu para salvar", description: "Confira a internet e tente de novo.", variant: "destructive" });
    else { toast({ title: done }); await qc.invalidateQueries({ queryKey: key }); }
  };
  const here = async () => {
    setBusy(true);
    const at = await locate();
    if (typeof at === "string") toast({ title: "Não achei onde você está", description: at === "denied" ? "Permita a localização nos ajustes do celular." : "Ligue o GPS e tente de novo.", variant: "destructive" });
    else if (at.accuracy > 150) toast({ title: "O sinal está fraco", description: "Chegue perto de uma janela e tente de novo.", variant: "destructive" });
    else await run(() => db.from("user_work").upsert({ user_id: user!.id, lat: at.lat, lng: at.lng }), "Trabalho salvo");
    setBusy(false);
  };
  return (
    <>
      <SettingRow icon={Navigation} label="Contar ao par quando eu chegar" hint="Em casa ou no trabalho, ao sair do trabalho, perto do par e com pouca bateria" htmlFor="tell-where">
        <Switch id="tell-where" disabled={!prefs} checked={!!prefs?.tell_where} onCheckedChange={(v) => onChange({ tell_where: v })} />
      </SettingRow>
      {prefs?.tell_where && (
        <SettingRow icon={Briefcase} label="Meu trabalho" hint={work ? "Marcado. Só você vê o lugar" : "Estando lá, toque para marcar"}>
          {work ? <Button type="button" variant="ghost" size="sm" className="h-10 rounded-full px-4" onClick={() => run(() => db.from("user_work").delete().eq("user_id", user!.id), "Trabalho apagado")}>Apagar</Button>
            : <Button type="button" variant="outline" size="sm" className="h-10 rounded-full px-4" disabled={busy} onClick={here}>{busy ? "Procurando..." : "Estou aqui"}</Button>}
        </SettingRow>
      )}
    </>
  );
};
