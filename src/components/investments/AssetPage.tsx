import { useMemo, useState } from "react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ArrowLeft, Bell, BellRing, Loader2, Plus, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { useAssetDetail, useAssetHistory, useWatchlist } from "@/hooks/useAssets";
import { cn } from "@/lib/utils";
import {
  brl, dividendsByYear, dy12m, fmtBig, fmtDate, fmtFracPct, fmtNum, fmtPct, isFii, last12m, rangeChange, RANGES, targetDistance,
  type AssetDetail, type HistoryPoint, type Range,
} from "@/lib/assets";
import { magicNumber } from "@/lib/calculators";

const MINT = "#1FD18A";
const tick = { fill: "hsl(0 0% 62%)", fontSize: 11 };
const tooltipStyle = { background: "hsl(0 0% 11%)", border: "none", borderRadius: 12, fontSize: 12 };

type Props = {
  symbol: string;
  onBack: () => void;
  /** Abre o cadastro na carteira já com o ativo preenchido. */
  onAddToWallet?: (a: AssetDetail) => void;
  /** Prévia local: dados fixos, sem chamar a função. */
  demo?: { detail: AssetDetail; history: HistoryPoint[] };
};

export const AssetPage = ({ symbol, onBack, onAddToWallet, demo }: Props) => {
  const [range, setRange] = useState<Range>("1y");
  const detail = useAssetDetail(symbol, !demo);
  const history = useAssetHistory(symbol, range, !demo);
  const a = demo?.detail ?? detail.data;
  const points = demo?.history ?? history.data?.points ?? [];
  // Sem a variação de 12 meses da brapi (ex.: FIIs), calcula pelo histórico de 1 ano.
  const year = useAssetHistory(symbol, "1y", !demo && !!a && a.stats.change52w == null);
  const yearPoints = demo ? demo.history : year.data?.points ?? (range === "1y" ? points : []);
  const change12m = a?.stats.change52w != null ? a.stats.change52w * 100 : rangeChange(yearPoints);

  if (!a) {
    return (
      <div className="space-y-4">
        <BackButton onBack={onBack} />
        <div className="flex min-h-64 items-center justify-center rounded-[20px] bg-card">
          {detail.isError
            ? <p className="text-sm text-muted-foreground">{detail.error instanceof Error ? detail.error.message : "Não deu para carregar o ativo."}</p>
            : <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />}
        </div>
      </div>
    );
  }

  const fii = isFii(a);
  return (
    <div className="space-y-5">
      <BackButton onBack={onBack} />
      <Header a={a} demo={!!demo} onAddToWallet={onAddToWallet} />
      <Summary a={a} fii={fii} change12m={change12m} />
      <PriceChart points={points} range={range} onRange={setRange} loading={!demo && history.isLoading} />
      {!fii && <Indicators a={a} />}
      <Dividends a={a} fii={fii} />
      <About a={a} fii={fii} />
      <p className="text-xs text-muted-foreground">
        Dados da brapi.dev. Cotações podem ter alguns minutos de atraso. Informativo, não é recomendação de investimento.
      </p>
    </div>
  );
};

const BackButton = ({ onBack }: { onBack: () => void }) => (
  <Button variant="ghost" className="-ml-2 rounded-full text-muted-foreground" onClick={onBack}>
    <ArrowLeft className="mr-2 h-4 w-4" />Voltar
  </Button>
);

/* ---------- topo ---------- */

const Logo = ({ a, size = 56 }: { a: AssetDetail; size?: number }) => {
  const [broken, setBroken] = useState(false);
  if (a.logo && !broken && !/BRAPI\.svg$/i.test(a.logo)) {
    return <img src={a.logo} alt="" onError={() => setBroken(true)} className="shrink-0 rounded-2xl bg-white object-contain p-1.5" style={{ width: size, height: size }} />;
  }
  return <span className="grid shrink-0 place-items-center rounded-2xl bg-secondary text-sm font-bold text-primary" style={{ width: size, height: size }}>{a.symbol.slice(0, 4)}</span>;
};

