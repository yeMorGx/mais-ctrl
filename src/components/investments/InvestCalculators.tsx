import { useMemo, useState } from "react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Building2, Home, LifeBuoy, PieChart as PieIcon, Sprout, Target } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useMonthlyIncome } from "@/hooks/useMonthlyIncome";
import { averageMonthlySpend, useStatement } from "@/hooks/useStatement";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import {
  brl, duration, financingPlan, futureValue, growth, magicNumber, monthlyForGoal, monthlyRate, monthsToGoal, parseNum, split503020,
} from "@/lib/calculators";

const MINT = "#1FD18A";

type CalcKey = "compound" | "million" | "emergency" | "rule" | "financing" | "magic";
const CALCS: { key: CalcKey; label: string; icon: typeof Sprout; hint: string }[] = [
  { key: "compound", label: "Juros compostos", icon: Sprout, hint: "Quanto o dinheiro vira com aportes e uma taxa fixa." },
  { key: "million", label: "Primeiro milhão", icon: Target, hint: "Em quanto tempo chega à meta, ou quanto aportar para chegar no prazo." },
  { key: "emergency", label: "Reserva de emergência", icon: LifeBuoy, hint: "Quanto guardar para cobrir seus gastos por alguns meses." },
  { key: "rule", label: "Regra 50/30/20", icon: PieIcon, hint: "Quanto da sua renda vai para essenciais, desejos e investir." },
  { key: "financing", label: "Financiamento", icon: Home, hint: "Parcela, juros e total pago de um financiamento (Price ou SAC)." },
  { key: "magic", label: "Magic Number (FII)", icon: Building2, hint: "Quantas cotas para o rendimento comprar uma cota nova todo mês." },
];

/** Calculadoras do +Invest. Livres para todos os planos e sem nenhuma API. */
export const InvestCalculators = ({ committedMonthly = 0 }: {
  /** Assinaturas, parcelas, dívidas e financiamentos do painel, por mês. Preenche os campos sem a pessoa digitar de novo. */
  committedMonthly?: number;
}) => {
  const [calc, setCalc] = useState<CalcKey>("compound");
  const info = CALCS.find((c) => c.key === calc)!;
  return (
    <div className="space-y-5">
      <div className="flex gap-2 overflow-x-auto pb-1">
        {CALCS.map((c) => {
          const Icon = c.icon;
          const on = c.key === calc;
          return (
            <button key={c.key} type="button" onClick={() => setCalc(c.key)} aria-pressed={on}
              className={cn("flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-colors",
                on ? "bg-primary/15 text-primary" : "bg-card text-muted-foreground hover:text-foreground")}>
              <Icon className="h-4 w-4" />{c.label}
            </button>
          );
        })}
      </div>
      <p className="text-sm text-muted-foreground">{info.hint}</p>
      {calc === "compound" && <Compound />}
      {calc === "million" && <Million />}
      {calc === "emergency" && <Emergency committed={committedMonthly} />}
      {calc === "rule" && <Rule committed={committedMonthly} />}
      {calc === "financing" && <Financing />}
      {calc === "magic" && <Magic />}
      <p className="text-xs text-muted-foreground">Simulação com taxa constante e aporte no fim de cada mês, sem imposto nem inflação. Não é recomendação de investimento.</p>
    </div>
  );
};

/* ---------- peças ---------- */

const Field = ({ id, label, value, onChange, prefix, suffix, placeholder, income }: {
  id: string; label: string; value: string; onChange: (v: string) => void; prefix?: string; suffix?: React.ReactNode; placeholder?: string;
  /** É a renda da pessoa: fica borrada no modo privacidade. */
  income?: boolean;
}) => (
  <div className="space-y-2">
    <Label htmlFor={id}>{label}</Label>
    <div className="relative flex items-center">
      {prefix && <span className="pointer-events-none absolute left-3 text-sm text-muted-foreground">{prefix}</span>}
      <Input id={id} data-income={income ? "" : undefined} type="number" min={0} step={prefix ? "0.01" : "any"} placeholder={placeholder} value={value} onChange={(e) => onChange(e.target.value)}
        className={cn(prefix && "pl-9", suffix && "pr-28")} />
      {suffix && <div className="absolute right-1.5">{suffix}</div>}
    </div>
  </div>
);

