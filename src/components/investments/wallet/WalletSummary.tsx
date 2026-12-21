import { useMemo, useState, type ReactNode } from "react";
import { Bar, BarChart, Cell, Pie, PieChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ArrowDownRight, ArrowUpRight, Coins, Loader2, PiggyBank, TrendingUp, Wallet as WalletIcon, type LucideIcon } from "lucide-react";
import { HeroSelect } from "@/components/hero/HeroSelect";
import { today, type Wallet } from "@/hooks/useWallet";
import { brl, pct, typeInfo } from "@/lib/investments";
import { evolution, last12Return, resultOf } from "@/lib/wallet";
import { cn } from "@/lib/utils";

const MINT = "#1FD18A";
const LIGHT = "#A5EBCB";
const RED = "hsl(var(--c-destructive))";
const tick = { fill: "hsl(0 0% 62%)", fontSize: 11 };
const signed = (n: number) => `${n > 0 ? "+" : n < 0 ? "−" : ""}${brl(Math.abs(n))}`;
const tone = (n: number | null) => (n == null || Math.abs(n) < 0.005 ? "text-muted-foreground" : n > 0 ? "text-primary" : "text-destructive");
const axis = (n: number) => (Math.abs(n) >= 1e6 ? `${(n / 1e6).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}\u00a0mi`
  : Math.abs(n) >= 1e3 ? `${(n / 1e3).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}\u00a0mil` : n.toLocaleString("pt-BR", { maximumFractionDigits: 2 }));

export const Pct = ({ value, className }: { value: number | null; className?: string }) => {
  if (value == null) return <span className={cn("text-muted-foreground", className)}>—</span>;
  const Icon = value >= 0 ? ArrowUpRight : ArrowDownRight;
  return <span className={cn("inline-flex items-center gap-0.5 whitespace-nowrap font-medium tabular-nums", tone(value), className)}>{pct(value)}<Icon className="h-3.5 w-3.5" aria-hidden /></span>;
};

const Card = ({ icon: Icon, title, children }: { icon: LucideIcon; title: string; children: ReactNode }) => (
  <div className="flex flex-col rounded-[20px] bg-card p-5">
    <p className="flex items-center gap-2.5 text-[13.5px] text-muted-foreground"><span className="grid h-8 w-8 place-items-center rounded-full bg-secondary"><Icon className="h-4 w-4" /></span>{title}</p>
    {children}
  </div>
);
const Big = ({ children, className }: { children: ReactNode; className?: string }) => <p className={cn("mt-4 text-[1.65rem] font-semibold leading-none tracking-tight tabular-nums", className)}>{children}</p>;
const Line = ({ label, children }: { label: string; children: ReactNode }) => (
  <p className="flex items-baseline justify-between gap-3 text-[13px] text-muted-foreground"><span>{label}</span><span className="font-medium tabular-nums text-foreground">{children}</span></p>
);

