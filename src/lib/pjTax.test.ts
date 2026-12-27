import { describe, expect, it } from "vitest";
import { cltMonth, comparePj, laboreTax, simplesRate } from "./pjTax";

describe("Simples: alíquota de verdade", () => {
  it("primeira faixa usa a alíquota cheia", () => {
    expect(simplesRate("III", 144000)).toBe(0.06);
    expect(simplesRate("V", 180000)).toBe(0.155);
    expect(simplesRate("III", 0)).toBe(0.06);
  });
  it("nas outras faixas desconta a parcela", () => {
    expect(simplesRate("III", 300000)).toBeCloseTo(0.0808, 6);
    expect(simplesRate("V", 300000)).toBeCloseTo(0.165, 6);
    expect(simplesRate("III", 4800000)).toBeCloseTo(0.195, 6);
  });
  it("passar de uma faixa para outra não dá salto", () => {
    for (const annex of ["III", "V"] as const) for (const limit of [180000, 360000, 720000, 1800000]) expect(simplesRate(annex, limit + 0.01)).toBeCloseTo(simplesRate(annex, limit), 5);
  });
});

describe("pró-labore", () => {
  it("INSS de 11% até o teto", () => {
    expect(laboreTax(3400)).toEqual({ inss: 374, ir: 0 });
    expect(laboreTax(20000).inss).toBe(932.31);
    expect(laboreTax(0)).toEqual({ inss: 0, ir: 0 });
  });
  it("Imposto de Renda só acima de R$ 5.000", () => {
    expect(laboreTax(5000).ir).toBe(0);
    expect(laboreTax(6000).ir).toBeGreaterThan(0);
    expect(laboreTax(10000).ir).toBeCloseTo((10000 - 932.31) * 0.275 - 908.73, 2);
  });
});

describe("PJ ou CLT", () => {
  const c = comparePj({ salary: 8000, benefits: 1400, note: 12000, costs: 390, fixedRate: null });
  it("bate com a tela aprovada", () => {
    expect(Math.round(c.clt.total)).toBe(8812);
    expect(Math.round(c.pj)).toBe(9576);
    expect(Math.round(c.diff)).toBe(764);
    expect(c.even).toBe(11090);
  });
  it("as partes da CLT somam o total", () => {
    const m = cltMonth(8000, 1400);
    expect(m.net + m.leave + m.fgts + m.benefits).toBeCloseTo(m.total, 6);
    expect([m.net, m.leave, m.fgts].map(Math.round)).toEqual([6041, 660, 711]);
  });
  it("na nota de empate os dois lados valem o mesmo", () => {
    const at = comparePj({ salary: 8000, benefits: 1400, note: c.even, costs: 390, fixedRate: null });
    expect(at.diff).toBeGreaterThanOrEqual(0);
    expect(at.diff).toBeLessThan(10);
  });
  it("com alíquota digitada não usa o Simples", () => {
    expect(comparePj({ salary: 8000, benefits: 1400, note: 12000, costs: 390, fixedRate: 0.1633 }).pj).toBeLessThan(c.pj);
  });
});
