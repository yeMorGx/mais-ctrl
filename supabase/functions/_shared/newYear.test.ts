import { describe, expect, it } from "vitest";

// o kit de e-mail lê Deno.env ao carregar; no Node não existe
(globalThis as unknown as { Deno?: unknown }).Deno ??= { env: { get: () => undefined } };
const { isNewYear, newYearEmail } = await import("./newYear");

describe("e-mail de Ano Novo", () => {
  it("usa só o primeiro nome e não deixa passar código", () => {
    expect(newYearEmail("Marina Souza")).toContain("Feliz ano novo, Marina!");
    expect(newYearEmail("<img/src=x> a")).not.toContain("<img/src=x>");
    expect(newYearEmail(null)).toContain("Feliz ano novo!");
  });
  it("só vale no dia 1º, no horário de Brasília", () => {
    expect(isNewYear(new Date("2027-01-01T12:00:00Z"))).toBe(true);
    expect(isNewYear(new Date("2027-01-01T02:59:00Z"))).toBe(false);
    expect(isNewYear(new Date("2027-01-02T03:00:00Z"))).toBe(false);
    expect(isNewYear(new Date("2028-01-01T12:00:00Z"))).toBe(false);
  });
});
