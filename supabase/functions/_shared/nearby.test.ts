import { describe, expect, it } from "vitest";
import { blur, fits, REACH, searchInput, themesOf, toSuggestions, WANTS, weekOf } from "./nearby";

const [eat, visit] = themesOf(5);
const row = (n: number, more: object = {}) => ({ placeId: `p${n}`, title: `Lugar ${n}`, url: `https://www.google.com/maps/search/?api=1&query=${n}`, location: { lat: -23.5, lng: -46.6 }, totalScore: 4.6, reviewsCount: 300, searchString: eat, categoryName: "Restaurante", neighborhood: "Centro", city: "São Paulo", address: "Rua A, 1", price: "$$", imageUrl: "https://lh3.googleusercontent.com/p/x=w426", permanentlyClosed: false, temporarilyClosed: false, isAdvertisement: false, ...more });

describe("sugestões de lugares", () => {
  it("procura dois temas, com longitude antes da latitude", () => {
    const i = searchInput(-23.5, -46.6, 5);
    expect(i.customGeolocation.coordinates).toEqual([-46.6, -23.5]);
    expect(i.searchStringsArray).toEqual([eat, visit]);
    expect(new Set(Array.from({ length: 7 }, (_, d) => themesOf(d).join())).size).toBe(7);
  });
  it("o tema dura de segunda a domingo", () => {
    expect(new Set(["2026-12-21", "2026-12-25", "2026-12-27"].map(weekOf)).size).toBe(1);
    expect(weekOf("2026-12-28")).toBe(weekOf("2026-12-27") + 1);
  });
  it("aproveita os campos do lugar", () => expect(toSuggestions([row(1)], 5)[0]).toMatchObject({ id: "p1", name: "Lugar 1", kind: "eat", area: "Centro", rating: 4.6, reviews: 300, lat: -23.5 }));
  it("tira fechado, anúncio, nota baixa, pouca avaliação, repetido e sem ponto", () => {
    const out = [{ permanentlyClosed: true }, { temporarilyClosed: true }, { isAdvertisement: true }, { totalScore: 4 }, { totalScore: null }, { reviewsCount: 5 }, { location: null }, { title: "" }, { url: "javascript:alert(1)" }];
    expect(toSuggestions([row(1), row(1), ...out.map((o, i) => row(i + 10, o)), null, "x"], 5)).toHaveLength(1);
    expect(toSuggestions({ error: 1 }, 5)).toEqual([]);
  });
  it("alterna comer e passear, melhores primeiro", () => {
    const list = toSuggestions([row(1, { reviewsCount: 45, totalScore: 5 }), row(2, { reviewsCount: 9000, totalScore: 4.8 }), row(3, { searchString: visit })], 5);
    expect(list.map((s) => s.id)).toEqual(["p2", "p3", "p1"]);
  });
  it("procura só o que o casal escolheu, na distância escolhida", () => {
    const i = searchInput(-23.5, -46.6, 5, "cafe", 3);
    expect(i.customGeolocation.radiusKm).toBe(3);
    expect(i.searchStringsArray).toEqual(themesOf(5, "cafe"));
    for (const w of WANTS) for (let d = -3; d < 9; d++) expect(themesOf(d, w)).toHaveLength(2);
    // Na busca de um tipo só, os dois temas são daquele tipo.
    const [a, b] = themesOf(5, "nature");
    expect(toSuggestions([row(1, { searchString: a }), row(2, { searchString: b })], 5, "nature").map((s) => s.kind)).toEqual(["visit", "visit"]);
  });
  it("reconhece o tipo pela categoria do Google", () => {
    const c = (category: string | null) => WANTS.filter((w) => w !== "all" && fits({ category }, w));
    expect(c("Restaurante italiano")).toEqual(["restaurant"]);
    expect(c("Parque estadual")).toEqual(["nature"]);
    expect(c("Atração turística")).toEqual(["sight"]);
    expect(c("Parque de diversões")).toEqual(["sight"]);
    expect(c("Cafeteria")).toEqual(["cafe"]);
    expect(c("Bar")).toEqual(["bar"]);
    expect(c("Barbearia")).toEqual([]);
    expect(c(null)).toEqual([]);
    expect(fits({ category: null }, "all")).toBe(true);
  });
  it("só raio curto manda um ponto mais certo", () => {
    expect(REACH.map((r) => blur(-23.5617, r))).toEqual([-23.56, -23.56, -23.6, -23.6, -23.6]);
  });
  it("não aceita foto de outro site", () => expect(toSuggestions([row(1, { imageUrl: "https://evil.com/a.png" })], 5)[0].photo).toBeNull());
});
