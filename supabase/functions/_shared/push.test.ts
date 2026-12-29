import { describe, expect, it } from "vitest";
import { duePush, owedPush, partnerPush, sendPush, toFcm } from "./push";

const due = { label: "Fatura do Nubank", days: 1, dateIso: "2026-12-30", value: 1284.37, group: "bills" as const, path: "/cartoes", id: "b1" };

describe("texto dos avisos", () => {
  it("fatura de cartão tem Já paguei", () => {
    const n = duePush({ ...due, paidPath: "/cartoes?pagar=b1" })!;
    expect(n.pt).toEqual({ title: "Fatura do Nubank vence amanhã", body: "R$ 1.284,37, dia 30 de dezembro.", action: "Já paguei" });
    expect(n.en.title).toBe("Fatura do Nubank is due tomorrow");
    expect(n.en.body).toBe("R$ 1,284.37, on December 30.");
    expect(n.actionPath).toBe("/cartoes?pagar=b1");
  });
  it("assinatura renova, e a que é só teste pede para cancelar", () => {
    const s = { ...due, label: "Netflix", days: 3, group: "subscriptions" as const };
    expect(duePush(s)!.pt.title).toBe("Netflix renova em 3 dias");
    expect(duePush({ ...s, cancel: true })!.pt.title).toBe("Cancele Netflix: cobra em 3 dias");
  });
  it("atraso e sem valor", () => {
    const n = duePush({ ...due, days: -1, value: null })!;
    expect(n.pt.title).toBe("Fatura do Nubank venceu ontem");
    expect(n.pt.body).toBe("Dia 30 de dezembro.");
  });
  it("+Driver e par", () => {
    expect(owedPush("iFood", 320, 7).pt).toEqual({ title: "O iFood já pagou?", body: "R$ 320,00 ainda a receber, há 7 dias." });
    expect(partnerPush("where", "Marina").pt.title).toBe("Marina quer aparecer no mapa com você");
    expect(partnerPush("bill", "Marina", "Aluguel", 1500).pt.body).toBe("Aluguel, R$ 1.500,00.");
  });
});

describe("envio", () => {
  const note = partnerPush("where", "Marina");
  it("vai só como dados, para o app montar o aviso mesmo fechado", () => {
    const m = toFcm("t1", "en", note).message;
    expect(m).not.toHaveProperty("notification");
    expect(m.android.priority).toBe("HIGH");
    expect(m.data.title).toBe("Marina wants to be on the map with you");
    expect(Object.values(m.data).every((v) => typeof v === "string")).toBe(true);
  });
  it("esquece o celular que desinstalou e segue com os outros", async () => {
    const post = async (_u: string, i: RequestInit) => {
      const t = JSON.parse(String(i.body)).message.token;
      return new Response(t === "velho" ? JSON.stringify({ error: { details: [{ errorCode: "UNREGISTERED" }] } }) : t === "falha" ? "{}" : "{}", { status: t === "velho" ? 404 : t === "falha" ? 503 : 200 });
    };
    const r = await sendPush({ project: "p", token: "x", post }, [{ token: "velho", lang: "pt" }, { token: "falha", lang: "pt" }, { token: "bom", lang: "en" }], note);
    expect(r).toEqual({ sent: 1, gone: ["velho"] });
  });
});
