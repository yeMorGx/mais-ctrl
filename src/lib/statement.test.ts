import { describe, expect, it } from "vitest";
import { categorize } from "./statement";

describe("categorize", () => {
  it.each([
    ["Mercado Livre Fone Bluetooth", "Compras"],
    ["MERCADOLIVRE*VENDEDOR", "Compras"],
    ["Mercado do Bairro", "Alimentação"],
    ["Supermercado Extra", "Alimentação"],
  ])("%s é %s", (d, c) => expect(categorize(d, -10)).toBe(c));
});
