import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Pencil, Plus, RefreshCw, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useMarketData } from "@/hooks/useMarketData";
import { useLiveCrypto } from "@/hooks/useLiveCrypto";
import { MarketTicker, tickerItems } from "./MarketTicker";
import { useConfirm } from "@/components/hero/ConfirmDialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  binancePair, brl, investedOf, pct, summarize, typeInfo, valueOf, INVESTMENT_TYPES, WATCH_CRYPTO, WATCH_STOCKS,
  type Investment, type MarketData, type Valued,
} from "@/lib/investments";
import { InvestmentDialog, type InvestmentDraft } from "./InvestmentDialog";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabase as any;

type Scope =
  | { table: "investments"; userId: string }
  | { table: "couple_investments"; coupleId: string; userId: string };

type Props = {
  scope: Scope | null;
  /** Cotações automáticas (Premium). Sem isso, vale o valor digitado. */
  live: boolean;
  /** Avisado depois de criar/editar/excluir (o +2 registra na atividade do casal). */
  onChanged?: (action: "adicionou" | "editou" | "removeu", name: string) => void;
  /** Prévia local com dados fictícios. */
  demo?: { items: Investment[]; market?: MarketData };
};

const fmtDate = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`;
const qty = (n: number) => n.toLocaleString("pt-BR", { maximumFractionDigits: 8 });

export const InvestmentsBoard = ({ scope, live, onChanged, demo }: Props) => {
  const qc = useQueryClient();
  const { toast } = useToast();
  const confirm = useConfirm();
  const [editing, setEditing] = useState<Investment | null>(null);
  const [open, setOpen] = useState(false);

  const queryKey = scope ? [scope.table, scope.table === "investments" ? scope.userId : scope.coupleId] : ["investments-demo"];
  const { data: rows = [], isLoading } = useQuery<Investment[]>({
    queryKey,
    enabled: !!scope && !demo,
    queryFn: async () => {
      const q = db.from(scope!.table).select("*").order("created_at", { ascending: true });
      const { data, error } = scope!.table === "investments" ? await q.eq("user_id", scope!.userId) : await q.eq("couple_id", scope!.coupleId);
      if (error) throw error;
      return data ?? [];
    },
  });
  const items = demo ? demo.items : rows;

  // Faixa e carteira: ações do usuário + as mais negociadas; cripto ao vivo pela Binance.
  const heldStocks = useMemo(() => [...new Set(items.filter((i) => typeInfo(i.type).pricing === "market" && i.ticker).map((i) => i.ticker!.trim().toUpperCase()))], [items]);
  const cryptoPairs = useMemo(() => [...new Set([...WATCH_CRYPTO, ...items
    .filter((i) => typeInfo(i.type).pricing === "crypto" && i.ticker)
    .map((i) => binancePair(i.ticker!.trim().toLowerCase())).filter((p): p is string => !!p)])], [items]);
  const market = useMarketData(items, live && !demo, { stocks: ["^BVSP", ...WATCH_STOCKS], fx: true });
  const marketData = demo?.market ?? market.data;
  const { ticks, connected } = useLiveCrypto(cryptoPairs, live);

  const valued = useMemo(() => items.map((i) => valueOf(i, marketData, ticks)), [items, marketData, ticks]);
  const tape = useMemo(() => tickerItems(marketData, ticks, cryptoPairs, [...heldStocks, ...WATCH_STOCKS.filter((s) => !heldStocks.includes(s))]),
    [marketData, ticks, cryptoPairs, heldStocks]);
  const sum = useMemo(() => summarize(valued), [valued]);

  // Guarda o último valor calculado em current_amount, para os totais de outras telas (ex.: resumo do +2) baterem.
  const synced = useRef(new Map<string, number>());
  useEffect(() => {
    if (demo || !scope) return;
    const stale = valued.filter((v) => v.source !== "manual" && Math.abs(v.value - Number(v.current_amount)) > Math.max(1, v.value * 0.005)
      && synced.current.get(v.id) !== Math.round(v.value * 100));
    if (!stale.length) return;
    stale.forEach((v) => synced.current.set(v.id, Math.round(v.value * 100)));
    Promise.all(stale.map((v) => db.from(scope.table).update({ current_amount: Math.round(v.value * 100) / 100 }).eq("id", v.id)))
      .then(() => qc.invalidateQueries({ queryKey }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [valued]);
  const groups = useMemo(() => {
    const order = INVESTMENT_TYPES.map((t) => t.id);
    const map = new Map<string, Valued[]>();
    for (const v of valued) map.set(v.type, [...(map.get(v.type) || []), v]);
    return [...map.entries()].sort((a, b) => order.indexOf(a[0]) - order.indexOf(b[0]));
  }, [valued]);

  const save = async (draft: InvestmentDraft) => {
    if (demo || !scope) { setOpen(false); return; }
    const row = {
      ...draft,
      ...(editing ? {} : scope.table === "investments"
        ? { user_id: scope.userId }
        : { couple_id: scope.coupleId, created_by: scope.userId }),
    };
    const { error } = editing
      ? await db.from(scope.table).update(row).eq("id", editing.id)
      : await db.from(scope.table).insert(row);
    if (error) { toast({ title: "Erro ao salvar", description: error.message, variant: "destructive" }); return; }
    onChanged?.(editing ? "editou" : "adicionou", draft.name);
    qc.invalidateQueries({ queryKey });
    setOpen(false);
    setEditing(null);
  };

  const remove = async (i: Investment) => {
    const ok = await confirm({ title: `Excluir "${i.name}"?`, description: "Essa ação não pode ser desfeita.", confirmLabel: "Excluir" });
    if (!ok || demo || !scope) return;
    const { error } = await db.from(scope.table).delete().eq("id", i.id);
    if (error) { toast({ title: "Erro ao excluir", description: error.message, variant: "destructive" }); return; }
    onChanged?.("removeu", i.name);
    qc.invalidateQueries({ queryKey });
  };

  const idx = marketData?.indices;
  const lastQuote = valued.map((v) => v.quote?.updatedAt).filter(Boolean).sort().pop();

  return (
    <div className="space-y-6">
      {live && (
        <MarketTicker
          items={tape}
          note={`${connected ? "Cripto ao vivo (Binance)" : "Cripto conectando…"} · Ações, Ibovespa e dólar ${marketData?.marketOpen === false ? "com o último preço (bolsa fechada)" : "com atraso de alguns minutos"}`}
        />
      )}

      {/* Resumo */}
      <div className="grid gap-3 sm:grid-cols-3">
        <Tile label="Patrimônio hoje" value={brl(sum.current)} big />
        <Tile label="Total investido" value={brl(sum.invested)} />
        <Tile
          label="Resultado"
          value={`${sum.result >= 0 ? "+" : "−"}${brl(Math.abs(sum.result))}`}
          sub={sum.invested > 0 ? pct(sum.resultPct) : undefined}
          tone={sum.result > 0 ? "up" : sum.result < 0 ? "down" : undefined}
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
          {idx?.cdi != null && <span>CDI {idx.cdi.toLocaleString("pt-BR")}% a.a.</span>}
          {idx?.selic != null && <span>Selic {idx.selic.toLocaleString("pt-BR")}% a.a.</span>}
          {idx?.ipca12m != null && <span>IPCA 12 meses {idx.ipca12m.toLocaleString("pt-BR")}%</span>}
          {!live && <span>Cotações automáticas do +Invest fazem parte do Premium. Os valores abaixo são os que você digitou.</span>}
          {live && market.isError && <span className="text-warning">Não deu para buscar as cotações agora. Mostrando os últimos valores digitados.</span>}
          {live && marketData && marketData.brapiToken === false && <span className="text-warning">Cotação de ações ainda sem chave da brapi: só PETR4, VALE3, ITUB4 e MGLU3 atualizam.</span>}
        </div>
        <div className="flex items-center gap-2">
          {live && !demo && (
            <Button variant="ghost" size="sm" className="rounded-full text-muted-foreground" disabled={market.isFetching}
              onClick={() => market.refetch()}>
              <RefreshCw className={cn("mr-1.5 h-3.5 w-3.5", market.isFetching && "animate-spin")} />
              {lastQuote ? `Cotações de ${new Date(lastQuote).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}` : "Atualizar"}
            </Button>
          )}
          <Button className="h-10 rounded-full px-5 font-semibold" style={{ background: "#1FD18A", color: "#0B100E" }}
            onClick={() => { setEditing(null); setOpen(true); }}>
            <Plus className="mr-2 h-4 w-4" />Novo investimento
          </Button>
        </div>
      </div>

      {/* Distribuição */}
      {sum.current > 0 && (
        <div className="rounded-3xl bg-card p-5">
          <div className="flex h-3 overflow-hidden rounded-full bg-secondary">
            {sum.byType.map((t) => (
              <div key={t.type} style={{ width: `${(t.value / sum.current) * 100}%`, background: typeInfo(t.type).color }} title={typeInfo(t.type).label} />
            ))}
          </div>
          <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm">
            {sum.byType.map((t) => (
              <span key={t.type} className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: typeInfo(t.type).color }} />
                <span className="text-muted-foreground">{typeInfo(t.type).label}</span>
                <span className="font-medium">{((t.value / sum.current) * 100).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%</span>
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Lista */}
      {isLoading && !demo ? (
        <div className="flex justify-center py-12"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
      ) : items.length === 0 ? (
        <div className="rounded-3xl bg-card p-8 text-center">
          <p className="font-medium">Nenhum investimento ainda</p>
          <p className="mt-1 text-sm text-muted-foreground">Cadastre ações, FIIs, cripto, CDB, Tesouro ou o que tiver guardado.</p>
        </div>
      ) : (
        <div className="space-y-6">
          {groups.map(([type, list]) => (
            <div key={type} className="rounded-3xl bg-card p-2">
              <div className="flex items-center justify-between px-4 pb-1 pt-3">
                <span className="flex items-center gap-2 text-sm font-semibold">
                  {typeInfo(type).label}
                  {type === "cripto" && live && connected && (
                    <span className="flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary">
                      <span className="h-1.5 w-1.5 rounded-full bg-primary" aria-hidden />ao vivo
                    </span>
                  )}
                </span>
                <span className="text-sm text-muted-foreground">{brl(list.reduce((s, i) => s + i.value, 0))}</span>
              </div>
              <ul>
                {list.map((i) => (
                  <Row key={i.id} item={i} onEdit={() => { setEditing(i); setOpen(true); }} onDelete={() => remove(i)} />
                ))}
              </ul>
            </div>
          ))}
          <p className="px-1 text-xs text-muted-foreground">
            Renda fixa: valor estimado pelo índice desde a data de início, bruto (sem IR, IOF ou taxas). Cripto ao vivo; ações e FIIs com atraso de alguns minutos.
          </p>
        </div>
      )}

      <InvestmentDialog
        open={open}
        onOpenChange={(o) => { setOpen(o); if (!o) setEditing(null); }}
        initial={editing}
        onSave={save}
      />
    </div>
  );
};

const Tile = ({ label, value, sub, big, tone }: { label: string; value: string; sub?: string; big?: boolean; tone?: "up" | "down" }) => (
  <div className="rounded-3xl bg-card p-5">
    <p className="text-sm text-muted-foreground">{label}</p>
    <p className={cn("mt-2 font-semibold tracking-tight", big ? "text-3xl" : "text-2xl",
      tone === "up" && "text-primary", tone === "down" && "text-destructive")}>{value}</p>
    {sub && <p className={cn("mt-1 text-sm", tone === "up" ? "text-primary" : tone === "down" ? "text-destructive" : "text-muted-foreground")}>{sub}</p>}
  </div>
);

const Logo = ({ item }: { item: Valued }) => {
  const [broken, setBroken] = useState(false);
  const logo = item.quote?.logo;
  if (logo && !broken) {
    return <img src={logo} alt="" className="h-10 w-10 shrink-0 rounded-xl bg-secondary object-contain p-1" onError={() => setBroken(true)} />;
  }
  const t = typeInfo(item.type);
  const letters = (item.ticker || item.name).replace(/[^A-Za-z0-9]/g, "").slice(0, 2).toUpperCase();
  return (
    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-secondary text-xs font-bold" style={{ color: t.color }}>
      {letters || "•"}
    </span>
  );
};

const Row = ({ item, onEdit, onDelete }: { item: Valued; onEdit: () => void; onDelete: () => void }) => {
  const invested = investedOf(item);
  const result = item.value - invested;
  const resultPct = invested > 0 ? (result / invested) * 100 : 0;
  const p = typeInfo(item.type).pricing;

  const detail = (() => {
    if ((p === "market" || p === "crypto") && item.quantity != null) {
      const ticker = p === "market" ? item.ticker?.toUpperCase() : item.quote?.name || item.ticker;
      const price = item.quote?.price != null ? ` · ${brl(item.quote.price)}` : "";
      return `${ticker ? `${ticker} · ` : ""}${qty(Number(item.quantity))} ${p === "crypto" ? "un." : "cotas"}${price}`;
    }
    if (p === "fixed" && item.rate_mode && item.rate_value != null) {
      const rate = Number(item.rate_value).toLocaleString("pt-BR");
      const label = item.rate_mode === "cdi" ? `${rate}% do CDI` : item.rate_mode === "selic" ? `${rate}% da Selic` : item.rate_mode === "pre" ? `${rate}% a.a.` : `IPCA + ${rate}%`;
      return `${label}${item.start_date ? ` · desde ${fmtDate(item.start_date)}` : ""}${item.maturity_date ? ` · vence ${fmtDate(item.maturity_date)}` : ""}`;
    }
    return item.institution || "Valor digitado";
  })();

  return (
    <li className="group flex items-center gap-3 rounded-2xl px-3 py-3 transition-colors hover:bg-secondary/60">
      <Logo item={item} />
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium">{item.name}</p>
        <p className="truncate text-xs text-muted-foreground">
          {detail}
          {item.source === "estimate" && " · estimado"}
          {item.quote?.changePct != null && item.source === "quote" && (
            <span className={cn("ml-1", item.quote.changePct >= 0 ? "text-primary" : "text-destructive")}>· hoje {pct(item.quote.changePct)}</span>
          )}
        </p>
      </div>
      <div className="text-right">
        <p className="font-semibold">{brl(item.value)}</p>
        {invested > 0 && (
          <p className={cn("text-xs", result > 0 ? "text-primary" : result < 0 ? "text-destructive" : "text-muted-foreground")}>
            {pct(resultPct)}
          </p>
        )}
      </div>
      <div className="flex shrink-0 gap-1 sm:opacity-0 sm:transition-opacity sm:group-hover:opacity-100">
        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={onEdit} aria-label={`Editar ${item.name}`}><Pencil className="h-4 w-4 text-primary" /></Button>
        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={onDelete} aria-label={`Excluir ${item.name}`}><Trash2 className="h-4 w-4 text-destructive" /></Button>
      </div>
    </li>
  );
};
