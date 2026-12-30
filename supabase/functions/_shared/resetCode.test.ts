import { describe, expect, it } from "vitest";
import { newResetCode } from "./resetCode.ts";

describe("newResetCode", () => {
  it("tem sempre 6 números, inclusive com zero na frente", () => {
    for (let i = 0; i < 2000; i++) expect(newResetCode()).toMatch(/^\d{6}$/);
    expect(newResetCode(() => 7)).toBe("000007");
  });
  it("descarta o sorteio que deixaria alguns códigos mais prováveis", () => {
    const draws = [4_294_967_295, 123_456];
    expect(newResetCode(() => draws.shift()!)).toBe("123456");
  });
});
