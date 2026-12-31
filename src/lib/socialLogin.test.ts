import { describe, expect, it } from "vitest";
import { enabledProviders } from "./socialLogin";

describe("login com Google e Apple", () => {
  it("mostra só o que está ligado no servidor", () => {
    expect(enabledProviders({ external: { google: true, apple: false } })).toEqual(["google"]);
    expect(enabledProviders({ external: { google: true, apple: true } })).toEqual(["google", "apple"]);
  });
  it("sem resposta não mostra nada", () => {
    expect(enabledProviders(null)).toEqual([]);
    expect(enabledProviders({})).toEqual([]);
  });
});
