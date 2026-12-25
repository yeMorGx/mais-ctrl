import { coupleCtx, fromInvestment } from "@/lib/coupleOffer";
import { useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, ListOrdered, MoreHorizontal, Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import type { Wallet, WalletAsset } from "@/hooks/useWallet";
import { brl, INVESTMENT_TYPES, typeInfo } from "@/lib/investments";
import { resultOf, usesTrades } from "@/lib/wallet";
import { cn } from "@/lib/utils";
import { AssetLogo } from "../AssetLogo";
import { Pct } from "./WalletSummary";

const share = (n: number) => `${n.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`;
const qty = (n: number) => n.toLocaleString("pt-BR", { maximumFractionDigits: 8 });
export type AssetAction = "trades" | "trade" | "edit" | "remove" | "open";

/** Um bloco por tipo, que abre e fecha, com os totais do tipo e a meta. */
export const WalletGroups = ({ wallet, onAction }: { wallet: Wallet; onAction: (what: AssetAction, asset: WalletAsset) => void }) => {
  const total = wallet.items.reduce((s, i) => s + i.value, 0);
  const active = wallet.items.filter((i) => !usesTrades(i.type) || Number(i.quantity) > 0);
  const ended = wallet.items.filter((i) => !active.includes(i));
  const groups = INVESTMENT_TYPES.map((t) => ({ type: t.id, items: active.filter((i) => typeInfo(i.type).id === t.id), target: wallet.targets.find((x) => x.type === t.id)?.pct ?? null }))
    .filter((g) => g.items.length > 0 || g.target != null);

  return (
    <div className="space-y-3">
      {groups.map((g, i) => <Group key={g.type} {...g} title={typeInfo(g.type).label} color={typeInfo(g.type).color} startOpen={i === 0 || groups.length <= 3} total={total} wallet={wallet} onAction={onAction} />)}
      {ended.length > 0 && <Group type="ended" title="Já vendidos" color="hsl(0 0% 45%)" items={ended} target={null} startOpen={false} total={0} wallet={wallet} onAction={onAction} />}
    </div>
  );
};

const Stat = ({ label, children, className }: { label: string; children: ReactNode; className?: string }) => (
  <span className={cn("block text-right", className)}><span className="block text-[12px] text-muted-foreground">{label}</span><span className="mt-0.5 block text-[14.5px] font-medium tabular-nums">{children}</span></span>
);
const COLS = "lg:grid-cols-[minmax(0,1.7fr)_repeat(5,minmax(0,1fr))_2.25rem]";

const Group = ({ title, color, items, target, startOpen, total, wallet, onAction }: {
  type: string; title: string; color: string; items: WalletAsset[]; target: number | null; startOpen: boolean; total: number; wallet: Wallet;
  onAction: (what: AssetAction, asset: WalletAsset) => void;
}) => {
  const [open, setOpen] = useState(startOpen && items.length > 0);
  const r = resultOf(items, wallet.tradesOf, wallet.incomes);
  const pct = total > 0 ? (r.value / total) * 100 : 0;
  return (
    <section className="rounded-[20px] bg-card">
      <button type="button" aria-expanded={open} disabled={items.length === 0} onClick={() => setOpen(!open)}
        className={cn("grid w-full grid-cols-[minmax(0,1fr)_auto_2.25rem] items-center gap-3 px-5 py-4 text-left", COLS)}>
        <span className="flex min-w-0 items-center gap-3">
          <span className="h-9 w-1.5 shrink-0 rounded-full" style={{ background: color }} />
          <span className="min-w-0"><span className="block truncate text-[17px] font-semibold">{title}</span><span className="block text-[12.5px] text-muted-foreground">{items.length} {items.length === 1 ? "ativo" : "ativos"}</span></span>
        </span>
        <Stat label="Valor total" className="lg:col-start-3">{brl(r.value)}</Stat>
        <Stat label="Variação" className="hidden lg:block">{r.value > 0 ? <Pct value={r.changePct} /> : "—"}</Stat>
        <Stat label="Rentabilidade" className="hidden lg:block"><Pct value={r.returnPct} /></Stat>
        <Stat label={target != null ? "Na carteira / meta" : "Na carteira"} className="hidden lg:block">{share(pct)}{target != null && <span className="text-muted-foreground"> / {share(target)}</span>}</Stat>
        <span className={cn("grid h-9 w-9 place-items-center rounded-full bg-secondary transition-transform duration-200", open && "rotate-180", items.length === 0 && "opacity-0")}><ChevronDown className="h-4 w-4" /></span>
        {target != null && (
          <span className="col-span-full mt-1 block" role="img" aria-label={`${share(pct)} da carteira, meta de ${share(target)}`}>
            <span className="relative block h-1.5 rounded-full bg-secondary">
              <span className="absolute inset-y-0 left-0 rounded-full" style={{ width: `${Math.min(100, pct)}%`, background: color }} />
              <span className="absolute -inset-y-1 w-0.5 rounded-full bg-foreground" style={{ left: `${Math.min(99.6, target)}%` }} />
            </span>
            <span className="mt-1.5 block text-[12.5px] text-muted-foreground lg:hidden">{share(pct)} da carteira, meta de {share(target)}</span>
          </span>
        )}
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.22, ease: [0.3, 0, 0.2, 1] }} className="overflow-hidden">
            <div className={cn("hidden gap-3 px-5 pb-1 pt-1 text-right text-[12px] text-muted-foreground lg:grid", COLS)}>
              <span className="text-left">Ativo</span><span>Quantidade</span><span>Preço médio</span><span>Preço atual</span><span>Valor</span><span>Rentabilidade</span><span />
            </div>
            <ul className="px-2 pb-2">
              {items.map((i) => <Row key={i.id} item={i} wallet={wallet} onAction={onAction} />)}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
};

