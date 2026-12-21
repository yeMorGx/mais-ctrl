import { beforeEach, describe, expect, it, vi } from "vitest";
import type { PurchaseInput } from "../../supabase/functions/_shared/purchase";

const store: Record<string, unknown> = {};
const fetchMock = vi.fn();
beforeEach(() => {
  for (const k of Object.keys(store)) delete store[k];
  fetchMock.mockReset();
  (globalThis as unknown as { fetch: unknown }).fetch = fetchMock;
  (globalThis as unknown as { chrome: unknown }).chrome = {
    storage: {
      local: {
        get: async (k: string) => (k in store ? { [k]: store[k] } : {}),
        set: async (o: Record<string, unknown>) => { Object.assign(store, o); },
        remove: async (k: string) => { delete store[k]; },
      },
    },
  };
});

import { registerPurchase } from "./api";

const purchase: PurchaseInput = {
  store: "Netflix", store_domain: "netflix.com", item: "Plano Padrão", amount: 44.9, purchased_on: "2026-12-21",
  kind: "subscription", billing_cycle: "monthly", category: "Subscriptions", url: "https://www.netflix.com/ok", order_id: null,
};

describe("registerPurchase", () => {
  it("does not call the network without a token", async () => {
    expect(await registerPurchase(purchase)).toBe("no-token");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("sends the token as Bearer and maps the answers", async () => {
    store.token = "mce_abc";
    fetchMock.mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ id: "1", duplicate: false }) });
    expect(await registerPurchase(purchase)).toBe("ok");
    expect(fetchMock.mock.calls[0][1].headers.Authorization).toBe("Bearer mce_abc");
    fetchMock.mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ id: null, duplicate: true }) });
    expect(await registerPurchase(purchase)).toBe("duplicate");
  });

  it("clears a revoked token on 401", async () => {
    store.token = "mce_abc";
    fetchMock.mockResolvedValueOnce({ ok: false, status: 401, json: async () => ({}) });
    expect(await registerPurchase(purchase)).toBe("revoked");
    expect(store.token).toBeUndefined();
  });

  it("returns error on server or network failure", async () => {
    store.token = "mce_abc";
    fetchMock.mockResolvedValueOnce({ ok: false, status: 500, json: async () => ({}) });
    expect(await registerPurchase(purchase)).toBe("error");
    fetchMock.mockRejectedValueOnce(new Error("offline"));
    expect(await registerPurchase(purchase)).toBe("error");
  });
});