const Toggle = <T extends string>({ value, onChange, options }: { value: T; onChange: (v: NoInfer<T>) => void; options: [NoInfer<T>, string][] }) => (
  <div className="flex rounded-lg bg-background/60 p-0.5">
    {options.map(([k, l]) => (
      <button key={k} type="button" onClick={() => onChange(k)} aria-pressed={value === k}
        className={cn("rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
          value === k ? "bg-secondary text-foreground" : "text-muted-foreground hover:text-foreground")}>{l}</button>
    ))}
  </div>
);

const Panel = ({ form, result }: { form: React.ReactNode; result: React.ReactNode }) => (
  <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
    <div className="space-y-4 rounded-[20px] bg-card p-6">{form}</div>
    <div className="rounded-[20px] bg-card p-6">{result}</div>
  </div>
);

const Big = ({ label, value, sub, tone }: { label: string; value: string; sub?: string; tone?: "mint" }) => (
  <div>
    <p className="text-sm text-muted-foreground">{label}</p>
    <p className="mt-1 text-3xl font-semibold tracking-tight" style={tone === "mint" ? { color: MINT } : undefined}>{value}</p>
    {sub && <p className="mt-1 text-sm text-muted-foreground">{sub}</p>}
  </div>
);

const Small = ({ label, value }: { label: string; value: string }) => (
  <div className="rounded-xl bg-secondary/60 p-4">
    <p className="text-xs text-muted-foreground">{label}</p>
    <p className="mt-1 font-semibold">{value}</p>
  </div>
);

const Empty = ({ text }: { text: string }) => (
  <div className="flex h-full min-h-48 items-center justify-center text-center text-sm text-muted-foreground">{text}</div>
);

const shortBrl = (n: number) =>
  n >= 1e6 ? `R$ ${(n / 1e6).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} mi`
    : n >= 1e3 ? `R$ ${(n / 1e3).toLocaleString("pt-BR", { maximumFractionDigits: 0 })} mil` : brl(n);

const GrowthChart = ({ initial, monthly, i, months }: { initial: number; monthly: number; i: number; months: number }) => {
  const data = useMemo(() => {
    const pts = growth(initial, monthly, i, months);
    const step = months > 36 ? 12 : 1; // anos inteiros quando o prazo é longo
    return pts.filter((p) => p.month % step === 0 || p.month === months)
      .map((p) => ({ ...p, label: step === 12 ? (p.month % 12 === 0 ? `${p.month / 12}a` : `${Math.floor(p.month / 12)}a${p.month % 12}m`) : `${p.month}m` }));
  }, [initial, monthly, i, months]);
  return (
    <div className="mt-6 h-56">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ left: 0, right: 8, top: 8, bottom: 0 }}>
          <defs>
            <linearGradient id="calcTotal" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={MINT} stopOpacity={0.35} />
              <stop offset="100%" stopColor={MINT} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="hsl(0 0% 100% / 0.05)" vertical={false} />
          <XAxis dataKey="label" tick={{ fill: "hsl(0 0% 62%)", fontSize: 11 }} axisLine={false} tickLine={false} minTickGap={16} />
          <YAxis tickFormatter={shortBrl} tick={{ fill: "hsl(0 0% 62%)", fontSize: 11 }} axisLine={false} tickLine={false} width={72} />
          <Tooltip
            contentStyle={{ background: "hsl(0 0% 11%)", border: "none", borderRadius: 12, fontSize: 12 }}
            labelStyle={{ color: "hsl(0 0% 62%)" }}
            formatter={(v: number, k: string) => [brl(v), k === "total" ? "Total" : "Investido"]}
          />
          <Area type="monotone" dataKey="invested" stroke="hsl(0 0% 45%)" strokeWidth={1.5} fill="transparent" />
          <Area type="monotone" dataKey="total" stroke={MINT} strokeWidth={2} fill="url(#calcTotal)" />
        </AreaChart>
      </ResponsiveContainer>
      <div className="mt-2 flex gap-4 text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full" style={{ background: MINT }} />Total</span>
        <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-[hsl(0_0%_45%)]" />Investido</span>
      </div>
    </div>
  );
};

/* ---------- juros compostos ---------- */

