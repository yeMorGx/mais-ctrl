import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { adapterFor } from "./index";
import { readOrderJsonLd } from "./jsonld";

const load = (name: string) => new DOMParser().parseFromString(readFileSync(join(process.cwd(), "extension/src/adapters/fixtures", `${name}.html`), "utf8"), "text/html");
const detect = (host: string, url: string, fixture: string) => adapterFor(host)!.detect(new URL(url), load(fixture));
const TODAY = /^\d{4}-\d{2}-\d{2}$/;

describe("adapterFor", () => {
  it("finds the five stores, with or without a subdomain, and nothing else", () => {
    for (const h of ["www.mercadolivre.com.br", "www.amazon.com.br", "shopee.com.br", "www.netflix.com", "www.spotify.com"]) expect(adapterFor(h)).not.toBeNull();
    expect(adapterFor("evil.com")).toBeNull();
    expect(adapterFor("mercadolivre.com.br.evil.com")).toBeNull();
  });
});

describe("readOrderJsonLd", () => {
  it("reads order number, items and total from schema.org/Order", () => {
    const r = readOrderJsonLd(load("mercadolivre-varios-itens"));
    expect(r).toEqual({ orderId: "2000099", total: 1299.9, items: ["Capa de celular", "Película"] });
  });
  it("returns null when there is no Order", () => expect(readOrderJsonLd(load("mercadolivre-home"))).toBeNull());
});

describe("Mercado Livre", () => {
  const url = "https://www.mercadolivre.com.br/checkout/congrats/123?token=x";
  it("reads the order total, not the subtotal, and the order number", () => {
    const d = detect("www.mercadolivre.com.br", url, "mercadolivre-confirmacao")!;
    expect(d).toMatchObject({ store: "Mercado Livre", store_domain: "mercadolivre.com.br", amount: 129.9, kind: "purchase", billing_cycle: null, order_id: "2000012345678", item: "Fone Bluetooth JBL" });
    expect(d.purchased_on).toMatch(TODAY);
  });
  it("sums up several items as 'N itens' with their names and the full total", () => {
    const d = detect("www.mercadolivre.com.br", url, "mercadolivre-varios-itens")!;
    expect(d.item).toBe("2 itens: Capa de celular, Película");
    expect(d.products).toHaveLength(2);
    expect(d.amount).toBe(1299.9);
  });
  it("stays silent on the home page and when the total is not found", () => {
    expect(detect("www.mercadolivre.com.br", "https://www.mercadolivre.com.br/", "mercadolivre-home")).toBeNull();
    expect(detect("www.mercadolivre.com.br", url, "mercadolivre-sem-total")).toBeNull();
  });
});

describe("Amazon", () => {
  it("reads total and order number", () => {
    const d = detect("www.amazon.com.br", "https://www.amazon.com.br/gp/buy/thankyou/handlers/display.html", "amazon-confirmacao")!;
    expect(d).toMatchObject({ store: "Amazon", amount: 89.9, order_id: "701-1234567-1234567", kind: "purchase" });
  });
  it("ignores other pages", () => expect(detect("www.amazon.com.br", "https://www.amazon.com.br/", "mercadolivre-home")).toBeNull());
});

describe("Shopee", () => {
  it("reads the total", () => {
    const d = detect("shopee.com.br", "https://shopee.com.br/checkout/success", "shopee-confirmacao")!;
    expect(d).toMatchObject({ store: "Shopee", amount: 39.9, kind: "purchase" });
  });
});

describe("subscriptions", () => {
  it("Netflix monthly", () => {
    const d = detect("www.netflix.com", "https://www.netflix.com/signup/welcome", "netflix-assinatura")!;
    expect(d).toMatchObject({ store: "Netflix", amount: 44.9, kind: "subscription", billing_cycle: "monthly", order_id: null });
  });
  it("Spotify yearly", () => {
    const d = detect("www.spotify.com", "https://www.spotify.com/br-pt/purchase/confirmation/", "spotify-assinatura")!;
    expect(d).toMatchObject({ store: "Spotify", amount: 199.9, kind: "subscription", billing_cycle: "yearly" });
  });
  it("does not mistake a marketing price for a purchase", () => {
    expect(detect("www.spotify.com", "https://www.spotify.com/br-pt/premium/", "spotify-home")).toBeNull();
    expect(detect("www.netflix.com", "https://www.netflix.com/browse", "netflix-assinatura")).toBeNull();
  });
});
