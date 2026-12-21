import { describe, expect, it } from "vitest";
import { fifthBusinessDay, incomeIn, payDate, readSetup, type IncomeSetup } from "./income";

const setup = (p: Partial<IncomeSetup> = {}): IncomeSetup => ({ work: "clt", pays: [{ amount: 3000, when: { on: "fifth" } }], varies: false, months: {}, ...p });
const day = (d: Date) => `${d.getMonth() + 1}/${d.getDate()}`;

describe("quinto dia útil", () => {
  it("conta o sábado e antecipa quando cai nele", () => {
    expect(day(fifthBusinessDay(2026, 11))).toBe("12/4"); // 5º dia útil é sábado, 05/12
    expect(day(fifthBusinessDay(2026, 9))).toBe("10/6");
  });
  it("pula domingo e feriado", () => {
    expect(day(fifthBusinessDay(2027, 0))).toBe("1/7"); // 01/01 é feriado
    expect(day(fifthBusinessDay(2026, 3))).toBe("4/7"); // Sexta-feira Santa em 03/04
  });
});

describe("renda do mês", () => {
  const today = new Date(2026, 11, 10, 15);
  it("separa o que já caiu do que ainda vai cair", () => {
    const r = incomeIn(setup({ pays: [{ amount: 1800, when: { on: "fifth" } }, { amount: 1200, when: { on: "day", day: 20 } }] }), today);
    expect(r).toMatchObject({ total: 3000, received: 1800, pending: 1200 });
    expect(day(r.next!.date)).toBe("12/20");
  });
  it("no dia do pagamento já conta como recebido", () => {
    expect(incomeIn(setup({ pays: [{ amount: 500, when: { on: "day", day: 10 } }] }), today)).toMatchObject({ received: 500, pending: 0, next: null });
  });
  it("mês com outro total mantém a proporção", () => {
    const s = setup({ pays: [{ amount: 1000, when: { on: "fifth" } }, { amount: 1000, when: { on: "day", day: 20 } }], months: { "2026-12": 5000 } });
    expect(incomeIn(s, today)).toMatchObject({ total: 5000, received: 2500, pending: 2500 });
    expect(incomeIn(s, new Date(2027, 0, 31)).total).toBe(2000);
  });
  it("mês sem renda nenhuma vale zero", () => {
    expect(incomeIn(setup({ months: { "2026-12": 0 } }), today)).toMatchObject({ total: 0, received: 0, pending: 0 });
  });
  it("dia 31 vira o último dia do mês curto", () => {
    expect(day(payDate({ on: "day", day: 31 }, new Date(2027, 1, 1)))).toBe("2/28");
  });
});

it("descarta renda salva que não dá para usar", () => {
  expect(readSetup(null)).toBeNull();
  expect(readSetup({ pays: [{ amount: 0, when: { on: "fifth" } }] })).toBeNull();
  expect(readSetup({ work: "x", pays: [{ amount: 10, when: { on: "day", day: 5 } }] })).toMatchObject({ work: "outro", varies: false, months: {} });
});
