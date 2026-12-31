import { describe, expect, it } from "vitest";
import { trialDaysOf } from "./checkoutPlans.ts";

describe("trialDaysOf", () => {
  it("só o +Premium anual tem dias grátis", () => {
    expect(trialDaysOf("price_1UpD4HRx6z0kwL9SeqXFYPeK")).toBe(14);
    expect(trialDaysOf("price_1SEa8gRx6z0kwL9Sc54pVBXG")).toBe(0);
    expect(trialDaysOf("price_1UnyyQRx6z0kwL9SZJnC7Y6p")).toBe(0);
    expect(trialDaysOf("price_1UnyyRRx6z0kwL9SH1kmueK5")).toBe(0);
  });
  it("preço que não é dos nossos planos não vale", () => {
    for (const id of ["price_outro", "", null, undefined, 14, "toString"]) expect(trialDaysOf(id)).toBeNull();
  });
});
