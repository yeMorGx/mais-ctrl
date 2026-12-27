import { useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { Send, TriangleAlert } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { businessPath } from "@/components/dashboard/shell/sections";
import { addMonths, cents } from "@/lib/business";
import { contractIncome, FACTOR, issuedIn, laboreAdvice, laboreFor, simulateLabore, taxDueOn, taxOf, taxWindow } from "@/lib/businessPj";
import { parseBRL } from "@/lib/money";
import { MIN_WAGE, simplesRate, TABLE_YEAR } from "@/lib/pjTax";
import { sendText } from "@/lib/shareFiles";
import { cn } from "@/lib/utils";
import { AMBER_STRIPES, B, Big, brl, btnS, cap, card, fmt, H2, monthName, Muted, pct, RangeRow, Title, type TabProps } from "./parts";

const Tile = ({ label, value, sub }: { label: string; value: string; sub: string }) => <div className="min-w-0 flex-[1_1_130px] rounded-[18px] bg-secondary px-4 py-3.5"><p className="text-[13px] text-muted-foreground">{label}</p><p className="mb-0.5 mt-1 whitespace-nowrap text-[19px] font-semibold tabular-nums">{value}</p><p className="text-[12.5px] text-muted-foreground">{sub}</p></div>;
const shown = (factor: number) => pct(Math.floor(factor * 1000 + 1e-9) / 1000, 1);

/** Régua do fator R: antes de 28% o imposto é o maior; depois, o menor. */
const Ruler = ({ factor, low, high }: { factor: number; low: number; high: number }) => {
  const ok = factor >= FACTOR - 1e-9, at = Math.min(94, Math.max(6, (factor / 0.4) * 100));
  return (
    <div role="img" aria-label={`Fator R de ${shown(factor)}. Abaixo de 28% o imposto é ${pct(high)}; com 28% ou mais, ${pct(low)}.`}>
      <div className="relative h-[58px]">
        <div className="absolute bottom-0 -translate-x-1/2 text-center transition-[left] duration-300 motion-reduce:transition-none" style={{ left: `${at}%` }}>
          <span className={cn("inline-block rounded-full px-3.5 py-1.5 text-[17px] font-bold tabular-nums text-[#0a0a0a]", ok ? "bg-primary" : "bg-warning")}>{shown(factor)}</span><span className={cn("mx-auto block h-4 w-[3px]", ok ? "bg-primary" : "bg-warning")} />
        </div>
      </div>
      <div className="flex h-6 gap-1"><span className="w-[70%] rounded-[99px_5px_5px_99px]" style={{ background: AMBER_STRIPES }} /><span className="flex-1 rounded-[5px_99px_99px_5px] bg-primary" /></div>
      <div className="mt-3.5 flex gap-4">
        <div className="w-[70%]"><p className="text-[17px] font-semibold tabular-nums text-warning">{pct(high)}</p><p className="text-[13.5px] text-muted-foreground">abaixo de 28%</p></div>
        <div className="min-w-0 flex-1"><p className="text-[17px] font-semibold tabular-nums text-primary">{pct(low)}</p><p className="text-[13.5px] text-muted-foreground">28% ou mais</p></div>
      </div>
    </div>
  );
};

export const TaxTab = ({ d, today }: TabProps) => {
  const now = today.slice(0, 7), t = taxOf(d, now), issued = issuedIn(d, now), expected = contractIncome(d, now), billed = Math.max(issued, expected), das = cents(billed * t.rate);
  const labore = laboreFor(d.profile, now), advice = laboreAdvice(d, today), { toast } = useToast();
  const usual = simulateLabore(d, today, labore), top = Math.max(MIN_WAGE + 1000, Math.ceil(Math.max(labore * 1.35, usual.month * 0.38) / 100) * 100);
  const [pick, setPick] = useState<number | null>(null), sim = simulateLabore(d, today, pick ?? labore), diff = cents(sim.total - usual.total);
  const [extra, setExtra] = useState("3.000,00"), value = parseBRL(extra), raise = advice && value ? advice.raiseFor(value) : 0;
  const window = taxWindow(now), skips = window[11] < addMonths(now, -1), chips = [...window, ...(skips ? [addMonths(now, -1)] : []), now];
  const opened = d.profile.opened_on?.slice(0, 7) ?? "";

  const send = async () => {
    const changed = pick !== null && pick !== labore, year = advice ? ` Nos últimos 12 meses foram ${brl(advice.billed)} em notas e ${brl(advice.payroll)} de pró-labore${`, fator R de ${shown(advice.factor)}`}.` : "";
    const text = `Oi! Queria confirmar o meu imposto.${year} ${changed ? `Quero mudar o pró-labore de ${brl(labore)} para ${brl(pick)}. Pela minha conta, o imposto e o INSS juntos ficam em ${brl(sim.total)} por mês. Está certo?` : `Meu pró-labore é ${brl(labore)} e a alíquota que calculei é ${pct(t.rate)}. Está certo?`}`;
    try { const how = await sendText(text); if (how === "copied") toast({ title: "Mensagem copiada", description: "Cole na conversa com o contador." }); }
    catch { toast({ title: "Não deu para mandar", description: "Tente de novo.", variant: "destructive" }); }
  };

  const setup = <Link to={businessPath("setup")} className="font-medium text-warning underline underline-offset-4">Abrir o Cadastro</Link>;
  const note: ReactNode = t.guess ? <>Estimativa pelos contratos. Informe quanto faturou em cada mês. {setup}</> : t.missing.length ? <>{t.missing.length === 1 ? `Falta informar ${monthName(t.missing[0])} de ${t.missing[0].slice(0, 4)}` : `Faltam ${t.missing.length} meses`}. A conta usa só os que você informou. {setup}</> : null;
  return (
    <>
      <Title title="Imposto" sub="Quanto sai de cada nota e o que faz isso mudar." />
      <div className="space-y-3">
        <section className={cn(card, "sm:p-8")}>
          <div className="flex flex-col justify-between gap-x-12 gap-y-4 lg:flex-row lg:items-end">
            <div className="min-w-0">
              <p className="text-[13.5px] text-muted-foreground">Imposto das notas de {monthName(now)}</p>
              <Big>{brl(das)}</Big>
              <p className="mt-3.5 text-[15px] text-muted-foreground">{billed ? <>{pct(t.rate)} de <B>{brl(billed)}</B>. Vence em {fmt(taxDueOn("das", now), "d 'de' MMMM")}.{issued < expected && " Conta com as notas dos contratos que ainda não saíram."}</> : "Nenhuma nota neste mês."}</p>
            </div>
            <p className="shrink-0 text-[14.5px] lg:max-w-[380px] leading-relaxed text-muted-foreground">{t.annex === null ? <>A alíquota de {pct(t.rate)} veio do seu Cadastro. Se o contador passar outra, mude lá.</> : t.early ? <>Nos dois primeiros meses da empresa o imposto é {pct(t.rate)}. Depois disso ele passa a depender do <B>fator R</B>, o pró-labore dividido pelo que você faturou.</> : <><B>O fator R</B> é o pró-labore dividido pelo que você faturou em 12 meses. Ele escolhe entre duas tabelas do Simples.</>}</p>
          </div>
          {t.factor !== null && <div className="mt-5"><Ruler factor={t.factor} low={simplesRate("III", t.year)} high={simplesRate("V", t.year)} /></div>}
          {note && <p className="mt-5 rounded-2xl bg-warning/15 px-4 py-3 text-[14px] leading-normal">{note}</p>}
        </section>

        {usual.month > 0 && (
          <div className={cn("grid gap-3", advice && "lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]")}>
            <section className={card}>
              <H2>E se o pró-labore mudar?</H2>
              <Muted className="mb-4 mt-1 text-[13.5px]">Com {brl(usual.month)} de notas por mês e o mesmo pró-labore por 12 meses.</Muted>
              <RangeRow id="labore" label="Pró-labore por mês" min={0} max={top} step={20} value={pick ?? labore} onChange={setPick} show={brl(pick ?? labore)} />
              <div className="mt-3.5 flex flex-wrap gap-2.5"><Tile label="Imposto" value={brl(sim.das)} sub={`${pct(sim.rate)} da nota`} /><Tile label={sim.ir ? "INSS e IR" : "INSS"} value={brl(sim.inss + sim.ir)} sub={sim.ir ? "saem do pró-labore" : "11% do pró-labore"} /><Tile label="Tudo junto" value={brl(sim.total)} sub="por mês" /></div>
              <p aria-live="polite" className="mt-3.5 text-[14.5px] font-medium">{pick === null || pick === labore ? "É o pró-labore de hoje." : diff === 0 ? "Dá no mesmo que hoje." : <span className={diff > 0 ? "text-warning" : "text-primary"}>{brl(Math.abs(diff))} {diff > 0 ? "a mais por mês do que hoje." : "a menos por mês do que hoje."}</span>}</p>
              {sim.factor !== null && sim.annex && <Muted className="mt-1 text-[13.5px]">Fator R de {shown(sim.factor)}.{(pick ?? labore) > 0 && (pick ?? labore) < MIN_WAGE && ` Abaixo do salário mínimo de ${TABLE_YEAR} (${brl(MIN_WAGE)}), fale com o contador.`}</Muted>}
            </section>
            {advice && (
              <section className={card}>
                <TriangleAlert className="h-[22px] w-[22px] text-warning" />
                {advice.need === 0 ? <>
                  <h2 className="mt-3 text-[20px] font-semibold leading-snug tracking-[-.01em]">{advice.room ? `Cabem só mais ${brl(advice.room)} em notas extras` : "Não cabe mais nenhuma nota extra"}</h2>
                  <Muted className="mt-2.5 text-[14.5px]">Somando os 12 meses. Passou disso com o mesmo pró-labore, o fator R cai para menos de 28% e o imposto sobe <B className="text-warning">{brl(advice.jump)}</B> por mês.</Muted>
                </> : <>
                  <h2 className="mt-3 text-[20px] font-semibold leading-snug tracking-[-.01em]">Faltam {brl(advice.need)} de pró-labore para chegar a 28%</h2>
                  <Muted className="mt-2.5 text-[14.5px]">Somando os 12 meses. Com 28%, o imposto cai <B className="text-warning">{brl(advice.jump)}</B> por mês. Compare com o INSS a mais antes de decidir.</Muted>
                </>}
                <div className="mt-4 rounded-[18px] bg-secondary px-[18px] py-4">
                  <label htmlFor="extra" className="text-[13.5px] text-muted-foreground">Vai emitir uma nota extra de quanto?</label>
                  <Input id="extra" inputMode="decimal" autoComplete="off" placeholder="0,00" value={extra} onChange={(e) => setExtra(e.target.value)} className="mt-2 max-w-[180px] bg-background tabular-nums" />
                  <p aria-live="polite" className="mt-3 text-[15px] font-medium leading-normal">{!value ? "Informe o valor da nota." : raise ? <>Some {brl(raise)} ao pró-labore do mesmo mês para ficar com 28%.</> : "Cabe. O fator R continua em 28% ou mais."}</p>
                </div>
              </section>
            )}
          </div>
        )}

        {t.annex !== null && !t.early && (
          <section className={card}>
            <H2>Os meses que contam para {monthName(now)}</H2>
            <ol className="mt-4 grid grid-cols-5 gap-1.5 sm:grid-cols-7 xl:grid-cols-[repeat(14,minmax(0,1fr))]">
              {chips.map((m) => {
                const counts = window.includes(m) && m >= opened, lost = t.missing.includes(m), skip = !counts && m !== now;
                return <li key={m} title={counts && !lost ? `${brl(issuedIn(d, m))} em notas, ${brl(laboreFor(d.profile, m))} de pró-labore` : undefined} style={skip ? { background: "repeating-linear-gradient(135deg,#333 0 3px,transparent 3px 8px)" } : undefined}
                  className={cn("rounded-[14px] px-1 py-2.5 text-center text-[13.5px] font-semibold", m === now ? "shadow-[inset_0_0_0_1.5px_currentColor]" : lost ? "text-warning shadow-[inset_0_0_0_1.5px_currentColor]" : skip ? "text-muted-foreground line-through" : "bg-[#127a50] text-white")}>
                  {cap(fmt(`${m}-01`, "MMM").replace(".", ""))}<span className={cn("block text-[11.5px] font-normal", counts && !lost ? "text-[#d9f3e7]" : "text-muted-foreground")}>{m.slice(0, 4)}</span>
                </li>;
              })}
            </ol>
            <Muted className="mt-3.5">{skips && <>Desde janeiro de 2027, o mês anterior fica de fora. Por isso {monthName(addMonths(now, -1))} não entra na conta de {monthName(now)}. </>}{opened > window[0] && "Empresa com menos de 14 meses usa a média dos meses que já existem. "}O imposto conta pela data da nota, não do pagamento.</Muted>
          </section>
        )}
        <section className={cn(card, "flex flex-wrap items-center justify-between gap-x-6 gap-y-3.5")}>
          <div className="min-w-0 flex-[1_1_320px]"><H2>Antes de mudar o pró-labore, fale com o contador</H2><Muted className="mt-1.5">{t.annex === null ? "Ele confirma a alíquota e faz a folha." : "Ele confirma se a sua atividade usa o fator R e faz a folha."} O +Ctrl escreve a mensagem com estes números.</Muted></div>
          <button type="button" onClick={() => void send()} className={btnS}><Send className="h-4 w-4" /> Mandar para o contador</button>
        </section>
        <p className="px-1 text-[13px] text-muted-foreground">Estimativa. INSS e Imposto de Renda pelas tabelas de {TABLE_YEAR}.</p>
      </div>
    </>
  );
};
