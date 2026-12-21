import { describe, expect, it } from "vitest";
import { isoDay, monthSummary, type Purchase } from "./purchases";

const p = (over: Partial<Purchase>): Purchase => ({
  id: Math.random().toString(36), store: "Mercado Livre", item: "x", amount: 10, purchased_on: "2026-12-10",
  kind: "purchase", billing_cycle: null, category: "Shopping", url: null, source: "manual", ...over,
});

describe("monthSummary", () => {
  const rows = [
    p({ store: "Mercado Livre", amount: 100 }),
    p({ store: "Mercado Livre", amount: 50 }),
    p({ store: "Netflix", amount: 39.9, category: "Subscriptions", kind: "subscription", billing_cycle: "monthly" }),
    p({ store: "Amazon", amount: 500, purchased_on: "2026-11-30" }),
  ];

  it("totals only the chosen month, sorted by store and category", () => {
    const s = monthSummary(rows, "2026-12");
    expect(s.total).toBe(189.9);
    expect(s.count).toBe(3);
    expect(s.byStore[0]).toEqual({ store: "Mercado Livre", total: 150 });
    expect(s.byStore[1]).toEqual({ store: "Netflix", total: 39.9 });
    expect(s.byCategory[0]).toEqual({ category: "Shopping", total: 150 });
  });

  it("returns zeros and empty lists for a month without purchases", () => {
    expect(monthSummary(rows, "2026-10")).toEqual({ total: 0, count: 0, byStore: [], byCategory: [] });
  });
});

describe("isoDay", () => {
  it("uses the local day, also late at night", () => expect(isoDay(new Date(2026, 11, 21, 23, 30))).toBe("2026-12-21"));
});
