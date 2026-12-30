import { describe, expect, it } from "vitest";
import { canEmail, supportInput } from "./emailGuard.ts";

describe("canEmail", () => {
  it("cada pessoa só manda para o próprio e-mail", () => {
    expect(canEmail({ caller: "a@x.com", to: "A@x.com " })).toBe(true);
    expect(canEmail({ caller: "a@x.com", to: "b@x.com" })).toBe(false);
    expect(canEmail({ caller: undefined, to: "" })).toBe(false);
  });
  it("servidor e administração mandam para qualquer um", () => {
    expect(canEmail({ trusted: true, caller: undefined, to: "b@x.com" })).toBe(true);
  });
});

describe("supportInput", () => {
  const ok = { name: " Ana ", email: "ANA@x.com", subject: "Oi", message: "Tudo bem?" };
  it("limpa e aceita a mensagem comum", () => {
    expect(supportInput(ok)).toEqual({ name: "Ana", email: "ana@x.com", subject: "Oi", message: "Tudo bem?" });
  });
  it("recusa e-mail inválido, campo vazio e texto grande demais", () => {
    for (const bad of [null, {}, { ...ok, email: "ana" }, { ...ok, email: "a@x.com,b@x.com" }, { ...ok, message: " " }, { ...ok, message: "a".repeat(5001) }, { ...ok, name: "a".repeat(121) }, { ...ok, subject: 3 }]) expect(supportInput(bad)).toBeNull();
  });
});
