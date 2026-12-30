import { describe, expect, it } from "vitest";
import { stripePeriod } from "./stripePeriod.ts";

describe("período da assinatura no Stripe", () => {
  it("lê do item, onde a versão basil da API guarda", () => {
    expect(stripePeriod({ items: { data: [{ current_period_start: 100, current_period_end: 200 }] } })).toEqual({ start: 100, end: 200 });
  });
  it("aceita o formato antigo, na própria assinatura", () => {
    expect(stripePeriod({ current_period_start: 100, current_period_end: 200, items: { data: [{}] } })).toEqual({ start: 100, end: 200 });
  });
  it("sem data nenhuma devolve nulo", () => {
    expect(stripePeriod({})).toEqual({ start: null, end: null });
  });
});
