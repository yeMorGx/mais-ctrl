import type { Detected, Viewed } from "./types";

const FRESH_MS = 60 * 60_000;

/** Sem o produto na página de confirmação, sugere o último que a pessoa viu na mesma loja (até 1 h antes). Vai marcado como palpite. */
export function withViewedProduct(d: Detected, last: Viewed | null, now = Date.now()): Detected {
  if (d.kind === "subscription" || d.products?.length || !last) return d;
  if (last.domain !== d.store_domain || now - last.at > FRESH_MS) return d;
  return { ...d, item: last.name, products: [{ name: last.name, image: last.image }], guessed: true };
}
