import { afterEach, describe, expect, it } from "vitest";
import { showOverlay } from "./overlay";
import type { Detected } from "./types";

const d: Detected = {
  store: "Netflix", store_domain: "netflix.com", item: "Plano Padrão", amount: 44.9, purchased_on: "2026-12-21",
  kind: "subscription", billing_cycle: "monthly", order_id: null, url: "https://www.netflix.com/ok",
};
const root = () => document.getElementById("maisctrl-extension-overlay")!.shadowRoot!;
const click = (action: string) => (root().querySelector(`[data-action="${action}"]`) as HTMLButtonElement).click();

afterEach(() => document.getElementById("maisctrl-extension-overlay")?.remove());

describe("showOverlay", () => {
  it("shows store, item and amount and resolves 'register' with the edited amount and category", async () => {
    const p = showOverlay(d, true);
    expect(root().textContent).toContain("Registrar esta compra no +Ctrl?");
    expect(root().textContent).toContain("Netflix");
    const amount = root().querySelector('[data-field="amount"]') as HTMLInputElement;
    expect(amount.value).toBe("44,90");
    amount.value = "1.299,90";
    (root().querySelector('[data-field="category"]') as HTMLSelectElement).value = "Lazer";
    click("register");
    const r = await p;
    expect(r.action).toBe("register");
    expect(r.edited.amount).toBe(1299.9);
    expect(r.edited.category).toBe("Lazer");
    expect(document.getElementById("maisctrl-extension-overlay")).toBeNull();
  });

  it("resolves 'later' and 'never'", async () => {
    const x = showOverlay(d, true); click("close"); expect((await x).action).toBe("later");
    const a = showOverlay(d, true); click("later"); expect((await a).action).toBe("later");
    const b = showOverlay(d, true); click("never"); expect((await b).action).toBe("never");
  });

  it("refuses to register an invalid amount and keeps the card open", async () => {
    const p = showOverlay(d, true);
    const error = root().querySelector('[data-error="amount"]') as HTMLElement;
    expect(error.hidden).toBe(true);
    (root().querySelector('[data-field="amount"]') as HTMLInputElement).value = "abc";
    click("register");
    expect(document.getElementById("maisctrl-extension-overlay")).not.toBeNull();
    expect(error.hidden).toBe(false);
    click("later");
    expect((await p).action).toBe("later");
  });

  it("without a connection asks to connect instead of offering Register", async () => {
    const p = showOverlay(d, false);
    expect(root().querySelector('[data-action="register"]')).toBeNull();
    expect(root().textContent).toContain("Conecte");
    click("later");
    expect((await p).action).toBe("later");
  });

  it("shows the logo and the photo of each product", () => {
    showOverlay({ ...d, products: [{ name: "Fone", image: "https://a.com/f.jpg" }, { name: "Capa", image: null }] }, true);
    expect(root().querySelector(".mark svg")).not.toBeNull();
    expect([...root().querySelectorAll<HTMLImageElement>(".thumb img")].map((i) => i.src)).toEqual(["https://a.com/f.jpg"]);
    expect(root().querySelectorAll(".thumb")).toHaveLength(2);
  });

  it("lets the person correct product, date and type", async () => {
    const p = showOverlay({ ...d, kind: "purchase", billing_cycle: null }, true);
    (root().querySelector('[data-field="item"]') as HTMLTextAreaElement).value = "  Fone azul ";
    (root().querySelector('[data-field="date"]') as HTMLInputElement).value = "2026-12-20";
    (root().querySelector('[data-kind="yearly"]') as HTMLInputElement).checked = true;
    click("register");
    expect((await p).edited).toMatchObject({ item: "Fone azul", purchased_on: "2026-12-20", kind: "subscription", billing_cycle: "yearly" });
  });

  it("needs a product name", () => {
    showOverlay(d, true);
    (root().querySelector('[data-field="item"]') as HTMLTextAreaElement).value = "  ";
    click("register");
    expect((root().querySelector('[data-error="item"]') as HTMLElement).hidden).toBe(false);
  });

  it("asks to check the product only when it is a guess or was not found", () => {
    const purchase = { ...d, kind: "purchase" as const };
    showOverlay({ ...purchase, products: [{ name: "Kindle", image: null }], guessed: true }, true);
    expect(root().querySelector(".hint")).not.toBeNull();
    showOverlay({ ...purchase, products: [] }, true);
    expect(root().querySelector(".hint")).not.toBeNull();
    showOverlay({ ...purchase, products: [{ name: "Kindle", image: null }] }, true);
    expect(root().querySelector(".hint")).toBeNull();
  });

  it("never runs markup that came from the page", () => {
    showOverlay({ ...d, item: '</textarea><img src=x onerror="alert(1)">', store: "<b>x</b>" }, true);
    expect(root().querySelector("img[onerror], b")).toBeNull();
  });
});
