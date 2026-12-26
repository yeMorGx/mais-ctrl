import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { CRYPTO_IDS, type LiveTick, type MarketData } from "@/lib/investments";

type TickerItem = { key: string; label: string; price: number | null; changePct: number | null; unit?: "brl" | "pct"; live?: boolean };

const fmtPrice = (n: number) =>
  n.toLocaleString("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: 2, maximumFractionDigits: n < 1 ? 4 : 2 });
const fmtPct = (n: number) => `${n >= 0 ? "+" : ""}${n.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`;

/** Monta a faixa: Ibovespa, dólar, euro, cripto ao vivo, ações e índices do Banco Central. */
export const tickerItems = (market: MarketData | undefined, live: Record<string, LiveTick>, cryptoPairs: string[], stocks: string[]): TickerItem[] => {
  const q = market?.quotes ?? {};
  const out: TickerItem[] = [];
  const ibov = q["stock:^BVSP"];
  if (ibov?.price != null) out.push({ key: "ibov", label: "IBOV", price: ibov.price, changePct: ibov.changePct, unit: "pct" });
  for (const c of ["USD", "EUR"]) {
    const fx = q[`fx:${c}`];
    if (fx?.price != null) out.push({ key: `fx:${c}`, label: c === "USD" ? "Dólar" : "Euro", price: fx.price, changePct: fx.changePct });
  }
  for (const pair of cryptoPairs) {
    const t = live[pair];
    const sym = CRYPTO_IDS.find((c) => c.binance === pair)?.symbol ?? pair.replace(/BRL$/, "");
    if (t) out.push({ key: pair, label: sym, price: t.price, changePct: t.changePct, live: true });
  }
  for (const s of stocks) {
    const sq = q[`stock:${s}`];
    if (sq?.price != null) out.push({ key: s, label: s, price: sq.price, changePct: sq.changePct });
  }
  const idx = market?.indices;
  if (idx?.cdi != null) out.push({ key: "cdi", label: "CDI", price: idx.cdi, changePct: null, unit: "pct" });
  if (idx?.selic != null) out.push({ key: "selic", label: "Selic", price: idx.selic, changePct: null, unit: "pct" });
  if (idx?.ipca12m != null) out.push({ key: "ipca", label: "IPCA 12m", price: idx.ipca12m, changePct: null, unit: "pct" });
  return out;
};

const Item = ({ item }: { item: TickerItem }) => {
  const prev = useRef(item.price);
  const [flash, setFlash] = useState<"up" | "down" | null>(null);
  useEffect(() => {
    if (item.price == null || prev.current == null || item.price === prev.current) { prev.current = item.price; return; }
    setFlash(item.price > prev.current ? "up" : "down");
    prev.current = item.price;
    const t = window.setTimeout(() => setFlash(null), 900);
    return () => window.clearTimeout(t);
  }, [item.price]);

  const value = item.price == null ? "—"
    : item.unit === "pct" && item.key !== "ibov" ? `${item.price.toLocaleString("pt-BR")}%`
    : item.key === "ibov" ? item.price.toLocaleString("pt-BR", { maximumFractionDigits: 0 })
    : fmtPrice(item.price);

  return (
    <span className="flex shrink-0 items-center gap-2 px-5 text-[13px]">
      {item.live && <span className="h-1.5 w-1.5 rounded-full bg-primary" aria-hidden />}
      <span className="font-semibold text-foreground">{item.label}</span>
      <span className={cn("tabular-nums transition-colors duration-700",
        flash === "up" ? "text-primary" : flash === "down" ? "text-destructive" : "text-foreground/80")}>{value}</span>
      {item.changePct != null && (
        <span className={cn("tabular-nums", item.changePct >= 0 ? "text-primary" : "text-destructive")}>
          {item.changePct >= 0 ? "▲" : "▼"} {fmtPct(item.changePct).replace(/^[+-]/, "")}
        </span>
      )}
    </span>
  );
};

/** Faixa que corre com as cotações. Para quando o mouse está em cima; sem animação para quem prefere menos movimento. */
export const MarketTicker = ({ items, note, bar, pill, ctx }: { items: TickerItem[]; note?: string; bar?: boolean; pill?: boolean; ctx?: string }) => {
  if (!items.length) return null;
  const seconds = Math.max(30, items.length * 5);
  const fade = bar ? "from-background" : "from-card";
  const shape = bar ? "border-b border-border bg-background py-1.5" : pill ? "rounded-full bg-card py-2" : "rounded-2xl bg-card py-2.5";
  return (
    <div className={cn("group relative overflow-hidden", shape)} data-still="" data-ctx={ctx}
      role="marquee" aria-label="Cotações" title={bar || pill ? note : undefined}>
      <div className={cn("pointer-events-none absolute inset-y-0 left-0 z-10 w-10 bg-linear-to-r to-transparent", fade)} />
      <div className={cn("pointer-events-none absolute inset-y-0 right-0 z-10 w-10 bg-linear-to-l to-transparent", fade)} />
      <div className="ticker-track flex w-max group-hover:[animation-play-state:paused]" style={{ animationDuration: `${seconds}s` }}>
        {[0, 1].map((copy) => (
          <div key={copy} className="flex" aria-hidden={copy === 1}>
            {items.map((i) => <Item key={`${copy}-${i.key}`} item={i} />)}
          </div>
        ))}
      </div>
      {note && !bar && !pill && <p className="mt-1.5 px-5 text-[11px] text-muted-foreground">{note}</p>}
    </div>
  );
};
