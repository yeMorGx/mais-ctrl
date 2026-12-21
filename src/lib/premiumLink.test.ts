import { beforeEach, describe, expect, it } from "vitest";
import { cleanCode, clearPendingCode, daysLabel, readPendingCode, savePendingCode, saveGranted, takeGranted } from "./premiumLink";

describe("cleanCode", () => {
  it("aceita o formato gerado e recusa o resto", () => {
    expect(cleanCode("aB3_-xYz9QwErT12")).toBe("aB3_-xYz9QwErT12");
    expect(cleanCode(" aB3_-xYz9QwErT12 ")).toBe("aB3_-xYz9QwErT12");
    expect(cleanCode("curto")).toBeNull();
    expect(cleanCode("com espaço no meio ok")).toBeNull();
    expect(cleanCode("../etc/passwd../etc")).toBeNull();
    expect(cleanCode("<script>alert(1)</script>")).toBeNull();
    expect(cleanCode(null)).toBeNull();
  });
});

describe("código pendente", () => {
  beforeEach(() => { localStorage.clear(); sessionStorage.clear(); });
  it("guarda, lê e limpa", () => {
    expect(readPendingCode()).toBeNull();
    savePendingCode("aB3_-xYz9QwErT12");
    expect(readPendingCode()).toBe("aB3_-xYz9QwErT12");
    clearPendingCode();
    expect(readPendingCode()).toBeNull();
  });
  it("ignora lixo gravado no storage", () => {
    localStorage.setItem("mc:premium-link", "<b>x</b>");
    expect(readPendingCode()).toBeNull();
  });
  it("o aviso de resgate aparece uma vez só", () => {
    saveGranted({ days: 30, endsAt: "2027-01-20T00:00:00Z" });
    expect(takeGranted()).toEqual({ days: 30, endsAt: "2027-01-20T00:00:00Z" });
    expect(takeGranted()).toBeNull();
  });
});

describe("daysLabel", () => {
  it("escreve o prazo do jeito que se fala", () => {
    expect(daysLabel(1, false)).toBe("1 dia");
    expect(daysLabel(7, false)).toBe("7 dias");
    expect(daysLabel(30, false)).toBe("1 mês");
    expect(daysLabel(90, false)).toBe("3 meses");
    expect(daysLabel(365, false)).toBe("1 ano");
    expect(daysLabel(45, false)).toBe("45 dias");
  });
  it("e em inglês", () => {
    expect(daysLabel(1, true)).toBe("1 day");
    expect(daysLabel(90, true)).toBe("3 months");
    expect(daysLabel(730, true)).toBe("2 years");
  });
});