const Compound = () => {
  const [initial, setInitial] = useState("1000");
  const [monthly, setMonthly] = useState("200");
  const [rate, setRate] = useState("");
  const [per, setPer] = useState<"year" | "month">("year");
  const [time, setTime] = useState("10");
  const [unit, setUnit] = useState<"year" | "month">("year");

  const P = parseNum(initial), A = parseNum(monthly), r = parseNum(rate), t = parseNum(time);
  const n = Math.min(1200, Math.round(unit === "year" ? t * 12 : t));
  const i = monthlyRate(r, per);
  const ready = n > 0 && rate.trim() !== "" && (P > 0 || A > 0);
  const total = ready ? futureValue(P, A, i, n) : 0;
  const invested = P + A * n;

  return (
    <Panel
      form={<>
        <Field id="c-initial" label="Valor inicial" prefix="R$" value={initial} onChange={setInitial} />
        <Field id="c-monthly" label="Aporte mensal" prefix="R$" value={monthly} onChange={setMonthly} />
        <Field id="c-rate" label="Taxa de juros" value={rate} onChange={setRate} placeholder="ex.: 10"
          suffix={<Toggle value={per} onChange={setPer} options={[["year", "% a.a."], ["month", "% a.m."]]} />} />
        <Field id="c-time" label="Prazo" value={time} onChange={setTime}
          suffix={<Toggle value={unit} onChange={setUnit} options={[["year", "anos"], ["month", "meses"]]} />} />
      </>}
      result={ready ? <>
        <Big label={`Depois de ${duration(n)}`} value={brl(total)} tone="mint" />
        <div className="mt-5 grid grid-cols-2 gap-3">
          <Small label="Total investido" value={brl(invested)} />
          <Small label="Juros ganhos" value={brl(total - invested)} />
        </div>
        <GrowthChart initial={P} monthly={A} i={i} months={n} />
      </> : <Empty text="Preencha a taxa de juros e o prazo para ver a simulação." />}
    />
  );
};

/* ---------- primeiro milhão ---------- */

const Million = () => {
  const [mode, setMode] = useState<"time" | "monthly">("time");
  const [goal, setGoal] = useState("1000000");
  const [initial, setInitial] = useState("0");
  const [monthly, setMonthly] = useState("1000");
  const [rate, setRate] = useState("");
  const [per, setPer] = useState<"year" | "month">("year");
  const [years, setYears] = useState("20");

  const G = parseNum(goal), P = parseNum(initial), A = parseNum(monthly), r = parseNum(rate);
  const i = monthlyRate(r, per);
  const hasRate = rate.trim() !== "";
  const n = mode === "time" && hasRate && G > 0 ? monthsToGoal(P, A, i, G) : null;
  const months = Math.round(parseNum(years) * 12);
  const need = mode === "monthly" && hasRate && G > 0 && months > 0 ? monthlyForGoal(P, i, G, months) : null;

  return (
    <Panel
      form={<>
        <Toggle value={mode} onChange={setMode} options={[["time", "Quanto tempo leva"], ["monthly", "Quanto aportar"]]} />
        <Field id="m-goal" label="Meta" prefix="R$" value={goal} onChange={setGoal} />
        <Field id="m-initial" label="Quanto você já tem" prefix="R$" value={initial} onChange={setInitial} />
        {mode === "time"
          ? <Field id="m-monthly" label="Aporte mensal" prefix="R$" value={monthly} onChange={setMonthly} />
          : <Field id="m-years" label="Prazo (anos)" value={years} onChange={setYears} />}
        <Field id="m-rate" label="Taxa de juros" value={rate} onChange={setRate} placeholder="ex.: 10"
          suffix={<Toggle value={per} onChange={setPer} options={[["year", "% a.a."], ["month", "% a.m."]]} />} />
      </>}
      result={!hasRate || G <= 0 ? <Empty text="Preencha a meta e a taxa de juros." />
        : mode === "time" ? (
          n === null ? <Empty text="Com esse aporte e essa taxa, a meta não é alcançada em 100 anos." />
            : <>
              <Big label={`Para chegar a ${brl(G)}`} value={n === 0 ? "Você já chegou" : duration(n)} tone="mint"
                sub={n > 0 ? `Total investido: ${brl(P + A * n)} · juros: ${brl(futureValue(P, A, i, n) - (P + A * n))}` : undefined} />
              {n > 0 && <GrowthChart initial={P} monthly={A} i={i} months={n} />}
            </>
        ) : (
          need === null ? <Empty text="Informe o prazo." />
            : <>
              <Big label={`Para chegar a ${brl(G)} em ${duration(months)}`} value={need === 0 ? "Sem aportes" : `${brl(need)} por mês`} tone="mint"
                sub={need === 0 ? "O que você já tem chega à meta só com os juros." : `Total investido: ${brl(P + need * months)}`} />
              <GrowthChart initial={P} monthly={need} i={i} months={months} />
            </>
        )}
    />
  );
};

