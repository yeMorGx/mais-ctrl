import { describe, expect, it } from "vitest";
import { isFreeYearClaim, parseCutoff } from "./freeYear.ts";

const base = { amountPaid: 2990, alreadyClaimed: false, paidAt: Date.parse("2026-12-22T12:00:00Z"), cutoff: null };

describe("ano grátis", () => {
  it("pagamento real antes do lançamento conta", () => {
    expect(isFreeYearClaim(base)).toBe(true);
  });
  it("fatura de zero (teste grátis, cupom) não conta", () => {
    expect(isFreeYearClaim({ ...base, amountPaid: 0 })).toBe(false);
  });
  it("segunda cobrança da mesma assinatura não conta de novo", () => {
    expect(isFreeYearClaim({ ...base, alreadyClaimed: true })).toBe(false);
  });
  it("pagamento depois do corte não conta", () => {
    expect(isFreeYearClaim({ ...base, cutoff: Date.parse("2026-12-31T00:00:00Z") })).toBe(true);
    expect(isFreeYearClaim({ ...base, paidAt: Date.parse("2027-01-02T00:00:00Z"), cutoff: Date.parse("2027-01-01T00:00:00Z") })).toBe(false);
  });
  it("corte inválido vira aberto", () => {
    expect(parseCutoff("não é data")).toBeNull();
    expect(parseCutoff("2027-01-01T00:00:00Z")).toBe(Date.parse("2027-01-01T00:00:00Z"));
  });
});
