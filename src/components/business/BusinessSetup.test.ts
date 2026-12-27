import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter, useLocation } from "react-router-dom";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import type { Business } from "@/hooks/useBusiness";
import type { BizData } from "@/lib/business";
import { sampleBusiness } from "@/lib/businessSample";
import { BusinessSetup } from "./BusinessSetup";

const today = "2026-12-26";
const das = { id: "das", name: "DAS do MEI", category: "Impostos", amount: 86, due_day: 20, business_day: true, subscription: false, start_month: "2027-01", end_month: null };
const mei = (fixed: BizData["fixed"] = [das]): BizData => ({
  ...sampleBusiness(today), entries: [], draws: [], swaps: [], sent: [], contracts: [], saves: [], fixed,
  profile: { ...sampleBusiness(today).profile, name: "Oficina Teste", kind: "mei", start_on: today, opened_on: "2026-03-23", start_balance: 500, reserve: 0, billed_months: {}, same_income: true },
});
let root: Root, box: HTMLElement, saveProfile: ReturnType<typeof vi.fn>, endFixed: ReturnType<typeof vi.fn>;
const Where = () => createElement("output", null, useLocation().pathname);
const show = (d: BizData) => act(async () => {
  root.render(createElement(MemoryRouter, { initialEntries: ["/negocio/cadastro"] }, createElement(BusinessSetup, { biz: { saveProfile, endFixed } as unknown as Business, d, today }), createElement(Where)));
});
const button = (t: string) => [...box.querySelectorAll("button")].find((b) => b.textContent!.trim().startsWith(t));
const click = (t: string) => act(async () => { const b = button(t); if (!b) throw new Error(`sem botão ${t}`); b.click(); });
const question = () => box.querySelector("h2")?.textContent;

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("matchMedia", () => ({ matches: true, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }));
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  box = document.body.appendChild(document.createElement("div")); root = createRoot(box);
  saveProfile = vi.fn(async () => {}); endFixed = vi.fn(async () => {});
});
afterEach(async () => { await act(async () => root.unmount()); box.remove(); vi.unstubAllGlobals(); });

const toPj = async () => {
  await click("Refazer cadastro");
  expect(question()).toBe("Como se chama o seu negócio?");
  expect(box.querySelector<HTMLInputElement>("#biz-name")!.value).toBe("Oficina Teste");
  await click("Continuar"); await click("Trabalho PJ");
};
const finish = async () => { for (let i = 0; i < 5; i++) await click("Continuar"); await click("Concluir"); };

test("refaz o cadastro de MEI para PJ, uma pergunta por vez, e abre a visão geral", async () => {
  await show(mei()); await toPj(); await finish();
  expect(saveProfile).toHaveBeenCalledTimes(1);
  expect(saveProfile.mock.calls[0][0]).toMatchObject({ name: "Oficina Teste", kind: "pj", start_on: today, start_balance: 500, tax_mode: "fator_r", same_income: true });
  expect(endFixed).toHaveBeenCalledWith("das", "2026-11");
  expect(box.querySelector("output")!.textContent).toBe("/negocio");
});

test("o DAS continua em A pagar se a pessoa quiser", async () => {
  await show(mei()); await toPj();
  await act(async () => box.querySelector<HTMLButtonElement>('[role="switch"]')!.click());
  await finish();
  expect(saveProfile).toHaveBeenCalledTimes(1); expect(endFixed).not.toHaveBeenCalled();
});

test("sem trocar o tipo, o DAS não muda", async () => {
  await show(mei()); await click("Refazer cadastro");
  for (let i = 0; i < 4; i++) await click("Continuar");
  await click("Concluir");
  expect(saveProfile.mock.calls[0][0]).toMatchObject({ kind: "mei" }); expect(endFixed).not.toHaveBeenCalled();
});

test("acha o DAS cadastrado com o site em inglês", async () => {
  await show(mei([{ ...das, name: "MEI tax (DAS)" }])); await toPj(); await finish();
  expect(endFixed).toHaveBeenCalledWith("das", "2026-11");
});

test("cancelar volta ao cadastro sem salvar e sem guardar o que foi mudado", async () => {
  await show(mei()); await toPj(); await click("Voltar"); await click("Cancelar");
  expect(saveProfile).not.toHaveBeenCalled();
  expect(button("Salvar cadastro")).toBeTruthy(); expect(button("Sou MEI")!.getAttribute("aria-pressed")).toBe("true");
});

test("se não salvar, continua na última pergunta", async () => {
  saveProfile.mockRejectedValueOnce(new Error("sem internet"));
  await show(mei()); await toPj(); await finish();
  expect(endFixed).not.toHaveBeenCalled(); expect(button("Concluir")).toBeTruthy();
  expect(box.querySelector("output")!.textContent).toBe("/negocio/cadastro");
});
