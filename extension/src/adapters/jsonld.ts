import { parseBRL } from "../../../src/lib/money";

export type OrderLd = { orderId: string | null; total: number | null; items: string[] };

export const asArray = <T>(v: T | T[] | undefined | null): T[] => (v == null ? [] : Array.isArray(v) ? v : [v]);
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Json = any;

const flatten = (n: Json): Json[] => (Array.isArray(n) ? n.flatMap(flatten) : n?.["@graph"] ? flatten(n["@graph"]) : n ? [n] : []);

const price = (v: Json): number | null => {
  if (typeof v === "number") return v > 0 ? v : null;
  return typeof v === "string" ? parseBRL(v) : null;
};

/** Primeiro objeto do tipo pedido nos JSON-LD da página. */
export function findLd(doc: Document, type: string): Json | null {
  for (const s of doc.querySelectorAll('script[type="application/ld+json"]')) {
    let data: Json;
    try { data = JSON.parse(s.textContent ?? ""); } catch { continue; }
    const hit = flatten(data).find((n: Json) => asArray(n?.["@type"]).includes(type));
    if (hit) return hit;
  }
  return null;
}

/** Lê um pedido em schema.org/Order (JSON-LD) da página. Devolve null se não houver. */
export function readOrderJsonLd(doc: Document): OrderLd | null {
  const order = findLd(doc, "Order");
  if (!order) return null;
  const offers = asArray(order.acceptedOffer);
  const items = [
    ...offers.map((o: Json) => o?.itemOffered?.name),
    ...asArray(order.orderedItem).map((i: Json) => i?.name ?? i?.orderedItem?.name),
  ].filter((x): x is string => typeof x === "string" && !!x.trim()).map((x) => x.trim());
  const total = price(order.priceSpecification?.price) ?? price(order.totalPaymentDue?.price) ?? price(order.price);
  return { orderId: order.orderNumber != null ? String(order.orderNumber) : null, total, items };
}
