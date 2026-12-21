import { describe, expect, it } from "vitest";
import { applyChanges, type Change } from "@/hooks/useCardActivity";
import { cardMonth, EMPTY_ACTIVITY, type CardActivity } from "./cardMonth";
import { fixedIn, payFixed, removeFixed, setFixedAmount, type FixedRow } from "./fixedExpenses";
import { monthCharges } from "./monthTotal";

const [NOV, DEZ, JAN] = ["2026-11-01", "2026-12-01", "2027-01-01"];
const rent: FixedRow = { id: "f", name: "Aluguel", category: "Moradia", amount: 1500, due_day: 5, varies: false, card_id: null, start_month: DEZ, end_month: null };
const start = (p: Partial<FixedRow> = {}): CardActivity => ({ ...EMPTY_ACTIVITY, fixed: [{ ...rent, ...p }] });
const apply = (d: CardActivity, c: Change) => applyChanges(d, [c]);
const at = (d: CardActivity, month: string) => fixedIn(d.fixed[0], d.fixedMonths, month);
const charges = (d: CardActivity, month: string) => monthCharges({ ...d, subscriptions: [], purchases: [], financings: [], loans: [], debts: [] }, month);

describe("gastos fixos", () => {
  it("vale do mês em que começa em diante", () => {
    expect(at(start(), NOV)).toBeNull();
    expect(at(start(), DEZ)).toMatchObject({ amount: 1500, paid: false });
    expect(at(start(), JAN)).toMatchObject({ amount: 1500, paid: false });
  });
  it("pagar um mês não paga o outro, e dá para desfazer", () => {
    let d = apply(start(), payFixed(rent, [], DEZ, true));
    expect([at(d, DEZ)?.paid, at(d, JAN)?.paid]).toEqual([true, false]);
    d = apply(d, payFixed(rent, d.fixedMonths, DEZ, false));
    expect(at(d, DEZ)?.paid).toBe(false);
    expect(d.fixedMonths).toHaveLength(1);
  });
  it("mudar o preço não altera o mês já pago", () => {
    let d = apply(start(), payFixed(rent, [], DEZ, true));
    d = apply(d, { op: "update", in: "fixed", id: "f", row: { amount: 1700 } });
    expect([at(d, DEZ)?.amount, at(d, JAN)?.amount]).toEqual([1500, 1700]);
  });
  it("valor só deste mês", () => {
    const d = apply(start({ varies: true }), setFixedAmount(rent, [], DEZ, 180.5));
    expect([at(d, DEZ)?.amount, at(d, JAN)?.amount]).toEqual([180.5, 1500]);
  });
  it("excluir mantém os meses que já passaram", () => {
    const old = start({ start_month: "2026-10-01" });
    const d = apply(old, removeFixed(old.fixed[0], DEZ, NOV));
    expect([at(d, NOV)?.amount, at(d, DEZ)]).toEqual([1500, null]);
    expect(apply(start(), removeFixed(rent, DEZ, NOV)).fixed).toHaveLength(0);
  });
  it("entra no total do mês e respeita a fatura lançada", () => {
    expect(charges(start(), DEZ)).toMatchObject([{ kind: "fixed", value: 1500, paid: false }]);
    const onCard = start({ card_id: "c" });
    expect(cardMonth("c", onCard, DEZ).known).toBe(1500);
    const bill = { id: "b", card_id: "c", card_name: "Nubank", reference_month: DEZ, amount: 2000, due_date: null, is_paid: false };
    expect(charges({ ...onCard, bills: [bill] }, DEZ).map((c) => c.kind)).toEqual(["card"]);
  });
});
