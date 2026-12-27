import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { cents, dateOf, sumOf, type BizData, type BizEntry } from "./business";
import { billedIn } from "./businessCeiling";
import { issuedIn, laboreFor } from "./businessPj";
import { textPdf, type PdfRow } from "./textPdf";
import { tv } from "@/i18n/values";

type Line = { label: string; amount: number };
export type MonthSummary = {
  month: string; ins: Line[]; billed: number; outs: Line[]; spent: number; result: number; draws: number; kept: number;
  /** Contas pagas no mês que ainda não têm comprovante. */
  missing: BizEntry[];
};

const brl = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const byLabel = (list: Line[]) => {
  const total = new Map<string, number>();
  for (const x of list) total.set(x.label, cents((total.get(x.label) ?? 0) + Number(x.amount)));
  return [...total].map(([label, amount]) => ({ label, amount })).sort((a, b) => b.amount - a.amount);
};
const inMonth = (on: string | null, month: string) => on?.slice(0, 7) === month;

/** O que o dono pagou do próprio bolso é despesa do negócio; o que o negócio pagou para o dono, não. */
export const monthSummary = (d: BizData, month: string): MonthSummary => {
  const paid = d.entries.filter((e) => inMonth(e.paid_on, month)), told = Number(d.profile.billed_months[month] ?? 0);
  const ins = byLabel([...paid.filter((e) => e.kind === "in").map((e) => ({ label: e.category, amount: e.amount })), ...(told ? [{ label: "Informado no cadastro", amount: told }] : [])]);
  const outs = byLabel([...paid.filter((e) => e.kind === "out"), ...d.swaps.filter((s) => s.payer === "owner" && inMonth(s.swapped_on, month))].map((e) => ({ label: e.category, amount: e.amount })));
  const billed = billedIn(d, month, "paid_on"), spent = sumOf(outs, (o) => o.amount), result = cents(billed - spent);
  const draws = sumOf(d.draws.filter((x) => inMonth(x.drawn_on, month)), (x) => x.amount);
  return { month, ins, billed, outs, spent, result, draws, kept: cents(result - draws), missing: paid.filter((e) => e.kind === "out" && !e.receipt_path) };
};

/** Texto que começa com sinal de fórmula ganha apóstrofo, para a planilha não executar. */
const cell = (v: string) => { const s = /^[=+\-@\t\r]/.test(v) ? `'${v}` : v; return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
export const monthCsv = (d: BizData, month: string) => {
  const day = (iso: string) => iso.split("-").reverse().join("/"), value = (n: number) => Number(n).toFixed(2).replace(".", ",");
  const rows = [
    ...d.entries.filter((e) => inMonth(e.paid_on, month)).map((e) => [e.paid_on!, e.kind === "in" ? "Entrou" : "Saiu", e.title, e.detail ?? "", e.category, value(e.amount), e.kind === "out" ? (e.receipt_path ? "Sim" : "Não") : ""]),
    ...d.swaps.filter((s) => s.payer === "owner" && inMonth(s.swapped_on, month)).map((s) => [s.swapped_on, "Saiu", s.title, "Pago pelo dono", s.category, value(s.amount), "Não"]),
    ...d.draws.filter((x) => inMonth(x.drawn_on, month)).map((x) => [x.drawn_on, "Retirada", "Retirada do dono", x.note ?? "", "", value(x.amount), ""]),
  ].sort((a, b) => a[0].localeCompare(b[0])).map(([on, ...rest]) => [day(on), ...rest]);
  return "\uFEFF" + [["Data", "Tipo", "Nome", "Detalhe", "Categoria", "Valor", "Comprovante"], ...rows].map((r) => r.map(cell).join(";")).join("\r\n");
};

export const monthTitle = (month: string) => { const s = format(dateOf(`${month}-01`), "MMMM 'de' yyyy", { locale: ptBR }); return s[0].toUpperCase() + s.slice(1); };

/** Avisa quando o mês está incompleto: tem faturamento digitado no cadastro, sem as despesas, ou o caixa começou no meio dele. */
export const olderNote = (d: BizData, month: string) => {
  const start = d.profile.start_on, day = format(dateOf(start), "dd/MM/yyyy", { locale: ptBR });
  if (Number(d.profile.billed_months[month] ?? 0)) return `Inclui o valor informado no cadastro. As despesas de antes de ${day} não estão aqui.`;
  return month === start.slice(0, 7) && !start.endsWith("-01") ? `Só conta o que foi anotado a partir de ${day}.` : null;
};

/** O contador do PJ também precisa do que foi emitido no mês, pago ou não, e do pró-labore. */
export const pjMonth = (d: BizData, month: string) => (d.profile.kind === "pj" ? { issued: issuedIn(d, month), labore: laboreFor(d.profile, month) } : null);

export const monthPdf = (d: BizData, month: string) => {
  const s = monthSummary(d, month), note = olderNote(d, month), pj = pjMonth(d, month), line = (l: Line): PdfRow => ({ text: tv(l.label), right: brl(l.amount), rule: true });
  const rows: PdfRow[] = [
    { text: monthTitle(month), size: 24, bold: true },
    { text: `${d.profile.name}${d.profile.kind === "mei" ? ", MEI" : pj ? ", PJ" : ""}. Resumo para o contador.`, size: 11 },
    ...(pj ? [{ text: "Para a guia do mês", bold: true, gap: 20, rule: true }, { text: "Notas emitidas", right: brl(pj.issued), rule: true }, { text: "Pró-labore", right: brl(pj.labore), rule: true }] : []),
    { text: "O que entrou", bold: true, gap: 20, rule: true }, ...s.ins.map(line), { text: "Faturamento do mês", right: brl(s.billed), bold: true },
    { text: "O que saiu", bold: true, gap: 20, rule: true }, ...s.outs.map(line), { text: "Total de despesas", right: brl(s.spent), bold: true },
    { text: "Resultado", right: brl(s.result), bold: true, gap: 20 }, { text: "Retirada do dono", right: brl(s.draws) }, { text: "Ficou no negócio", right: brl(s.kept), bold: true },
    { text: "O faturamento conta na data em que o cliente pagou. Valores anotados pelo dono no +Ctrl.", size: 9, gap: 24 },
    ...(pj ? [{ text: "As notas emitidas contam na data da nota, pagas ou não.", size: 9 }] : []),
    ...(note ? [{ text: note, size: 9 }] : []),
  ];
  return new Blob([textPdf(rows) as BlobPart], { type: "application/pdf" });
};