const Header = ({ a, demo, onAddToWallet }: { a: AssetDetail; demo: boolean; onAddToWallet?: (a: AssetDetail) => void }) => {
  const { toast } = useToast();
  const wl = useWatchlist(!demo);
  const [targetOpen, setTargetOpen] = useState(false);
  const watched = wl.isWatched(a.symbol);
  const target = wl.targetFor(a.symbol);
  const up = (a.changePct ?? 0) >= 0;

  const toggle = async () => {
    try { await wl.toggleWatch(a.symbol); }
    catch (e) { toast({ title: "Não deu para salvar", description: e instanceof Error ? e.message : "", variant: "destructive" }); }
  };

  return (
    <div className="flex flex-col gap-5 rounded-[20px] bg-card p-6 lg:flex-row lg:items-center lg:justify-between">
      <div className="flex items-center gap-4">
        <Logo a={a} />
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-semibold tracking-tight">{a.symbol}</h1>
            {a.profile.sector && <span className="rounded-full bg-secondary px-2.5 py-0.5 text-xs text-muted-foreground">{a.profile.sector}</span>}
          </div>
          <p className="truncate text-sm text-muted-foreground">{a.name}</p>
        </div>
      </div>
      <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
        <div>
          <p className="text-3xl font-semibold tracking-tight">{a.price != null ? brl(a.price) : "—"}</p>
          <p className={cn("text-sm font-medium", up ? "text-primary" : "text-destructive")}>
            {a.change != null && `${up ? "+" : ""}${brl(a.change)} `}({fmtPct(a.changePct, true)}) hoje
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" className="rounded-full" onClick={toggle} disabled={demo} aria-pressed={watched}>
            <Star className={cn("mr-2 h-4 w-4", watched && "fill-current text-primary")} />{watched ? "Favorito" : "Favoritar"}
          </Button>
          <Button variant="outline" className="rounded-full" onClick={() => setTargetOpen(true)} disabled={demo}>
            {target ? <BellRing className="mr-2 h-4 w-4 text-primary" /> : <Bell className="mr-2 h-4 w-4" />}
            {target ? brl(target.target_price) : "Preço-alvo"}
          </Button>
          {onAddToWallet && (
            <Button className="rounded-full font-semibold" style={{ background: MINT, color: "#0B100E" }} onClick={() => onAddToWallet(a)}>
              <Plus className="mr-1.5 h-4 w-4" />Carteira
            </Button>
          )}
        </div>
      </div>
      <TargetDialog open={targetOpen} onOpenChange={setTargetOpen} a={a} wl={wl} />
    </div>
  );
};

