import { describe, expect, it } from "vitest";
import { parseBRL } from "./money";

describe("parseBRL", () => {
  it.each([
    ["R$ 1.299,90", 1299.9],
    ["29,90", 29.9],
    ["1299.90", 1299.9],
    ["R$ 12,5", 12.5],
    ["1.299", 1299],
    ["R$ 2.500", 2500],
    ["  R$\u00a0 45,00 ", 45],
    ["12,90 por mês", 12.9],
  ])("reads %s as %d", (text, n) => expect(parseBRL(text)).toBe(n));

  it.each(["R$ 0,00", "grátis", "", "R$", "-5,00", "1,2,3"])("returns null for %j", (text) => expect(parseBRL(text)).toBeNull());
});
