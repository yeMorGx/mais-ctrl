import { describe, expect, it } from "vitest";
import { cashOf, openBills, withdrawable, type BizData, type BizEntry } from "./business";
import { breakView, contractIn, dueNotes, endingSoon, incomeMonths, issuedIn, keepPayroll, laboreAdvice, laboreFor, nextDrop, noteView, payDateOf, renewalText, savedIn, simulateLabore, taxOf, taxWindow, usualSplit } from "./businessPj";
import { samplePj, sampleBusiness } from "./businessSample";

const T = "2027-06-18", d = samplePj(T);
const having = (p: Partial<BizData["profile"]>, more: Partial<BizData> = {}): BizData => ({ ...d, ...more, profile: { ...d.profile, ...p } });
const note = (amount: number, sold_on: string, paid_on: string | null = null): BizEntry => ({ ...d.entries[0], id: `n${amount}${sold_on}`, amount, sold_on, due_on: paid_on ?? sold_on, paid_on, contract_id: null, contract_month: null });

describe("fator R", () => {
  it("a janela pula o mês anterior a partir de janeiro de 2027", () => {
    expect(taxWindow("2026-12")).toEqual(["2025-12", "2026-01", "2026-02", "2026-03", "2026-04", "2026-05", "2026-06", "2026-07", "2026-08", "2026-09", "2026-10", "2026-11"]);
    expect(taxWindow("2027-01")).toEqual(taxWindow("2026-12"));
    expect([taxWindow("2027-06")[0], taxWindow("2027-06")[11]]).toEqual(["2026-05", "2027-04"]);
  });
  it("bate com a tela aprovada", () => {
    const t = taxOf(d, "2027-06");
    expect(t).toMatchObject({ rate: 0.06, annex: "III", missing: [], early: false, guess: false });
    expect(t.factor).toBeCloseTo(0.28333, 4);
  });
  it("28% exatos fica nos 6%; um centavo a menos, não", () => {
    expect(taxOf(having({ pro_labore: 3360 }), "2027-06").annex).toBe("III");
    expect(taxOf(having({ pro_labore: 3359.99 }), "2027-06")).toMatchObject({ annex: "V", rate: 0.155 });
  });
  it("nota conta no mês em que foi emitida, e a de antes do cadastro não soma de novo", () => {
    const x = { ...d, entries: [...d.entries, note(3000, "2027-06-20", "2027-07-05")] };
    expect(issuedIn(x, "2027-06")).toBe(3000);
    expect(issuedIn(x, "2027-07")).toBe(0);
    expect(issuedIn(d, "2027-05")).toBe(12000);
  });
  it("empresa nova: 6% nos dois primeiros meses, depois média vezes 12", () => {
    const born = (opened_on: string, billed_months = {}) => having({ opened_on, billed_months, pro_labore: 6000, start_on: "2027-06-01" }, { entries: [] });
    expect(taxOf(born("2027-06-02"), "2027-06")).toMatchObject({ rate: 0.06, early: true, missing: [] });
    expect(taxOf(born("2027-05-02", { "2027-05": 20000 }), "2027-06").early).toBe(true);
    const third = taxOf(born("2027-04-02", { "2027-04": 20000, "2027-05": 90000 }), "2027-06");
    expect(third.early).toBe(false);
    expect(third.year).toBe(240000);
    expect(third.rate).toBeCloseTo((240000 * 0.112 - 9360) / 240000, 6);
  });
  it("mês sem informação aparece como falta e não vira zero", () => {
    const { ["2026-07"]: _gone, ...billed_months } = d.profile.billed_months;
    const t = taxOf(having({ billed_months }), "2027-06");
    expect(t.missing).toEqual(["2026-07"]);
    expect(t.factor).toBeCloseTo(0.28333, 4);
  });
  it("sem nenhum mês, estima pelos contratos", () => {
    expect(taxOf(having({ billed_months: {} }), "2027-06")).toMatchObject({ guess: true, rate: 0.06 });
  });
  it("alíquota do contador não usa fator R", () => {
    expect(taxOf(having({ tax_mode: "fixed", tax_rate: 16.33 }), "2027-06")).toMatchObject({ rate: 0.1633, factor: null, annex: null, missing: [] });
  });
  it("mudar o pró-labore guarda o valor antigo nos meses que já passaram", () => {
    const p = { ...d.profile, payroll_months: keepPayroll(d.profile, 5000, T), pro_labore: 5000 };
    expect(laboreFor(p, "2027-05")).toBe(3400);
    expect(laboreFor(p, "2026-05")).toBe(3400);
    expect(laboreFor(p, "2027-06")).toBe(5000);
    expect(keepPayroll(d.profile, 3400, T)).toEqual({});
    expect(laboreFor({ ...p, payroll_months: keepPayroll(p, 6000, T) }, "2027-05")).toBe(3400);
  });
});

