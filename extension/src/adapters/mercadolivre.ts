import { orderAdapter } from "./order";

export const mercadolivre = orderAdapter({
  domain: "mercadolivre.com.br", store: "Mercado Livre", kind: "purchase",
  path: /\/checkout\/congrats|\/compra\/.*(?:sucesso|confirmad)/i,
  orderId: /Pedido\s*#\s*(\d{6,})/i,
});
