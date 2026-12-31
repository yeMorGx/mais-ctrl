import { describe, expect, it } from "vitest";
import { monthInsights } from "./purchaseInsights";
import type { Purchase } from "./purchases";

const p = (over: Partial<Purchase>): Purchase => ({
  id: Math.random().toString(36), store: "Mercado Livre", item: "x", amount: 10, purchased_on: "2026-12-10",
  kind: "purchase", billing_cycle: null, category: "Shopping", url: null, source: "manual", ...over,
});
const text = (rows: Purchase[], month: string) => monthInsights(rows, month).map((i) => i.text).join("\n");

const rows = [
  p({ store: "Amazon", item: "Livro", amount: 200, purchased_on: "2026-11-15" }),
  p({ store: "Mercado Livre", item: "Fone", amount: 180 }),
  p({ store: "Mercado Livre", item: "Capa", amount: 30 }),
  p({ store: "Spotify", item: "+Premium", amount: 90, kind: "subscription", billing_cycle: "monthly", category: "Subscriptions" }),
];

describe("monthInsights", () => {
  it("compares with the previous month, names the biggest purchase, top store and new subscription", () => {
    const t = text(rows, "2026-12");
    expect(t).toContain("50% a mais");
    expect(t).toContain("Fone");
    expect(t).toContain("Mercado Livre");
    expect(t).toContain("70%");
    expect(t).toContain("Spotify");
  });

  it("says 'a menos' when spending fell", () => {
    expect(text(rows, "2026-11")).not.toContain("a mais");
    const lower = [p({ amount: 100, purchased_on: "2026-11-01" }), p({ amount: 50 })];
    expect(text(lower, "2026-12")).toContain("50% a menos");
  });

  it("returns nothing for a month without purchases", () => expect(monthInsights(rows, "2026-10")).toEqual([]));

  it("does not compare, and does not divide by zero, when there is no previous month", () => {
    const only = [p({ amount: 40 })];
    const t = text(only, "2026-12");
    expect(t).not.toMatch(/a mais|a menos|NaN|Infinity/);
    expect(monthInsights(only, "2026-12").length).toBeGreaterThan(0);
  });

  it("compares January with the December of the year before", () => {
    const jan = [p({ amount: 100, purchased_on: "2026-12-20" }), p({ amount: 150, purchased_on: "2027-01-05" })];
    expect(text(jan, "2027-01")).toContain("50% a mais");
  });

  it("does not call a subscription new when it already existed before", () => {
    const old = [p({ store: "Spotify", kind: "subscription", amount: 20, purchased_on: "2026-11-05" }), p({ store: "Spotify", kind: "subscription", amount: 20 })];
    expect(text(old, "2026-12")).not.toContain("Assinatura nova");
  });

  it("gives at most five insights", () => expect(monthInsights(rows, "2026-12").length).toBeLessThanOrEqual(5));
});

import { insightsReady } from "./purchaseInsights";

describe("insightsReady", () => {
  it("is true for a finished month", () => expect(insightsReady("2026-11", new Date(2026, 11, 1))).toBe(true));
  it("is true in the last 3 days of the current month", () => {
    expect(insightsReady("2026-12", new Date(2026, 11, 29))).toBe(true);
    expect(insightsReady("2026-12", new Date(2026, 11, 31))).toBe(true);
  });
  it("is false earlier in the current month and for future months", () => {
    expect(insightsReady("2026-12", new Date(2026, 11, 28))).toBe(false);
    expect(insightsReady("2027-01", new Date(2026, 11, 31))).toBe(false);
  });
  it("handles February in a non-leap year", () => {
    expect(insightsReady("2027-02", new Date(2027, 1, 26))).toBe(true);
    expect(insightsReady("2027-02", new Date(2027, 1, 25))).toBe(false);
  });
});
