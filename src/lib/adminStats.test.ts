import { describe, expect, it } from "vitest";
import { countByMonth, cumulativeByMonth, lastMonths, splitPremium } from "./adminStats";

const NOW = new Date(2026, 11, 21); // 21/12/2026

describe("splitPremium", () => {
  it("separa pago (Stripe) de liberado e ignora cancelado e free", () => {
    const r = splitPremium([
      { plan: "premium", status: "active", stripe_subscription_id: "sub_1" },
      { plan: "premium", status: "active", stripe_subscription_id: null },
      { plan: "premium", status: "cancelled", stripe_subscription_id: "sub_2" },
      { plan: "free", status: "active", stripe_subscription_id: null },
    ]);
    expect(r.paid).toHaveLength(1);
    expect(r.granted).toHaveLength(1);
  });
});

describe("meses", () => {
  it("lista os 6 últimos meses até dezembro", () => {
    expect(lastMonths(6, NOW).map((m) => m.label)).toEqual(["Jul", "Ago", "Set", "Out", "Nov", "Dez"]);
  });
  it("atravessa a virada do ano", () => {
    expect(lastMonths(3, new Date(2026, 0, 10)).map((m) => m.key)).toEqual(["2025-11", "2025-12", "2026-01"]);
  });
  it("conta datas por mês e ignora as de fora ou vazias", () => {
    const m = lastMonths(3, NOW); // out, nov, dez
    const dates = ["2026-10-05T10:00:00", "2026-12-01T00:00:00", "2026-12-20T10:00:00", "2025-01-01T00:00:00", null];
    expect(countByMonth(dates, m)).toEqual([1, 0, 2]);
  });
  it("acumula usuários, incluindo quem entrou antes da janela", () => {
    const m = lastMonths(3, NOW);
    const dates = ["2025-01-01T00:00:00", "2026-11-10T00:00:00", "2026-12-20T10:00:00"];
    expect(cumulativeByMonth(dates, m)).toEqual([1, 2, 3]);
  });
});
