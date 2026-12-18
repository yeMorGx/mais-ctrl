import { useEffect, useState } from "react";
import { BellRing, Loader2, Search, Star } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useAssetSearch, useWatchlist } from "@/hooks/useAssets";
import { useMarketData } from "@/hooks/useMarketData";
import { cn } from "@/lib/utils";
import { brl, fmtPct, targetDistance, type SearchResult } from "@/lib/assets";
import type { MarketData } from "@/lib/investments";

const useDebounced = (v: string, ms = 300) => {
  const [d, setD] = useState(v);
  useEffect(() => { const t = window.setTimeout(() => setD(v), ms); return () => window.clearTimeout(t); }, [v, ms]);
  return d;
};

const Mark = ({ symbol, logo, size = 40 }: { symbol: string; logo: string | null | undefined; size?: number }) => {
  const [broken, setBroken] = useState(false);
  if (logo && !broken && !/BRAPI\.svg$/i.test(logo)) {
    return <img src={logo} alt="" onError={() => setBroken(true)} className="shrink-0 rounded-xl bg-white object-contain p-1" style={{ width: size, height: size }} />;
  }
  return <span className="grid shrink-0 place-items-center rounded-xl bg-secondary text-[11px] font-bold text-primary" style={{ width: size, height: size }}>{symbol.slice(0, 4)}</span>;
};

/** Busca de ativos (ações, FIIs, ETFs, BDRs) que abre a página do ativo. */
export const AssetSearch = ({ onOpen, demo }: { onOpen: (symbol: string) => void; demo?: SearchResult[] }) => {
  const [q, setQ] = useState("");
  const dq = useDebounced(q);
  const search = useAssetSearch(dq, !demo);
  const results = demo ? demo.filter((r) => `${r.symbol} ${r.name}`.toUpperCase().includes(q.trim().toUpperCase())) : search.data?.results ?? [];
  const open = q.trim().length >= 2;
  return (
    <div className="relative">
      <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
      <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar ação, FII, ETF ou BDR (ex.: PETR4, HGLG11)"
        className="h-12 rounded-2xl pl-11 text-[15px]" aria-label="Buscar ativo" spellCheck={false}
        onKeyDown={(e) => { if (e.key === "Enter" && results[0]) { onOpen(results[0].symbol); setQ(""); } }} />
      {open && (
        <div className="absolute inset-x-0 top-full z-20 mt-2 overflow-hidden rounded-2xl bg-popover shadow-xl">
          {search.isFetching && !demo ? (
            <div className="flex justify-center p-4"><Loader2 className="h-4 w-4 animate-spin text-muted-foreground" /></div>
          ) : results.length === 0 ? (
            <p className="p-4 text-sm text-muted-foreground">Nada encontrado para "{q.trim()}".</p>
          ) : (
            <ul className="max-h-80 overflow-y-auto p-1">
              {results.map((r) => (
                <li key={r.symbol}>
                  <button type="button" onClick={() => { onOpen(r.symbol); setQ(""); }}
                    className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-secondary">
                    <Mark symbol={r.symbol} logo={r.logo} size={32} />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold">{r.symbol}</p>
                      <p className="truncate text-xs text-muted-foreground">{r.name}</p>
                    </div>
                    {r.price != null && <span className="text-sm tabular-nums">{brl(r.price)}</span>}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
};

/** Aba Favoritos do +Invest: busca, favoritos com cotação e distância até o preço-alvo. */
export const WatchlistTab = ({ onOpen, demo }: {
  onOpen: (symbol: string) => void;
  demo?: { symbols: string[]; targets: Record<string, number>; market: MarketData; search: SearchResult[] };
}) => {
  const wl = useWatchlist(!demo);
  const symbols = demo?.symbols ?? (wl.watch.data ?? []).map((w) => w.symbol);
  const market = useMarketData([], !demo && symbols.length > 0, { stocks: symbols });
  const quotes = demo?.market.quotes ?? market.data?.quotes ?? {};
  const loading = !demo && wl.watch.isLoading;

  return (
    <div className="space-y-5">
      <AssetSearch onOpen={onOpen} demo={demo?.search} />
      {loading ? (
        <div className="flex justify-center py-12"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
      ) : symbols.length === 0 ? (
        <div className="rounded-[20px] bg-card p-8 text-center">
          <Star className="mx-auto h-6 w-6 text-muted-foreground" />
          <p className="mt-3 font-medium">Nenhum favorito ainda</p>
          <p className="mt-1 text-sm text-muted-foreground">Busque um ativo acima e toque em Favoritar para acompanhar aqui.</p>
        </div>
      ) : (
        <div className="rounded-[20px] bg-card p-2">
          <div className="hidden grid-cols-[1fr_auto_auto_auto] gap-x-6 px-4 py-2 text-xs text-muted-foreground sm:grid">
            <span>Ativo</span><span className="w-24 text-right">Cotação</span><span className="w-20 text-right">Hoje</span><span className="w-32 text-right">Preço-alvo</span>
          </div>
          <ul>
            {symbols.map((s) => {
              const q = quotes[`stock:${s}`];
              const target = demo ? demo.targets[s] ?? null : wl.targetFor(s)?.target_price ?? null;
              const triggered = !demo && !!wl.targetFor(s)?.triggered_at;
              const dist = targetDistance(q?.price ?? null, target);
              const up = (q?.changePct ?? 0) >= 0;
              return (
                <li key={s}>
                  <button type="button" onClick={() => onOpen(s)}
                    className="grid w-full grid-cols-[1fr_auto] items-center gap-x-6 rounded-xl px-4 py-3 text-left transition-colors hover:bg-secondary/60 sm:grid-cols-[1fr_auto_auto_auto]">
                    <span className="flex min-w-0 items-center gap-3">
                      <Mark symbol={s} logo={q?.logo} />
                      <span className="min-w-0">
                        <span className="block font-semibold">{s}</span>
                        <span className="block truncate text-xs text-muted-foreground">{q?.name ?? ""}</span>
                      </span>
                    </span>
                    <span className="w-24 text-right font-medium tabular-nums">{q?.price != null ? brl(q.price) : "—"}</span>
                    <span className={cn("hidden w-20 text-right text-sm tabular-nums sm:block", up ? "text-primary" : "text-destructive")}>{fmtPct(q?.changePct ?? null, true)}</span>
                    <span className="col-span-2 mt-1 text-right text-xs sm:col-span-1 sm:mt-0 sm:w-32 sm:text-sm">
                      {target == null ? <span className="text-muted-foreground">—</span> : (
                        <span className="inline-flex items-center gap-1.5">
                          {triggered && <BellRing className="h-3.5 w-3.5 text-primary" aria-label="Alvo atingido" />}
                          <span className="tabular-nums">{brl(target)}</span>
                          {dist != null && <span className="text-muted-foreground">({fmtPct(dist, true)})</span>}
                        </span>
                      )}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
      <p className="text-xs text-muted-foreground">O aviso de preço-alvo é conferido a cada 15 minutos com a bolsa aberta. Informativo, não é recomendação de investimento.</p>
    </div>
  );
};
