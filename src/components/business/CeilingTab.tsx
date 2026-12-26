import { Send, TriangleAlert } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { businessPath } from "@/components/dashboard/shell/sections";
import { addMonths } from "@/lib/business";
import { ceilingView, MEI_CEILING } from "@/lib/businessCeiling";
import { sendText } from "@/lib/shareFiles";
import { cn } from "@/lib/utils";
import { CeilingChart } from "./CeilingChart";
import { B, Big, brl, brl0, btnS, card, fmt, G, GoTo, H2, monthList, monthName, Muted, Title, type TabProps } from "./parts";

export const CeilingTab = ({ d, today }: TabProps) => {
  const { toast } = useToast(), now = today.slice(0, 7), v = ceilingView(d, today), passed = v.billed > v.ceiling;
  const goes = !passed && !!v.passesIn, partial = v.ceiling !== (MEI_CEILING[v.year] ?? MEI_CEILING[2028]);
  const span = `${monthName(addMonths(now, -3))} a ${monthName(addMonths(now, -1))}`, rest = 12 - Number(now.slice(5));
  /** Mostra quanto ainda cabe por mês. */
  const inside = !passed && v.safePerMonth !== null && rest > 0;
  const gap = !!v.missing.length;
  const share = async () => {
    const text = `${d.profile.name}: faturei ${brl(v.billed)} em ${v.year} até ${fmt(today, "dd/MM")}. O teto do MEI é ${brl(v.ceiling)}.${v.yearEnd === null ? "" : ` No ritmo de ${span}, o ano fecha em ${brl(v.yearEnd)}.`}${gap ? ` Sem contar ${monthList(v.missing)}.` : ""}`;
    try { if (await sendText(text) === "copied") toast({ title: "Texto copiado", description: "Cole na conversa com o contador." }); }
    catch { toast({ title: "Não deu para compartilhar", variant: "destructive" }); }
  };
  return (
    <>
      <Title title="Teto do MEI" sub="Quanto você já faturou no ano e até onde pode ir." />
      <section className={cn(card, "sm:p-8")}>
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
          <div>
            <p className="text-[13.5px] text-muted-foreground">{passed ? `Você passou do teto de ${v.year} em` : `Ainda dá para faturar em ${v.year}`}</p>
            <Big className={passed ? "text-warning" : undefined}>{brl(passed ? v.billed - v.ceiling : v.left)}</Big>
            <p className="mt-3.5 text-[15px] text-muted-foreground">Você já faturou <B>{brl(v.billed)}</B> dos <B>{brl(v.ceiling)}</B> permitidos.</p>
            {gap && <p className="mt-2 text-[14px] text-warning">Este total não inclui {monthList(v.missing)}.</p>}
          </div>
          <ul className="flex flex-wrap gap-x-5 gap-y-2 text-[13px] text-muted-foreground">
            <li className="flex items-center gap-2"><span className="h-3.5 w-3.5 rounded" style={{ background: G }} />Faturado</li>
            {v.yearEnd !== null && <li className="flex items-center gap-2"><span className="h-3.5 w-3.5 rounded" style={{ background: "repeating-linear-gradient(135deg,#1c8a5e 0 3px,transparent 3px 8px)" }} />Previsto</li>}
            <li className="flex items-center gap-2"><span className="w-3.5 border-t-2 border-dashed border-warning" />Teto</li>
          </ul>
        </div>
        <div className="mt-8 sm:hidden"><CeilingChart view={v} height={220} now={now} /></div>
        <div className="mt-8 hidden sm:block"><CeilingChart view={v} height={310} now={now} /></div>
      </section>
      <div className={cn("mt-3 grid grid-cols-1 gap-3", inside ? "lg:grid-cols-3" : "lg:grid-cols-2")}>
        <section className={card}>
          {(goes || passed || gap) && <TriangleAlert className="mb-3.5 h-[22px] w-[22px] text-warning" />}
          <h2 className="text-[20px] font-semibold leading-snug">{passed ? "O faturamento já passou do teto" : gap ? (v.missing.length === 1 ? "Falta 1 mês deste ano no Cadastro" : `Faltam ${v.missing.length} meses deste ano no Cadastro`) : v.average === null ? "A previsão ainda não começou" : goes ? <>Nesse ritmo, você passa do teto em {monthName(v.passesIn!)}</> : "Nesse ritmo, o ano fecha dentro do teto"}</h2>
          <Muted className="mt-2.5 text-[14.5px]">{gap ? "Sem eles, o total sai menor do que foi e não dá para prever o ano. Se não vendeu no mês, escreva 0." : v.average === null ? "Ela aparece com 3 meses fechados. Para ver antes, preencha no Cadastro o que você já faturou." : <>A conta usa a média de {span}, {brl(v.average)} por mês. O ano fecharia em <B>{brl(v.yearEnd!)}</B>{v.over > 0 ? <>, <B className="text-warning">{brl(v.over)}</B> acima do teto.</> : "."}</>}</Muted>
          {gap && <div className="mt-3"><GoTo to={businessPath("setup")}>Preencher no Cadastro</GoTo></div>}
        </section>
        {inside && (
          <section className={card}>
            <H2>Para ficar dentro</H2>
            <p className="mt-3 text-[26px] font-semibold tracking-[-.02em] tabular-nums">Até {brl(v.safePerMonth!)}</p>
            <Muted className="mt-1">{rest === 1 ? "em dezembro" : <>por mês, de {monthName(addMonths(now, 1))} a dezembro</>}, se {monthName(now)} fechar na média ou acima dela.</Muted>
          </section>
        )}
        <section className={card}>
          <H2>{passed || goes ? "Vai passar?" : "Mandar para o contador"}</H2>
          <Muted className="mb-4 mt-2 text-[14.5px]">{passed ? "Fale com o contador agora." : goes ? (v.passesIn! > now ? `Fale com o contador antes de ${monthName(v.passesIn!)}.` : "Fale com o contador neste mês.") : "Um texto com o faturado e o teto, pronto para enviar."}</Muted>
          <button type="button" onClick={() => void share()} className={btnS}><Send className="h-4 w-4" /> {v.yearEnd === null ? "Mandar o faturado" : "Mandar esta previsão"}</button>
        </section>
      </div>
      <section className={cn(card, "mt-3")}>
        <H2>O teto por ano</H2>
        <ul className="mt-3.5 space-y-3">
          {Object.entries(MEI_CEILING).map(([y, value]) => {
            const on = Number(y) === Math.min(v.year, 2028);
            return <li key={y} className="flex items-center gap-3.5 text-[14px]"><span className={cn("w-10", on ? "font-semibold" : "text-muted-foreground")}>{y}</span><span className="h-2.5 flex-1 overflow-hidden rounded-full bg-secondary"><span className="block h-full rounded-full" style={{ width: `${value / 1400}%`, background: on ? G : "#5a5a5a" }} /></span><span className="w-24 text-right font-semibold tabular-nums">{brl0(value)}</span></li>;
          })}
        </ul>
        <Muted className="mt-3.5 text-[12.5px]">Lei Complementar 238, de 21 de outubro de 2026.{partial && ` No ano em que você abriu, o teto é proporcional: ${brl(v.ceiling)}.`} O faturamento conta no dia em que o cliente paga.</Muted>
      </section>
    </>
  );
};
