import { useMemo, useState } from "react";
import { Area, AreaChart, Bar, BarChart, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ArrowDownRight, ArrowUpRight, Loader2, Plus, RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";
import { brl, investedOf, pct, typeInfo, type Valued } from "@/lib/investments";
import { usePortfolioHistory } from "@/hooks/usePortfolioHistory";

const MINT = "#1FD18A";
const RED = "hsl(var(--c-destructive))";
const tick = { fill: "hsl(0 0% 62%)", fontSize: 11 };
const tooltipStyle = { background: "hsl(0 0% 11%)", border: "none", borderRadius: 12, fontSize: 12 };
const short = (n: number) =>
  Math.abs(n) >= 1e6 ? `R$ ${(n / 1e6).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} mi`
    : Math.abs(n) >= 1e3 ? `R$ ${(n / 1e3).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} mil` : brl(n);

type Summary = { invested: number; current: number; result: number; resultPct: number; byType: { type: string; value: number }[] };

/** Painel visual da carteira: patrimônio, hoje, evolução em 30 dias, distribuição, destaques e resultado por ativo. */
export const WalletOverview = ({ items, sum, live, demoHistory, onAdd, refresh }: {
  items: Valued[]; sum: Summary; live: boolean; demoHistory?: { t: number; v: number }[];
  onAdd?: () => void;
  /** Atualizar cotações: hora da última e se está buscando. */
  refresh?: { at: string | null; busy: boolean; run: () => void };
}) => {
  const hist = usePortfolioHistory(items, live && !demoHistory);
  const points = demoHistory ?? hist.points;

  // Hoje: só o que tem cotação do dia (ações, FIIs, cripto).
  const today = useMemo(() => {
    let delta = 0, base = 0;
    for (const i of items) {
      const c = i.quote?.changePct;
      if (i.source !== "quote" || c == null) continue;
      const prev = i.value / (1 + c / 100);
      delta += i.value - prev; base += prev;
    }
    return base > 0 ? { delta, pct: (delta / base) * 100 } : null;
  }, [items]);

  const perf = useMemo(() => items
    .map((i) => { const inv = investedOf(i); return { id: i.id, name: i.ticker?.toUpperCase() && typeInfo(i.type).pricing === "market" ? i.ticker.toUpperCase() : i.name, inv, res: i.value - inv, pct: inv > 0 ? ((i.value - inv) / inv) * 100 : 0, type: i.type, logo: i.quote?.logo ?? null }; })
    .filter((p) => p.inv > 0)
    .sort((a, b) => b.pct - a.pct), [items]);
  // Comparar só faz sentido com 2 ou mais ativos e algum resultado diferente de zero.
  const compare = perf.length >= 2 && perf.some((p) => Math.abs(p.res) >= 0.01);
  const best = compare ? perf[0] : null, worst = compare ? perf[perf.length - 1] : null;
  const bars = compare ? [...perf].sort((a, b) => Math.abs(b.res) - Math.abs(a.res)).slice(0, 8).sort((a, b) => b.res - a.res) : [];

  const period = points.length >= 2 ? points[points.length - 1].v - points[0].v : null;
  const periodPct = period != null && points[0].v > 0 ? (period / points[0].v) * 100 : null;
  const up = sum.result >= 0;

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      {/* Patrimônio + evolução */}
      <div className="relative overflow-hidden rounded-[20px] bg-card p-6 lg:col-span-2">
        <div className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full opacity-20 blur-3xl" style={{ background: up ? MINT : RED }} />
        <div className="relative flex items-start justify-between gap-3">
          <p className="text-sm text-muted-foreground">Patrimônio investido</p>
          <div className="flex items-center gap-1.5">
            {refresh && (
              <button type="button" onClick={refresh.run} disabled={refresh.busy}
                title={refresh.at ? `Cotações de ${new Date(refresh.at).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}. Toque para atualizar.` : "Atualizar cotações"}
                className="grid h-9 w-9 place-items-center rounded-full bg-secondary text-muted-foreground transition-colors hover:text-foreground disabled:opacity-60"
                aria-label="Atualizar cotações">
                <RefreshCw className={cn("h-4 w-4", refresh.busy && "animate-spin")} />
              </button>
            )}
            {onAdd && (
              <button type="button" onClick={onAdd}
                className="inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-sm font-semibold" style={{ background: MINT, color: "#0B100E" }}>
                <Plus className="h-4 w-4" />Novo
              </button>
            )}
          </div>
        </div>
        <p className="mt-1 text-4xl font-semibold tracking-tight sm:text-5xl">{brl(sum.current)}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Chip up={up} label={`${up ? "+" : "−"}${brl(Math.abs(sum.result))} (${pct(sum.resultPct)}) desde a compra`} />
          {today && <Chip up={today.delta >= 0} label={`${today.delta >= 0 ? "+" : "−"}${brl(Math.abs(today.delta))} (${pct(today.pct)}) hoje`} />}
          <span className="rounded-full bg-secondary px-3 py-1 text-xs text-muted-foreground">Investido {brl(sum.invested)}</span>
        </div>
        <div className="mt-5 h-44">
          {hist.loading && !demoHistory ? (
            <div className="flex h-full items-center justify-center"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>
          ) : points.length >= 2 ? (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={points} margin={{ left: 0, right: 0, top: 4, bottom: 0 }}>
                <defs>
                  <linearGradient id="walletFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={(period ?? 0) >= 0 ? MINT : RED} stopOpacity={0.35} />
                    <stop offset="100%" stopColor={(period ?? 0) >= 0 ? MINT : RED} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="t" tickFormatter={(t: number) => new Date(t).toLocaleDateString("pt-BR", { day: "2-digit", month: "short" })} tick={tick} axisLine={false} tickLine={false} minTickGap={40} />
                <YAxis hide domain={["auto", "auto"]} />
                <Tooltip contentStyle={tooltipStyle} labelStyle={{ color: "hsl(0 0% 62%)" }}
                  labelFormatter={(t: number) => new Date(t).toLocaleDateString("pt-BR")} formatter={(v: number) => [brl(v), "Patrimônio"]} />
                <Area type="monotone" dataKey="v" stroke={(period ?? 0) >= 0 ? MINT : RED} strokeWidth={2} fill="url(#walletFill)" />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex h-full items-center justify-center text-center text-sm text-muted-foreground">
              O gráfico dos últimos 30 dias aparece quando houver ações, FIIs ou cripto na carteira.
            </div>
          )}
        </div>
        {periodPct != null && (
          <p className="mt-2 text-xs text-muted-foreground">
            Últimos 30 dias: <span className={(period ?? 0) >= 0 ? "text-primary" : "text-destructive"}>{pct(periodPct)}</span>. Usa as quantidades de hoje; renda fixa e valores digitados entram pelo valor atual.
          </p>
        )}
      </div>

      {/* Distribuição */}
      <div className="rounded-[20px] bg-card p-6">
        <p className="text-sm text-muted-foreground">Distribuição</p>
        {sum.current > 0 ? (
          <>
            <div className="relative mx-auto mt-2 h-44 w-44">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={sum.byType} dataKey="value" nameKey="type" innerRadius="68%" outerRadius="100%" paddingAngle={4} cornerRadius={8} stroke="none">
                    {sum.byType.map((t) => <Cell key={t.type} fill={typeInfo(t.type).color} />)}
                  </Pie>
                  <Tooltip contentStyle={tooltipStyle} formatter={(v: number, k: string) => [brl(v), typeInfo(k).label]} />
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-xs text-muted-foreground">{sum.byType.length} {sum.byType.length === 1 ? "tipo" : "tipos"}</span>
                <span className="text-sm font-semibold">{short(sum.current)}</span>
              </div>
            </div>
            <ul className="mt-4 space-y-2">
              {sum.byType.slice(0, 6).map((t) => (
                <li key={t.type} className="flex items-center gap-2 text-sm">
                  <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: typeInfo(t.type).color }} />
                  <span className="flex-1 truncate text-muted-foreground">{typeInfo(t.type).label}</span>
                  <span className="font-medium tabular-nums">{((t.value / sum.current) * 100).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%</span>
                </li>
              ))}
            </ul>
          </>
        ) : <p className="mt-6 text-sm text-muted-foreground">Sem valores ainda.</p>}
      </div>

      {/* Destaques */}
      {best && (
        <div className="grid gap-4 sm:grid-cols-2 lg:col-span-1 lg:grid-cols-1">
          <Highlight title="Melhor resultado" p={best} />
          {worst && worst.id !== best.id && <Highlight title="Pior resultado" p={worst} />}
        </div>
      )}

      {/* Resultado por ativo */}
      {bars.length > 0 && (
        <div className={cn("rounded-[20px] bg-card p-6", best ? "lg:col-span-2" : "lg:col-span-3")}>
          <p className="text-sm text-muted-foreground">Resultado por ativo desde a compra</p>
          <div className="mt-3" style={{ height: Math.max(140, bars.length * 34) }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={bars} layout="vertical" margin={{ left: 0, right: 12, top: 0, bottom: 0 }}>
                <XAxis type="number" hide />
                <YAxis type="category" dataKey="name" tick={{ ...tick, fill: "hsl(0 0% 85%)" }} axisLine={false} tickLine={false} width={110} />
                <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "hsl(0 0% 100% / 0.04)" }}
                  formatter={(v: number, _k: string, e: { payload?: { pct: number } }) => [`${v >= 0 ? "+" : "−"}${brl(Math.abs(v))} (${pct(e.payload?.pct ?? 0)})`, "Resultado"]} />
                <Bar dataKey="res" radius={[6, 6, 6, 6]} barSize={16}>
                  {bars.map((b) => <Cell key={b.id} fill={b.res >= 0 ? MINT : RED} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  );
};

const Chip = ({ up, label }: { up: boolean; label: string }) => (
  <span className={cn("inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium", up ? "bg-primary/10 text-primary" : "bg-destructive/10 text-destructive")}>
    {up ? <ArrowUpRight className="h-3.5 w-3.5" /> : <ArrowDownRight className="h-3.5 w-3.5" />}{label}
  </span>
);

const Mark = ({ name, logo, type }: { name: string; logo: string | null; type: string }) => {
  const [broken, setBroken] = useState(false);
  if (logo && !broken && !/BRAPI\.svg$/i.test(logo)) {
    return <img src={logo} alt="" onError={() => setBroken(true)} className="h-10 w-10 shrink-0 rounded-xl bg-secondary object-contain p-1" />;
  }
  return (
    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-secondary text-xs font-bold" style={{ color: typeInfo(type).color }}>
      {name.replace(/[^A-Za-z0-9]/g, "").slice(0, 2).toUpperCase() || "•"}
    </span>
  );
};

const Highlight = ({ title, p }: { title: string; p: { name: string; res: number; pct: number; type: string; logo: string | null } }) => {
  const up = p.res >= 0;
  return (
    <div className="rounded-[20px] bg-card p-5">
      <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{title} <span className="normal-case tracking-normal">desde a compra</span></p>
      <div className="mt-3 flex items-center justify-between gap-3">
        <Mark name={p.name} logo={p.logo} type={p.type} />
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold">{p.name}</p>
          <p className="text-xs text-muted-foreground">{typeInfo(p.type).label}</p>
        </div>
        <div className="text-right">
          <p className={cn("text-lg font-semibold tabular-nums", up ? "text-primary" : "text-destructive")}>{pct(p.pct)}</p>
          <p className="text-xs text-muted-foreground tabular-nums">{up ? "+" : "−"}{brl(Math.abs(p.res))}</p>
        </div>
      </div>
    </div>
  );
};
