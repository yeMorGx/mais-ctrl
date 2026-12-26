import { describe, expect, it } from "vitest";
import { joinReadings, pairCounts, readText, type Reading } from "./printText";

const TODAY = "2026-12-26";
/** "*" no começo marca letra grande. */
const read = (s: string) => readText(s.trim().split("\n").map((l) => l.trim()).map((l) => ({ text: l.replace(/^\*/, ""), height: l.startsWith("*") ? 60 : 20 })), TODAY);
const ok = (o: object = {}): object => ({ state: "ok", date: "2026-12-23", km: null, minutes: null, ...o });
const got = (source: string, amount: number, units: number | null = null) => [{ source, amount, units }];

describe("readText", () => {
  it("lê o dia completo", () => {
    expect(read(`14:32
      Uber
      qua., 23 de dez.
      *R$ 182,40
      12 viagens
      Online 8h 10min
      142,5 km`)).toEqual(ok({ earnings: got("uber", 182.4, 12), km: 142.5, minutes: 490 }));
  });
  it("entende hoje, ontem e data com barra", () => {
    expect(read("Ganhos de hoje\n*R$ 64,00")).toEqual(ok({ date: TODAY, earnings: got("outro", 64) }));
    expect(read("Ontem\n*R$ 1.264,00")).toEqual(ok({ date: "2026-12-25", earnings: got("outro", 1264) }));
    expect(read("99 Motorista\n23/12/2026\n*R$ 64,00")).toEqual(ok({ earnings: got("99", 64) }));
    expect(read("27 de dezembro\n*R$ 64,00")).toMatchObject({ date: "2025-12-27" });
  });
  it("total de mais de um dia não vira ganho do dia", () => {
    for (const s of ["Esta semana\n*R$ 900,00", "15 - 21 de dez.\n*R$ 900,00", "15/12 a 21/12\n*R$ 900,00", "Ganhos do mês\n*R$ 900,00", "*R$ 900,00\n12 viagens", "21/12\nR$ 90,00\n22/12\nR$ 80,00", "dez. 15 - dez. 21\n*R$ 900,00"]) expect(read(s).state, s).toBe("period");
  });
  it("com hoje e a semana na mesma tela, pega só o de hoje", () => {
    expect(read("Hoje R$ 120,00\nEsta semana\n*R$ 900,00\n40 viagens\n300 km")).toEqual(ok({ date: TODAY, earnings: got("outro", 120) }));
  });
  it("abas do app não contam como período", () => {
    expect(read("Dia Semana Mês\n23/12\n*R$ 80,00")).toMatchObject({ state: "ok", earnings: got("outro", 80) });
    expect(read("Dia Semana Mês\n*R$ 80,00").state).toBe("period");
  });
  it("não confunde o total com saldo, meta, gorjeta ou valor por km", () => {
    expect(read("Hoje\n*R$ 150,00\nSaldo R$ 900,00\nGorjetas R$ 10,00\nR$ 1,90/km\nMeta do dia\nR$ 300,00")).toMatchObject({ earnings: got("outro", 150) });
    expect(read("Saldo disponível\n*R$ 900,00\n23/12").state).toBe("unread");
  });
  it("com dois valores iguais em destaque e sem nome, não escolhe", () => {
    expect(read("23/12\nR$ 90,00 x\nR$ 80,00 y").state).toBe("unread");
    expect(read("23/12\nTotal R$ 170,00\nCorrida 1 R$ 90,00\nCorrida 2 R$ 80,00")).toMatchObject({ earnings: got("outro", 170) });
  });
  it("aceita o cifrão trocado só com centavos", () => {
    expect(read("Hoje\n*RS 182,40")).toMatchObject({ earnings: got("outro", 182.4) });
    expect(read("Hoje\nR5 182").state).toBe("unread");
  });
  it("99 no meio de um valor não é o app", () => {
    expect(read("Hoje\n*R$ 99,00\n99 viagens")).toMatchObject({ earnings: got("outro", 99, 99) });
    expect(read("99Food\nHoje\n*R$ 50,00")).toMatchObject({ earnings: got("99food", 50) });
  });
  it("km e horas repetidos com valores diferentes ficam em branco", () => {
    expect(read("Hoje\n*R$ 50,00\n12 km\n8 km\n1h 10min\n2h")).toMatchObject({ km: null, minutes: null });
    expect(read("Hoje\n*R$ 50,00\nDistância total 120 km\n8 km\nTempo online 7h15\n2h 10min")).toMatchObject({ km: 120, minutes: 435 });
  });
  it("promoção e tela sem ganho não preenchem", () => {
    for (const s of ["", "Cupom\nGanhe até R$ 50,00\nhoje", "Peça agora\n30% OFF"]) expect(read(s).state, s).toBe("unread");
  });
});

describe("leitura com falha do OCR", () => {
  it("hora mal lida fica em branco", () => {
    for (const s of ["8h 1º min", "8h 1", "8 h°10"]) expect(read(`Hoje\n*R$ 50,00\n${s}`), s).toMatchObject({ minutes: null });
    for (const [s, m] of [["9h5min", 545], ["7h15", 435], ["2h", 120], ["6 horas e 20 minutos", 380]] as const) expect(read(`Hoje\n*R$ 50,00\n${s}`), s).toMatchObject({ minutes: m });
  });
  it("cupom não é ganho", () => expect(read("CUPOM\n*R$ 50 OFF\nPeça hoje no app").state).toBe("unread"));
  it("junta o número ao nome que está ao lado, em cima ou embaixo", () => {
    const at = (text: string, x0: number, y: number) => ({ text, x0, x1: x0 + 100, y, height: 40 });
    const texts = (p: Parameters<typeof pairCounts>[0]) => pairCounts(p).map((l) => l.text);
    expect(texts([at("Corridas", 0, 100), at("9", 900, 104)])).toEqual(["Corridas", "9 corridas"]);
    expect(texts([at("12", 500, 100), at("4,9", 0, 100), at("Viagens", 480, 150), at("Nota", 0, 150)])[0]).toBe("12 viagens");
    expect(texts([at("12", 0, 100), at("Viagens", 480, 180)])).toEqual(["12", "Viagens"]);
  });
});

describe("joinReadings", () => {
  const r = (source: string, amount: number, o: object = {}) => ({ state: "ok", date: "2026-12-23", earnings: got(source, amount), km: null, minutes: null, ...o }) as Reading;
  it("junta apps e não soma o mesmo total", () => {
    expect(joinReadings([r("uber", 90, { km: 40 }), r("uber", 90, { minutes: 120 })])).toEqual({ skipped: 0, reading: r("uber", 90, { km: 40, minutes: 120 }) });
    expect(joinReadings([r("uber", 90, { km: 40 }), r("99", 30)]).reading).toEqual({ ...r("uber", 90), earnings: [...got("uber", 90), ...got("99", 30)] });
  });
  it("dias diferentes, totais que brigam e prints sem uso", () => {
    expect(joinReadings([r("uber", 90), r("99", 30, { date: "2026-12-22" })]).reading.state).toBe("days");
    expect(joinReadings([r("uber", 90), r("uber", 95)]).reading.state).toBe("unread");
    expect(joinReadings([r("uber", 90), { state: "period" }])).toMatchObject({ skipped: 1, reading: { state: "ok" } });
    expect(joinReadings([{ state: "unread" }, { state: "period" }]).reading.state).toBe("period");
  });
});
