import { useMemo, useState } from "react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Building2, LifeBuoy, Sprout, Target } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import {
  brl, duration, futureValue, growth, magicNumber, monthlyForGoal, monthlyRate, monthsToGoal, parseNum,
} from "@/lib/calculators";

const MINT = "#1FD18A";

type CalcKey = "compound" | "million" | "emergency" | "magic";
const CALCS: { key: CalcKey; label: string; icon: typeof Sprout; hint: string }[] = [
  { key: "compound", label: "Juros compostos", icon: Sprout, hint: "Quanto o dinheiro vira com aportes e uma taxa fixa." },
  { key: "million", label: "Primeiro milhão", icon: Target, hint: "Em quanto tempo chega à meta, ou quanto aportar para chegar no prazo." },
  { key: "emergency", label: "Reserva de emergência", icon: LifeBuoy, hint: "Quanto guardar para cobrir seus gastos por alguns meses." },
  { key: "magic", label: "Magic Number (FII)", icon: Building2, hint: "Quantas cotas para o rendimento comprar uma cota nova todo mês." },
];

/** Calculadoras do +Invest. Livres para todos os planos e sem nenhuma API. */
export const InvestCalculators = () => {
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
      {calc === "emergency" && <Emergency />}
      {calc === "magic" && <Magic />}
      <p className="text-xs text-muted-foreground">Simulação com taxa constante e aporte no fim de cada mês, sem imposto nem inflação. Não é recomendação de investimento.</p>
    </div>
  );
};

/* ---------- peças ---------- */

const Field = ({ id, label, value, onChange, prefix, suffix, placeholder }: {
  id: string; label: string; value: string; onChange: (v: string) => void; prefix?: string; suffix?: React.ReactNode; placeholder?: string;
}) => (
  <div className="space-y-2">
    <Label htmlFor={id}>{label}</Label>
    <div className="relative flex items-center">
      {prefix && <span className="pointer-events-none absolute left-3 text-sm text-muted-foreground">{prefix}</span>}
      <Input id={id} inputMode="decimal" placeholder={placeholder} value={value} onChange={(e) => onChange(e.target.value)}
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

/* ---------- reserva de emergência ---------- */

const Emergency = () => {
  const [expenses, setExpenses] = useState("");
  const [months, setMonths] = useState("6");
  const [saved, setSaved] = useState("0");
  const [monthly, setMonthly] = useState("");

  const E = parseNum(expenses), M = Math.max(0, Math.round(parseNum(months))), S = parseNum(saved), A = parseNum(monthly);
  const goal = E * M;
  const missing = Math.max(0, goal - S);
  const pctDone = goal > 0 ? Math.min(100, (S / goal) * 100) : 0;

  return (
    <Panel
      form={<>
        <Field id="e-exp" label="Gasto mensal" prefix="R$" value={expenses} onChange={setExpenses} placeholder="Quanto você gasta por mês" />
        <div className="space-y-2">
          <Label>Meses de cobertura</Label>
          <div className="flex flex-wrap gap-2">
            {["3", "6", "9", "12"].map((m) => (
              <button key={m} type="button" onClick={() => setMonths(m)} aria-pressed={months === m}
                className={cn("rounded-full px-4 py-2 text-sm font-medium transition-colors",
                  months === m ? "bg-primary/15 text-primary" : "bg-secondary text-muted-foreground hover:text-foreground")}>{m} meses</button>
            ))}
          </div>
        </div>
        <Field id="e-saved" label="Quanto já tem guardado" prefix="R$" value={saved} onChange={setSaved} />
        <Field id="e-monthly" label="Quanto consegue guardar por mês (opcional)" prefix="R$" value={monthly} onChange={setMonthly} />
      </>}
      result={goal <= 0 ? <Empty text="Informe quanto você gasta por mês." /> : <>
        <Big label={`Reserva para ${M} meses`} value={brl(goal)} tone="mint" />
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