/* ---------- renda e valores do painel ---------- */

/** Renda mensal única (a mesma do Planejador 50/30/20). */
const IncomeField = ({ id = "income", label = "Seu salário (renda mensal)" }: { id?: string; label?: string }) => {
  const [income, setIncome] = useMonthlyIncome();
  const [text, setText] = useState(income ? String(income) : "");
  // Se a renda mudar em outra tela, acompanha.
  const shown = parseNum(text) === income ? text : income ? String(income) : text;
  return (
    <div className="space-y-2">
      <Field income id={id} label={label} prefix="R$" value={shown} placeholder="ex.: 5000"
        onChange={(v) => { setText(v); setIncome(parseNum(v)); }} />
      <p className="text-xs text-muted-foreground">Fica salvo e vale também no Planejador do painel.</p>
    </div>
  );
};

/** O que a pessoa já tem guardado como reserva na carteira do +Invest. */
const useReserveSaved = () => {
  const { user } = useAuth();
  const { data } = useQuery({
    queryKey: ["reserve-saved", user?.id],
    enabled: !!user?.id,
    queryFn: async () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { data } = await (supabase as any).from("investments").select("type, current_amount, invested_amount").in("type", ["reserva", "caixinha", "poupanca"]);
      return ((data ?? []) as { current_amount: number; invested_amount: number }[]).reduce((s, r) => s + (Number(r.current_amount) || Number(r.invested_amount) || 0), 0);
    },
  });
  return data ?? 0;
};

const Suggest = ({ label, value, onUse }: { label: string; value: number; onUse: () => void }) => value > 0 ? (
  <button type="button" onClick={onUse} className="text-left text-xs text-primary hover:underline">{label}: {brl(value)}. Usar</button>
) : null;

/* ---------- reserva de emergência ---------- */

const Emergency = ({ committed }: { committed: number }) => {
  const [income] = useMonthlyIncome();
  const [base, setBase] = useState<"salary" | "expenses">("salary");
  const [expenses, setExpenses] = useState("");
  const [months, setMonths] = useState("3");
  const [saved, setSaved] = useState("");
  const [monthly, setMonthly] = useState("");
  const reserve = useReserveSaved();
  const { items: statement } = useStatement();
  const realSpend = averageMonthlySpend(statement);

  const B = base === "salary" ? income : parseNum(expenses);
  const M = Math.max(0, Math.round(parseNum(months))), S = parseNum(saved), A = parseNum(monthly);
  const goal = B * M;
  const missing = Math.max(0, goal - S);
  const pctDone = goal > 0 ? Math.min(100, (S / goal) * 100) : 0;

  return (
    <Panel
      form={<>
        <Toggle value={base} onChange={setBase} options={[["salary", "Sobre o salário"], ["expenses", "Sobre os gastos"]]} />
        {base === "salary" ? <IncomeField id="e-income" /> : (
          <div className="space-y-2">
            <Field id="e-exp" label="Gasto mensal" prefix="R$" value={expenses} onChange={setExpenses} placeholder="Quanto você gasta por mês" />
            {realSpend && <Suggest label={`Média do seu extrato (últimos ${realSpend.months} ${realSpend.months === 1 ? "mês" : "meses"}, sem transferências)`} value={Math.round(realSpend.value)} onUse={() => setExpenses(String(Math.round(realSpend.value)))} />}
            <Suggest label="Seus compromissos no painel (assinaturas, parcelas, dívidas)" value={Math.round(committed)} onUse={() => setExpenses(String(Math.round(committed)))} />
          </div>
        )}
        <div className="space-y-2">
          <Label>Meses de cobertura</Label>
          <div className="flex flex-wrap gap-2">
            {["3", "6", "9", "12"].map((m) => (
              <button key={m} type="button" onClick={() => setMonths(m)} aria-pressed={months === m}
                className={cn("rounded-full px-4 py-2 text-sm font-medium transition-colors",
                  months === m ? "bg-primary/15 text-primary" : "bg-secondary text-muted-foreground hover:text-foreground")}>
                {m} meses{m === "3" && <span className="ml-1.5 text-[11px] opacity-80">recomendado</span>}
              </button>
            ))}
          </div>
        </div>
        <div className="space-y-2">
          <Field id="e-saved" label="Quanto já tem guardado" prefix="R$" value={saved} onChange={setSaved} placeholder="0" />
          <Suggest label="Reserva, poupança e caixinha da sua carteira" value={Math.round(reserve)} onUse={() => setSaved(String(Math.round(reserve)))} />
        </div>
        <Field id="e-monthly" label="Quanto consegue guardar por mês (opcional)" prefix="R$" value={monthly} onChange={setMonthly} />
      </>}
      result={goal <= 0 ? <Empty text={base === "salary" ? "Informe o seu salário para ver a reserva recomendada." : "Informe quanto você gasta por mês."} /> : <>
        <Big label={base === "salary" ? `Reserva recomendada: ${M}× o salário` : `Reserva para ${M} meses de gastos`} value={brl(goal)} tone="mint" />
        <div className="mt-6">
          <div className="flex justify-between text-sm"><span className="text-muted-foreground">Guardado</span><span className="font-medium">{pctDone.toLocaleString("pt-BR", { maximumFractionDigits: 0 })}%</span></div>
          <div className="mt-2 h-3 overflow-hidden rounded-full bg-secondary">
            <div className="h-full rounded-full transition-[width] duration-500" style={{ width: `${pctDone}%`, background: MINT }} />
          </div>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-3">
          <Small label="Falta" value={missing > 0 ? brl(missing) : "Nada, reserva completa"} />
          <Small label="Tempo para completar" value={missing <= 0 ? "—" : A > 0 ? duration(Math.ceil(missing / A)) : "Informe o valor por mês"} />
        </div>
      </>}
    />
  );
};

