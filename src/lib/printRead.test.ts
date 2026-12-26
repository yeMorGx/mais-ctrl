import { describe, expect, it } from "vitest";
import { mergePrint } from "./printRead";

type L = { source: string; label: string; amount: string; units: string };
const blank = (source: string): L => ({ source, label: "", amount: "", units: "" });
const fill = (l: L, amount: string, units: string): L => ({ ...l, amount, units });
const go = (lines: L[], read: { source: string; amount: number; units: number | null }[], sources = ["uber", "99", "loja"]) => mergePrint(lines, read, sources, blank, fill).map((l) => [l.source, l.amount, l.units]);

describe("mergePrint", () => {
  it("cria o ganho que faltava e troca o valor do que já estava", () => {
    expect(go([{ ...blank("uber"), amount: "10" }, { ...blank("loja"), label: "Pizzaria", amount: "80" }], [{ source: "uber", amount: 182, units: null }, { source: "99", amount: 64.5, units: null }]))
      .toEqual([["uber", "182.00", ""], ["loja", "80", ""], ["99", "64.50", ""]]);
  });
  it("guarda a quantidade só onde a tela mostra o campo", () => {
    expect(go([], [{ source: "uber", amount: 182, units: 12 }, { source: "shopee", amount: 200, units: 50 }])).toEqual([["uber", "182.00", ""], ["shopee", "200.00", "50"]]);
  });
  it("print sem o nome do app vai para o que falta preencher", () => {
    expect(go([blank("99")], [{ source: "outro", amount: 64, units: null }])).toEqual([["99", "64.00", ""]]);
    expect(go([], [{ source: "outro", amount: 64, units: null }], ["ifood", "loja"])).toEqual([["ifood", "64.00", ""]]);
    expect(go([], [{ source: "outro", amount: 64, units: null }])).toEqual([["outro", "64.00", ""]]);
  });
});
