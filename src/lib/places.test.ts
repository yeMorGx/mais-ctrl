import { afterEach, describe, expect, it, vi } from "vitest";
import { homeArea, howFar, km, searchPlaces, toFound, type Feature } from "./places";

const feature = (properties: Feature["properties"], coordinates: [number, number] = [-46.6450351, -23.5499289]): Feature => ({ properties, geometry: { coordinates } });
const mancini = feature({ osm_type: "N", osm_id: 1, osm_key: "amenity", osm_value: "restaurant", type: "house", name: "Famiglia Mancini", street: "Rua Avanhandava", housenumber: "81", district: "Bela Vista", city: "São Paulo", state: "São Paulo", country: "Brasil", countrycode: "BR" });

describe("lugares no mapa", () => {
  it("lê nome, endereço sem repetição, tipo e ponto", () => {
    expect(toFound(mancini)).toMatchObject({ name: "Famiglia Mancini", address: "Rua Avanhandava, 81, Bela Vista, São Paulo", kind: "eat", lat: -23.549929, lng: -46.645035 });
  });
  it("cidade vira viagem, parque vira visita, rua não muda o tipo", () => {
    expect(toFound(feature({ type: "city", osm_key: "place", osm_value: "city", name: "Lisboa", country: "Portugal", countrycode: "PT" }))).toMatchObject({ kind: "trip", address: "Portugal" });
    expect(toFound(feature({ osm_key: "leisure", osm_value: "park", name: "Ibirapuera" })).kind).toBe("visit");
    expect(toFound(feature({ osm_key: "highway", osm_value: "residential", street: "Rua Augusta", housenumber: "10" }))).toMatchObject({ kind: null, name: "Rua Augusta, 10" });
  });
  it("abre onde há mais pontos, e não no meio do caminho até uma viagem", () => {
    const sp = { lat: -23.55, lng: -46.63 }, mooca = { lat: -23.556, lng: -46.598 }, paraty = { lat: -23.217, lng: -44.713 };
    expect(homeArea([paraty, sp, mooca])).toEqual([sp, mooca]);
    expect(homeArea([])).toEqual([]);
    expect(km(sp, paraty)).toBeGreaterThan(190);
    expect(km(sp, paraty)).toBeLessThan(205);
  });
  it("escreve a distância em metros de perto e em quilômetros de longe", () => {
    const at = { lat: -23.55, lng: -46.63 }, north = (km: number) => ({ lat: at.lat + km / 111.195, lng: at.lng });
    expect(howFar(at, at)).toBe("50 m");
    expect(howFar(at, north(0.42))).toBe("400 m");
    expect(howFar(at, north(0.97))).toBe("1 km");
    expect(howFar(at, north(2.34))).toBe("2,3 km");
    expect(howFar(at, north(38.4))).toBe("38 km");
  });
  afterEach(() => vi.unstubAllGlobals());
  it("a busca tira repetidos e manda só a região aproximada", async () => {
    const fetch = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ features: [mancini, mancini] }) });
    vi.stubGlobal("fetch", fetch);
    expect(await searchPlaces("mancini", { lat: -23.5581, lng: -46.6462 })).toHaveLength(1);
    expect(fetch.mock.calls[0][0]).toContain("lat=-23.6&lon=-46.6");
  });
  it("avisa quando a busca falha", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false, status: 503 }));
    await expect(searchPlaces("x", null)).rejects.toThrow("503");
  });
});
