import { orderAdapter } from "./order";

export const netflix = orderAdapter({
  domain: "netflix.com", store: "Netflix", kind: "subscription",
  path: /\/signup\/(?:welcome|confirm|success)/i,
});
