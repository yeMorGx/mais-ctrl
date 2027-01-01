import { expect, it } from "vitest";
import { newYearSeason } from "./newYear";

it("Ano Novo vale de 1º a 31 de janeiro de 2027", () => {
  expect([new Date(2026, 11, 31, 23, 59), new Date(2027, 0, 1), new Date(2027, 0, 31, 23, 59), new Date(2027, 1, 1), new Date(2028, 0, 1)].map(newYearSeason)).toEqual([false, true, true, false, false]);
});
