import { describe, expect, it } from "vitest";
import { askAI, badImages, parseReading, toNumber } from "./earnings";

const PNG = "data:image/png;base64,iVBORw0KGgo=";
const reply = (o: unknown) => JSON.stringify(o);

describe("toNumber", () => {
  it("lê número, dinheiro em português e em inglês", () => {
    expect([toNumber(182), toNumber("R$ 1.234,56"), toNumber("1,234.56"), toNumber("148,9"), toNumber("148.90"), toNumber("1.234")]).toEqual([182, 1234.56, 1234.56, 148.9, 148.9, 1234]);
  });
  it("não inventa quando não é número", () => {
    expect([toNumber(null), toNumber(""), toNumber("n/d"), toNumber(NaN), toNumber({})]).toEqual([null, null, null, null, null]);
  });
});

describe("parseReading", () => {
  it("aceita a resposta certa", () => {
    expect(parseReading(reply({ period: "day", date: "2026-12-23", earnings: [{ source: "uber", amount: 182, units: 12 }], km: 142, minutes: 490 }), "2026-12-26"))
      .toEqual({ state: "ok", date: "2026-12-23", earnings: [{ source: "uber", amount: 182, units: 12 }], km: 142, minutes: 490 });
  });
  it("acha o JSON no meio de texto e de cercas", () => {
    const r = parseReading('Claro:\n```json\n{"period":"day","earnings":[{"source":"99","amount":"R$ 64,00"}]}\n```', "2026-12-26");
    expect(r).toEqual({ state: "ok", date: null, earnings: [{ source: "99", amount: 64, units: null }], km: null, minutes: null });
  });
  it("total da semana não vira ganho do dia", () => {
    expect(parseReading(reply({ period: "week", earnings: [{ source: "uber", amount: 900 }] }), "2026-12-26").state).toBe("period");
  });
  it("sem dizer o período, não preenche", () => {
    expect(parseReading(reply({ earnings: [{ source: "uber", amount: 900 }] }), "2026-12-26").state).toBe("period");
  });
  it("sem ganho legível, diz que não leu", () => {
    for (const t of ["não consegui", "", "{quebrado", "[]", reply({ period: "none", earnings: [] }), reply({ period: "day", earnings: [{ source: "uber", amount: 0 }] }), reply({ period: "day", earnings: [null, 3] })]) {
      expect(parseReading(t, "2026-12-26").state).toBe("unread");
    }
  });
  it("app desconhecido vira 'outro' e o mesmo app não repete", () => {
    const r = parseReading(reply({ period: "day", earnings: [{ source: "<b>x", amount: 10 }, { source: "Uber", amount: 50 }, { source: "uber", amount: 50 }] }), "2026-12-26");
    expect(r.state === "ok" && r.earnings.map((e) => [e.source, e.amount])).toEqual([["outro", 10], ["uber", 50]]);
  });
  it("descarta data no futuro, antiga ou impossível e valores fora do limite", () => {
    const at = (p: object) => parseReading(reply({ period: "day", earnings: [{ source: "uber", amount: 50, units: 99999 }], ...p }), "2026-12-26");
    for (const date of ["2026-12-27", "2024-01-01", "2026-02-31", "ontem", 5]) expect(at({ date })).toMatchObject({ date: null });
    expect(at({ km: 9000, minutes: 5000 })).toMatchObject({ km: null, minutes: null, earnings: [{ units: null }] });
    expect(parseReading(reply({ period: "day", earnings: [{ source: "uber", amount: 90000 }] }), "2026-12-26").state).toBe("unread");
  });
});

describe("badImages", () => {
  it("só passa de 1 a 4 imagens pequenas", () => {
    expect(badImages([PNG])).toBeNull();
    for (const v of [null, [], [PNG, PNG, PNG, PNG, PNG], ["https://site.com/a.png"], ["data:image/svg+xml;base64,AAAA"], [PNG + "!"], [`data:image/jpeg;base64,${"A".repeat(2_100_000)}`]]) expect(badImages(v)).toBeTruthy();
  });
});

describe("askAI", () => {
  const env = { url: "https://ia.exemplo/v1", key: "k", model: "m" };
  it("manda as imagens e devolve o texto", async () => {
    let sent: { model: string; messages: { content: unknown }[] } | null = null;
    const text = await askAI([PNG, PNG], "2026-12-26", env, async (_u, init) => { sent = JSON.parse(String(init!.body)); return new Response(JSON.stringify({ choices: [{ message: { content: "{}" } }] })); });
    expect(text).toBe("{}");
    expect(sent!.model).toBe("m");
    expect((sent!.messages[1].content as { type: string }[]).filter((c) => c.type === "image_url")).toHaveLength(2);
  });
  it("erro do provedor vira erro sem o corpo da resposta", async () => {
    await expect(askAI([PNG], "2026-12-26", env, async () => new Response("segredo", { status: 429 }))).rejects.toThrow("ia 429");
  });
});
