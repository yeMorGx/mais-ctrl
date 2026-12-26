import { Salary } from "@/components/privacy/Salary";
import { usePrivacy } from "@/hooks/usePrivacy";
import { useState, type ReactNode } from "react";
import { format } from "date-fns";
import { ArrowRight, Eye, EyeOff, Pencil } from "lucide-react";
import { useIncome } from "@/hooks/useIncome";
import { useMonthlyIncome } from "@/hooks/useMonthlyIncome";
import { incomeIn, type IncomeSetup } from "@/lib/income";
import { cn } from "@/lib/utils";
import { IncomeDialog } from "./IncomeDialog";

const brl = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

const Stat = ({ label, value, note, tone, className }: { label: ReactNode; value: ReactNode; note: ReactNode; tone?: string; className?: string }) => (
  <div className={cn("min-w-0 rounded-2xl bg-secondary/60 p-4", className)}>
    <p className="text-[13px] text-muted-foreground">{label}</p>
    <p className={cn("mt-1 truncate text-[1.2rem] sm:text-[1.35rem] font-semibold leading-tight tracking-tight tabular-nums", tone)}>{value}</p>
    <p className="mt-1 text-[12.5px] leading-snug text-muted-foreground">{note}</p>
  </div>
);

type Extra = { total: number; received: number; pending: number };
/** Dinheiro que vem de outra parte do +Ctrl, como o +Driver e o Negócio. */
export type IncomeExtra = { label: string; value: Extra | "loading" | "failed" | null };
/** No card do mês: quanto caiu na conta, quanto já saiu e quanto sobra. Sem renda cadastrada, chama para cadastrar. */
export const MonthIncome = ({ total, gone, today, demo, extras = [] }: { total: number; gone: number; today: Date; demo?: IncomeSetup | null; extras?: IncomeExtra[] }) => {
  const isDemo = demo !== undefined;
  const income = useIncome(!isDemo);
  const [suggested] = useMonthlyIncome();
  const [local, setLocal] = useState(demo ?? null);
  const [open, setOpen] = useState(false);
  const { salaryHidden, setSalaryHidden } = usePrivacy();
  const setup = isDemo ? local : income.setup;
  if (!isDemo && (income.loading || income.failed) || extras.some((x) => x.value === "loading")) return null;
  const added = extras.flatMap((x) => (x.value && typeof x.value === "object" ? [{ label: x.label, ...x.value }] : [])), sum = (k: keyof Extra) => added.reduce((t, x) => t + x[k], 0);
  const ride = added.length ? { total: sum("total"), received: sum("received"), pending: sum("pending") } : null;

  const dialog = (
    <IncomeDialog open={open} onClose={() => setOpen(false)} setup={setup} suggested={suggested} spent={total}
      onSave={isDemo ? async (s) => setLocal(s) : income.save} />
  );

  if (!setup && !ride) {
    return (
      <>
        <button type="button" onClick={() => setOpen(true)}
          className="group mt-7 flex w-full items-center justify-between gap-4 rounded-2xl bg-primary/10 p-4 text-left transition-colors hover:bg-primary/15">
          <span>
            <span className="block text-[15px] font-medium">Quanto sobra no seu mês?</span>
            <span className="mt-0.5 block text-[13.5px] text-muted-foreground">Diga quanto você recebe e em que dia cai.</span>
          </span>
          <span className="inline-flex shrink-0 items-center gap-1.5 text-[14px] font-semibold text-primary">Cadastrar renda <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" /></span>
        </button>
        {dialog}
      </>
    );
  }

  const fixed = setup ? incomeIn(setup, today) : { total: 0, received: 0, pending: 0, next: null };
  const add = (a: number, b = 0) => Math.round((a + b) * 100) / 100;
  const m = { ...fixed, total: add(fixed.total, ride?.total), received: add(fixed.received, ride?.received), pending: add(fixed.pending, ride?.pending) };
  const rest = Math.round((m.total - total) * 100) / 100;
  return (
    <div className="mt-7">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        <Stat label="Caiu na conta" value={<Salary>{brl(m.received)}</Salary>} note={ride && m.pending > 0 ? <>+ <Salary>{brl(m.pending)}</Salary> ainda vai cair</> : m.next ? <>+ <Salary>{brl(m.pending)}</Salary> a partir de {format(m.next.date, "d/MM")}</> : "tudo do mês já caiu"} />
        <Stat label="Já saiu" value={brl(gone)} note={total > gone ? <>faltam {brl(total - gone)}</> : "nada mais a pagar"} />
        <Stat className="col-span-2 sm:col-span-1" label={rest >= 0 ? "Sobra no mês" : "Falta no mês"} value={<Salary>{brl(Math.abs(rest))}</Salary>} tone={rest >= 0 ? "text-primary" : "text-warning"}
          note={rest >= 0 ? "depois de pagar tudo" : "os gastos passam da renda"} />
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-[13px] text-muted-foreground">
        <p>Renda do mês: <Salary className="font-medium text-foreground tabular-nums">{brl(m.total)}</Salary>{added.map((x) => <span key={x.label} className="block">Inclui <Salary className="tabular-nums">{brl(x.total)}</Salary> do {x.label}</span>)}{extras.filter((x) => x.value === "failed").map((x) => <span key={x.label} className="block">Não deu para somar o {x.label} agora.</span>)}</p>
        <div className="flex items-center gap-4">
          <button type="button" onClick={() => setSalaryHidden(!salaryHidden)} className="inline-flex items-center gap-1.5 transition-colors hover:text-foreground">
            {salaryHidden ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />} {salaryHidden ? "Mostrar salário" : "Esconder salário"}
          </button>
          <button type="button" onClick={() => setOpen(true)} className="inline-flex items-center gap-1.5 transition-colors hover:text-foreground"><Pencil className="h-3.5 w-3.5" /> {setup ? "Editar" : "Cadastrar outra renda"}</button>
        </div>
      </div>
      {dialog}
    </div>
  );
};
