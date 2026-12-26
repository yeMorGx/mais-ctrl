import { describe, expect, it } from "vitest";
import { monthCsv, monthSummary } from "./businessMonth";
import { sampleBusiness } from "./businessSample";
import { textPdf } from "./textPdf";

const read = (rows: Parameters<typeof textPdf>[0]) => new TextDecoder("latin1").decode(textPdf(rows));

describe("resumo do mês", () => {
  it("resultado, retirada e o que ficou", () => {
    const s = monthSummary(sampleBusiness(), "2027-06");
    expect(s).toMatchObject({ billed: 6480, spent: 2140.7, result: 4339.3, draws: 1800, kept: 2539.3 }); // 1958,20 + 182,50 pagos pelo dono
    expect(s.outs.map((o) => o.amount)).toEqual([...s.outs.map((o) => o.amount)].sort((a, b) => b - a));
    expect(s.missing).toHaveLength(5);
  });
  it("mês informado no cadastro aparece com esse nome", () => {
    expect(monthSummary(sampleBusiness(), "2027-05").ins).toEqual([{ label: "Informado no cadastro", amount: 11300 }]);
  });
  it("planilha abre no Excel e não executa fórmula", () => {
    const d = sampleBusiness();
    d.entries[0] = { ...d.entries[0], title: "=1+1", detail: 'a;"b"', paid_on: "2027-06-02" };
    const csv = monthCsv(d, "2027-06");
    expect(csv.startsWith("\uFEFF")).toBe(true);
    expect(csv).toContain("'=1+1");
    expect(csv).toContain('"a;""b"""');
    expect(csv).toContain("1530,00");
    expect(csv).not.toContain("Farmácia");
  });
});

describe("PDF de texto", () => {
  it("acento, parênteses e mais de uma página", () => {
    const pdf = read(Array.from({ length: 90 }, () => ({ text: "Março (1)", right: "R$ 1,00" })));
    expect(pdf.startsWith("%PDF-1.4")).toBe(true);
    expect(pdf).toContain("Mar\u00e7o \\(1\\)");
    expect(pdf).toMatch(/\/Count [2-9]/);
  });
  it("a tabela de posições aponta para cada objeto", () => {
    const pdf = read([{ text: "Olá 🎂" }]), start = Number(/startxref\n(\d+)/.exec(pdf)![1]);
    expect(pdf.slice(start, start + 4)).toBe("xref");
    [...pdf.slice(start).matchAll(/^(\d{10}) 00000 n/gm)].forEach((m, i) => expect(pdf.slice(Number(m[1])).startsWith(`${i + 1} 0 obj`)).toBe(true));
  });
});
