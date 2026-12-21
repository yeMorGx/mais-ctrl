import { tv } from "@/i18n/values";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { ArrowRight } from "lucide-react";
import { isoDay, monthSummary, type Purchase } from "@/lib/purchases";

const brl = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

/** Barras de um ranking (lojas ou categorias). A maior ocupa a largura toda. */
export const RankBars = ({ title, items }: { title: string; items: { name: string; value: number }[] }) => (
  <div>
    <p className="text-[13px] text-muted-foreground">{title}</p>
    <ul className="mt-3 space-y-3">
      {items.map((i) => (
        <li key={i.name}>
          <div className="flex justify-between gap-3 text-sm"><span className="truncate">{i.name}</span><span className="shrink-0 tabular-nums text-muted-foreground">{brl(i.value)}</span></div>
          <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-secondary">
            <div className="h-full rounded-full bg-primary" style={{ width: `${(i.value / items[0].value) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  </div>
);

/** Compras online do mês atual, na Visão geral. Quem nunca registrou compra não vê o bloco. */
export const PurchasesPanel = ({ purchases, onOpen }: { purchases: Purchase[]; onOpen: () => void }) => {
  if (purchases.length === 0) return null;
  const sum = monthSummary(purchases, isoDay().slice(0, 7));
  return (
    <div className="rounded-[20px] bg-card p-6">
      <div className="flex items-center justify-between">
        <h2 className="text-[17px] font-semibold">Compras online</h2>
        <button type="button" onClick={onOpen} className="inline-flex items-center gap-1 text-[13px] font-medium text-primary hover:underline">
          Ver compras <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>
      <p className="mt-4 text-[1.9rem] font-semibold leading-none tracking-tight tabular-nums">{brl(sum.total)}</p>
      <p className="mt-2 text-[13px] text-muted-foreground">
        {sum.count === 0 ? "Nenhuma compra" : sum.count === 1 ? "1 compra" : `${sum.count} compras`} em {format(new Date(), "MMMM", { locale: ptBR })}
      </p>
      {sum.count > 0 && (
        <div className="mt-6 grid gap-6 sm:grid-cols-2">
          <RankBars title="Por loja" items={sum.byStore.slice(0, 3).map((s) => ({ name: s.store, value: s.total }))} />
          <RankBars title="Por categoria" items={sum.byCategory.slice(0, 3).map((c) => ({ name: tv(c.category), value: c.total }))} />
        </div>
      )}
    </div>
  );
};
