import { describe, expect, it } from "vitest";
import { withViewedProduct } from "./product";
import type { Detected } from "./types";

const d = { store: "Amazon", store_domain: "amazon.com.br", item: "Compra em Amazon", amount: 10, products: [] } as unknown as Detected;
const last = { domain: "amazon.com.br", name: "Kindle", image: "https://a.com/k.jpg", at: 1000 };
const HOUR = 3_600_000;

describe("withViewedProduct", () => {
  it("suggests the last product seen in the same store and flags it as a guess", () => {
    expect(withViewedProduct(d, last, 1000 + HOUR / 2)).toMatchObject({ item: "Kindle", products: [{ name: "Kindle", image: "https://a.com/k.jpg" }], guessed: true });
  });
  it("does not suggest from another store, after an hour, or over a product read on the page", () => {
    expect(withViewedProduct(d, { ...last, domain: "shopee.com.br" }, 1001).item).toBe("Compra em Amazon");
    expect(withViewedProduct(d, last, 1001 + HOUR).item).toBe("Compra em Amazon");
    const read = { ...d, item: "Livro", products: [{ name: "Livro", image: null }] };
    expect(withViewedProduct(read, last, 1001)).toEqual(read);
    expect(withViewedProduct(d, null, 1001)).toEqual(d);
  });
  it("does not touch subscriptions", () => {
    const s = { ...d, kind: "subscription" } as Detected;
    expect(withViewedProduct(s, last, 1001)).toEqual(s);
  });
});
