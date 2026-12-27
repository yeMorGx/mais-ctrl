import { useState } from "react";
import { serif } from "@/components/story/chapters";
import { contractIncome, companyCosts } from "@/lib/businessPj";
import { comparePj, TABLE_YEAR } from "@/lib/pjTax";
import { cn } from "@/lib/utils";
import { B, brl, brl0, card, H2, Muted, pct, RangeRow, Title, type TabProps } from "./parts";

const Fact = ({ title, value, children }: { title: string; value?: string; children: React.ReactNode }) => <section className={card}><H2>{title}</H2>{value && <p className="mt-2 text-[26px] font-semibold tracking-[-.01em] tabular-nums">{value}</p>}<Muted className={value ? "mt-0.5" : "mt-2"}>{children}</Muted></section>;
const snap = (n: number, min: number, max: number) => Math.min(max, Math.max(min, Math.round(n / 100) * 100));

export const CompareTab = ({ d, today }: TabProps) => {
  const costs = companyCosts(d, today.slice(0, 7)).total, fixedRate = d.profile.tax_mode === "fixed" ? Number(d.profile.tax_rate ?? 0) / 100 : null;
  const [salary, setSalary] = useState(8000), [benefits, setBenefits] = useState(1400), [note, setNote] = useState(() => snap(contractIncome(d, today.slice(0, 7)) || 12000, 3000, 40000));
  const c = comparePj({ salary, benefits, note, costs, fixedRate }), top = Math.max(c.clt.total, c.pj, 1), gap = Math.round(Math.abs(c.diff)), pj = c.diff > 0;
  const piece = (label: string, value: number, color: string, ink: string) => value > 0 && (
    <span key={label} className="flex min-h-[23px] items-center justify-between gap-1.5 overflow-hidden rounded-[10px] px-2.5 text-[12px] transition-[height] duration-300 motion-reduce:transition-none sm:px-4 sm:text-[13.5px]" style={{ height: `${(value / top) * 100}%`, background: color, color: ink }}><span className="min-w-0 truncate">{label}</span><b className="shrink-0 font-semibold tabular-nums">{brl0(value)}</b></span>
  );
  return (
    <>
      <Title title="PJ ou CLT" sub="Compare uma proposta com a outra antes de aceitar." />
      <div className="space-y-3">
        <div className="grid gap-3 lg:grid-cols-2">
          <section className={cn(card, "sm:p-8")}>
            <p className="text-[13.5px] text-muted-foreground">Com estas duas propostas</p>
            <p aria-live="polite" className={cn("mt-3 text-[2.9rem] leading-none tracking-[-.02em] sm:text-[3.6rem]", gap > 0 && pj && "text-primary")} style={serif}>{gap === 0 ? "Dá no mesmo" : pj ? "PJ rende mais" : "CLT rende mais"}</p>
            <Muted className="mb-6 mt-3 text-[15px]">Diferença de <B>{brl0(gap)}</B> por mês, já contando 13º e férias dos dois lados.</Muted>
            <div className="space-y-2">
              <RangeRow id="cmp-clt" label="Salário CLT" min={1700} max={30000} step={100} value={salary} onChange={setSalary} show={brl0(salary)} />
              <RangeRow id="cmp-ben" label="Benefícios da CLT por mês" min={0} max={4000} step={50} value={benefits} onChange={setBenefits} show={brl0(benefits)} />
              <RangeRow id="cmp-pj" label="Nota PJ por mês" min={3000} max={40000} step={100} value={note} onChange={setNote} show={brl0(note)} />
            </div>
          </section>
          <section className={cn(card, "grid grid-cols-2 gap-3 sm:gap-6 sm:p-8")}>
            {([["CLT, por mês", c.clt.total, [piece("Benefícios", benefits, "#4a4a4a", "#f5f3ef"), piece("FGTS", c.clt.fgts, "#625e56", "#f5f3ef"), piece("13º e férias", c.clt.leave, "#b3aea3", "#171614"), piece("Salário líquido", c.clt.net, "#f5f3ef", "#171614")]], ["PJ, por mês", c.pj, [piece("Livre para você", Math.max(0, c.pj), "#1fd18a", "#0a0a0a")]]] as const).map(([label, total, pieces]) => (
              <div key={label} className="flex min-w-0 flex-col justify-end"><div className="flex h-[300px] flex-col justify-end gap-[3px] sm:h-[340px]">{pieces}</div><p className="mt-3.5 text-[13.5px] text-muted-foreground">{label}</p><p className="text-[22px] font-semibold tracking-[-.01em] tabular-nums sm:text-[24px]">{brl0(total)}</p></div>
            ))}
          </section>
        </div>
        <div className="grid gap-3 md:grid-cols-3">
          <Fact title="Nota mínima para empatar" value={brl0(c.even)}>Com menos do que isso, a CLT paga mais.</Fact>
          <Fact title="Como o PJ é calculado">{fixedRate === null ? "Simples com o menor pró-labore que mantém o fator R em 28%" : `Alíquota de ${pct(fixedRate)}, do seu Cadastro`}, INSS, {costs ? `${brl(costs)} das contas da empresa` : "sem contas da empresa, porque nenhuma está em A pagar"}, e 11 notas no ano, com um mês de férias.</Fact>
          <Fact title="O que esta conta não soma">Na CLT: multa do FGTS, seguro-desemprego e uma aposentadoria maior. O FGTS entra na soma, mas fica preso na Caixa.</Fact>
        </div>
        <p className="px-1 text-[13px] text-muted-foreground">Estimativa com as tabelas de INSS e Imposto de Renda de {TABLE_YEAR}.</p>
      </div>
    </>
  );
};
