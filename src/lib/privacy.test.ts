import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { privacy, watchMoney } from "./privacy";

const tick = () => new Promise((r) => setTimeout(r));
const marked = () => [...document.querySelectorAll("[data-money]")].map((e) => e.id);
let stop: () => void = () => {};
beforeEach(() => { document.body.innerHTML = ""; });
afterEach(() => stop());

describe("valores borrados", () => {
  it("marca só quem mostra dinheiro, nos dois idiomas", () => {
    document.body.innerHTML = `<div id="pai"><p id="pt">R$\u00a01.768,22</p><p id="en">R$5,613.47</p><p id="neg">R$ -10,00</p><p id="rotulo">Valor (R$)</p><p id="parcela">3/12</p></div>`;
    stop = watchMoney();
    expect(marked()).toEqual(["pt", "en", "neg"]);
  });
  it("acompanha o que muda na tela", async () => {
    document.body.innerHTML = `<p id="a">Somando...</p>`;
    stop = watchMoney();
    document.getElementById("a")!.firstChild!.nodeValue = "R$ 10,00";
    document.body.insertAdjacentHTML("beforeend", `<section><b id="b">R$ 5,00</b></section>`);
    await tick();
    expect(marked()).toEqual(["a", "b"]);
    document.getElementById("a")!.textContent = "Nada";
    await tick();
    expect(marked()).toEqual(["b"]);
  });
  it("deixa cotação e preço de plano visíveis e limpa ao desligar", () => {
    document.body.innerHTML = `<div role="marquee"><i id="c">R$ 254.000,00</i></div><div data-public><i id="d">R$ 29,90</i></div><i id="e">R$ 1,00</i>`;
    stop = watchMoney();
    expect(marked()).toEqual(["e"]);
    stop();
    expect(marked()).toEqual([]);
  });
});

it("salário começa escondido, e esconder tudo volta a escondê-lo", () => {
  expect(privacy.get()).toEqual({ hidden: false, salaryHidden: true });
  privacy.setSalaryHidden(false);
  expect(privacy.get().salaryHidden).toBe(false);
  privacy.setHidden(true);
  expect(privacy.get()).toEqual({ hidden: true, salaryHidden: true });
  privacy.setHidden(false);
  expect(privacy.get()).toEqual({ hidden: false, salaryHidden: true });
});
