import { describe, expect, it, vi } from "vitest";
vi.mock("./recapPoster", () => ({ mark: () => {}, text: () => 0 }));
import { posterFacts } from "./runPoster";
import type { RunDay } from "./runs";

const day = (p: Partial<RunDay> & { amount?: number; units?: number | null } = {}): RunDay => ({
  id: "d", work_date: "2026-12-25", km: 142, minutes: 490, fuel: "gasolina", fuel_price: 6.38, fuel_typed: false, km_per_liter: 11,
  driver_earnings: [{ id: "e", source: "uber", label: null, kind: "total", amount: p.amount ?? 246, base: null, units: p.units ?? null, unit_price: null, received_on: null }], ...p,
});

describe("imagem do dia", () => {
  it("sem valores, nada em reais aparece", () => {
    const { hero, rest } = posterFacts(day({ units: 60 }), false);
    expect(hero).toEqual({ value: "142 km", label: "rodados" });
    expect(rest.map((f) => f.value)).toEqual(["60", "8h10"]);
    expect(JSON.stringify([hero, rest])).not.toContain("R$");
  });
  it("com valores, a sobra vem primeiro", () => {
    const { hero, rest } = posterFacts(day(), true);
    expect(hero?.value.replace(/\s/g, " ")).toBe("R$ 163,64");
    expect(rest).toHaveLength(3);
  });
  it("dia que não sobrou nada nunca mostra dinheiro", () => {
    expect(JSON.stringify(posterFacts(day({ amount: 20 }), true).hero)).not.toContain("R$");
  });
  it("sem km usa o que tiver", () => {
    expect(posterFacts(day({ km: null, units: 1 }), false).hero).toEqual({ value: "1", label: "entrega" });
    expect(posterFacts(day({ km: null, minutes: 45 }), false).hero?.value).toBe("45min");
  });
});
