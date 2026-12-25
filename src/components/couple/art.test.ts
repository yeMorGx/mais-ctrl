import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { IDEAS } from "@/lib/coupleLife";
import { ART_KEYS, artOf, drawArt } from "./art";
import { dateArt } from "./DatesTab";

describe("ilustrações do Couple", () => {
  it("dá a cada ideia a sua cena, também quando só sobra o título", () => {
    expect(new Set(IDEAS.map((i) => artOf(i.kind, i.key))).size).toBe(IDEAS.length);
    for (const i of IDEAS) expect(artOf("visit", "um-id-qualquer", i.title)).toBe(artOf(i.kind, i.key));
  });
  it("combina o lugar sem foto com o nome e o tipo dele", () => {
    expect(artOf("eat", "x", "Pizzaria da esquina")).toBe("pizza");
    expect(artOf("eat", "x", "Rodízio japonês do bairro")).toBe("noodles");
    expect(artOf("eat", "x", "Café Jardim")).toBe("breakfast");
    expect(artOf("eat", "x", "Bistrô da Praça")).toBe("dinner");
    expect(artOf("visit", "x", "Jardim Botânico")).toBe("park");
    expect(artOf("visit", "x", "Museu do bairro")).toBe("museum");
    expect(artOf("trip", "x", "Praia do Rosa")).toBe("beach");
    expect(artOf("trip", "x", "Paraty")).toBe("mountain");
  });
  it("desenha todas sem número quebrado", () => {
    for (const k of ART_KEYS) expect(renderToStaticMarkup(createElement("svg", null, drawArt(k, "a").art))).not.toMatch(/NaN|undefined/);
  });
  it("põe a árvore no Natal", () => {
    expect(dateArt({ id: "xmas", kind: "holiday" })).toBe("xmas");
    expect(dateArt({ id: "abc", kind: "birthday" })).toBe("birthday");
  });
});
