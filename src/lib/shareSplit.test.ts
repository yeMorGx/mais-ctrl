import { describe, expect, it } from "vitest";
import { coversText, equalSplitCents, splitPeople } from "./shareSplit";

const eu = { id: "eu", user_id: "u1", covers: [] }, rafa = { id: "rafa", user_id: "u2", covers: ["Ana"] }, bia = { id: "bia", user_id: "u3", covers: [] };

describe("divisão por pessoa", () => {
  it("quem paga por dois paga duas partes", () => {
    expect(equalSplitCents(6000, [eu, rafa, bia], "u1")).toEqual({ eu: 1500, rafa: 3000, bia: 1500 });
    expect(splitPeople([eu, rafa, bia])).toBe(4);
  });
  it("os centavos que sobram ficam com o dono e a soma fecha", () => {
    const r = equalSplitCents(5990, [rafa, eu, bia], "u1");
    expect(r).toEqual({ rafa: 2994, eu: 1499, bia: 1497 });
    expect(Object.values(r).reduce((a, b) => a + b)).toBe(5990);
  });
  it("sem ninguém coberto, continua como antes", () => {
    expect(equalSplitCents(1000, [eu, bia, { id: "z" }], "u1")).toEqual({ eu: 334, bia: 333, z: 333 });
    expect(equalSplitCents(1000, [])).toEqual({});
  });
  it("diz por quem a pessoa paga", () => {
    expect(coversText([])).toBeNull();
    expect(coversText(null)).toBeNull();
    expect(coversText(["Ana"])).toBe("Paga também por Ana");
    expect(coversText(["Ana", "Léo", "Bia"])).toBe("Paga também por Ana, Léo e Bia");
    expect(coversText(["Ana", ""])).toBe("Paga por 3 pessoas");
  });
});
