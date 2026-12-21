import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Detected, Edited } from "./types";

vi.mock("./storage", () => ({
  getToken: vi.fn(), isMuted: vi.fn(), mute: vi.fn(), wasAsked: vi.fn(), markAsked: vi.fn(), unmarkAsked: vi.fn(), getViewed: vi.fn(async () => null),
}));
vi.mock("./api", () => ({ registerPurchase: vi.fn() }));

import * as storage from "./storage";
import * as api from "./api";
import { handleDetected } from "./flow";

const detected: Detected = {
  store: "Mercado Livre", store_domain: "mercadolivre.com.br", item: "Fone Bluetooth", amount: 129.9, purchased_on: "2026-12-21",
  kind: "purchase", billing_cycle: null, order_id: "123", url: "https://www.mercadolivre.com.br/pedido/123?token=abc",
};
const ask = (action: "register" | "later" | "never", edited: Edited = detected) => ({ ask: vi.fn(async () => ({ action, edited })) });

beforeEach(() => {
  vi.mocked(storage.getToken).mockResolvedValue("mce_abc");
  vi.mocked(storage.isMuted).mockResolvedValue(false);
  vi.mocked(storage.wasAsked).mockResolvedValue(false);
  vi.mocked(storage.mute).mockClear();
  vi.mocked(storage.markAsked).mockClear();
  vi.mocked(storage.unmarkAsked).mockClear();
  vi.mocked(api.registerPurchase).mockReset().mockResolvedValue("ok");
});

describe("handleDetected", () => {
  it("asks to connect and sends nothing when there is no token", async () => {
    vi.mocked(storage.getToken).mockResolvedValue(null);
    const ui = ask("register");
    expect(await handleDetected(detected, ui)).toBe("needs-connect");
    expect(ui.ask).toHaveBeenCalledWith(detected, false);
    expect(api.registerPurchase).not.toHaveBeenCalled();
    expect(storage.markAsked).not.toHaveBeenCalled();
  });

  it("stays silent on a muted domain", async () => {
    vi.mocked(storage.isMuted).mockResolvedValue(true);
    const ui = ask("register");
    expect(await handleDetected(detected, ui)).toBe("muted");
    expect(ui.ask).not.toHaveBeenCalled();
  });

  it("does not ask twice for the same order", async () => {
    vi.mocked(storage.wasAsked).mockResolvedValue(true);
    const ui = ask("register");
    expect(await handleDetected(detected, ui)).toBe("already-asked");
    expect(ui.ask).not.toHaveBeenCalled();
    expect(vi.mocked(storage.wasAsked).mock.calls[0][0]).toBe("mercadolivre.com.br|order|123");
  });

  it("marks the order as asked before showing the card", async () => {
    await handleDetected(detected, ask("later"));
    expect(storage.markAsked).toHaveBeenCalledWith("mercadolivre.com.br|order|123");
  });

  it("'later' sends nothing and 'never' mutes the domain", async () => {
    expect(await handleDetected(detected, ask("later"))).toBe("later");
    expect(api.registerPurchase).not.toHaveBeenCalled();
    expect(await handleDetected(detected, ask("never"))).toBe("never");
    expect(storage.mute).toHaveBeenCalledWith("mercadolivre.com.br");
  });

  it("registers the edited amount with the url stripped of its query", async () => {
    expect(await handleDetected(detected, ask("register", { ...detected, amount: 99.9, category: "Shopping" }))).toBe("registered");
    const sent = vi.mocked(api.registerPurchase).mock.calls[0][0];
    expect(sent.amount).toBe(99.9);
    expect(sent.url).toBe("https://www.mercadolivre.com.br/pedido/123");
    expect(sent.category).toBe("Shopping");
  });

  it("sends only the fields the privacy page lists", async () => {
    const extra = { ...detected, products: [{ name: "Fone", image: "https://a.com/f.jpg" }], guessed: true };
    await handleDetected(extra, ask("register", extra));
    expect(Object.keys(vi.mocked(api.registerPurchase).mock.calls[0][0]).sort()).toEqual(
      ["amount", "billing_cycle", "category", "item", "kind", "order_id", "purchased_on", "store", "store_domain", "url"]);
  });

  it("picks a category itself when the person does not choose one", async () => {
    await handleDetected({ ...detected, store: "Netflix", item: "Netflix" }, ask("register", { ...detected, store: "Netflix", item: "Netflix" }));
    expect(vi.mocked(api.registerPurchase).mock.calls[0][0].category).toBe("Assinaturas");
  });

  it("asks again later when registering failed, so the purchase is not lost", async () => {
    vi.mocked(api.registerPurchase).mockResolvedValueOnce("error");
    await handleDetected(detected, ask("register"));
    vi.mocked(api.registerPurchase).mockResolvedValueOnce("revoked");
    await handleDetected(detected, ask("register"));
    expect(vi.mocked(storage.unmarkAsked).mock.calls).toEqual([["mercadolivre.com.br|order|123"], ["mercadolivre.com.br|order|123"]]);
  });

  it("does not nag about the same order after 'later' without a connection", async () => {
    vi.mocked(storage.getToken).mockResolvedValue(null);
    expect(await handleDetected(detected, ask("later"))).toBe("later");
    expect(storage.markAsked).toHaveBeenCalledWith("mercadolivre.com.br|order|123");
  });

  it("maps the server answers", async () => {
    vi.mocked(api.registerPurchase).mockResolvedValueOnce("duplicate");
    expect(await handleDetected(detected, ask("register"))).toBe("duplicate");
    vi.mocked(api.registerPurchase).mockResolvedValueOnce("revoked");
    expect(await handleDetected(detected, ask("register"))).toBe("needs-connect");
    vi.mocked(api.registerPurchase).mockResolvedValueOnce("error");
    expect(await handleDetected(detected, ask("register"))).toBe("error");
  });
});
