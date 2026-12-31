import { describe, expect, it } from "vitest";
import { enabledProviders, googleReturn, googleUrl, returnedCode, sha256Hex } from "./socialLogin";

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

describe("volta do navegador para o app Android", () => {
  it("lê o código do endereço de volta", () => {
    expect(returnedCode("com.maisctrl.app://auth?code=abc-123")).toBe("abc-123");
    expect(returnedCode("com.maisctrl.app://auth/?code=abc&x=1")).toBe("abc");
  });
  it("ignora outros endereços e recusas", () => {
    expect(returnedCode("com.maisctrl.app://auth?error=access_denied")).toBeNull();
    expect(returnedCode("com.maisctrl.app://compartilhar?code=abc")).toBeNull();
    expect(returnedCode("https://exemplo.com/auth?code=abc")).toBeNull();
  });
});

describe("nonce do Google", () => {
  it("manda para o Google o código embaralhado", async () => {
    expect(await sha256Hex("abc")).toBe("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
  });
});

describe("ida direta ao Google pelo site", () => {
  const saved = { state: "s1", nonce: "n1", redirect: "/convite?t=1" };
  it("pede a identidade e volta para o nosso endereço", () => {
    const u = new URL(googleUrl({ redirectUri: "https://mais-ctrl.vercel.app/auth", state: "s1", hashedNonce: "h1" }));
    expect(u.origin).toBe("https://accounts.google.com");
    expect(u.searchParams.get("response_type")).toBe("id_token");
    expect(u.searchParams.get("redirect_uri")).toBe("https://mais-ctrl.vercel.app/auth");
    expect(u.searchParams.get("nonce")).toBe("h1");
    expect(u.searchParams.get("state")).toBe("s1");
  });
  it("aceita a volta do pedido que este navegador fez", () => {
    expect(googleReturn("#state=s1&id_token=tok", saved)).toBe("tok");
  });
  it("recusa volta sem pedido ou de outro pedido", () => {
    expect(googleReturn("#state=outro&id_token=tok", saved)).toBeNull();
    expect(googleReturn("#state=s1&id_token=tok", null)).toBeNull();
    expect(googleReturn("#state=s1&error=access_denied", saved)).toBeNull();
  });
});
