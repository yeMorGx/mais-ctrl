import { describe, expect, it } from "vitest";
import { BUSINESS_SECTIONS, COUPLE_SECTIONS, SECTIONS, assetPath, businessPath, couplePath, lastSpace, newAddress, pathTo, placeOf, type BusinessSectionKey, type CoupleSectionKey, type Section, type SectionKey } from "./sections";

describe("endereços do painel", () => {
  it("cada tela e cada divisão tem um endereço só dela, que volta para ela mesma", () => {
    const seen = new Set<string>();
    for (const s of Object.values(SECTIONS as Record<string, Section>)) for (const sub of s.subs?.map((x) => x.key) ?? [undefined]) {
      const path = pathTo(s.key as SectionKey, sub);
      expect(seen.has(path)).toBe(false);
      seen.add(path);
      expect(placeOf(path)).toEqual({ space: "solo", section: s.key, ...(sub ? { sub } : {}) });
    }
    for (const key of Object.keys(COUPLE_SECTIONS) as CoupleSectionKey[]) {
      expect(seen.has(couplePath(key))).toBe(false);
      expect(placeOf(couplePath(key))).toEqual({ space: "couple", section: key });
    }
  });
  it("Negócio tem endereço próprio e não toma os outros", () => {
    for (const k of Object.keys(BUSINESS_SECTIONS) as BusinessSectionKey[]) expect(placeOf(businessPath(k))).toEqual({ space: "business", section: k });
    expect(businessPath("home")).toBe("/negocio");
    expect(placeOf("/demo/negocio/teto/")).toEqual({ space: "business", section: "ceiling" });
    expect(placeOf("/negocio/nada")).toBeNull();
  });
  it("último espaço: valor estranho volta ao Meu espaço", () => {
    localStorage.setItem("ctrl.space", "business"); expect(lastSpace()).toBe("business");
    localStorage.setItem("ctrl.space", "x"); expect(lastSpace()).toBe("solo");
    localStorage.removeItem("ctrl.space");
  });
  it("não toma conta de páginas que não são do painel", () => {
    for (const p of ["/", "/pricing", "/auth", "/share/invite/1", "/cartoes/nada", "/investimentos/ativo/%E0%A4%A", "/mais2/x"]) expect(placeOf(p)).toBeNull();
  });
  it("aceita a demonstração, barra no fim e ativo", () => {
    expect(placeOf("/demo")).toEqual({ space: "solo", section: "overview" });
    expect(placeOf("/demo/mais2/sonhos/")).toEqual({ space: "couple", section: "dreams" });
    expect(placeOf(assetPath("PETR4"))).toMatchObject({ section: "investments", asset: "PETR4" });
  });
  it("links antigos levam ao endereço novo e mantêm o resto", () => {
    expect(newAddress("/dashboard", "?tab=cards&sub=mine&cartao=1")).toBe("/cartoes/meus?cartao=1");
    expect(newAddress("/dashboard", "?tab=settings")).toBe("/conta");
    expect(placeOf("/conta/configuracoes")).toEqual({ space: "solo", section: "account", sub: "settings" });
    expect(newAddress("/dashboard", "?tab=plano")).toBe("/conta/plano");
    expect(newAddress("/dashboard", "?tab=investments&ativo=petr4")).toBe("/investimentos/ativo/PETR4");
    expect(newAddress("/dashboard", "?space=couple&couple_token=abc")).toBe("/mais2?couple_token=abc");
    expect(newAddress("/dashboard", "?space=couple&mais2=sonhos")).toBe("/mais2/sonhos");
    expect(newAddress("/dashboard", "?success=true")).toBeNull();
    expect(newAddress("/assinaturas", "?tab=cards")).toBeNull();
  });
});
