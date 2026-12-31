import { describe, expect, it } from "vitest";
import { lateDays, shareCycle, shareReceived, shareState } from "./shareCycle";

const old = "2026-01-01";
describe("vencimento da vez no +Share", () => {
  it("é o mais perto de hoje", () => {
    expect(shareCycle("2026-05-15", "monthly", "2027-01-10", old)).toBe("2027-01-15");
    expect(shareCycle("2026-05-15", "monthly", "2027-01-20", old)).toBe("2027-01-15");
    expect(shareCycle("2026-05-28", "monthly", "2027-01-03", old)).toBe("2026-12-28");
    expect(shareCycle("2027-03-02", "monthly", "2027-01-30", old)).toBe("2027-02-02");
  });
  it("dia 31 cai no último dia do mês curto", () => {
    expect(shareCycle("2026-01-31", "monthly", "2027-02-20", old)).toBe("2027-02-28");
    expect(shareCycle("2026-01-31", "monthly", "2027-03-05", old)).toBe("2027-02-28");
  });
  it("por ano, só no mês dela", () => {
    expect(shareCycle("2025-11-10", "yearly", "2027-01-10", old)).toBe("2026-11-10");
    expect(shareCycle("2025-11-10", "annual", "2026-08-10", old)).toBe("2026-11-10");
  });
  it("não cobra o que venceu antes de a pessoa entrar", () => {
    expect(shareCycle("2027-01-05", "monthly", "2026-12-12", "2026-12-10T12:00:00Z")).toBe("2027-01-05");
  });
  it("atrasa a partir do dia seguinte", () => {
    expect(lateDays("2027-01-15", "2027-01-15")).toBe(0);
    expect(lateDays("2027-01-15", "2027-01-10")).toBe(0);
    expect(lateDays("2026-12-28", "2027-01-03")).toBe(6);
  });
});

describe("situação de cada parte", () => {
  const due = "2027-01-05";
  it("vai de aberta a atrasada, esperando e paga", () => {
    expect(shareState(null, due, "2027-01-05")).toBe("open");
    expect(shareState(null, due, "2027-01-06")).toBe("late");
    expect(shareState({ confirmed_at: null }, due, "2027-01-09")).toBe("waiting");
    expect(shareState({ confirmed_at: "2027-01-04T10:00:00Z" }, due, "2027-01-09")).toBe("paid");
  });
  it("marca antiga, de antes da confirmação existir, vale como paga", () => expect(shareState({}, due, "2027-01-09")).toBe("paid"));
  it("só o confirmado desconta do que falta receber", () => {
    expect(shareReceived([{ value: 11.9, state: "paid" }, { value: 11.9, state: "waiting" }, { value: 0.1, state: "late" }])).toEqual({ total: 23.9, got: 11.9, left: 12 });
  });
});
