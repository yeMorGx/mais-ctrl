import { describe, expect, it } from "vitest";
import { arrange, dockOf, orderOf, parseMenu, putInDock } from "./menuPref";

const k = (...keys: string[]) => keys.map((key) => ({ key }));
const groups = [{ id: "a", title: "A", items: k("home", "x", "y") }, { id: "b", title: "B", items: k("z", "w") }];
const shape = (g: ReturnType<typeof arrange>) => g.map((x) => [x.title ?? "", ...x.items.map((i) => i.key)].join(" "));

describe("menuPref", () => {
  it("sem escolha, segue o padrão", () => expect(shape(arrange(groups, undefined, "home"))).toEqual(["A home x y", "B z w"]));
  it("muda ordem, troca de grupo e esconde", () =>
    expect(shape(arrange(groups, { order: ["z", "#a", "y", "home", "x", "#b", "w"], hidden: ["x"] }, "home"))).toEqual([" z", "A y home", "B w"]));
  it("a tela inicial nunca some e grupo vazio não aparece", () =>
    expect(shape(arrange(groups, { hidden: ["home", "z", "w"] }, "home"))).toEqual(["A home x y"]));
  it("tela nova entra perto da vizinha; tela que saiu do ar é ignorada", () =>
    expect(orderOf(groups, { order: ["#a", "x", "home", "sumiu", "#b", "w"] })).toEqual(["#a", "x", "y", "home", "#b", "z", "w"]));
  it("barra completa com o padrão e troca de lugar", () => {
    expect(dockOf(["home", "x", "y", "z", "w"], { dock: ["w", "sumiu", "home"] }, ["home", "x", "y", "z"])).toEqual(["w", "home", "x", "y"]);
    expect(putInDock(["a", "b", "c", "d"], 0, "c")).toEqual(["c", "b", "a", "d"]);
    expect(putInDock(["a", "b", "c", "d"], 1, "z")).toEqual(["a", "z", "c", "d"]);
  });
  it("guarda o menu do Negócio", () =>
    expect(parseMenu({ business: { dock: ["home"] } })).toEqual({ business: { order: undefined, hidden: undefined, dock: ["home"] } }));
  it("ignora valor estranho vindo da conta", () => {
    expect(parseMenu("oi")).toEqual({}); expect(parseMenu(null)).toEqual({});
    expect(parseMenu({ solo: { order: ["x", 3, "x"], hidden: "y" } })).toEqual({ solo: { order: ["x"], hidden: undefined, dock: undefined } });
  });
});
