import { beforeEach, describe, expect, it, vi } from "vitest";
const rpc = vi.hoisted(() => vi.fn(() => Promise.resolve({ error: null })));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { rpc } }));
import { readFileSync } from "node:fs";
import { allowed, CHOICE_DAYS, readCookies, saveCookies } from "./cookies";
import { captureRef, clearRef, readRef, saveRef } from "./refCode";
import { measure, pageName, sourceOf } from "./measure";
import { trialDaysOf } from "../../supabase/functions/_shared/checkoutPlans";
import { TRIAL_DAYS } from "./planPrices";

const yes = { measure: true, referral: true }, no = { measure: false, referral: false };
beforeEach(() => { clearRef(); localStorage.clear(); sessionStorage.clear(); rpc.mockClear(); window.history.replaceState({}, "", "/"); });

describe("escolha de cookies", () => {
  it("sem escolha, tudo que é opcional fica desligado", () => {
    expect(readCookies()).toBeNull();
    expect(allowed("measure")).toBe(false);
  });
  it("guarda a escolha e pergunta de novo depois do prazo", () => {
    saveCookies({ measure: true, referral: false }, 0);
    expect(readCookies(1000)).toEqual({ measure: true, referral: false });
    expect(readCookies(CHOICE_DAYS * 86_400_000 + 1)).toBeNull();
  });
  it("escolha estragada conta como nenhuma", () => {
    localStorage.setItem("mc:cookies", "{oi");
    expect(readCookies()).toBeNull();
  });
});

describe("indicação de afiliado", () => {
  it("sem permissão não grava nada, mas vale enquanto a página está aberta", () => {
    window.history.replaceState({}, "", "/?ref=abc123&x=1#fim");
    captureRef();
    expect(readRef()).toBe("ABC123");
    expect(localStorage.length).toBe(0);
    expect(window.location.search + window.location.hash).toBe("?x=1#fim");
  });
  it("ao permitir, grava; ao tirar a permissão, apaga", () => {
    saveRef("abc123"); saveCookies(yes);
    expect(localStorage.getItem("maisctrl_ref")).toContain("ABC123");
    saveCookies(no);
    expect(localStorage.getItem("maisctrl_ref")).toBeNull();
  });
  it("vale o primeiro código", () => {
    saveRef("abc123");
    expect(saveRef("outro")).toBe(false);
    expect(readRef()).toBe("ABC123");
  });
});

describe("medição", () => {
  it("sem permissão não envia nem grava", () => {
    measure("view", "/pricing"); saveCookies(no); measure("view", "/pricing");
    expect(rpc).not.toHaveBeenCalled();
    expect(localStorage.getItem("mc:visitor")).toBeNull();
  });
  it("com permissão envia só tela, origem, aparelho e idioma; a origem vai uma vez por visita", () => {
    saveCookies(yes); measure("view", "/pricing"); measure("view", "/cartoes");
    const [a, b] = rpc.mock.calls.map((c) => (c as unknown as [string, Record<string, unknown>])[1]);
    expect(Object.keys(a).sort()).toEqual(["_device", "_event", "_lang", "_page", "_source", "_visit", "_visitor"]);
    expect([a._page, a._source, b._page, b._source]).toEqual(["/pricing", "direto", "/cartoes", null]);
    expect(a._visitor).toBe(b._visitor);
  });
  it("tirar a permissão apaga daqui e pede para apagar no servidor", () => {
    saveCookies(yes); measure("view", "/"); saveCookies(no);
    expect(rpc).toHaveBeenLastCalledWith("forget_visitor", { _visitor: expect.any(String) });
    expect(localStorage.getItem("mc:visitor")).toBeNull();
  });
  it("nunca leva códigos do endereço", () => {
    expect(pageName("/convite/segredo123")).toBe("/convite");
    expect(pageName("/share/invite/abc")).toBe("/convite");
    expect(pageName("/premium/XYZ")).toBe("/premium");
    expect(pageName("/investimentos/ativo/PETR4")).toBe("/investimentos/ativo");
    expect(pageName("/admin")).toBeNull();
    expect(pageName("/demo/cartoes")).toBeNull();
    expect(pageName("/qualquer/coisa")).toBeNull();
  });
  it("origem: campanha, afiliado, site anterior ou direto", () => {
    expect(sourceOf("?utm_source=Instagram", "", "maisctrl.com")).toBe("instagram");
    expect(sourceOf("?ref=ABC", "https://x.co/a", "maisctrl.com")).toBe("afiliado");
    expect(sourceOf("", "https://www.google.com/search?q=segredo", "maisctrl.com")).toBe("google.com");
    expect(sourceOf("", "https://maisctrl.com/pricing", "maisctrl.com")).toBe("direto");
  });
});

describe("textos legais", () => {
  it("os Termos usam os mesmos preços e dias grátis que são cobrados", () => {
    const terms = readFileSync("src/pages/Terms.tsx", "utf8");
    expect(terms).toContain("@/lib/planPrices");
    expect(terms).not.toMatch(/R\$ \d/);
    expect(trialDaysOf("price_1UpD4HRx6z0kwL9SeqXFYPeK")).toBe(TRIAL_DAYS);
  });
  it("nenhuma página legal vai ao ar com texto a definir", () => {
    for (const f of ["Terms", "Privacy", "Cookies"]) expect(readFileSync(`src/pages/${f}.tsx`, "utf8")).not.toMatch(/Pending|A definir/);
  });
});
