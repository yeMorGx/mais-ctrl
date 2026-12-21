import { useState } from "react";
import { motion } from "framer-motion";
import { format, parseISO, startOfDay } from "date-fns";
import { ptBR } from "date-fns/locale";
import { ArrowRight, Plus } from "lucide-react";
import { isCredit, type CardSummary, type UserCard } from "@/lib/userCards";
import { cn } from "@/lib/utils";
import { CardStack } from "./CardStack";

const brl = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

/** Bloco "Seus cartões" da Visão geral: a pilha e, embaixo, a fatura do cartão que está na frente. */
export const CardStackPanel = ({ cards, summaryOf, onGo }: {
  cards: UserCard[]; summaryOf: (id: string) => CardSummary; onGo: (tab: string, sub?: string) => void;
}) => {
  const [front, setFront] = useState<UserCard | null>(cards[0] ?? null);
  const shown = cards.find((c) => c.id === front?.id) ?? cards[0];

  if (!shown) {
    return (
      <button type="button" onClick={() => onGo("cards", "mine")}
        className="group block w-full rounded-[20px] bg-card p-5 text-left transition-colors hover:bg-secondary">
        <span className="grid aspect-[1.586] w-full place-items-center rounded-[18px] border border-dashed border-foreground/15">
          <span className="flex flex-col items-center gap-3 px-6 text-center">
            <span className="grid h-11 w-11 place-items-center rounded-full bg-primary text-primary-foreground transition-transform group-hover:scale-105"><Plus className="h-5 w-5" /></span>
            <span className="text-[15px] font-semibold">Cadastrar cartão</span>
            <span className="text-[13px] text-muted-foreground">Só apelido, banco e os 4 últimos números.</span>
          </span>
        </span>
      </button>
    );
  }

  const s = summaryOf(shown.id);
  const late = s.open?.dueDate ? parseISO(s.open.dueDate) < startOfDay(new Date()) : false;
  return (
    <div className="relative z-10 rounded-[20px] bg-card p-5 [overflow-x:clip]">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-[17px] font-semibold">Seus cartões</h2>
        <button type="button" onClick={() => onGo("cards", "mine")} className="inline-flex items-center gap-1 text-[13px] font-medium text-primary hover:underline">
          Gerenciar <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>
      <CardStack cards={cards} onFront={setFront} />
      <div className="mt-4 min-h-[74px]" aria-live="polite">
          <motion.div key={shown.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.22 }}>
            {!isCredit(shown) ? (
              <p className="rounded-2xl bg-secondary/60 px-4 py-3.5 text-[14px] text-muted-foreground">{shown.name} é só débito, então não tem fatura.</p>
            ) : (
              <button type="button" onClick={() => onGo("cards", "bills")}
                className="flex w-full items-center justify-between gap-4 rounded-2xl bg-secondary/60 px-4 py-3 text-left transition-colors hover:bg-secondary">
                <span className="min-w-0">
                  <span className="block truncate text-[13px] text-muted-foreground">
                    {s.open ? `Fatura de ${format(parseISO(s.open.month), "MMMM", { locale: ptBR })}` : "Sem fatura aberta"}
                  </span>
                  <span className="block text-[1.35rem] font-semibold leading-tight tracking-tight tabular-nums">{s.open ? brl(s.open.amount) : "Lançar fatura"}</span>
                </span>
                <span className="shrink-0 text-right text-[13px] leading-snug text-muted-foreground">
                  {s.open?.dueDate ? (
                    <span className={cn("block font-medium", late ? "text-warning" : "text-foreground")}>{late ? "Venceu" : "Vence"} {format(parseISO(s.open.dueDate), "d 'de' MMM", { locale: ptBR })}</span>
                  ) : shown.due_day ? <span className="block">Vence dia {shown.due_day}</span> : null}
                  {s.moreOpen > 0 ? <span className="block">+{s.moreOpen} em aberto</span>
                    : s.installments > 0 ? <span className="block">{brl(s.installments)} em parcelas</span> : null}
                </span>
              </button>
            )}
          </motion.div>
      </div>
    </div>
  );
};
