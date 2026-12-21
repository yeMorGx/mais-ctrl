import { orderAdapter } from "./order";

export const amazon = orderAdapter({
  domain: "amazon.com.br", store: "Amazon", kind: "purchase",
  path: /\/gp\/buy\/thankyou|\/checkout\/.*thankyou/i,
  orderId: /(\d{3}-\d{7}-\d{7})/,
});
