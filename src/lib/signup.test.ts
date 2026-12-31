import { beforeEach, describe, expect, it } from "vitest";
import { clearPasswordStep, firstName, missingPassword, passwordStep, startPasswordStep } from "./signup";

const user = (o: { created?: string; seen?: string; providers?: string[] } = {}) => ({
  created_at: o.created ?? "2026-12-30T12:00:00Z", last_sign_in_at: o.seen ?? "2026-12-30T12:00:02Z", app_metadata: { providers: o.providers ?? ["google"] },
});

describe("cadastro", () => {
  beforeEach(() => localStorage.clear());

  it("chama a pessoa pelo primeiro nome, sem gritar", () => {
    expect(firstName("  marina souza ")).toBe("Marina");
    expect(firstName("MARINA SOUZA")).toBe("Marina");
    expect(firstName("Ana")).toBe("Ana");
    expect(firstName("")).toBe("");
  });

  it("pede a senha de quem acabou de criar a conta pelo Google", () => {
    expect(missingPassword(user())).toBe(true);
  });
  it("não pede de quem já tinha conta", () => {
    expect(missingPassword(user({ created: "2026-01-01T12:00:00Z" }))).toBe(false);
  });
  it("não pede de quem tem e-mail e senha", () => {
    expect(missingPassword(user({ providers: ["email", "google"] }))).toBe(false);
    expect(missingPassword(user({ providers: ["email"] }))).toBe(false);
  });

  it("lembra do passo da senha durante a ida ao Google, com o destino e o nome", () => {
    expect(passwordStep()).toBeNull();
    startPasswordStep({ redirect: "/convite/abc", name: "Marina" });
    expect(passwordStep()).toEqual({ redirect: "/convite/abc", name: "Marina" });
    clearPasswordStep();
    expect(passwordStep()).toBeNull();
  });
  it("dado estragado não trava a entrada", () => {
    localStorage.setItem("maisctrl_signup_password", "{oi");
    expect(passwordStep()).toBeNull();
  });
});
