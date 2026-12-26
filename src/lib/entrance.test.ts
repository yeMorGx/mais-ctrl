import { expect, it } from "vitest";
import { digitsOf, reel } from "./entrance";

it("acha os algarismos e gira até o certo", () => {
  expect(digitsOf("R$ 1.204,5")).toEqual([3, 5, 6, 7, 9]);
  for (let d = 0; d < 10; d++) { const r = reel(d, 14); expect(r).toHaveLength(15); expect(r[14]).toBe(d); expect(r[13]).toBe((d + 9) % 10); }
});
