import { useState } from "react";
import { Link } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowLeftRight, Check, FileText, Plus, TriangleAlert } from "lucide-react";
import { serif } from "@/components/story/chapters";
import { businessPath } from "@/components/dashboard/shell/sections";
import { addDays, openBills, openReceivables } from "@/lib/business";
import { breakView, dueNotes, endingSoon, FACTOR, issueDateOf, laboreAdvice, noteView, payDateOf, taxDueOn, taxOf, type NoteView } from "@/lib/businessPj";
import { cn } from "@/lib/utils";
import { tv } from "@/i18n/values";
import { DayGrid } from "./TimeOffTab";
import { useIssue } from "./useIssue";
import { B, brl, btnP, btnS, card, COLS, daysBetween, dayTitle, fmt, GoTo, Group, H2, monthName, Muted, pct, Row, type TabProps } from "./parts";

const top = () => window.scrollTo({ top: 0 });

/** A nota do mês, rasgada em partes. A primeira é da pessoa; as outras já têm destino. */
const TornNote = ({ n, today, saved }: { n: NoteView; today: string; saved: boolean }) => {
  const still = useReducedMotion(), month = monthName(n.month);
  const title = n.state === "expected" ? `Contratos de ${month}` : n.state === "waiting" ? `Notas de ${month}, a receber em ${fmt(n.on!, "dd/MM")}` : n.open ? `Notas de ${month}, faltam ${brl(n.open)}` : `Notas de ${month}, pagas em ${fmt(n.on!, "dd/MM")}`;
  const stubs = ([
    ["Férias e 13º", n.save, saved ? `Guardado em ${monthName(today.slice(0, 7))}` : "Para guardar", "timeoff"],
    ["Imposto", n.tax, `${pct(n.rate)}, vence em ${fmt(taxDueOn("das", n.month), "dd/MM")}`, "tax"],
    [n.ir ? "INSS e Imposto de Renda" : "INSS", n.inss + n.ir, n.ir ? "Saem do pró-labore" : "11% do pró-labore", "tax"],
    ["Contas da empresa", n.costs, n.costsCount === 1 ? "1 conta fixa" : `${n.costsCount} contas fixas`, "pay"],
  ] as const).filter(([, value]) => value > 0);
  return (
    <section className={cn(card, "overflow-hidden p-3 sm:p-7 sm:pb-5")}>
      <div className="flex flex-col gap-1.5 xl:flex-row xl:gap-2.5 xl:pb-8 xl:pr-3">
        <div className="min-w-0 rounded-[18px_18px_4px_4px] bg-[#f5f3ef] px-5 py-6 text-[#171614] sm:px-7 xl:flex-[3.4_1_0] xl:rounded-[14px_4px_4px_14px]">
          <p className="flex justify-between gap-3 border-b border-[#d5d0c5] pb-3 text-[13px] text-[#5d5952]"><span>{title}</span><span className="whitespace-nowrap font-semibold tabular-nums text-[#171614]">{brl(n.total)}</span></p>
          <p className="mt-6 text-[15px] font-medium">{n.short ? "A nota não cobre os custos. Faltam" : n.state === "paid" && !n.open ? "Deste valor, é seu" : "Deste valor, vai ser seu"}</p>
          <p className="mt-2 text-[3.4rem] leading-[.95] tracking-[-.025em] tabular-nums sm:text-[4.6rem] xl:max-[1399px]:text-[4rem] min-[1400px]:text-[5.1rem]" style={serif}>{brl(n.short || n.mine)}</p>
          {!n.short && <p className="mt-4 text-[14px] leading-normal text-[#5d5952]">{n.labore > 0 ? <>{brl(n.labore)} de pró-labore e {brl(n.profit)} de lucro.</> : <>Tudo como lucro. Cadastre o pró-labore para a conta ficar certa.</>}</p>}
          <Link to={businessPath("draw")} onClick={top} className="mt-5 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-[#171614] px-5 text-[14px] font-semibold text-[#f5f3ef] transition hover:bg-[#33312d] active:scale-[.98] sm:w-auto"><ArrowLeftRight className="h-4 w-4" /> Registrar retirada</Link>
        </div>
        {stubs.map(([label, value, sub, to], i) => (
          <motion.div key={label} initial={still ? false : { opacity: 0, x: -14 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.12 + i * 0.09, duration: 0.45, ease: [0.22, 1, 0.36, 1] }} className="flex min-w-0 xl:min-w-min xl:flex-[1_1_0]">
            <Link to={businessPath(to)} onClick={top} style={{ "--tilt": `${(i + 1) * 0.8}deg`, "--drop": `${4 + i * 5}px` } as React.CSSProperties}
              className={cn("flex w-full min-w-0 xl:min-w-min items-center justify-between gap-3 rounded-[4px] border-t-2 border-dashed border-[#a9a498] bg-[#dedad1] px-[18px] py-3 text-[#171614] transition-[filter] hover:brightness-105 xl:origin-top-left xl:flex-col xl:items-start xl:rounded-[4px_4px_14px_14px] xl:border-l-2 xl:border-t-0 xl:py-5 xl:pl-4 xl:pr-2.5 xl:[transform:translateY(var(--drop))_rotate(var(--tilt))]", i === stubs.length - 1 && "rounded-b-[18px]")}>
              <span className="min-w-0"><span className="block text-[14px] font-medium leading-snug">{label}</span><span className="block text-[12.5px] leading-snug text-[#5d5952] xl:hidden">{sub}</span></span>
              <span className="shrink-0 xl:min-w-min xl:shrink"><span className="block whitespace-nowrap text-[16px] font-semibold tabular-nums min-[1400px]:text-[17.5px]">{brl(value)}</span><span className="mt-1 hidden text-[12.5px] leading-snug text-[#5d5952] xl:block">{sub}</span></span>
            </Link>
          </motion.div>
        ))}
      </div>
    </section>
  );
};

