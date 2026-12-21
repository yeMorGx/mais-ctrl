import { orderAdapter } from "./order";

export const shopee = orderAdapter({
  domain: "shopee.com.br", store: "Shopee", kind: "purchase",
  path: /\/(?:checkout|payment)\/.*(?:success|sucesso)|\/order\/success/i,
});
