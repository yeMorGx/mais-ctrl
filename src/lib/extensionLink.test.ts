import { describe, expect, it } from "vitest";
import { deliverToken } from "./extensionLink";

// jsdom entrega postMessage sem source nem origin; aqui o evento é montado como o navegador faz.
const answer = (data: unknown, origin = window.location.origin) =>
  window.dispatchEvent(new MessageEvent("message", { data, origin, source: window }));

describe("deliverToken", () => {
  it("resolves true when the extension confirms", async () => {
    const p = deliverToken("mce_x", 500);
    answer({ type: "maisctrl-extension-connected" });
    expect(await p).toBe(true);
  });
  it("resolves false when no extension answers", async () => expect(await deliverToken("mce_x", 20)).toBe(false));
  it("ignores an answer from another origin", async () => {
    const p = deliverToken("mce_x", 20);
    answer({ type: "maisctrl-extension-connected" }, "https://evil.com");
    expect(await p).toBe(false);
  });
});
