import { describe, expect, it } from "vitest";
import { billIn, coupleMonth, dreamProgress, togetherFor, coupleTime, type CoupleBill, type CoupleMoney } from "./couple";

const [NOV, DEZ, JAN] = ["2026-11-01", "2026-12-01", "2027-01-01"];
const pair = { owner: "ana", partner: "bia" };
const bill = (p: Partial<CoupleBill> = {}): CoupleBill => ({ id: "b", name: "Aluguel", category: "Moradia", amount: 1000, due_day: 5, varies: false, start_month: DEZ, end_month: null, every_months: 1, payer: null, split: null, owner_pct: null, source_id: null, website: null, created_by: "ana", ...p });
const paid = (bill_id: string, paid_by: string, amount: number | null = null, month = DEZ) => ({ id: `${bill_id}${month}`, bill_id, month, amount, paid_at: "2026-12-05", paid_by });
const inc = (member_id: string, amount: number, recurrence = "monthly", received_on: string | null = null) => ({ id: member_id + amount, member_id, name: "Renda", amount, recurrence, received_on });
const data = (p: Partial<CoupleMoney> = {}): CoupleMoney => ({ bills: [bill()], months: [], incomes: [], settlements: [], split: { mode: "equal", owner_pct: 50 }, ...p });
const settle = (d: CoupleMoney, month = DEZ) => { const s = coupleMonth(d, pair, month).settle; return [s.from, s.to, s.amount]; };

describe("o mês do casal", () => {
  it("conta fixa se repete, avulsa não, anual volta em 12 meses", () => {
    expect([NOV, DEZ, JAN].map((m) => billIn(bill(), [], m)?.amount ?? null)).toEqual([null, 1000, 1000]);
    expect(billIn(bill({ end_month: DEZ }), [], JAN)).toBeNull();
    expect([JAN, "2027-12-01"].map((m) => !!billIn(bill({ every_months: 12 }), [], m))).toEqual([false, true]);
  });
  it("soma só o mês pedido", () => {
    const m = coupleMonth(data({ incomes: [inc("ana", 3000), inc("bia", 1000), inc("bia", 500, "one_time", "2026-11-10"), inc("ana", 1200, "yearly")], months: [paid("b", "ana")] }), pair, DEZ);
    expect([m.income.owner, m.income.partner, m.total, m.paid, m.left, m.rest]).toEqual([3100, 1000, 1000, 1000, 0, 3100]);
  });
});

describe("acerto", () => {
  it("meio a meio: quem não pagou passa a metade", () => expect(settle(data({ months: [paid("b", "ana")] }))).toEqual(["bia", "ana", 500]));
  it("conta em aberto não entra", () => expect(settle(data())[2]).toBe(0));
  it("compensa o que cada um pagou", () => {
    const d = data({ bills: [bill(), bill({ id: "m", amount: 1400 })], months: [paid("b", "ana"), paid("m", "bia")] });
    expect(settle(d)).toEqual(["ana", "bia", 200]);
  });
  it("pela renda, e meio a meio quando ninguém tem renda", () => {
    const base = { months: [paid("b", "bia")], split: { mode: "income" as const, owner_pct: 50 } };
    expect(settle(data({ ...base, incomes: [inc("ana", 3000), inc("bia", 1000)] }))).toEqual(["ana", "bia", 750]);
    expect(settle(data(base))).toEqual(["ana", "bia", 500]);
  });
  it("a conta pode ter divisão própria, inclusive só de um", () => {
    expect(settle(data({ bills: [bill({ split: "custom", owner_pct: 30 })], months: [paid("b", "ana")] }))).toEqual(["bia", "ana", 700]);
    expect(settle(data({ bills: [bill({ split: "custom", owner_pct: 100 })], months: [paid("b", "ana")] }))[2]).toBe(0);
  });
  it("depois de acertar zera; conta paga depois reabre só a diferença", () => {
    const settlements = [{ id: "s", month: DEZ, from_user: "bia", to_user: "ana", amount: 500 }];
    const d = data({ months: [paid("b", "ana")], settlements });
    expect(settle(d)[2]).toBe(0);
    expect(settle({ ...d, bills: [bill(), bill({ id: "m", amount: 100 })], months: [...d.months, paid("m", "ana")] })).toEqual(["bia", "ana", 50]);
    expect(settle({ ...d, bills: [bill(), bill({ id: "m", amount: 100 })], months: [...d.months, paid("m", "bia")] })).toEqual(["ana", "bia", 50]);
  });
  it("não perde centavos", () => {
    const s = coupleMonth(data({ bills: [bill({ amount: 100.01 })], months: [paid("b", "ana")] }), pair, DEZ).settle;
    expect(s.partOwner + s.partPartner).toBeCloseTo(100.01, 10);
  });
});

describe("sonhos", () => {
  const dream = { id: "d", name: "Viagem", target_amount: 1200, current_amount: 0, deadline: "2027-02-28", image_url: null };
  const list = [{ id: "1", dream_id: "d", member_id: "ana", amount: 200, contributed_on: DEZ }, { id: "2", dream_id: "d", member_id: "bia", amount: 100, contributed_on: DEZ }];
  it("mostra quanto cada um guardou e quanto falta por mês", () => expect(dreamProgress(dream, list, pair, "2026-12-21")).toMatchObject({ saved: 300, owner: 200, partner: 100, missing: 900, perMonth: 300, done: false }));
  it("prazo vencido e sonho completo", () => {
    expect(dreamProgress({ ...dream, deadline: "2026-11-30" }, list, pair, "2026-12-21")).toMatchObject({ late: true, perMonth: null });
    expect(dreamProgress({ ...dream, target_amount: 300 }, list, pair, "2026-12-21")).toMatchObject({ done: true, missing: 0 });
  });
});

describe("juntos há", () => {
  const at = (s: string) => togetherFor(s, "2026-07-08T10:00:00Z", new Date(2026, 11, 21));
  it("conta anos e meses completos", () => expect(["2023-10-21", "2024-12-22", "2025-12-21", "2026-06-01"].map(at)).toEqual(["3 anos e 2 meses", "1 ano e 11 meses", "1 ano", "6 meses"]));
  it("não inventa com a data padrão do espaço", () => expect([at("2026-07-08"), at("2026-08-01")]).toEqual([null, null]));
});

describe("tempo do casal", () => {
  const at = (s: string) => coupleTime(s, "2026-07-08T10:00:00Z", new Date(2026, 11, 21, 15));
  it("conta os dias e o próximo aniversário", () => {
    expect(at("2025-12-21")).toEqual({ days: 365, years: 1, until: 0 });
    expect(at("2023-12-31")).toEqual({ days: 1086, years: 3, until: 10 });
    expect(at("2024-10-21")).toEqual({ days: 791, years: 3, until: 304 });
  });
  it("sem data informada não mostra nada", () => expect(at("2026-07-08")).toBeNull());
});
