import { describe, expect, it } from "vitest";
import { findModels, MODELS, modelOf, officialUse, shapeOf } from "./vehicles";

describe("modelos", () => {
  it("acha a PCX de qualquer jeito que a pessoa digitar", () => {
    for (const t of ["pcx", "PCX 160", "pcx160", "honda pcx 160"]) expect(findModels("moto", t).map((m) => m.id)).toContain("pcx-160");
    expect(findModels("carro", "pcx")).toEqual([]);
  });
  it("aditivada usa o mesmo consumo da gasolina", () => {
    expect(officialUse("pcx-160", "gasolina")).toBe(44.5);
    expect(officialUse("pcx-160", "aditivada")).toBe(44.5);
  });
  it("sem número publicado, não inventa", () => {
    expect(officialUse("pcx-160", "etanol")).toBeNull();
    expect(officialUse("nmax-160", "gasolina")).toBeNull();
    expect(officialUse("onix-10", "gnv")).toBeNull();
    expect(officialUse("minha moto", "gasolina")).toBeNull();
  });
  it("códigos não se repetem e os números fazem sentido", () => {
    expect(new Set(MODELS.map((m) => m.id)).size).toBe(MODELS.length);
    for (const m of MODELS) if (m.kml) {
      expect(m.kml.gasolina).toBeGreaterThan(m.type === "moto" ? 30 : 9); expect(m.kml.gasolina).toBeLessThan(m.type === "moto" ? 70 : 16);
      if (m.kml.etanol) expect(m.kml.etanol).toBeLessThan(m.kml.gasolina);
    }
    expect(modelOf("factor-150")?.to).toBe(2025);
  });
});

describe("desenho do veículo", () => {
  it("segue o tipo do modelo", () => {
    for (const [vehicle, model, shape] of [["moto", "pcx-160", "scooter"], ["moto", "biz-125", "cub"], ["moto", "cg-160", "street"], ["moto", "bros-160", "trail"], ["moto", "r15", "sport"], ["carro", "onix-10", "hatch"], ["carro", "hb20s-10", "sedan"], ["carro", "creta-16", "suv"], ["carro", "strada-14", "pickup"], ["carro", "fiorino", "van"]] as const) expect([model, shapeOf(vehicle, model)]).toEqual([model, shape]);
  });
  it("sem modelo conhecido, usa o desenho comum do veículo", () => {
    expect(shapeOf("moto", null)).toBe("street");
    expect(shapeOf("carro", "Um nome qualquer")).toBe("hatch");
    expect(shapeOf("bicicleta", "pcx-160")).toBe("bike");
  });
});
