import { beforeEach, describe, expect, it } from "vitest";

// chrome.storage.local falso, na memória
const store: Record<string, unknown> = {};
beforeEach(() => {
  for (const k of Object.keys(store)) delete store[k];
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

import { clearToken, getToken, isMuted, markAsked, mute, setToken, unmarkAsked, wasAsked } from "./storage";

describe("storage", () => {
  it("keeps and clears the token", async () => {
    expect(await getToken()).toBeNull();
    await setToken("mce_abc");
    expect(await getToken()).toBe("mce_abc");
    await clearToken();
    expect(await getToken()).toBeNull();
  });

  it("remembers muted domains, not others", async () => {
    expect(await isMuted("netflix.com")).toBe(false);
    await mute("netflix.com");
    expect(await isMuted("netflix.com")).toBe(true);
    expect(await isMuted("spotify.com")).toBe(false);
  });

  it("remembers which purchases were already asked about", async () => {
    expect(await wasAsked("netflix.com|order|1")).toBe(false);
    await markAsked("netflix.com|order|1");
    expect(await wasAsked("netflix.com|order|1")).toBe(true);
    expect(await wasAsked("netflix.com|order|2")).toBe(false);
    await unmarkAsked("netflix.com|order|1");
    expect(await wasAsked("netflix.com|order|1")).toBe(false);
  });
});
