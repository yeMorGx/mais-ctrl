import { describe, expect, it } from "vitest";
import { purchaseHash, stripUrl, validatePurchase } from "./purchase";

const base = {
  store: "Mercado Livre",
  store_domain: "www.mercadolivre.com.br",
  item: "Fone Bluetooth",
  amount: 129.9,
  purchased_on: "2026-12-20",
  kind: "purchase",
  billing_cycle: null,
  category: "Shopping",
  url: "https://www.mercadolivre.com.br/pedido/123?token=abc",
  order_id: "123",
};

describe("validatePurchase", () => {
  it("accepts a valid purchase and strips the url query", () => {
    const r = validatePurchase(base);
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.value.url).toBe("https://www.mercadolivre.com.br/pedido/123");
  });

  it.each([
    ["amount zero", { amount: 0 }],
    ["amount negative", { amount: -5 }],
    ["amount huge", { amount: 1e9 }],
    ["amount as string", { amount: "12" }],
    ["domain outside the list", { store_domain: "evil.com" }],
    ["domain that only starts with a listed one", { store_domain: "mercadolivre.com.br.evil.com" }],
    ["date in brazilian format", { purchased_on: "20/12/2026" }],
    ["a day that does not exist", { purchased_on: "2026-02-31" }],
    ["unknown kind", { kind: "x" }],
    ["unknown billing cycle", { billing_cycle: "weekly" }],
  ])("rejects %s", (_name, patch) => {
    expect(validatePurchase({ ...base, ...patch }).ok).toBe(false);
  });

  it("rejects non-objects", () => {
    expect(validatePurchase(null).ok).toBe(false);
    expect(validatePurchase("x").ok).toBe(false);
  });

  it("trims long text and removes angle brackets", () => {
    const r = validatePurchase({ ...base, item: "<b>" + "a".repeat(10000), store: "s".repeat(100), category: "c".repeat(100) });
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.value.item.length).toBe(200);
      expect(r.value.item).not.toMatch(/[<>]/);
      expect(r.value.store.length).toBe(60);
      expect(r.value.category.length).toBe(40);
    }
  });
});

describe("purchaseHash", () => {
  it("is the same for the same order id even with different items", async () => {
    const a = await purchaseHash({ store_domain: "mercadolivre.com.br", order_id: "123", item: "A", amount: 1, purchased_on: "2026-12-20" });
    const b = await purchaseHash({ store_domain: "mercadolivre.com.br", order_id: "123", item: "B", amount: 2, purchased_on: "2026-12-21" });
    expect(a).toBe(b);
  });

  it("changes with the amount when there is no order id", async () => {
    const p = { store_domain: "netflix.com", order_id: null, item: "Netflix", purchased_on: "2026-12-20" };
    expect(await purchaseHash({ ...p, amount: 39.9 })).not.toBe(await purchaseHash({ ...p, amount: 44.9 }));
  });
});

describe("stripUrl", () => {
  it("drops javascript: urls", () => expect(stripUrl("javascript:alert(1)")).toBeNull());
  it("drops query and fragment", () => expect(stripUrl("https://a.com/x?y=1#z")).toBe("https://a.com/x"));
});
