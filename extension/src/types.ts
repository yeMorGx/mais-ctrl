import type { PurchaseInput } from "../../supabase/functions/_shared/purchase";

/** O que um adaptador de loja lê da página de confirmação. A categoria vem depois (categorize ou escolha da pessoa). */
export type Detected = Omit<PurchaseInput, "category" | "url"> & { url: string };

/** Detected depois de a pessoa conferir ou corrigir no cartão. */
export type Edited = Detected & { category?: string };

export type Adapter = {
  /** Domínio da loja sem "www" (ex.: "mercadolivre.com.br"). */
  domain: string;
  /** Devolve a compra se esta página for uma confirmação de pedido e o valor foi lido com certeza; senão null. */
  detect(url: URL, doc: Document): Detected | null;
};