const TargetDialog = ({ open, onOpenChange, a, wl }: {
  open: boolean; onOpenChange: (o: boolean) => void; a: AssetDetail; wl: ReturnType<typeof useWatchlist>;
}) => {
  const { toast } = useToast();
  const current = wl.targetFor(a.symbol);
  const [value, setValue] = useState("");
  const [alert, setAlert] = useState(true);
  const [busy, setBusy] = useState(false);
  const v = Number(value.replace(",", "."));
  const valid = Number.isFinite(v) && v > 0;
  const dist = valid ? targetDistance(a.price, v) : null;

  return (
    <Dialog open={open} onOpenChange={(o) => {
      if (o) { setValue(current ? String(current.target_price) : ""); setAlert(current?.alert_enabled ?? true); }
      onOpenChange(o);
    }}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Preço-alvo de {a.symbol}</DialogTitle>
          <DialogDescription>Hoje: {a.price != null ? brl(a.price) : "—"}. Avisamos pelos mesmos canais dos lembretes quando a cotação chegar ao alvo.</DialogDescription>
        </DialogHeader>
        <div className="space-y-2">
          <Label htmlFor="target">Preço-alvo (R$)</Label>
          <Input id="target" type="number" step="0.01" min={0} value={value} onChange={(e) => setValue(e.target.value)} placeholder="ex.: 18,50" />
          {dist != null && (
            <p className="text-sm text-muted-foreground">
              {dist >= 0 ? "Precisa subir" : "Precisa cair"} {fmtPct(Math.abs(dist))} para chegar lá.
            </p>
          )}
        </div>
        <label className="flex items-center justify-between gap-3 text-sm">
          <span>Avisar quando chegar</span>
          <Switch checked={alert} onCheckedChange={setAlert} />
        </label>
        <div className="flex gap-2 pt-2">
          {current && (
            <Button variant="ghost" className="rounded-full text-destructive" disabled={busy}
              onClick={async () => { setBusy(true); try { await wl.removeTarget(a.symbol); onOpenChange(false); } finally { setBusy(false); } }}>
              Remover
            </Button>
          )}
          <Button className="ml-auto rounded-full font-semibold" style={{ background: MINT, color: "#0B100E" }} disabled={!valid || busy || a.price == null}
            onClick={async () => {
              setBusy(true);
              try {
                await wl.saveTarget(a.symbol, v, v >= (a.price ?? 0) ? "above" : "below", alert);
                toast({ title: "Preço-alvo salvo", description: `${a.symbol} em ${brl(v)}.` });
                onOpenChange(false);
              } catch (e) {
                toast({ title: "Não deu para salvar", description: e instanceof Error ? e.message : "", variant: "destructive" });
              } finally { setBusy(false); }
            }}>
            Salvar
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

/* ---------- resumo ---------- */

const Card = ({ label, value, sub, tone }: { label: string; value: string; sub?: string; tone?: "up" | "down" }) => (
  <div className="rounded-[20px] bg-card p-5">
    <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{label}</p>
    <p className={cn("mt-2 text-xl font-semibold tracking-tight", tone === "up" && "text-primary", tone === "down" && "text-destructive")}>{value}</p>
    {sub && <p className="mt-1 text-xs text-muted-foreground">{sub}</p>}
  </div>
);

const Summary = ({ a, fii, change12m }: { a: AssetDetail; fii: boolean; change12m: number | null }) => {
  const dy = dy12m(a);
  const ch = change12m;
  const lastIncome = a.dividends[0]?.rate ?? null;
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
      <Card label="DY 12 meses" value={fmtPct(dy)} sub={dy != null ? `${brl(last12m(a.dividends).reduce((s, d) => s + d.rate, 0))} por cota` : undefined} />
      <Card label="Variação 12 meses" value={fmtPct(ch, true)} tone={ch == null ? undefined : ch >= 0 ? "up" : "down"} />
      <Card label="P/VP" value={fmtNum(a.stats.pvp)} />
      {fii
        ? <Card label="Último rendimento" value={lastIncome != null ? brl(lastIncome) : "—"} sub={a.dividends[0]?.paymentDate ? `pago em ${fmtDate(a.dividends[0].paymentDate)}` : undefined} />
        : <Card label="P/L" value={fmtNum(a.stats.pl)} />}
      <Card label={fii ? "Valor patrimonial/cota" : "Valor de mercado"} value={fii ? (a.stats.vpa != null ? brl(a.stats.vpa) : "—") : fmtBig(a.marketCap)} />
    </div>
  );
};

/* ---------- gráfico ---------- */

const PriceChart = ({ points, range, onRange, loading }: { points: HistoryPoint[]; range: Range; onRange: (r: Range) => void; loading: boolean }) => {
  const change = rangeChange(points);
  const up = (change ?? 0) >= 0;
  const color = up ? MINT : "hsl(var(--c-destructive))";
  const long = range === "5y" || range === "max";
  const data = useMemo(() => points.map((p) => ({ ...p, label: new Date(p.t).toLocaleDateString("pt-BR", long ? { month: "short", year: "2-digit" } : { day: "2-digit", month: "short" }) })), [points, long]);
  return (
    <div className="rounded-[20px] bg-card p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm text-muted-foreground">Cotação</p>
          {change != null && <p className={cn("text-lg font-semibold", up ? "text-primary" : "text-destructive")}>{fmtPct(change, true)} no período</p>}
        </div>
        <div className="flex gap-1 rounded-full bg-secondary p-1">
          {RANGES.map((r) => (
            <button key={r.id} type="button" onClick={() => onRange(r.id)} aria-pressed={range === r.id}
              className={cn("rounded-full px-3 py-1 text-xs font-medium transition-colors", range === r.id ? "bg-background text-foreground" : "text-muted-foreground hover:text-foreground")}>
              {r.label}
            </button>
          ))}
        </div>
      </div>
      <div className="mt-4 h-64">
        {loading ? <div className="flex h-full items-center justify-center"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>
          : data.length < 2 ? <div className="flex h-full items-center justify-center text-sm text-muted-foreground">Sem histórico para esse período.</div>
          : (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data} margin={{ left: 0, right: 8, top: 8, bottom: 0 }}>
                <defs>
                  <linearGradient id="assetFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={color} stopOpacity={0.3} />
                    <stop offset="100%" stopColor={color} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="hsl(0 0% 100% / 0.05)" vertical={false} />
                <XAxis dataKey="label" tick={tick} axisLine={false} tickLine={false} minTickGap={28} />
                <YAxis domain={["auto", "auto"]} tickFormatter={(v: number) => v.toLocaleString("pt-BR", { maximumFractionDigits: 2 })} tick={tick} axisLine={false} tickLine={false} width={56} />
                <Tooltip contentStyle={tooltipStyle} labelStyle={{ color: "hsl(0 0% 62%)" }} formatter={(v: number) => [brl(v), "Fechamento"]} />
                <Area type="monotone" dataKey="c" stroke={color} strokeWidth={2} fill="url(#assetFill)" />
              </AreaChart>
            </ResponsiveContainer>
          )}
      </div>
    </div>
  );
};