describe("contas de imposto", () => {
  const taxes = (x: BizData, today = T, until?: string) => openBills(x, today, until).filter((b) => b.tax).map((b) => [b.tax, b.month, b.amount, b.due_on]);
  it("DAS vai para o próximo dia útil e INSS volta para o anterior", () => {
    expect(taxes(d)).toEqual([["inss", "2027-05", 374, "2027-06-18"], ["das", "2027-05", 720, "2027-06-21"]]);
  });
  it("some de A pagar quando é paga", () => {
    const paid = { ...note(720, "2027-06-18", "2027-06-18"), kind: "out" as const, tax: "das" as const, tax_month: "2027-05" };
    expect(taxes({ ...d, entries: [...d.entries, paid] }).map((x) => x[0])).toEqual(["inss"]);
  });
  it("mês sem nota não tem DAS, e o que venceu antes do cadastro não aparece", () => {
    expect(taxes(having({ billed_months: { ...d.profile.billed_months, "2027-05": 0 } })).map((x) => x[0])).toEqual(["inss"]);
    expect(taxes(having({ start_on: "2027-06-22" }))).toEqual([]);
  });
  it("MEI não ganha essas contas", () => { expect(openBills(sampleBusiness(T), T).some((b) => b.tax)).toBe(false); });
});

describe("dinheiro livre do PJ", () => {
  it("tira o guardado e o imposto da nota que já entrou", () => {
    const w = withdrawable(d, T);
    expect(w.saved).toBe(10059.72);
    expect(w.tax).toBe(0);
    expect(w.free).toBe(Math.max(0, Math.round((cashOf(d, T) - w.bills - 20892 - 10059.72) * 100) / 100));
    expect(withdrawable({ ...d, entries: [...d.entries, note(3000, "2027-06-10", "2027-06-12")] }, T).tax).toBe(180);
    expect(withdrawable({ ...d, entries: [...d.entries, note(3000, "2027-06-10")] }, T).tax).toBe(0);
  });
  it("usar o guardado diminui o total", () => {
    expect(savedIn({ ...d, saves: [...d.saves, { id: "u", month: null, saved_on: T, vacation: -1000, thirteenth: 0 }] })).toEqual({ vacation: 4238.18, thirteenth: 4821.54, total: 9059.72 });
  });
});

describe("a nota dividida", () => {
  it("bate com a tela aprovada", () => {
    expect(noteView(d, T)).toMatchObject({ month: "2027-05", state: "paid", on: "2027-06-10", total: 12000, open: 0, tax: 720, inss: 374, ir: 0, costs: 390, costsCount: 3, save: 1676.62, vacation: 873.03, thirteenth: 803.59, mine: 8839.38, labore: 3026, profit: 5813.38 });
  });
  it("as partes somam a nota", () => {
    for (const total of [500, 3000, 12000, 47000]) {
      const s = usualSplit(d, total, T);
      expect(s.tax + s.inss + s.ir + s.costs + s.save + s.mine - s.short).toBeCloseTo(total, 2);
      expect(s.mine).toBeGreaterThanOrEqual(0);
      expect(s.save).toBeGreaterThanOrEqual(0);
    }
  });
  it("nota pequena demais: nada é seu e nada fica negativo", () => {
    expect(usualSplit(d, 500, T)).toMatchObject({ mine: 0, save: 0, short: 294 });
  });
  it("cliente que paga as férias: só o 13º precisa ser guardado, em 12 meses", () => {
    const s = usualSplit({ ...d, contracts: d.contracts.map((c) => ({ ...c, paid_break: true })) }, 12000, T);
    expect(s.vacation).toBeCloseTo(0, 1);
    expect(s.thirteenth).toBeCloseTo(s.mine / 12, 1);
  });
  it("sem nota paga mostra a que está para receber; sem nota, o que os contratos preveem", () => {
    const open = { ...d, entries: d.entries.map((e) => ({ ...e, paid_on: null })) };
    expect(noteView(open, T)).toMatchObject({ state: "waiting", month: "2027-05", on: "2027-06-10", total: 12000, open: 12000 });
    expect(noteView({ ...d, entries: [] }, T)).toMatchObject({ state: "expected", month: "2027-06", total: 12000 });
    expect(noteView({ ...d, entries: [], contracts: [] }, T)).toBeNull();
  });
  it("metade paga diz quanto falta", () => {
    expect(noteView({ ...d, entries: [d.entries[0], { ...d.entries[1], paid_on: null }] }, T)).toMatchObject({ state: "paid", total: 12000, open: 2500 });
  });
});

