import { describe, expect, it } from "vitest";
import { byWeekday, dayResult, daysToPay, earningTotal, lastLike, monthResult, receivables, runsIncome, shiftDate, type RunDay, type RunEarning, type RunProfile } from "./runs";

let n = 0;
const earn = (source: string, amount: number, more: Partial<RunEarning> = {}): RunEarning =>
  ({ id: `e${++n}`, source, label: null, kind: "total", amount, base: null, units: null, unit_price: null, received_on: "2026-12-21", ...more });
const day = (work_date: string, earnings: RunEarning[], more: Partial<RunDay> = {}): RunDay =>
  ({ id: `d${++n}`, work_date, km: 142, minutes: 490, fuel: "gasolina", fuel_price: 6.38, fuel_typed: false, km_per_liter: 11, driver_earnings: earnings, ...more });
const profile: RunProfile = { user_id: "u", works: ["passageiro"], sources: ["uber"], vehicle: "carro", fuel: "gasolina", km_per_liter: 11, state: "SP", city_key: "SAO PAULO", same_income: false, costs_on_card: false };

describe("dia", () => {
  it("desconta o combustível e acha o km em que ele foi pago", () => {
    expect(dayResult(day("2026-12-21", [earn("uber", 182), earn("99", 64)]))).toMatchObject({ gross: 246, fuel: 82.36, net: 163.64, perHour: 20.04, perKm: 1.15, paidKm: 48 });
  });
  it("sem km ou horas não inventa valor por km ou por hora", () => {
    const r = dayResult(day("2026-12-21", [earn("uber", 100)], { km: null, minutes: null }));
    expect(r).toMatchObject({ net: 100, fuel: 0, fuelKnown: false, perHour: null, perKm: null, perUnit: null, paidKm: null });
  });
  it("combustível maior que o ganho deixa a sobra negativa e nenhum km pago", () => {
    expect(dayResult(day("2026-12-21", [earn("uber", 50)]))).toMatchObject({ net: -32.36, paidKm: null });
  });
  it("bicicleta não gasta combustível", () => {
    expect(dayResult(day("2026-12-21", [earn("ifood", 90)], { fuel: null, fuel_price: null, km_per_liter: null, km: 40 }))).toMatchObject({ fuel: 0, net: 90, perKm: 2.25 });
  });
  it("de madrugada o turno ainda é o de ontem", () => {
    expect(shiftDate(new Date(2027, 0, 1, 2, 10))).toBe("2026-12-31");
    expect(shiftDate(new Date(2027, 0, 1, 5, 0))).toBe("2027-01-01");
  });
});

describe("formas de receber", () => {
  const e = { amount: 999, base: 130, units: 12, unit_price: 7 };
  it("diária mais entregas, só por pacote e valor fechado", () => {
    expect(earningTotal({ kind: "daily", ...e })).toBe(214);
    expect(earningTotal({ kind: "unit", ...e })).toBe(84);
    expect(earningTotal({ kind: "total", ...e })).toBe(999);
  });
  it("junta o que falta cair por empresa ou loja, sem ligar para maiúscula", () => {
    const list = receivables([
      day("2026-12-21", [earn("mercadolivre", 230, { received_on: null }), earn("uber", 80)]),
      day("2026-12-19", [earn("mercadolivre", 210, { received_on: null }), earn("loja", 214, { label: "Pizzaria", received_on: null })]),
      day("2026-12-20", [earn("loja", 100, { label: "pizzaria ", received_on: null })]),
    ]);
    expect(list.map((g) => [g.source, g.amount, g.ids.length, g.since])).toEqual([["mercadolivre", 440, 2, "2026-12-19"], ["loja", 314, 2, "2026-12-19"]]);
  });
  it("repete o combinado mais recente com a mesma loja", () => {
    const days = [day("2026-12-10", [earn("loja", 1, { label: "A", unit_price: 6 })]), day("2026-12-12", [earn("loja", 1, { label: "B", unit_price: 9 })]), day("2026-12-11", [earn("loja", 1, { label: "a", unit_price: 7 })])];
    expect(lastLike(days, "loja", "A")?.unit_price).toBe(7);
    expect(lastLike(days, "loja")?.unit_price).toBe(9);
    expect(lastLike(days, "uber")).toBeNull();
  });
});

describe("mês", () => {
  const cost = { id: "c", spent_on: "2026-12-05", category: "Óleo", amount: 60, note: null };
  const days = [day("2026-12-21", [earn("uber", 182), earn("mercadolivre", 64, { received_on: null })]), day("2026-11-30", [earn("uber", 500)])];
  it("soma só o mês pedido", () => {
    expect(monthResult(days, [cost], "2026-12-01")).toEqual({ days: 1, gross: 246, fuel: 82.36, costs: 60, net: 103.64, received: 182, average: 103.64 });
  });
  it("faltam 1.200 com média de 150: 8 dias", () => {
    expect(daysToPay({ bills: 3150, other: 0, net: 1950, average: 150 })).toEqual({ missing: 1200, days: 8 });
    expect(daysToPay({ bills: 3150, other: 3000, net: 200, average: 150 })).toEqual({ missing: 0, days: 0 });
    expect(daysToPay({ bills: 100, other: 0, net: -20, average: -20 })).toEqual({ missing: 120, days: null });
  });
  it("na Visão geral, o que está a receber não conta como caído", () => {
    expect(runsIncome(profile, days, [cost], "2026-12-01")).toEqual({ total: 103.64, received: 39.64, pending: 64 });
  });
  it("não conta duas vezes: gasto já na fatura e renda que é a mesma", () => {
    expect(runsIncome({ ...profile, costs_on_card: true }, days, [cost], "2026-12-01")).toEqual({ total: 246, received: 182, pending: 64 });
    expect(runsIncome({ ...profile, same_income: true }, days, [cost], "2026-12-01")).toBeNull();
    expect(runsIncome(null, days, [], "2026-12-01")).toBeNull();
  });
  it("só aponta o melhor dia da semana com dois registros em três dias diferentes", () => {
    const seg = ["2026-12-07", "2026-12-14"], ter = ["2026-12-08", "2026-12-15"], sab = ["2026-12-12", "2026-12-19"];
    const mk = (list: string[], v: number) => list.map((d) => day(d, [earn("uber", v)]));
    expect(byWeekday([...mk(seg, 200), ...mk(sab, 300)]).best).toBeNull();
    expect(byWeekday([...mk(seg, 200), ...mk(ter, 210), ...mk(sab, 300)]).best).toMatchObject({ day: 6, count: 2 });
  });
});
