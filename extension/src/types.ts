import type { PurchaseInput } from "../../supabase/functions/_shared/purchase";

/** O que um adaptador de loja lê da página de confirmação. A categoria vem depois (categorize ou escolha da pessoa). */
export type Product = { name: string; image: string | null };

/** Último produto aberto numa loja. Fica só neste navegador. */
export type Viewed = Product & { domain: string; at: number };

/** `products` e `guessed` servem só para desenhar o cartão; nunca são enviados. */
export type Detected = Omit<PurchaseInput, "category" | "url"> & { url: string; products?: Product[]; guessed?: boolean };

/** Detected depois de a pessoa conferir ou corrigir no cartão. */
export type Edited = Detected & { category?: string };

export type Adapter = {
  /** Domínio da loja sem "www" (ex.: "mercadolivre.com.br"). */
  domain: string;
  /** Devolve a compra se esta página for uma confirmação de pedido e o valor foi lido com certeza; senão null. */
  detect(url: URL, doc: Document): Detected | null;
};
