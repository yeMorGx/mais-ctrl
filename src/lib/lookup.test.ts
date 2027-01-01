import { describe, expect, it } from "vitest";
import { around, keyOf, lookupInput, toPlaces } from "../../supabase/functions/_shared/lookup";

const row = (o = {}) => ({ placeId: "a", title: "Turkê Restaurante", url: "https://www.google.com/maps/x", location: { lat: -24.03, lng: -46.52 }, address: "Av. Pedro Américo, 943", categoryName: "Restaurante turco", imageUrl: "https://lh3.googleusercontent.com/p/x=w408-h306-k-no", ...o });

describe("procurar um lugar pelo nome", () => {
  it("guarda nome, endereço, ponto e foto", () => expect(toPlaces([row()])).toEqual([{ id: "a", name: "Turkê Restaurante", address: "Av. Pedro Américo, 943", lat: -24.03, lng: -46.52, category: "Restaurante turco", photo: "https://lh3.googleusercontent.com/p/x=w408-h306-k-no", url: "https://www.google.com/maps/x" }]));
  it("tira anúncio, fechado de vez, repetido e sem ponto", () => expect(toPlaces([row({ isAdvertisement: true }), row({ permanentlyClosed: true }), row({ location: null }), row(), row()])).toHaveLength(1));
  it("só aceita foto do Google", () => expect(toPlaces([row({ imageUrl: "https://outro.com/x.jpg" })])[0].photo).toBeNull());
  it("resposta estranha não derruba", () => { expect(toPlaces(null)).toEqual([]); expect(toPlaces([null, 1, {}])).toEqual([]); });
  it("o mesmo nome escrito de outro jeito usa a mesma busca", () => { expect(keyOf(" TURKÊ  restaurante!")).toBe(keyOf("turke Restaurante")); expect(keyOf("🍕")).toBe(""); });
  it("a região do casal vai sem precisão", () => { expect(around(-24.0312, "region")).toBe(-24); expect(around(-24.0312, "point")).toBe(-24.031); });
  it("paga um lugar no ponto tocado e até três na região", () => {
    expect(lookupInput("x", -24, -46, "point")).toMatchObject({ maxCrawledPlacesPerSearch: 1, customGeolocation: { coordinates: [-46, -24], radiusKm: 1 } });
    expect(lookupInput("x", -24, -46, "region").maxCrawledPlacesPerSearch).toBe(3);
  });
});
