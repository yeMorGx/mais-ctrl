import { describe, expect, it, vi } from "vitest";
vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));
import { pathIn } from "./deviceApp";
import { dragTo, fixRows, settle } from "./fixedPoint";
import { fuelPerKm, gpsDay } from "./runs";

describe("celular", () => {
  it("o aviso só abre telas do próprio app", () => {
    expect(pathIn("com.maisctrl.app://abrir/corridas?encerrar=1")).toBe("/corridas?encerrar=1");
    expect(pathIn("com.maisctrl.app://abrir//site.com")).toBeNull();
    expect(pathIn("com.maisctrl.app://compartilhar?text=a")).toBeNull();
    expect(pathIn("https://site.com/abrir/corridas")).toBeNull();
  });
  it("manda ao app o ponto arrastado na ordem combinada", () => {
    settle({ lat: -23.5, lng: -46.6, accuracy: 400 }); dragTo({ lat: -23.51, lng: -46.61 });
    expect(fixRows()).toEqual([[-23.51, -46.61, -23.5, -46.6, 400]]);
  });
});

describe("km pelo GPS", () => {
  it("custo por km", () => {
    expect(fuelPerKm(6, 12)).toBe(0.5);
    expect(fuelPerKm(null, 12)).toBe(0);
    expect(fuelPerKm(6, 0)).toBe(0);
  });
  it("soma com o que o dia já tinha e usa o dia em que começou", () => {
    const now = new Date(2026, 11, 29, 2, 0);
    expect(gpsDay({ km: 42.3, ms: 3.2 * 3_600_000 }, now)).toEqual({ date: "2026-12-28", km: 42.3, minutes: 192 });
    // Virou a noite: terminou às 7h, mas começou às 23h.
    expect(gpsDay({ km: 80, ms: 8 * 3_600_000 }, new Date(2026, 11, 29, 7, 0)).date).toBe("2026-12-28");
  });
});