/* ---------- indicadores ---------- */

type Item = { label: string; value: string; help: string };
const group = (title: string, items: (Item | null)[]) => ({ title, items: items.filter((i): i is Item => !!i && i.value !== "—") });

const Indicators = ({ a }: { a: AssetDetail }) => {
  const s = a.stats;
  const groups = [
    group("Valuation", [
      { label: "P/L", value: fmtNum(s.pl), help: "Preço dividido pelo lucro por ação dos últimos 12 meses." },
      { label: "P/VP", value: fmtNum(s.pvp), help: "Preço dividido pelo valor patrimonial por ação." },
      { label: "LPA", value: s.lpa != null ? brl(s.lpa) : "—", help: "Lucro por ação nos últimos 12 meses." },
      { label: "VPA", value: s.vpa != null ? brl(s.vpa) : "—", help: "Patrimônio líquido dividido pelo número de ações." },
      { label: "EV/EBITDA", value: fmtNum(s.evEbitda), help: "Valor da empresa (com a dívida) dividido pelo EBITDA." },
      { label: "EV/EBIT", value: fmtNum(s.evEbit), help: "Valor da empresa (com a dívida) dividido pelo EBIT." },
      { label: "Beta", value: fmtNum(s.beta), help: "Quanto a ação costuma oscilar em relação à bolsa. 1 = igual à bolsa." },
    ]),
    group("Rentabilidade", [
      { label: "ROE", value: fmtFracPct(s.roe), help: "Lucro líquido sobre o patrimônio líquido." },
      { label: "ROA", value: fmtFracPct(s.roa), help: "Lucro líquido sobre os ativos totais." },
      { label: "ROIC", value: fmtFracPct(s.roic), help: "Retorno sobre o capital investido." },
    ]),
    group("Margens", [
      { label: "Margem bruta", value: fmtFracPct(s.grossMargin), help: "Lucro bruto sobre a receita." },
      { label: "Margem EBITDA", value: fmtFracPct(s.ebitdaMargin), help: "EBITDA sobre a receita." },
      { label: "Margem operacional", value: fmtFracPct(s.operatingMargin), help: "Lucro operacional sobre a receita." },
      { label: "Margem líquida", value: fmtFracPct(s.netMargin), help: "Lucro líquido sobre a receita." },
    ]),
    group("Endividamento", [
      { label: "Dívida/Patrimônio", value: fmtNum(s.debtToEquity), help: "Dívida total dividida pelo patrimônio líquido." },
      { label: "Dív. líquida/EBITDA", value: fmtNum(s.netDebtToEbitda), help: "Quantos anos de EBITDA pagariam a dívida líquida." },
      { label: "Dív. líquida/Patrimônio", value: fmtNum(s.netDebtToEquity), help: "Dívida líquida dividida pelo patrimônio líquido." },
      { label: "Liquidez corrente", value: fmtNum(s.currentRatio), help: "Ativo circulante dividido pelo passivo circulante." },
    ]),
    group("Crescimento", [
      { label: "Receita (12m)", value: fmtFracPct(s.revenueGrowth), help: "Crescimento da receita em relação ao período anterior." },
      { label: "Lucro (12m)", value: fmtFracPct(s.earningsGrowth), help: "Crescimento do lucro em relação ao período anterior." },
    ]),
    group("Números", [
      { label: "Receita", value: fmtBig(s.totalRevenue), help: "Receita total dos últimos 12 meses." },
      { label: "Lucro líquido", value: fmtBig(s.netIncome), help: "Lucro líquido dos últimos 12 meses." },
      { label: "EBITDA", value: fmtBig(s.ebitda), help: "Lucro antes de juros, impostos, depreciação e amortização." },
      { label: "Fluxo de caixa livre", value: fmtBig(s.freeCashflow), help: "Caixa que sobra depois dos investimentos." },
      { label: "Dívida total", value: fmtBig(s.totalDebt), help: "Empréstimos e financiamentos." },
      { label: "Caixa", value: fmtBig(s.totalCash), help: "Caixa e aplicações de curto prazo." },
    ]),
  ].filter((g) => g.items.length);

  if (!groups.length) return null;
  return (
    <div className="rounded-[20px] bg-card p-6">
      <p className="text-sm text-muted-foreground">Indicadores</p>
      <div className="mt-4 space-y-6">
        {groups.map((g) => (
          <div key={g.title}>
            <p className="mb-2 text-sm font-semibold">{g.title}</p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
              {g.items.map((i) => (
                <div key={i.label} className="rounded-xl bg-secondary/60 p-3.5" title={i.help}>
                  <p className="text-xs text-muted-foreground">{i.label}</p>
                  <p className="mt-0.5 font-semibold tabular-nums">{i.value}</p>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

/* ---------- proventos ---------- */

const Dividends = ({ a, fii }: { a: AssetDetail; fii: boolean }) => {
  const byYear = useMemo(() => dividendsByYear(a.dividends), [a.dividends]);
  const recent = a.dividends.slice(0, 12);
  const last = a.dividends[0]?.rate;
  const magic = fii && a.price && last ? magicNumber(a.price, last) : null;
  if (!a.dividends.length) {
    return <div className="rounded-[20px] bg-card p-6"><p className="text-sm text-muted-foreground">Proventos</p><p className="mt-3 text-sm">Nenhum provento registrado.</p></div>;
  }
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="rounded-[20px] bg-card p-6">
        <p className="text-sm text-muted-foreground">Proventos por ano (por {fii ? "cota" : "ação"})</p>
        <div className="mt-4 h-56">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={byYear} margin={{ left: 0, right: 8, top: 8, bottom: 0 }}>
              <CartesianGrid stroke="hsl(0 0% 100% / 0.05)" vertical={false} />
              <XAxis dataKey="year" tick={tick} axisLine={false} tickLine={false} />
              <YAxis tickFormatter={(v: number) => v.toLocaleString("pt-BR", { maximumFractionDigits: 2 })} tick={tick} axisLine={false} tickLine={false} width={48} />
              <Tooltip contentStyle={tooltipStyle} labelStyle={{ color: "hsl(0 0% 62%)" }} cursor={{ fill: "hsl(0 0% 100% / 0.04)" }} formatter={(v: number) => [brl(v), "Total no ano"]} />
              <Bar dataKey="total" fill={MINT} radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        {magic != null && (
          <p className="mt-4 rounded-xl bg-secondary/60 p-3.5 text-sm">
            <span className="font-semibold">Magic Number: {magic.toLocaleString("pt-BR")} cotas</span>
            <span className="text-muted-foreground"> ({brl(magic * a.price!)}) para o último rendimento comprar uma cota nova.</span>
          </p>
        )}
      </div>
      <div className="rounded-[20px] bg-card p-2">
        <p className="px-4 pb-1 pt-4 text-sm text-muted-foreground">Últimos proventos</p>
        <div className="grid grid-cols-[1fr_auto_auto_auto] gap-x-4 px-4 py-2 text-xs text-muted-foreground">
          <span>Tipo</span><span>Data com</span><span>Pagamento</span><span className="text-right">Valor</span>
        </div>
        <ul>
          {recent.map((d, i) => (
            <li key={i} className="grid grid-cols-[1fr_auto_auto_auto] items-center gap-x-4 rounded-xl px-4 py-2.5 text-sm hover:bg-secondary/60">
              <span className="truncate">{d.label === "JCP" ? "JCP" : d.label.charAt(0) + d.label.slice(1).toLowerCase()}</span>
              <span className="tabular-nums text-muted-foreground">{fmtDate(d.exDate)}</span>
              <span className="tabular-nums text-muted-foreground">{fmtDate(d.paymentDate)}</span>
              <span className="text-right font-medium tabular-nums">{d.rate.toLocaleString("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: 2, maximumFractionDigits: 4 })}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};

/* ---------- sobre ---------- */

const About = ({ a, fii }: { a: AssetDetail; fii: boolean }) => {
  const [more, setMore] = useState(false);
  const p = a.profile;
  const facts = [
    ["Setor", p.sector], ["Segmento", p.industry], ["Listagem", p.listingSegment],
    ["CNPJ", p.cnpj?.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, "$1.$2.$3/$4-$5") ?? null],
    [fii ? "Administrador" : "Funcionários", fii ? p.administrator : p.employees?.toLocaleString("pt-BR") ?? null],
  ].filter(([, v]) => v) as [string, string][];
  if (!p.summary && !facts.length) return null;
  return (
    <div className="rounded-[20px] bg-card p-6">
      <p className="text-sm text-muted-foreground">Sobre {fii ? "o fundo" : "a empresa"}</p>
      {p.summary && (
        <>
          <p className={cn("mt-3 whitespace-pre-line text-sm leading-relaxed", !more && "line-clamp-4")}>{p.summary}</p>
          {p.summary.length > 320 && (
            <button type="button" className="mt-2 text-sm font-medium text-primary" onClick={() => setMore((m) => !m)}>{more ? "Ver menos" : "Ver mais"}</button>
          )}
        </>
      )}
      {facts.length > 0 && (
        <dl className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {facts.map(([k, v]) => (
            <div key={k} className="rounded-xl bg-secondary/60 p-3.5"><dt className="text-xs text-muted-foreground">{k}</dt><dd className="mt-0.5 truncate text-sm font-medium">{v}</dd></div>
          ))}
        </dl>
      )}
      {p.website && <a href={p.website} target="_blank" rel="noreferrer" className="mt-4 inline-block text-sm text-primary">{p.website.replace(/^https?:\/\//, "")}</a>}
    </div>
  );
};
