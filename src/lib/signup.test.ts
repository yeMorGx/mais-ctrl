import { beforeEach, describe, expect, it } from "vitest";
import { clearPasswordStep, firstName, markSignupDone, needsSignup, passwordStep, signupPath, startPasswordStep } from "./signup";

const user = (o: { created?: string; providers?: string[]; meta?: Record<string, unknown> } = {}) => ({
  id: "u1", created_at: o.created ?? "2026-12-30T12:00:00Z", app_metadata: { providers: o.providers ?? ["google"] }, user_metadata: o.meta ?? {},
});

describe("cadastro", () => {
  beforeEach(() => localStorage.clear());

  it("chama a pessoa pelo primeiro nome, sem gritar", () => {
    expect(firstName("  marina souza ")).toBe("Marina");
    expect(firstName("MARINA SOUZA")).toBe("Marina");
    expect(firstName("Ana")).toBe("Ana");
    expect(firstName("")).toBe("");
  });

  it("conta que nasceu pelo Google ou pela Apple passa pelo cadastro, em qualquer dia", () => {
    expect(needsSignup(user())).toBe(true);
    expect(needsSignup(user({ providers: ["apple"] }))).toBe(true);
    expect(needsSignup(user({ created: "2026-01-01T12:00:00Z" }))).toBe(true);
  });
  it("quem tem e-mail e senha, ou já concluiu, entra direto", () => {
    expect(needsSignup(user({ providers: ["email", "google"] }))).toBe(false);
    expect(needsSignup(user({ providers: ["email"] }))).toBe(false);
    expect(needsSignup(user({ meta: { signup_done: true } }))).toBe(false);
    expect(needsSignup(user({ meta: { onboarding: { at: "x" } } }))).toBe(false);
    expect(needsSignup(user({ providers: [] }))).toBe(false);
  });
  it("concluir vale neste navegador mesmo que o servidor falhe, e só para aquela conta", () => {
    markSignupDone("u1");
    expect(needsSignup(user())).toBe(false);
    expect(needsSignup({ ...user(), id: "u2" })).toBe(true);
  });
  it("só o painel e os convites mandam para o cadastro; página pública não", () => {
    expect(signupPath("/dashboard", "", true)).toBe("/comecar");
    expect(signupPath("/assinaturas", "?a=1", true)).toBe("/comecar");
    expect(signupPath("/convite/abc", "?x=1", false)).toBe("/comecar?redirect=%2Fconvite%2Fabc%3Fx%3D1");
    expect(signupPath("/share/invite/9", "", false)).toBe("/comecar?redirect=%2Fshare%2Finvite%2F9");
    for (const p of ["/", "/terms", "/privacy", "/comecar", "/auth", "/pricing"]) expect(signupPath(p, "", false)).toBeNull();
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