describe("férias e 13º", () => {
  const v = breakView(d, T)!;
  it("bate com a tela aprovada", () => {
    expect(v.cost).toBe(9603.38);
    expect(v.months.map((m) => [m.month.slice(5), m.days])).toEqual([["07", 16], ["08", 19], ["09", 21], ["10", 24], ["11", 27], ["12", 30]]);
    expect(v).toMatchObject({ days: 16, full: "2027-11", nextMonth: "2027-07", next: { vacation: 873.03, thirteenth: 803.59 }, saved: { thirteenth: 4821.54 }, thirteenthGoal: 8839.38 });
  });
  it("sem guardar neste mês, o próximo é este", () => {
    const x = breakView({ ...d, saves: d.saves.filter((s) => s.month !== "2027-06") }, T)!;
    expect(x.nextMonth).toBe("2027-06");
    expect(x.months[0].days).toBe(16);
    expect(x.days).toBe(13);
  });
  it("sem renda não divide por zero", () => { expect(breakView({ ...d, entries: [], contracts: [] }, T)).toBeNull(); });
  it("cliente paga todas as férias: 30 dias desde já", () => {
    const x = breakView({ ...d, contracts: d.contracts.map((c) => ({ ...c, paid_break: true })), saves: [] }, T)!;
    expect(x.days).toBe(30);
  });
});

describe("pró-labore e notas extras", () => {
  const a = laboreAdvice(d, T)!;
  it("bate com a tela aprovada", () => {
    expect(a.room).toBe(1714.28);
    expect(a.jump).toBe(1140);
    expect(a.raiseFor(3000)).toBe(360);
    expect(a.raiseFor(1714.28)).toBe(0);
  });
  it("abaixo de 28% diz quanto falta de pró-labore", () => {
    const low = laboreAdvice(having({ pro_labore: 3000 }), T)!;
    expect(low.room).toBe(0);
    expect(low.need).toBe(4320);
  });
  it("simula outro pró-labore", () => {
    expect(simulateLabore(d, T, 3400)).toMatchObject({ das: 720, inss: 374, ir: 0, total: 1094, annex: "III" });
    expect(simulateLabore(d, T, 2500)).toMatchObject({ das: 1860, annex: "V" });
    expect(simulateLabore(d, T, 3360).total).toBe(1089.6);
  });
});

describe("contratos", () => {
  it("renda dos próximos 12 meses e a primeira queda", () => {
    const m = incomeMonths(d, T);
    expect(m.map((x) => x.total)).toEqual([12000, 12000, 2500, 2500, 2500, 2500, 2500, 2500, 2500, 2500, 0, 0]);
    expect(nextDrop(d, T)).toMatchObject({ until: "2027-07", month: "2027-08", total: 2500, ends: [{ client: "Orbe Sistemas" }] });
  });
  it("sem prazo continua e não conta como queda", () => {
    const x = { ...d, contracts: d.contracts.map((c) => ({ ...c, ends_on: null })) };
    expect(incomeMonths(x, T).at(-1)!.total).toBe(12000);
    expect(nextDrop(x, T)).toBeNull();
  });
  it("vale do mês em que começa até o mês em que acaba", () => {
    const c = { ...d.contracts[0], starts_on: "2027-06-20", ends_on: "2027-08-05" };
    expect(["2027-05", "2027-06", "2027-08", "2027-09"].map((m) => contractIn(c, m))).toEqual([false, true, true, false]);
  });
  it("avisa 60 dias antes do fim", () => {
    expect(endingSoon(d, T)).toMatchObject([{ contract: { client: "Orbe Sistemas" }, days: 43, share: 79 }]);
    expect(endingSoon(d, "2027-05-18")).toEqual([]);
  });
  it("pagamento antes do dia da nota cai no mês seguinte", () => {
    expect(payDateOf(d.contracts[0], "2027-06")).toBe("2027-07-10");
    expect(payDateOf({ ...d.contracts[0], issue_day: 1, pay_day: 15 }, "2027-06")).toBe("2027-06-15");
    expect(payDateOf({ ...d.contracts[0], pay_day: 31, issue_day: 31 }, "2027-01")).toBe("2027-02-28");
  });
  it("mostra a nota a emitir, inclusive a esquecida no mês passado", () => {
    expect(dueNotes(d, d.contracts[0], T)).toEqual(["2027-06"]);
    const july = "2027-07-03";
    expect(dueNotes(d, d.contracts[0], july)).toEqual(["2027-06", "2027-07"]);
    const issued = { ...d, entries: [...d.entries, { ...d.entries[0], id: "j", contract_month: "2027-06" }] };
    expect(dueNotes(issued, d.contracts[0], july)).toEqual(["2027-07"]);
    expect(dueNotes(d, { ...d.contracts[0], starts_on: "2027-07-01" }, T)).toEqual([]);
  });
  it("mensagem de renovação", () => {
    expect(renewalText(d.contracts[0], 5, T).replace(/\s/g, " ")).toBe("Oi, Paulo! Nosso contrato vai até 31/07 e o valor é o mesmo desde abril de 2026. Quero renovar com reajuste de 5%, para R$ 9.975,00 por mês. Podemos conversar esta semana?");
    expect(renewalText({ ...d.contracts[0], contact: null, ends_on: null, value_since: "2027-05-01" }, 10, T).replace(/\s/g, " ")).toBe("Oi! Quero conversar sobre um reajuste de 10% no nosso contrato, para R$ 10.450,00 por mês. Podemos conversar esta semana?");
  });
});
