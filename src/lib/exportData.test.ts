import { describe, expect, it, vi } from "vitest";
const reply = vi.hoisted(() => ({ error: {} as Record<string, unknown> }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { from: (table: string) => {
  const result = { data: reply.error[table] ? null : [], error: reply.error[table] ?? null };
  const q = { select: () => q, range: () => q, eq: () => q, order: () => q, maybeSingle: async () => ({ data: null, error: null }), then: (done: (x: unknown) => unknown) => Promise.resolve(result).then(done) };
  return q;
} } }));
vi.mock("@/i18n/lang", () => ({ isEn: false, lang: "pt-BR" }));
import { BLOCKS, cell, exportCsv, toCsv, withNames } from "./exportData";

describe("exportar dados", () => {
  it("escreve número, data e sim/não como no Brasil", () => {
    expect(cell(1284.37)).toBe("1284,37");
    expect(cell(-5)).toBe("-5");
    expect(cell("2026-12-05")).toBe("05/12/2026");
    expect(cell(true)).toBe("Sim");
    expect(cell(null)).toBe("");
    expect(cell("monthly", "frequency")).toBe("Mensal");
    expect(cell("fii", "type")).toBe("FIIs");
    expect(cell("reserva", "name")).toBe("reserva");
  });
  it("protege separador, aspas e fórmula", () => {
    expect(cell('a;"b"')).toBe('"a;""b"""');
    expect(cell("=HYPERLINK(1)")).toBe("'=HYPERLINK(1)");
    expect(cell("+55 11")).toBe("'+55 11");
  });
  it("troca o código do item pelo nome", () => {
    const [, paid] = withNames([{ rows: [{ id: "a", name: "Netflix" }] }, { rows: [{ subscription_id: "a", month: "2026-12-01" }, { subscription_id: "x" }] }]);
    expect(paid.rows).toEqual([{ subscription_id: "Netflix", month: "2026-12-01" }, { subscription_id: "" }]);
  });
  it("mostra a data do dia e o nome do app nos ganhos de corridas", () => {
    const [, earnings] = withNames([{ rows: [{ id: "d", work_date: "2026-12-23" }] }, { rows: [{ day_id: "d", source: "mercadolivre" }] }]);
    const row = earnings.rows[0] as Record<string, string>;
    expect(cell(row.day_id, "day_id")).toBe("23/12/2026");
    expect(cell(row.source, "source")).toBe("Mercado Livre");
    expect(cell("gnv", "fuel")).toBe("GNV");
  });
  it("leva todas as tabelas do negócio, só as da pessoa", () => {
    const mine = BLOCKS.filter((b) => b.table.startsWith("business_"));
    expect(mine.map((b) => b.table).sort()).toEqual(["business_contracts", "business_draws", "business_entries", "business_fixed", "business_months", "business_profiles", "business_saves", "business_swaps"]);
    expect(mine.every((b) => b.owner === undefined)).toBe(true);
  });
  it("escreve os meses faturados e quem pagou em palavras", () => {
    expect(cell({ "2027-02": 6850, "2027-01": 7200.5 }, "billed_months")).toBe("01/2027: 7200,5, 02/2027: 6850");
    expect(cell("owner", "payer")).toBe("Você");
    expect(cell("in", "kind")).toBe("Entrou");
    expect(cell("pj", "kind")).toBe("PJ");
    expect(cell("fixed", "tax_mode")).toBe("Alíquota informada");
    expect(cell({ "2027-01": 3400 }, "payroll_months")).toBe("01/2027: 3400");
  });
  it("deixa de fora o que está vazio", () => {
    const cols: [string, string][] = [["name", "Nome"]];
    const csv = toCsv([{ block: { title: "Cartões", cols }, rows: [{ name: "Nubank" }] }, { block: { title: "Tarefas", cols }, rows: [] }]);
    expect(csv).toBe("\uFEFFCartões\r\nNome\r\nNubank\r\n");
  });
});

describe("exportar antes de as tabelas do Negócio existirem", () => {
  it("segue sem elas, mas qualquer outro erro ainda falha tudo", async () => {
    reply.error = { business_draws: { code: "PGRST205" }, business_entries: { code: "42P01" } };
    await expect(exportCsv("u")).resolves.toBeTypeOf("string");
    reply.error = { business_draws: { code: "500" } };
    await expect(exportCsv("u")).rejects.toMatchObject({ code: "500" });
    reply.error = { subscriptions: { code: "PGRST205" } };
    await expect(exportCsv("u")).rejects.toMatchObject({ code: "PGRST205" });
  });
});
