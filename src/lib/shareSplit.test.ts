import { describe, expect, it } from "vitest";
import { coversText, equalSplitCents, splitGap, splitPeople } from "./shareSplit";

const eu = { id: "eu", user_id: "u1", covers: [] }, rafa = { id: "rafa", user_id: "u2", covers: ["Ana"] }, bia = { id: "bia", user_id: "u3", covers: [] };

describe("divisão por pessoa", () => {
  it("quem paga por dois paga duas partes", () => {
    expect(equalSplitCents(6000, [eu, rafa, bia])).toEqual({ eu: 1500, rafa: 3000, bia: 1500 });
    expect(splitPeople([eu, rafa, bia])).toBe(4);
  });
  it("todos pagam o mesmo valor, arredondado para cima", () => {
    expect(equalSplitCents(2490, [rafa, eu, bia])).toEqual({ rafa: 1246, eu: 623, bia: 623 });
    expect(equalSplitCents(6000, [eu, bia])).toEqual({ eu: 3000, bia: 3000 });
  });
  it("sem ninguém coberto, continua como antes", () => {
    expect(equalSplitCents(1000, [eu, bia, { id: "z" }])).toEqual({ eu: 334, bia: 334, z: 334 });
    expect(equalSplitCents(1000, [])).toEqual({});
  });
  it("os centavos do arredondamento não acusam erro na divisão igual", () => {
    expect(splitGap(2490, 2492, true, 4)).toBe(0);
    expect(splitGap(2490, 2492, false, 4)).toBe(-2);
    expect(splitGap(2490, 2076, true, 4)).toBe(414);
  });
  it("diz por quem a pessoa paga", () => {
    expect(coversText([])).toBeNull();
    expect(coversText(null)).toBeNull();
    expect(coversText(["Ana"])).toBe("Paga também por Ana");
    expect(coversText(["Ana", "Léo", "Bia"])).toBe("Paga também por Ana, Léo e Bia");
    expect(coversText(["Ana", ""])).toBe("Paga por 3 pessoas");
  });
});
