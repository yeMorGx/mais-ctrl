import { zodResolver } from "@hookform/resolvers/zod";
import { describe, expect, it } from "vitest";
import * as z from "zod";

const schema = z.object({ email: z.string().email("Email inválido") });
const check = (email: string) =>
  zodResolver(schema)({ email }, undefined, { fields: {}, shouldUseNativeValidation: false });

describe("validação dos formulários", () => {
  it("devolve a mensagem do campo errado e aceita o certo", async () => {
    expect((await check("errado")).errors).toMatchObject({ email: { message: "Email inválido" } });
    expect((await check("a@b.com")).errors).toEqual({});
  });
});
