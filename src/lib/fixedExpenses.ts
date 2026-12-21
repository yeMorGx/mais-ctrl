/** Gastos fixos: contas que se repetem todo mês. Contas puras, sem banco. Meses são sempre "aaaa-mm-01". */
import type { Change } from "@/hooks/useCardActivity";

export type FixedRow = {
  id: string; name: string; category: string; amount: number; due_day: number; varies: boolean;
  card_id: string | null; start_month: string; end_month: string | null;
};
/** O que é próprio de um mês: valor diferente do normal e se já foi pago. */
export type FixedMonthRow = { id: string; expense_id: string; month: string; amount: number | null; paid_at: string | null };

export const FIXED_CATEGORIES = ["Moradia", "Contas da casa", "Internet e celular", "Transporte", "Saúde", "Educação", "Outros"];
/** Atalhos do cadastro. Só preenchem nome, categoria e se o valor muda; o valor é sempre da pessoa. */
export const FIXED_IDEAS: { name: string; category: string; varies?: boolean }[] = [
  { name: "Aluguel", category: "Moradia" }, { name: "Condomínio", category: "Moradia" },
  { name: "Luz", category: "Contas da casa", varies: true }, { name: "Água", category: "Contas da casa", varies: true },
  { name: "Internet", category: "Internet e celular" }, { name: "Celular", category: "Internet e celular" },
  { name: "Academia", category: "Saúde" }, { name: "Plano de saúde", category: "Saúde" }, { name: "Escola", category: "Educação" },
];

const ym = (iso: string) => iso.slice(0, 7);

/** Valor e situação do gasto no mês, ou null se ele não vale nesse mês. */
export const fixedIn = (row: FixedRow, months: FixedMonthRow[], month: string) => {
  if (ym(month) < ym(row.start_month) || (row.end_month && ym(month) > ym(row.end_month))) return null;
  const entry = months.find((m) => m.expense_id === row.id && ym(m.month) === ym(month));
  return { amount: Number(entry?.amount ?? row.amount), paid: !!entry?.paid_at, entry };
};

/** Marca ou desmarca o mês. Ao pagar, guarda o valor pago: mudar o preço depois não altera o que já passou. */
export const payFixed = (row: FixedRow, months: FixedMonthRow[], month: string, paid: boolean): Change => {
  const now = fixedIn(row, months, month);
  const patch = paid ? { paid_at: new Date().toISOString(), amount: now?.amount ?? row.amount } : { paid_at: null };
  return now?.entry ? { op: "update", in: "fixedMonths", id: now.entry.id, row: patch }
    : { op: "insert", in: "fixedMonths", row: { expense_id: row.id, month, amount: null, ...patch } };
};

/** Muda o valor só deste mês. */
export const setFixedAmount = (row: FixedRow, months: FixedMonthRow[], month: string, amount: number): Change => {
  const entry = fixedIn(row, months, month)?.entry;
  return entry ? { op: "update", in: "fixedMonths", id: entry.id, row: { amount } }
    : { op: "insert", in: "fixedMonths", row: { expense_id: row.id, month, amount, paid_at: null } };
};

/** Excluir para do mês aberto em diante e mantém os meses que já passaram. Se começou neste mês, some de vez. */
export const removeFixed = (row: FixedRow, month: string, previous: string): Change =>
  (ym(row.start_month) >= ym(month) ? { op: "delete", in: "fixed", id: row.id } : { op: "update", in: "fixed", id: row.id, row: { end_month: previous } });

export type FixedDraft = { name: string; category: string; amount: string; due_day: string; varies: boolean; card_id: string | null; month_amount: string };
export const EMPTY_FIXED: FixedDraft = { name: "", category: "Outros", amount: "", due_day: "", varies: false, card_id: null, month_amount: "" };