/** Cartões do topo, evolução mês a mês e divisão por tipo. */
export const WalletSummary = ({ wallet }: { wallet: Wallet }) => {
  const { items, tradesOf, historyOf, incomes } = wallet;
  const now = today();
  const [months, setMonths] = useState("12");
  const [type, setType] = useState("all");
  const types = [...new Set(items.map((i) => i.type))];
  const filter = types.includes(type) ? type : "all";

  const r = resultOf(items, tradesOf, incomes);
  const all = items.flatMap(incomes);
  const yearAgo = `${Number(now.slice(0, 4)) - 1}${now.slice(4)}`;
  const last12 = all.filter((x) => x.paid && x.day > yearAgo).reduce((s, x) => s + x.amount, 0);
  const coming = all.filter((x) => !x.paid).reduce((s, x) => s + x.amount, 0);
  const year = last12Return(items, tradesOf, historyOf, incomes, now);

  // Hoje: só o que tem cotação do dia.
  const day = items.reduce((s, i) => {
    const c = i.quote?.changePct;
    if (i.source !== "quote" || c == null || c <= -100) return s;
    const prev = i.value / (1 + c / 100);
    return { delta: s.delta + i.value - prev, base: s.base + prev };
  }, { delta: 0, base: 0 });

  const points = evolution(filter === "all" ? items : items.filter((i) => i.type === filter), tradesOf, historyOf, now, Number(months))
    .map((p) => ({ ...p, up: Math.max(0, p.gain), down: Math.min(0, p.gain), label: `${p.month.slice(5)}/${p.month.slice(2, 4)}` }));
  const byType = useMemo(() => {
    const map = new Map<string, number>();
    for (const i of items) if (i.value > 0) map.set(i.type, (map.get(i.type) ?? 0) + i.value);
    return [...map].map(([t, value]) => ({ type: t, label: typeInfo(t).label, value })).sort((a, b) => b.value - a.value);
  }, [items]);
  const typeOptions = [{ value: "all", label: "Todos" }, ...types.map((t) => ({ value: t, label: typeInfo(t).label }))];

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Card icon={WalletIcon} title="Patrimônio">
          <Big>{brl(r.value)}</Big>
          <div className="mt-auto space-y-1.5 pt-5">
            <Line label="Valor aplicado">{brl(r.cost)}</Line>
            {day.base > 0 && <Line label="Hoje"><span className={tone(day.delta)}>{signed(day.delta)} ({pct((day.delta / day.base) * 100)})</span></Line>}
          </div>
        </Card>
        <Card icon={PiggyBank} title="Lucro total">
          <Big className={tone(r.profit)}>{signed(r.profit)}</Big>
          <div className="mt-auto space-y-1.5 pt-5">
            <Line label="Valorização">{signed(r.capital)}</Line>
            {Math.abs(r.realized) >= 0.005 && <Line label="Vendas">{signed(r.realized)}</Line>}
            <Line label="Proventos">{signed(r.income)}</Line>
          </div>
        </Card>
        <Card icon={Coins} title="Proventos em 1 ano">
          <Big>{brl(last12)}</Big>
          <div className="mt-auto space-y-1.5 pt-5">
            <Line label="Desde o início">{brl(r.income)}</Line>
            <Line label="A receber">{brl(coming)}</Line>
          </div>
        </Card>
        <Card icon={TrendingUp} title="Rentabilidade">
          <Big><Pct value={r.returnPct} className="font-semibold [&>svg]:h-5 [&>svg]:w-5" /></Big>
          <div className="mt-auto space-y-1.5 pt-5">
            <Line label="Últimos 12 meses">{year == null ? <span className="font-normal text-muted-foreground">Menos de 1 ano</span> : <Pct value={year} />}</Line>
            <Line label="Sem proventos"><Pct value={r.changePct} /></Line>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <div className="rounded-[20px] bg-card p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-[17px] font-semibold">Evolução do patrimônio</h2>
            <div className="flex w-full gap-2 sm:w-auto">
              <HeroSelect className="sm:w-[150px]" aria-label="Período" value={months} onChange={setMonths} options={[{ value: "6", label: "6 meses" }, { value: "12", label: "12 meses" }, { value: "24", label: "2 anos" }, { value: "60", label: "5 anos" }]} />
              {types.length > 1 && <HeroSelect className="sm:w-[170px]" aria-label="Tipo" value={filter} onChange={setType} options={typeOptions} />}
            </div>
          </div>
          <div className="mt-4 flex gap-5 text-[12.5px] text-muted-foreground">
            <Legend color={MINT}>Aplicado</Legend><Legend color={LIGHT}>Ganho</Legend><Legend color={RED}>Perda</Legend>
          </div>
          <div className="mt-3 h-64">
            {wallet.historyLoading ? <div className="grid h-full place-items-center"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div> : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={points} stackOffset="sign" margin={{ left: 0, right: 0, top: 6, bottom: 0 }}>
                  <XAxis dataKey="label" tick={tick} axisLine={false} tickLine={false} minTickGap={14} />
                  <YAxis tick={tick} axisLine={false} tickLine={false} tickFormatter={axis} width={58} />
                  <ReferenceLine y={0} stroke="hsl(0 0% 100% / .16)" />
                  <Tooltip cursor={{ fill: "hsl(0 0% 100% / .04)" }} content={({ active, payload }) => {
                    const p = active ? (payload?.[0]?.payload as (typeof points)[number] | undefined) : undefined;
                    return p ? (
                      <div className="space-y-1 rounded-xl bg-popover p-3 text-[12.5px] text-popover-foreground shadow-lg ring-1 ring-foreground/10">
                        <p className="text-muted-foreground">{p.label}</p>
                        <p className="text-[15px] font-semibold tabular-nums">{brl(p.value)}</p>
                        <p className="tabular-nums text-muted-foreground">Aplicado {brl(p.cost)}</p>
                        <p className={cn("tabular-nums", tone(p.gain))}>{p.gain >= 0 ? "Ganho" : "Perda"} {brl(Math.abs(p.gain))}</p>
                      </div>
                    ) : null;
                  }} />
                  <Bar dataKey="cost" stackId="v" fill={MINT} radius={4} maxBarSize={56} />
                  <Bar dataKey="up" stackId="v" fill={LIGHT} radius={4} maxBarSize={56} />
                  <Bar dataKey="down" stackId="v" fill={RED} radius={4} maxBarSize={56} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
          {wallet.historyMissing && <p className="mt-2 text-[12.5px] text-warning">O histórico de algum ativo não veio agora. Os meses e os proventos podem estar incompletos.</p>}
        </div>

        <div className="rounded-[20px] bg-card p-5 sm:p-6">
          <h2 className="text-[17px] font-semibold">Divisão por tipo</h2>
          {byType.length === 0 ? <p className="mt-6 text-sm text-muted-foreground">Sem valores ainda.</p> : (
            <>
              <div className="relative mx-auto mt-5 h-44 w-44">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={byType} dataKey="value" nameKey="label" innerRadius="68%" outerRadius="100%" paddingAngle={byType.length > 1 ? 4 : 0} cornerRadius={byType.length > 1 ? 8 : 0} stroke="none">
                      {byType.map((t) => <Cell key={t.type} fill={typeInfo(t.type).color} />)}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 grid place-content-center text-center">
                  <span className="text-xs text-muted-foreground">{byType.length} {byType.length === 1 ? "tipo" : "tipos"}</span>
                  <span className="text-[15px] font-semibold tabular-nums">{brl(r.value)}</span>
                </div>
              </div>
              <ul className="mt-6 space-y-2.5">
                {byType.slice(0, 7).map((t) => (
                  <li key={t.type} className="flex items-center gap-2.5 text-[13.5px]">
                    <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: typeInfo(t.type).color }} />
                    <span className="min-w-0 flex-1 truncate text-muted-foreground">{t.label}</span>
                    <span className="font-medium tabular-nums">{((t.value / r.value) * 100).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

const Legend = ({ color, children }: { color: string; children: ReactNode }) => (
  <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-[3px]" style={{ background: color }} />{children}</span>
);