const Row = ({ item, wallet, onAction }: { item: WalletAsset; wallet: Wallet; onAction: (what: AssetAction, asset: WalletAsset) => void }) => {
  const traded = usesTrades(item.type);
  const trades = wallet.tradesOf(item.id);
  const r = resultOf([item], wallet.tradesOf, wallet.incomes);
  const q = Number(item.quantity) || 0;
  const canOpen = typeInfo(item.type).pricing === "market" && !!item.ticker;
  const rate = item.rate_mode && item.rate_value != null
    ? { cdi: `${item.rate_value}% do CDI`, selic: `${item.rate_value}% da Selic`, pre: `${item.rate_value}% ao ano`, ipca: `IPCA + ${item.rate_value}%` }[item.rate_mode].replace(".", ",") : null;
  const small = traded ? (q > 0 ? `${qty(q)} · médio ${brl(r.cost / q)}` : "Vendido") : [rate, item.institution].filter(Boolean).join(" · ") || "Valor digitado";
  return (
    <li {...coupleCtx(fromInvestment(item, item.value))} className={cn("grid grid-cols-[minmax(0,1fr)_auto_2.25rem] items-center gap-3 rounded-2xl px-3 py-2.5 transition-colors hover:bg-secondary/40", COLS)}>
      <button type="button" disabled={!canOpen} onClick={() => onAction("open", item)} className="flex min-w-0 items-center gap-3 text-left disabled:cursor-default">
        <AssetLogo item={item} />
        <span className="min-w-0">
          <span className="block truncate text-[15px] font-medium">{item.name}</span>
          <span className={cn("block truncate text-[12.5px] text-muted-foreground", traded && "lg:hidden")}>{small}</span>
          {traded && <span className="hidden truncate text-[12.5px] text-muted-foreground lg:block">{item.quote?.changePct != null && q > 0 ? `Hoje ${item.quote.changePct >= 0 ? "+" : ""}${item.quote.changePct.toLocaleString("pt-BR", { maximumFractionDigits: 2 })}%` : item.institution ?? ""}</span>}
        </span>
      </button>
      <span className="hidden text-right text-[14px] tabular-nums lg:block">{traded ? qty(q) : "—"}</span>
      <span className="hidden text-right text-[14px] tabular-nums lg:block">{traded && q > 0 ? brl(r.cost / q) : "—"}</span>
      <span className="hidden text-right text-[14px] tabular-nums lg:block">{traded && item.quote?.price != null ? brl(item.quote.price) : "—"}</span>
      <span className="text-right">
        <span className="block text-[14.5px] font-semibold tabular-nums">{brl(item.value)}</span>
        <Pct value={r.returnPct} className="text-[12.5px] lg:hidden" />
      </span>
      <span className="hidden text-right text-[14px] lg:block"><Pct value={r.returnPct} /></span>
      <DropdownMenu>
        <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" className="h-9 w-9 text-muted-foreground" aria-label={`Opções de ${item.name}`}><MoreHorizontal className="h-4 w-4" /></Button></DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {traded && <DropdownMenuItem className="cursor-pointer" onClick={() => onAction("trade", item)}><Plus className="mr-2 h-4 w-4" />Compra ou venda</DropdownMenuItem>}
          {traded && <DropdownMenuItem className="cursor-pointer" onClick={() => onAction("trades", item)}><ListOrdered className="mr-2 h-4 w-4" />Lançamentos ({trades.length})</DropdownMenuItem>}
          <DropdownMenuItem className="cursor-pointer" onClick={() => onAction("edit", item)}><Pencil className="mr-2 h-4 w-4" />Editar</DropdownMenuItem>
          <DropdownMenuItem className="cursor-pointer text-destructive focus:text-destructive" onClick={() => onAction("remove", item)}><Trash2 className="mr-2 h-4 w-4" />Excluir</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </li>
  );
};
