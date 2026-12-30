import { describe, expect, it, vi } from "vitest";
import { expandMapLink } from "../../supabase/functions/_shared/mapLink";
vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));
import { instagramHandle, instagramOf, mapLinkIn, readMapUrl, readProduct, readShared } from "./shareLink";

const to = (map: Record<string, string>) => async (u: string) => ({ status: map[u] ? 302 : 200, location: map[u] ?? null });

describe("compartilhar para o +Ctrl", () => {
  it("lê o que o Google Maps manda", () => {
    expect(readShared("Cantina da Nona\nhttps://maps.app.goo.gl/AbC123")).toEqual({ link: "https://maps.app.goo.gl/AbC123", from: "map", name: "Cantina da Nona" });
    expect(readShared("https://maps.app.goo.gl/AbC123?g_st=ic")).toMatchObject({ from: "map", name: "" });
  });
  it("lê Instagram, site e texto solto", () => {
    expect(readShared("Olha esse lugar https://www.instagram.com/reel/C1_a-B/?igsh=xyz")).toEqual({ link: "https://www.instagram.com/reel/C1_a-B/", from: "instagram", name: "" });
    expect(readShared("Bar do Zé\nhttps://bardoze.com.br/")).toMatchObject({ from: "site", name: "Bar do Zé" });
    expect(readShared("Bar do Zé")).toEqual({ link: null, from: null, name: "Bar do Zé" });
  });
  it("não confunde outro site com o mapa", () => {
    for (const l of ["https://google.com.evil.com/maps/place/x", "https://evil.com/maps", "http://maps.app.goo.gl/x", "https://www.google.com/search?q=x", "https://goo.gl/abc"]) expect(mapLinkIn(l), l).toBeNull();
    expect(mapLinkIn("veja https://www.google.com.br/maps/place/X")).toBeTruthy();
  });
  it("lê o produto que a loja manda", () => {
    expect(readProduct("Confira Fone Bluetooth XY por R$30,90. Compre na Shopee agora! https://s.shopee.com.br/AbC")).toEqual({ link: "https://s.shopee.com.br/AbC", name: "Fone Bluetooth XY", price: 30.9, store: "Shopee" });
    expect(readProduct("Tênis Corrida Azul 42 - R$ 1.299,90\nhttps://mercadolivre.com/sec/1xYz")).toEqual({ link: "https://mercadolivre.com/sec/1xYz", name: "Tênis Corrida Azul 42", price: 1299.9, store: "Mercado Livre" });
    expect(readProduct("Olha o que encontrei no Mercado Livre!\nhttps://produto.mercadolivre.com.br/MLB-123-cafeteira-italiana-_JM")).toMatchObject({ name: "", store: "Mercado Livre" });
    expect(readProduct("Confira Mochila Escolar na Shopee! https://shope.ee/x").name).toBe("Mochila Escolar");
    expect(readProduct("Cafeteira Italiana 6 xícaras https://amzn.to/x")).toMatchObject({ name: "Cafeteira Italiana 6 xícaras", price: null, store: "Amazon" });
    expect(readProduct("Livro bom\nhttps://www.livraria.com.br/p/1")).toMatchObject({ name: "Livro bom", store: null });
    expect(readProduct("https://shopee.com.br.golpe.com/x").store).toBeNull();
    expect(readProduct("Bar do Zé")).toEqual({ link: null, name: "Bar do Zé", price: null, store: null });
  });
  it("limpa o Instagram", () => {
    for (const s of ["@Cantina.Nona", "cantina.nona", "https://www.instagram.com/cantina.nona?igsh=1", "instagram.com/cantina.nona/"]) expect(instagramOf(s), s).toBe("https://www.instagram.com/cantina.nona/");
    for (const s of ["", "duas palavras", "https://instagram.com.evil.com/x", "https://www.instagram.com/", "a..b", "javascript:alert(1)"]) expect(instagramOf(s), s).toBeNull();
    expect(instagramHandle("https://www.instagram.com/cantina.nona/")).toBe("@cantina.nona");
    expect(instagramHandle("https://www.instagram.com/reel/C1/")).toBeNull();
  });
  it("tira o lugar do endereço completo", () => {
    expect(readMapUrl("https://www.google.com/maps/place/Cantina+da+Nona/@-23.55,-46.64,17z/data=!3m1!4b1!4m6!3m5!1s0x0:0x0!8m2!3d-23.5581!4d-46.6462!16s")).toEqual({ name: "Cantina da Nona", query: "Cantina da Nona", at: { lat: -23.5581, lng: -46.6462 }, around: { lat: -23.55, lng: -46.64 } });
    expect(readMapUrl("https://www.google.com/maps/place/Bar+do+Z%C3%A9,+R.+A,+10+-+Centro/data=!4m2!3m1!1s0x0:0x0")).toMatchObject({ name: "Bar do Zé", at: null });
    expect(readMapUrl("https://maps.google.com/?q=-23.5,-46.6")).toMatchObject({ name: "", at: { lat: -23.5, lng: -46.6 } });
    expect(readMapUrl("https://www.google.com/maps/")).toBeNull();
  });
  it("segue o link curto só dentro do Google", async () => {
    const a = "https://maps.app.goo.gl/a", full = "https://www.google.com/maps/place/X/";
    expect(await expandMapLink(a, to({ [a]: full }))).toBe(full);
    expect(await expandMapLink(a, to({ [a]: `https://consent.google.com/m?continue=${encodeURIComponent(full)}` }))).toBe(full);
    for (const bad of ["https://evil.com/", "http://169.254.169.254/", "https://localhost/maps", "https://www.google.com/url?q=https://evil.com"]) expect(await expandMapLink(a, to({ [a]: bad })), bad).toBeNull();
    expect(await expandMapLink(a, to({ [a]: a }))).toBeNull();
    expect(await expandMapLink("https://evil.com/a", to({ "https://evil.com/a": full }))).toBeNull();
  });
});
