import { orderAdapter } from "./order";

export const spotify = orderAdapter({
  domain: "spotify.com", store: "Spotify", kind: "subscription",
  path: /\/(?:purchase|checkout)\/.*(?:confirm|success|thanks)/i,
});
