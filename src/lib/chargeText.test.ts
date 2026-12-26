import { describe, expect, it } from "vitest";
import { chargeText, whatsappUrl } from "./chargeText";
import { sampleBusiness } from "./businessSample";

const e = sampleBusiness().entries[0];
describe("mensagem de cobrança", () => {
  it("de atrasado e de quem ainda vai vencer", () => {
    expect(chargeText({ ...e, title: "Escola Girassol", detail: "Festa junina", amount: 480, due_on: "2027-06-11" }, "Pix: chave de exemplo", "2027-06-18").replace(/\u00a0/g, " "))
      .toBe("Oi! O pagamento de Festa junina (R$ 480,00) venceu em 11/06. Pix: chave de exemplo. Me avisa quando fizer?");
    expect(chargeText({ ...e, detail: null, title: "Buffet Jardim", amount: 1900, due_on: "2027-07-09" }, null, "2027-06-18").replace(/\u00a0/g, " "))
      .toBe("Oi! Passando para lembrar do pagamento de Buffet Jardim (R$ 1.900,00), que vence em 09/07.");
  });
  it("no dia do vencimento diz que é hoje, e não repete o ponto da chave", () => {
    expect(chargeText({ ...e, detail: "Bolo", amount: 50, due_on: "2027-06-18" }, "Pix no e-mail.", "2027-06-18").replace(/\u00a0/g, " "))
      .toBe("Oi! Passando para lembrar do pagamento de Bolo (R$ 50,00), que vence hoje. Pix no e-mail.");
  });
  it("link do WhatsApp com e sem telefone", () => {
    expect(whatsappUrl("11987654321", "a b")).toBe("https://wa.me/5511987654321?text=a%20b");
    expect(whatsappUrl("5511987654321", "a")).toBe("https://wa.me/5511987654321?text=a");
    expect(whatsappUrl(null, "a&b")).toBe("https://wa.me/?text=a%26b");
  });
});