/* ---------- regra 50/30/20 ---------- */

const Rule = ({ committed }: { committed: number }) => {
  const [income] = useMonthlyIncome();
  const r = split503020(income);
  const over = committed > r.needs && r.needs > 0;
  const Row = ({ label, pct, value, note }: { label: string; pct: number; value: number; note: string }) => (
    <div className="rounded-2xl bg-secondary/60 p-4">
      <div className="flex items-baseline justify-between">
        <p className="font-medium">{label} <span className="text-xs text-muted-foreground">{pct}%</span></p>
        <p className="text-xl font-semibold tabular-nums">{brl(value)}</p>
      </div>
      <p className="mt-1 text-xs text-muted-foreground">{note}</p>
    </div>
  );
  return (
    <Panel
      form={<><IncomeField id="r-income" label="Sua renda mensal (líquida)" /></>}
      result={income <= 0 ? <Empty text="Informe a sua renda mensal para dividir." /> : <>
        <div className="space-y-3">
          <Row label="Essenciais" pct={50} value={r.needs} note="Moradia, contas, mercado, transporte, saúde, dívidas." />
          <Row label="Desejos" pct={30} value={r.wants} note="Lazer, restaurantes, assinaturas de entretenimento, compras." />
          <Row label="Investir" pct={20} value={r.savings} note="Reserva de emergência, investimentos, dívidas além do mínimo." />
        </div>
        {committed > 0 && (
          <p className={cn("mt-4 rounded-2xl p-3 text-sm", over ? "bg-warning/10 text-warning" : "bg-primary/10 text-primary")}>
            Seus compromissos do painel (assinaturas, parcelas, dívidas e financiamentos) somam {brl(committed)} por mês,
            {" "}{((committed / income) * 100).toLocaleString("pt-BR", { maximumFractionDigits: 0 })}% da renda.
            {over ? " Já passa da fatia de essenciais." : " Cabe na fatia de essenciais."}
          </p>
        )}
      </>}
    />
  );
};

/* ---------- financiamento ---------- */

