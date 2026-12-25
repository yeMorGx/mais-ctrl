import { describe, expect, it } from "vitest";
import { amountValue, readAmount, settleAmount, showAmount, typeAmount, type AmountStyle } from "./amount";

const pt: AmountStyle = { en: false, places: 2 }, en: AmountStyle = { en: true, places: 2 }, free: AmountStyle = { en: false, places: null };
/** Digita tecla por tecla, com o cursor onde o campo deixaria. */
const type = (keys: string, style = pt, start = "") => {
  let raw = start, dotted = false, caret = showAmount(raw, style).length;
  for (const k of keys) {
    const shown = showAmount(raw, style);
    ({ raw, caret, dotted } = typeAmount(shown.slice(0, caret) + k + shown.slice(caret), caret + 1, k, dotted, style));
  }
  return { raw: amountValue(raw), shown: showAmount(raw, style), caret };
};

describe("digitar valores", () => {
  it.each([
    ["100000", "100.000", "100000"], ["1500000", "1.500.000", "1500000"], ["100000,50", "100.000,50", "100000.50"], ["29,90", "29,90", "29.90"], ["29.90", "29,90", "29.90"],
    ["100.000", "100.000", "100000"], ["1.500.000,75", "1.500.000,75", "1500000.75"], [",5", "0,5", "0.5"], ["007", "7", "7"], ["12,345", "12,34", "12.34"], ["1,2,3", "1,23", "1.23"], ["50,", "50,", "50"],
  ])("%s aparece como %s", (keys, shown, raw) => expect(type(keys)).toMatchObject({ shown, raw }));
  it("em inglês troca os sinais", () => {
    expect(type("100000.5", en)).toMatchObject({ shown: "100,000.5", raw: "100000.5" });
    expect(type("100,000", en)).toMatchObject({ shown: "100,000", raw: "100000" });
  });
  it("quantidade aceita muitas casas", () => expect(type("0,00015", free)).toMatchObject({ shown: "0,00015", raw: "0.00015" }));
  it("o cursor não pula ao mexer no meio", () => {
    // 1|.000 + "5" → 15|.000
    expect(typeAmount("15.000", 2, "5", false, pt)).toMatchObject({ raw: "15000", caret: 2 });
    // apagou o 1 de 1|00.000
    expect(typeAmount("00.000", 0, null, false, pt).caret).toBe(0);
    expect(type("100000").caret).toBe(7);
    expect(type(",5").caret).toBe(3);
  });
  it("lê o que foi colado", () => {
    for (const s of ["R$ 100.000,50", "100,000.50", "100000.5", "100000,5"]) expect(Number(readAmount(s, pt)), s).toBe(100000.5);
    expect(readAmount("100.000", pt)).toBe("100000");
    expect(readAmount("0.015", free)).toBe("0.015");
    expect(readAmount("0,015", free)).toBe("0.015");
    expect(readAmount("abc", pt)).toBe("");
  });
  it("acerta os centavos ao sair", () => {
    expect(settleAmount("219.9", 2)).toBe("219.90");
    expect(settleAmount("50.", 2)).toBe("50");
    expect(settleAmount("1800", 2)).toBe("1800");
    expect(settleAmount("-", 2)).toBe("");
    expect(settleAmount("0.015", null)).toBe("0.015");
  });
});
