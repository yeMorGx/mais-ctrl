import { parseBRL } from "../../../src/lib/money";
import { isoDay } from "../../../src/lib/purchases";
import type { Adapter, Detected } from "../types";
import { readOrderJsonLd } from "./jsonld";
import { readBoughtProducts, readPlanName } from "./products";

type Config = {
  domain: string;
  store: string;
  /** Endereços (caminho) que são página de confirmação. */
  path: RegExp;
  kind: "purchase" | "subscription";
  /** Texto do número do pedido; o primeiro grupo é o número. */
  orderId?: RegExp;
};

/** Texto visível da página, com um espaço entre os pedaços (blocos vizinhos não têm espaço no textContent). */
const text = (doc: Document) => {
  const parts: string[] = [];
  const walker = doc.createTreeWalker(doc.body ?? doc.documentElement, NodeFilter.SHOW_TEXT, {
    acceptNode: (n) => (/^(SCRIPT|STYLE|NOSCRIPT)$/.test(n.parentElement?.tagName ?? "") ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
  });
  for (let n = walker.nextNode(); n; n = walker.nextNode()) parts.push(n.textContent ?? "");
  return parts.join(" ").replace(/\s+/g, " ");
};

/** Valor total do pedido: o último "Total" (depois de subtotal e frete). "Subtotal" não conta. */
const readTotal = (t: string): number | null => {
  const all = [...t.matchAll(/(?<![a-zà-ú])total(?:\s+(?:do|da)\s+(?:pedido|compra))?\s*:?\s*(?:R\$)?\s*(\d[\d.]*,\d{2})/gi)];
  return all.length ? parseBRL(all[all.length - 1][1]) : null;
};

/** Valor de uma assinatura ("R$ 44,90/mês", "R$ 199,90 por ano") e o ciclo. */
const readPlan = (t: string): { amount: number; cycle: "monthly" | "yearly" } | null => {
  const m = t.match(/R\$\s*(\d[\d.]*,\d{2})\s*(?:\/|por|ao)\s*(m[eê]s|ano)/i);
  const amount = m ? parseBRL(m[1]) : null;
  return m && amount ? { amount, cycle: /^ano$/i.test(m[2]) ? "yearly" : "monthly" } : null;
};

/** Monta o adaptador de uma loja. Só responde em página de confirmação e quando o valor foi lido com certeza. */
export function orderAdapter(c: Config): Adapter {
  return {
    domain: c.domain,
    detect(url: URL, doc: Document): Detected | null {
      if (!c.path.test(url.pathname)) return null;
      const t = text(doc);
      const ld = readOrderJsonLd(doc);
      let amount: number | null;
      let cycle: "monthly" | "yearly" | null = null;
      if (c.kind === "subscription") {
        const plan = readPlan(t);
        amount = plan?.amount ?? null;
        cycle = plan?.cycle ?? null;
      } else {
        amount = ld?.total ?? readTotal(t);
      }
      if (!amount) return null;

      const orderId = ld?.orderId ?? t.match(c.orderId ?? /$^/)?.[1] ?? null;
      const shown = c.kind === "purchase" ? readBoughtProducts(doc) : [];
      const products = ld?.items.length ? ld.items.map((name) => ({ name, image: shown.find((p) => p.name === name)?.image ?? null })) : shown;
      const names = products.map((p) => p.name).join(", ");
      const item = c.kind === "subscription" ? readPlanName(doc) ?? c.store
        : products.length > 1 ? `${products.length} itens: ${names}`.slice(0, 200) : names || `Compra em ${c.store}`;
      return { store: c.store, store_domain: c.domain, item, amount, purchased_on: isoDay(), kind: c.kind, billing_cycle: cycle, order_id: orderId, url: url.href, products };
    },
  };
}
