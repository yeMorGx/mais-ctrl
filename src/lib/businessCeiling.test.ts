import { describe, expect, it } from "vitest";
import { billedIn, ceilingFor, ceilingView } from "./businessCeiling";
import { sampleBusiness } from "./businessSample";

describe("teto do MEI", () => {
  it("bate com a tela aprovada", () => {
    const v = ceilingView(sampleBusiness(), "2027-06-18");
    expect(v).toMatchObject({ ceiling: 110000, billed: 50130, left: 59870, average: 9866.67, yearEnd: 112716.67, over: 2716.67, passesIn: "2027-12", safePerMonth: 9413.89 });
    expect(v.bars).toHaveLength(12);
    expect(v.bars[5]).toEqual({ month: "2027-06", billed: 50130, forecast: 53516.67 });
    expect(v.bars[6].billed).toBe(0);
  });
  it("teto de cada ano e proporcional na abertura", () => {
    expect([2026, 2027, 2028, 2031].map((y) => ceilingFor(y, null))).toEqual([81000, 110000, 140000, 140000]);
    expect(ceilingFor(2027, "2027-10-15")).toBe(27500);
    expect(ceilingFor(2027, "2026-10-15")).toBe(110000);
  });
  it("na virada do ano a soma recomeça e a média usa o ano anterior", () => {
    const d = sampleBusiness(), profile = { ...d.profile, billed_months: { "2027-10": 9000, "2027-11": 9000, "2027-12": 12000 } };
    expect(ceilingView({ ...d, profile, entries: [] }, "2028-01-05")).toMatchObject({ year: 2028, billed: 0, ceiling: 140000, average: 10000, yearEnd: 120000, passesIn: null });
  });
  it("sem 3 meses conhecidos não prevê", () => {
    const d = sampleBusiness(), none = { average: null, yearEnd: null, passesIn: null, safePerMonth: null };
    expect(ceilingView({ ...d, profile: { ...d.profile, billed_months: {} } }, "2027-06-18")).toMatchObject(none);
    const opened = { ...d.profile, opened_on: "2027-04-10", billed_months: { "2027-04": 100, "2027-05": 100 } };
    expect(ceilingView({ ...d, profile: opened }, "2027-06-18")).toMatchObject(none);
  });
  it("quem já passou vê zero sobrando e o mês em que passou", () => {
    const d = sampleBusiness();
    expect(ceilingView({ ...d, profile: { ...d.profile, billed_months: { "2027-01": 120000 } } }, "2027-06-18")).toMatchObject({ left: 0, passesIn: "2027-01", over: 16480 });
  });
  it("mês atual acima da média vale o que já entrou; dezembro não divide por zero", () => {
    const d = sampleBusiness(), profile = { ...d.profile, billed_months: { "2027-09": 1000, "2027-10": 1000, "2027-11": 1000, "2027-12": 5000 }, opened_on: "2027-09-01" };
    expect(ceilingView({ ...d, profile, entries: [] }, "2027-12-20")).toMatchObject({ yearEnd: 8000, safePerMonth: null });
  });
  it("a regra da venda usa a data da venda", () => {
    const d = sampleBusiness(), e = { ...d.entries.find((x) => x.kind === "in" && x.paid_on)!, amount: 100, sold_on: "2027-04-30", paid_on: "2027-05-10" };
    const only = { ...d, entries: [e], profile: { ...d.profile, billed_months: {} } };
    expect([billedIn(only, "2027-05", "paid_on"), billedIn(only, "2027-04", "sold_on")]).toEqual([100, 100]);
  });
});

describe("meses do ano que a pessoa não informou", () => {
  const d = sampleBusiness(), blank = (opened_on: string | null, billed_months = {}) => ({ ...d, entries: [], profile: { ...d.profile, start_on: "2027-06-01", opened_on, billed_months } });
  it("lista os meses e não prevê o ano, mesmo com 3 meses fechados", () => {
    expect(ceilingView(blank(null), "2027-10-05")).toMatchObject({ missing: ["2027-01", "2027-02", "2027-03", "2027-04", "2027-05"], average: 0, yearEnd: null, passesIn: null, safePerMonth: null });
  });
  it("mês informado como zero não falta; mês de antes da abertura também não", () => {
    expect(ceilingView(blank("2027-04-10", { "2027-04": 0 }), "2027-10-05").missing).toEqual(["2027-05"]);
  });
  it("mês em que o caixa começou no meio falta se ficou em branco", () => {
    const x = blank("2027-06-01"); x.profile.start_on = "2027-06-20";
    expect(ceilingView(x, "2027-06-25").missing).toEqual(["2027-06"]);
  });
  it("o exemplo não tem mês faltando em nenhuma data", () => {
    for (const day of ["2026-12-26", "2027-01-03", "2027-06-18", "2027-12-31", "2028-02-29"]) expect(ceilingView(sampleBusiness(day), day).missing).toEqual([]);
  });
});
