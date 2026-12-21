import { describe, expect, it } from "vitest";
import { readBoughtProducts, readViewedProduct, readPlanName } from "./products";

const doc = (html: string) => new DOMParser().parseFromString(html, "text/html");

describe("readBoughtProducts", () => {
  it("reads name and photo of the products bought", () => {
    expect(readBoughtProducts(doc(`<header><img alt="Mercado Livre logotipo" src="https://a.com/l.png"></header>
      <h1>Pedido feito</h1><img alt="Fone Bluetooth JBL Tune 520BT" src="https://a.com/f.jpg"><img alt="Capa de celular azul" data-src="https://a.com/c.jpg">`)))
      .toEqual([{ name: "Fone Bluetooth JBL Tune 520BT", image: "https://a.com/f.jpg" }, { name: "Capa de celular azul", image: "https://a.com/c.jpg" }]);
  });
  it("stops at recommendations, which the person did not buy", () => {
    expect(readBoughtProducts(doc(`<img alt="Fone Bluetooth JBL" src="https://a.com/f.jpg"><h2>Quem comprou também levou</h2><img alt="Caixa de som portátil" src="https://a.com/x.jpg">`)))
      .toEqual([{ name: "Fone Bluetooth JBL", image: "https://a.com/f.jpg" }]);
  });
  it("skips card brands, banners, repeats and unsafe image addresses", () => {
    expect(readBoughtProducts(doc(`<img alt="Cartão Mastercard final 1234" src="https://a.com/m.png"><img alt="Banner de ofertas" src="https://a.com/b.png">
      <img alt="Livro de receitas" src="http://a.com/l.jpg"><img alt="Livro de receitas" src="https://a.com/l2.jpg">`)))
      .toEqual([{ name: "Livro de receitas", image: null }]);
  });
  it("gives up when there are too many images to be one order", () => {
    expect(readBoughtProducts(doc(Array.from({ length: 13 }, (_, i) => `<img alt="Produto número ${i}" src="https://a.com/${i}.jpg">`).join("")))).toEqual([]);
  });
});

describe("readViewedProduct", () => {
  it("reads schema.org/Product", () => {
    expect(readViewedProduct(doc(`<script type="application/ld+json">{"@type":"Product","name":"Tênis Corrida 42","image":["https://a.com/t.jpg"]}</script>`)))
      .toEqual({ name: "Tênis Corrida 42", image: "https://a.com/t.jpg" });
  });
  it("reads the Amazon title and photo", () => {
    expect(readViewedProduct(doc(`<span id="productTitle"> Kindle 11ª geração </span><img id="landingImage" src="https://a.com/k.jpg">`)))
      .toEqual({ name: "Kindle 11ª geração", image: "https://a.com/k.jpg" });
  });
  it("is null on a page that is not a product", () => expect(readViewedProduct(doc("<h1>Ofertas do dia</h1>"))).toBeNull());
});

describe("readPlanName", () => {
  it("finds the plan", () => {
    expect(readPlanName(doc("<h1>Bem-vindo</h1><p>Plano Padrão com anúncios</p>"))).toBe("Plano Padrão com anúncios");
    expect(readPlanName(doc("<p>Premium Família</p>"))).toBe("Premium Família");
    expect(readPlanName(doc("<p>Oi</p>"))).toBeNull();
  });
});