const Financing = () => {
  const [price, setPrice] = useState("");
  const [down, setDown] = useState("");
  const [rate, setRate] = useState("");
  const [per, setPer] = useState<"year" | "month">("year");
  const [term, setTerm] = useState("");
  const [unit, setUnit] = useState<"year" | "month">("month");
  const [system, setSystem] = useState<"price" | "sac">("price");
  const [income] = useMonthlyIncome();

  const principal = Math.max(0, parseNum(price) - parseNum(down));
  const n = Math.min(600, Math.round(unit === "year" ? parseNum(term) * 12 : parseNum(term)));
  const ready = principal > 0 && n > 0 && rate.trim() !== "";
  const plan = ready ? financingPlan(principal, monthlyRate(parseNum(rate), per), n, system) : null;

  return (
    <Panel
      form={<>
        <Field id="f-price" label="Valor do bem" prefix="R$" value={price} onChange={setPrice} placeholder="ex.: 300000" />
        <Field id="f-down" label="Entrada" prefix="R$" value={down} onChange={setDown} placeholder="0" />
        <Field id="f-rate" label="Taxa de juros" value={rate} onChange={setRate} placeholder="ex.: 11"
          suffix={<Toggle value={per} onChange={setPer} options={[["year", "% a.a."], ["month", "% a.m."]]} />} />
        <Field id="f-term" label="Prazo" value={term} onChange={setTerm} placeholder="ex.: 360"
          suffix={<Toggle value={unit} onChange={setUnit} options={[["month", "meses"], ["year", "anos"]]} />} />
        <div className="space-y-2">
          <Label>Sistema de amortização</Label>
          <Toggle value={system} onChange={setSystem} options={[["price", "Price (parcela fixa)"], ["sac", "SAC (parcela cai)"]]} />
        </div>
      </>}
      result={!plan ? <Empty text="Informe o valor, a taxa e o prazo para simular." /> : <>
        <Big label={system === "price" ? "Parcela mensal" : "Primeira parcela"} value={brl(plan.first)} tone="mint"
          sub={system === "sac" ? `A última parcela é de ${brl(plan.last)}.` : `${n} parcelas iguais.`} />
        <div className="mt-5 grid grid-cols-2 gap-3">
          <Small label="Valor financiado" value={brl(principal)} />
          <Small label="Total pago" value={brl(plan.total + parseNum(down))} />
          <Small label="Juros" value={brl(plan.interest)} />
          <Small label="Prazo" value={duration(n)} />
        </div>
        {income > 0 && (
          <p className="mt-4 rounded-2xl bg-secondary/60 p-3 text-sm">
            A {system === "price" ? "parcela" : "primeira parcela"} pesa {((plan.first / income) * 100).toLocaleString("pt-BR", { maximumFractionDigits: 0 })}% da sua renda de {brl(income)}.
          </p>
        )}
        <p className="mt-3 text-xs text-muted-foreground">Não inclui seguros, tarifas nem correção. O custo real (CET) costuma ser maior.</p>
      </>}
    />
  );
};

/* ---------- magic number ---------- */

const Magic = () => {
  const [price, setPrice] = useState("");
  const [income, setIncome] = useState("");
  const [owned, setOwned] = useState("");

  const p = parseNum(price), d = parseNum(income), o = Math.max(0, Math.floor(parseNum(owned)));
  const magic = magicNumber(p, d);

  return (
    <Panel
      form={<>
        <Field id="f-price" label="Preço da cota" prefix="R$" value={price} onChange={setPrice} placeholder="ex.: 100,00" />
        <Field id="f-income" label="Último rendimento por cota" prefix="R$" value={income} onChange={setIncome} placeholder="ex.: 0,85" />
        <Field id="f-owned" label="Cotas que você já tem (opcional)" value={owned} onChange={setOwned} />
      </>}
      result={magic === null ? <Empty text="Informe o preço da cota e o último rendimento." /> : <>
        <Big label="Magic Number" value={`${magic.toLocaleString("pt-BR")} cotas`} tone="mint"
          sub="Com essa quantidade, o rendimento de um mês compra uma cota nova." />
        <div className="mt-5 grid grid-cols-2 gap-3">
          <Small label="Investimento necessário" value={brl(magic * p)} />
          <Small label="Rendimento por mês" value={brl(magic * d)} />
          {o > 0 && <Small label="Faltam" value={o >= magic ? "Nenhuma, você já chegou" : `${(magic - o).toLocaleString("pt-BR")} cotas (${brl((magic - o) * p)})`} />}
          {o > 0 && <Small label="Seu rendimento hoje" value={`${brl(o * d)} por mês`} />}
        </div>
        <p className="mt-4 text-xs text-muted-foreground">O rendimento muda de mês a mês; a conta usa o último valor informado.</p>
      </>}
    />
  );
};
