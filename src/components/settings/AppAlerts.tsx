import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import type { AlertGoals, NotificationPrefs } from "@/hooks/useNotificationPrefs";
import { cn } from "@/lib/utils";
import { SettingRow } from "./parts";

type Item = [key: string, label: string, hint: string];
const GROUPS: { title: string; list: Item[] }[] = [
  { title: "Meu espaço", list: [
    ["me_salary", "Salário", "No dia em que cai"], ["me_today", "Contas de hoje", "Quanto sai, quando são duas ou mais"], ["me_summary", "Resumos", "Da semana e do mês"],
    ["me_closed", "Mês fechado", "Quando ficou tudo pago"], ["me_more", "Gastou mais", "Comparado ao mês anterior"], ["me_less", "Gastou menos", "Um parabéns no começo do mês"],
    ["me_over", "Contas acima da renda", "No começo do mês"], ["me_task", "Tarefa do dia", "O que você marcou para hoje"], ["me_debt", "Dia de cobrar", "Quem deve para você"],
    ["me_invoice", "Fatura fechou", "Com o valor"], ["me_bestday", "Melhor dia do cartão", "Logo depois do fechamento"], ["me_limit", "Limite quase no fim", "Acima de 90%"],
    ["me_lastpart", "Última parcela", "Quando a compra termina"], ["me_pricier", "Assinatura mais cara", "10 dias antes de mudar"], ["me_unused", "Assinatura sem uso", "Uma pergunta por mês"],
    ["me_similar", "Assinaturas parecidas", "Duas do mesmo tipo"], ["me_arrives", "Compra chegando", "Na data que você informar"], ["me_return", "Prazo de devolução", "Antes de acabar"],
    ["me_statement", "Importar extrato", "Depois de um mês parado"], ["me_tip", "Dica da semana", "Às quartas"], ["me_away", "Faz dias sem abrir", "Só se houver conta vencendo"],
  ] },
  { title: "+Share", list: [
    ["sh_invite", "Convites", "Recebido e aceito"], ["sh_due", "Sua parte vence", "Na véspera"], ["sh_paid", "Alguém pagou", "Quando marcam o pagamento"],
    ["sh_late", "Alguém atrasado", "No dia seguinte ao vencimento"], ["sh_remind", "Lembrete da sua parte", "Se você não marcou que pagou"], ["sh_all", "Todos pagaram", "O mês acertado"],
    ["sh_price", "Valor mudou", "Na hora"], ["sh_left", "Alguém saiu", "A vaga e a divisão"], ["sh_pending", "Convite sem resposta", "Depois de 3 dias"],
  ] },
  { title: "+Invest", list: [
    ["in_target", "Preço-alvo", "Quando o ativo chega"], ["in_move", "Alta ou queda forte", "5% ou mais no dia"], ["in_market", "Bolsa abriu e fechou", "Com a sua carteira"],
    ["in_week", "Resumo da sexta", "A semana da carteira"], ["in_dividend", "Provento caiu", "No dia do pagamento"], ["in_exdate", "Data com", "Último dia para receber"],
    ["in_record", "Recorde da carteira", "O maior valor até hoje"], ["in_goal", "Meta de patrimônio", "Quando você chega lá"], ["in_contrib", "Dia de aportar", "No dia que você escolher"],
    ["in_maturity", "Renda fixa vencendo", "7 dias antes e no dia"],
  ] },
  { title: "+Driver", list: [
    ["dr_goal", "Meta do dia", "Perto e batida"], ["dr_day", "Resumo do dia", "Ganho, gasto e sobra, às 21h"], ["dr_fuel", "Combustível baixou", "Na sua cidade"],
    ["dr_oil", "Troca de óleo", "Pelos km rodados"], ["dr_bestday", "Melhor dia para rodar", "Às segundas"],
  ] },
  { title: "Conta", list: [
    ["ac_login", "Entrada em outro celular", "Na hora"], ["ac_plan", "Pagamento do plano", "Se não passar"], ["ac_news", "Novidades", "Quando sai algo novo"], ["ac_recap", "Recap", "Quando ficar pronto"],
  ] },
];
const GOALS: [key: keyof AlertGoals, group: string, label: string, hint: string, max: number][] = [
  ["invest_day", "+Invest", "Dia de aportar", "De 1 a 31", 31], ["net_worth", "+Invest", "Meta de patrimônio", "Em reais", 1e9],
  ["driver_day", "+Driver", "Meta do dia", "Em reais", 1e6], ["oil_km", "+Driver", "Trocar o óleo a cada", "Em km", 1e6],
];

/** Os botões dos outros avisos do celular, por área, com as metas que alguns precisam. */
export const AppAlerts = ({ prefs, off, onChange }: { prefs: NotificationPrefs | null; off: boolean; onChange: (p: Partial<NotificationPrefs>) => void }) => {
  const [open, setOpen] = useState<string | null>(null);
  const muted = prefs?.push_off ?? [];
  return (
    <div>
      {GROUPS.map((g) => (
        <div key={g.title} className="border-t border-foreground/10">
          <button type="button" aria-expanded={open === g.title} onClick={() => setOpen(open === g.title ? null : g.title)} className="flex min-h-12 w-full items-center justify-between gap-3 text-left text-[15px] font-medium text-primary">
            {`Avisos: ${g.title}`}<ChevronDown className={cn("h-5 w-5 shrink-0 transition-transform", open === g.title && "rotate-180")} />
          </button>
          {open === g.title && (
            <div className="space-y-3 pb-4">
              {GOALS.filter((x) => x[1] === g.title).map(([key, , label, hint, max]) => (
                <SettingRow key={key} label={label} hint={hint} htmlFor={`goal-${key}`}>
                  <Input id={`goal-${key}`} type="number" inputMode="numeric" min={1} max={max} disabled={!prefs} className="h-11 w-28 text-right" defaultValue={prefs?.alert_goals?.[key] ?? ""}
                    onBlur={(e) => {
                      const v = Math.min(max, Math.max(0, Number(e.target.value) || 0));
                      if (v !== (prefs?.alert_goals?.[key] ?? 0)) { const next = { ...prefs?.alert_goals }; if (v) next[key] = v; else delete next[key]; onChange({ alert_goals: next }); }
                    }} />
                </SettingRow>
              ))}
              {g.list.map(([key, label, hint]) => (
                <SettingRow key={key} label={label} hint={hint} htmlFor={key}>
                  <Switch id={key} disabled={!prefs || off || (key.startsWith("dr_") && !prefs.push_driver)} checked={!muted.includes(key)} onCheckedChange={(v) => onChange({ push_off: v ? muted.filter((x) => x !== key) : [...muted, key] })} />
                </SettingRow>
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  );
};
