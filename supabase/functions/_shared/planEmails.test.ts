import { describe, expect, it } from "vitest";

// o kit de e-mail lê Deno.env ao carregar; no Node não existe
(globalThis as unknown as { Deno?: unknown }).Deno ??= { env: { get: () => undefined } };
const { classifyUpdate, periodEnd, planName, planOf } = await import("./planEmails");

const PREMIUM_M = "price_1SEa8gRx6z0kwL9Sc54pVBXG", PREMIUM_Y = "price_1UpD4HRx6z0kwL9SeqXFYPeK", BASIC_M = "price_1UnyyQRx6z0kwL9SZJnC7Y6p";
const sub = (price: string, interval: "month" | "year", extra: Record<string, unknown> = {}) =>
  ({ items: { data: [{ price: { id: price, recurring: { interval } }, current_period_end: 1800000000 }] }, ...extra });

describe("planOf e planName", () => {
  it("reconhece +Essential e +Premium, mensal e anual", () => {
    expect(planName(planOf(sub(BASIC_M, "month"))!)).toBe("+Essential mensal");
    expect(planName(planOf(sub(PREMIUM_Y, "year"))!)).toBe("+Premium anual");
  });
  it("sem item não inventa plano", () => {
    expect(planOf({ items: { data: [] } })).toBeNull();
  });
});

describe("classifyUpdate", () => {
  it("cancelamento agendado para o fim do período", () => {
    expect(classifyUpdate(sub(PREMIUM_M, "month", { cancel_at_period_end: true }), { cancel_at_period_end: false })).toBe("cancel_scheduled");
  });
  it("cancelamento por data (cancel_at), como o portal novo do Stripe faz", () => {
    expect(classifyUpdate(sub(PREMIUM_M, "month", { cancel_at: 1800000000 }), { cancel_at: null })).toBe("cancel_scheduled");
  });
  it("cancelamento desfeito", () => {
    expect(classifyUpdate(sub(PREMIUM_M, "month", { cancel_at_period_end: false, cancel_at: null }), { cancel_at_period_end: true })).toBe("cancel_reverted");
  });
  it("troca de plano pelo preço", () => {
    expect(classifyUpdate(sub(PREMIUM_M, "month"), { items: { data: [{ price: { id: BASIC_M } }] } })).toBe("plan_changed");
  });
  it("renovação e outras mudanças não geram e-mail aqui", () => {
    expect(classifyUpdate(sub(PREMIUM_M, "month"), { current_period_start: 1 })).toBeNull();
    expect(classifyUpdate(sub(PREMIUM_M, "month"), { items: { data: [{ price: { id: PREMIUM_M } }] } })).toBeNull();
    expect(classifyUpdate(sub(PREMIUM_M, "month"), undefined)).toBeNull();
  });
});

describe("periodEnd", () => {
  it("usa a data do cancelamento quando existe, senão o fim do período do item", () => {
    expect(periodEnd(sub(PREMIUM_M, "month", { cancel_at: 1700000000 }))).toBe(1700000000000);
    expect(periodEnd(sub(PREMIUM_M, "month"))).toBe(1800000000000);
  });
});
