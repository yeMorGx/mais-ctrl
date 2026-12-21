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
    (root().querySelector('[data-field="category"]') as HTMLSelectElement).value = "Entertainment";
    click("register");
    const r = await p;
    expect(r.action).toBe("register");
    expect(r.edited.amount).toBe(1299.9);
    expect(r.edited.category).toBe("Entertainment");
    expect(document.getElementById("maisctrl-extension-overlay")).toBeNull();
  });

  it("resolves 'later' and 'never'", async () => {
    const a = showOverlay(d, true); click("later"); expect((await a).action).toBe("later");
    const b = showOverlay(d, true); click("never"); expect((await b).action).toBe("never");
  });

  it("refuses to register an invalid amount and keeps the card open", async () => {
    const p = showOverlay(d, true);
    const error = root().querySelector("[data-error]") as HTMLElement;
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
});
