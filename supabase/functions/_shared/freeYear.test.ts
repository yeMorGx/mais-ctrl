import { describe, expect, it } from "vitest";
import { isFreeYearClaim, parseCutoff, readInvoice } from "./freeYear.ts";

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

describe("fatura do Stripe", () => {
  const PREMIUM = "price_1SEa8gRx6z0kwL9Sc54pVBXG", BASIC = "price_1UnyyQRx6z0kwL9SZJnC7Y6p";
  it("lê o formato novo (basil)", () => {
    const inv = { parent: { subscription_details: { subscription: "sub_1" } }, lines: { data: [{ amount: 2990, pricing: { price_details: { price: PREMIUM } } }] } };
    expect(readInvoice(inv)).toEqual({ subscriptionId: "sub_1", premium: true });
  });
  it("lê o formato antigo", () => {
    expect(readInvoice({ subscription: { id: "sub_2" }, lines: { data: [{ amount: 2990, price: { id: PREMIUM } }] } })).toEqual({ subscriptionId: "sub_2", premium: true });
  });
  it("plano +Essential não dá o ano grátis", () => {
    expect(readInvoice({ subscription: "sub_3", lines: { data: [{ amount: 1290, price: { id: BASIC } }] } }).premium).toBe(false);
  });
  it("troca do +Premium para o +Essential (crédito negativo) também não", () => {
    expect(readInvoice({ subscription: "sub_4", lines: { data: [{ amount: -2990, price: { id: PREMIUM } }, { amount: 9990, price: { id: BASIC } }] } }).premium).toBe(false);
  });
  it("cobrança avulsa não tem assinatura", () => {
    expect(readInvoice({ lines: { data: [] } })).toEqual({ subscriptionId: null, premium: false });
  });
});
