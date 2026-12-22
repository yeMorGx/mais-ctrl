import { describe, expect, it } from "vitest";
import { holeClip, holeScale, PIECES, piecePath } from "./spaceMorph";

describe("logo e coração", () => {
  it("as duas formas têm a mesma sequência de curvas", () => {
    const shape = (p: number) => PIECES.map((k) => piecePath(k, p).replace(/[^MCZ]/g, ""));
    expect(shape(0)).toEqual(shape(1));
    expect(shape(0)[0]).toBe("MCCCCCCCZ");
  });
  it("p = 0 é a pétala da logo", () => expect(piecePath([1, -1], 0)).toMatch(/^M26\.5[56] -9\.9[78]C/));
  it("o buraco fica no meio da tela, sem número quebrado", () => {
    expect(holeClip("heart", 0, 400, 800)).toContain("200.0 400.0");
    for (const s of ["heart", "star"] as const) expect(holeClip(s, holeScale(s, 1440, 900), 1440, 900)).not.toMatch(/NaN|undefined/);
  });
});