export const PjHomeTab = ({ biz, d, today }: TabProps) => {
  const now = today.slice(0, 7), note = noteView(d, today), rest = breakView(d, today), tax = taxOf(d, now), advice = laboreAdvice(d, today), [ending] = endingSoon(d, today);
  const { issue, receive } = useIssue(biz, today), [limit, setLimit] = useState(6);

  const bills = openBills(d, today, addDays(today, 30)), { all } = openReceivables(d, today), until = addDays(today, 30);
  type Line = { key: string; on: string; title: string; sub: string; category: string; value: string; tone?: "in"; done?: { label: string; run: () => void; icon: typeof Check } };
  const list: Line[] = [
    ...bills.map((b) => ({ key: b.key, on: b.due_on, title: b.title, category: b.category, sub: b.detail ?? tv(b.category), value: `− ${brl(b.amount)}` })),
    ...all.filter((e) => e.due_on <= until).map((e) => ({ key: e.id, on: e.due_on, title: e.title, category: e.category, sub: e.detail ?? "Nota a receber", value: `+ ${brl(Number(e.amount))}`, tone: "in" as const, done: { label: `Marcar ${e.title} como recebido`, run: () => void receive(e), icon: Check } })),
    ...d.contracts.flatMap((c) => dueNotes(d, c, today).flatMap((m): Line[] => [
      { key: `n${c.id}${m}`, on: issueDateOf(c, m), title: `Emitir a nota: ${c.client}`, category: "", sub: `Trabalho de ${monthName(m)}`, value: brl(Number(c.amount)), done: { label: `Marcar a nota de ${c.client} como emitida`, run: () => void issue(c, m), icon: FileText } },
      { key: `p${c.id}${m}`, on: payDateOf(c, m), title: c.client, category: "Clientes", sub: `Paga a nota de ${monthName(m)}`, value: `+ ${brl(Number(c.amount))}`, tone: "in" },
    ])).filter((x) => x.on <= until),
  ].sort((a, b) => a.on.localeCompare(b.on) || a.key.localeCompare(b.key));
  const late = list.filter((x) => x.on < today), next = list.filter((x) => x.on >= today).slice(0, limit), more = list.length - late.length - next.length;
  const row = (x: Line, isLate = false) => (
    <Row key={x.key} title={x.title} category={x.category} late={isLate} sub={isLate ? <>Era para {daysBetween(x.on, today) === 1 ? "ontem" : fmt(x.on, "dd/MM")}</> : x.sub} value={x.value} tone={x.tone}>
      {x.done && <button type="button" onClick={x.done.run} aria-label={x.done.label} title={x.done.label} className={cn(btnS, "w-11 shrink-0 px-0")}><x.done.icon className="h-[17px] w-[17px] text-primary" /></button>}
    </Row>
  );

  return (
    <div className="space-y-3">
      <h1 className="sr-only">Visão geral do trabalho PJ</h1>
      {note ? <TornNote n={note} today={today} saved={d.saves.some((s) => s.month === now)} /> : (
        <section className={cn(card, "sm:p-8")}>
          <h2 className="max-w-xl text-[1.7rem] font-semibold leading-tight tracking-tight">Cadastre quem te contrata</h2>
          <Muted className="mb-5 mt-2 max-w-xl text-[15px]">Com o valor do contrato, a nota aparece aqui dividida: o que é seu, o imposto, o INSS e quanto guardar para férias e 13º.</Muted>
          <div className="flex flex-wrap gap-2"><Link to={`${businessPath("contracts")}?novo=contrato`} className={btnP}><Plus className="h-4 w-4" /> Contrato</Link><Link to={`${businessPath("receive")}?novo=recebimento`} className={btnS}>Só uma nota avulsa</Link></div>
        </section>
      )}
      {note && note.profit > 50000 && <Muted className="px-1 text-[13px]">Lucro acima de {brl(50000)} no mês pode ter 10% de Imposto de Renda retido. Confirme com o contador.</Muted>}
      {ending && (
        <Link to={businessPath("contracts")} onClick={top} className="flex items-center gap-3 rounded-[18px] bg-warning/15 px-4 py-3.5 text-[14px] leading-normal transition-colors hover:bg-warning/20">
          <TriangleAlert className="h-[18px] w-[18px] shrink-0 text-warning" />
          <span className="flex-1"><B>O contrato com {ending.contract.client} acaba {ending.days === 0 ? "hoje" : ending.days === 1 ? "amanhã" : `em ${ending.days} dias`}</B>{ending.days > 1 && <>, em {fmt(ending.contract.ends_on!, "dd/MM")}</>}. {ending.share === 100 ? "É toda a sua renda de contratos." : ending.share > 0 && `São ${ending.share}% da sua renda.`}</span>
          <span className="shrink-0 font-medium text-warning">Ver<span className="hidden sm:inline"> contrato</span></span>
        </Link>
      )}
      <div className={COLS}>
        <section className={card}>
          <div className="flex items-center justify-between gap-3"><H2>Próximos dias</H2><GoTo to={businessPath("pay")}>A pagar</GoTo></div>
          {!list.length && <Muted className="mt-2">Nada marcado para os próximos 30 dias.</Muted>}
          {late.length > 0 && <><Group late>Atrasado</Group><ul>{late.map((x) => row(x, true))}</ul></>}
          {[...new Set(next.map((x) => x.on))].map((on) => <div key={on}><Group>{on === today ? "Hoje" : dayTitle(on)}</Group><ul>{next.filter((x) => x.on === on).map((x) => row(x))}</ul></div>)}
          {more > 0 && <button type="button" onClick={() => setLimit(limit + 20)} className={cn(btnS, "mt-3 w-full")}>Mostrar mais</button>}
        </section>
        <div className="flex min-w-0 flex-col gap-3">
          <section className={card}>
            <div className="flex items-center justify-between gap-3"><H2>Férias e 13º</H2><GoTo to={businessPath("timeoff")}>Abrir</GoTo></div>
            {!rest ? <Muted className="mt-2">Aparece quando houver um contrato ou uma nota.</Muted> : <>
              <p className="mb-3.5 mt-2.5 text-[22px] font-semibold tracking-[-.01em]">{rest.days === 1 ? "1 dia de folga pago" : `${rest.days} dias de folga pagos`}</p>
              <DayGrid days={rest.days} small />
              <Muted className="mt-3.5 text-[13.5px]">{rest.days >= 30 ? "As férias de 30 dias já estão pagas." : rest.full ? <>Guardando {brl(rest.split.save)} por mês, as férias de 30 dias ficam pagas em {monthName(rest.full)}{rest.full.slice(0, 4) !== now.slice(0, 4) && ` de ${rest.full.slice(0, 4)}`}.</> : "A nota de hoje não deixa sobra para guardar."}</Muted>
            </>}
          </section>
          <section className={card}>
            <div className="flex items-center justify-between gap-3"><H2>Imposto</H2><GoTo to={businessPath("tax")}>Abrir</GoTo></div>
            <p className="mb-1 mt-2.5 text-[22px] font-semibold tracking-[-.01em]">{pct(tax.rate)} da nota</p>
            <Muted className="text-[13.5px]">
              {tax.annex === null ? "É a alíquota que você informou no Cadastro." : tax.early ? "Nos dois primeiros meses da empresa." : tax.guess ? "Estimativa. Informe no Cadastro quanto faturou em cada mês."
                : tax.factor === null || !advice ? "Pela primeira faixa do Simples." : tax.factor >= FACTOR ? <>Seu fator R é <B>{pct(Math.floor(tax.factor * 1000) / 1000, 1)}</B>. Abaixo de 28%, o imposto sobe {brl(advice.jump)} por mês.</>
                : <>Seu fator R é <B className="text-warning">{pct(Math.floor(tax.factor * 1000) / 1000, 1)}</B>. Com 28%, o imposto cai {brl(advice.jump)} por mês.</>}
            </Muted>
            {tax.missing.length > 0 && !tax.guess && <p className="mt-2 text-[13.5px] text-warning">{tax.missing.length === 1 ? "Falta 1 mês no Cadastro." : `Faltam ${tax.missing.length} meses no Cadastro.`}</p>}
          </section>
        </div>
      </div>
    </div>
  );
};
