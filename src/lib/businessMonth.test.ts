import { describe, expect, it } from "vitest";
import { monthCsv, monthPdf, monthSummary, olderNote, pjMonth } from "./businessMonth";
import { sampleBusiness, samplePj } from "./businessSample";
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

describe("aviso de despesas antigas", () => {
  const today = "2026-06-18", d = sampleBusiness(today);
  it("aparece no mês que tem valor informado no cadastro, com o dia em que as despesas começam", () => {
    const month = Object.keys(d.profile.billed_months)[0], [y, m, day] = d.profile.start_on.split("-");
    expect(olderNote(d, month)).toBe(`Inclui o valor informado no cadastro. As despesas de antes de ${day}/${m}/${y} não estão aqui.`);
  });
  it("vai também no PDF", async () => {
    const month = Object.keys(d.profile.billed_months)[0];
    const plain = { ...d, profile: { ...d.profile, billed_months: {} } };
    const text = (x: typeof d) => new Promise<string>((done) => {
      const r = new FileReader();
      r.onload = () => done(r.result as string);
      r.readAsText(monthPdf(x, month), "latin1");
    });
    expect(await text(d)).toContain("As despesas de antes de");
    expect(await text(plain)).not.toContain("As despesas de antes de");
  });
  it("no mês em que o caixa começou, diz desde quando conta", () => {
    const x = { ...d, profile: { ...d.profile, start_on: "2026-06-20", billed_months: {} } };
    expect(olderNote(x, "2026-06")).toBe("Só conta o que foi anotado a partir de 20/06/2026.");
    expect(olderNote({ ...x, profile: { ...x.profile, start_on: "2026-06-01" } }, "2026-06")).toBeNull();
    expect(olderNote(x, "2026-07")).toBeNull();
  });
  it("não aparece no mês sem valor informado", () => { expect(olderNote(d, "2030-01")).toBeNull(); });
});

describe("linhas de PJ", () => {
  const today = "2026-12-26", d = samplePj(today);
  const text = (x: typeof d, month: string) => new Promise<string>((done) => {
    const r = new FileReader();
    r.onload = () => done(r.result as string);
    r.readAsText(monthPdf(x, month), "latin1");
  });
  it("notas emitidas e pró-labore do mês", () => {
    const issued = d.entries.filter((e) => e.kind === "in" && (e.sold_on ?? e.due_on).slice(0, 7) === "2026-11").reduce((n, e) => n + Number(e.amount), 0);
    expect(issued).toBeGreaterThan(0);
    expect(pjMonth(d, "2026-11")).toEqual({ issued, labore: Number(d.profile.pro_labore) });
  });
  it("quem é MEI não tem essas linhas", async () => {
    const mei = sampleBusiness();
    expect(pjMonth(mei, "2027-06")).toBeNull();
    expect(await text(mei, "2027-06")).not.toContain("Notas emitidas");
  });
  it("vão no PDF", async () => {
    const pdf = await text(d, "2026-11");
    expect(pdf).toContain("Notas emitidas");
    expect(pdf).toContain("Pr\u00f3-labore");
    expect(pdf).toContain("Estúdio Lima, PJ");
  });
});
