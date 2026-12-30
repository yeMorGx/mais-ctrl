import { describe, expect, it } from "vitest";
import { dailyFor, joinNews, KINDS, together, type CoupleDay } from "./coupleAlerts";

const A = "a", B = "b";
const base: CoupleDay = {
  id: "c", owner: A, partner: B, names: { a: "Marina", b: "Bruno" }, started: null, createdOn: "2025-01-01",
  dates: [], events: [], outings: [], places: [], votes: [], wishes: [], money: { bills: [], months: [], incomes: [], settlements: [], split: { mode: "equal", owner_pct: 50 } },
};
const bill = { id: "l", name: "Aluguel", category: "Moradia", amount: 1500, due_day: 5, varies: false, start_month: "2026-01-01", end_month: null, every_months: 1, payer: null, split: null, owner_pct: null, source_id: null, website: null, created_by: A };
const of = (p: Partial<CoupleDay>, user: string, today: string, off: string[] = []) => dailyFor({ ...base, ...p }, user, today, off);
const titles = (p: Partial<CoupleDay>, user: string, today: string, off?: string[]) => of(p, user, today, off).map((x) => x.note.pt.title);

describe("avisos da manhã", () => {
  it("aniversário de namoro: véspera e no dia, para os dois", () => {
    const p = { started: "2023-06-10" };
    for (const u of [A, B]) {
      expect(titles(p, u, "2026-06-09")).toEqual(["Amanhã é aniversário de namoro"]);
      const [n] = of(p, u, "2026-06-10");
      expect(n.note.pt).toEqual({ title: "Parabéns pra vocês!", body: "Hoje vocês fazem 3 anos de namoro." });
    }
    expect(titles(p, A, "2024-06-10")).toEqual(["Parabéns pra vocês!"]);
    expect(of(p, A, "2024-06-10")[0].note.pt.body).toBe("Hoje vocês fazem 1 ano de namoro.");
  });
  it("29 de fevereiro vira 28 em ano comum", () => expect(titles({ started: "2024-02-29" }, A, "2026-02-28")).toEqual(["Parabéns pra vocês!"]));
  it("aniversário do par avisa só o outro, com os desejos dele", () => {
    const p = { dates: [{ id: "d", member_id: B, title: "Aniversário do Bruno", day: "1995-03-20", yearly: true }], wishes: [{ member_id: B, given_at: null }, { member_id: B, given_at: "2026-01-01" }, { member_id: A, given_at: null }] };
    const [n] = of(p, A, "2026-03-13");
    expect(n.note.pt).toEqual({ title: "Aniversário de Bruno em 7 dias", body: "Tem 1 desejo na lista. Dá tempo de escolher." });
    expect(titles(p, A, "2026-03-19")).toEqual(["Amanhã é aniversário de Bruno"]);
    expect(titles(p, A, "2026-03-20")).toEqual(["Hoje é aniversário de Bruno"]);
    expect(titles(p, B, "2026-03-13")).toEqual([]);
  });
  it("encontro: véspera, no dia com hora e lugar, e como foi", () => {
    const p = { outings: [{ id: "o", title: "Jantar", scheduled_on: "2026-05-08", at_time: "20:00:00", place_id: "p", done_at: null }], places: [{ id: "p", name: "Cantina", address: "Rua Augusta, 10", visited_on: null }] };
    expect(titles(p, A, "2026-05-07")).toEqual(["Amanhã tem encontro"]);
    expect(of(p, A, "2026-05-08")[0].note.pt).toEqual({ title: "Hoje tem encontro", body: "Jantar, às 20:00, em Cantina." });
    expect(titles(p, A, "2026-05-09")).toEqual(["Como foi Jantar?"]);
    expect(titles({ outings: [{ ...p.outings[0], done_at: "2026-05-08" }] }, A, "2026-05-08")).toEqual([]);
  });
  it("compromisso de um só não avisa o outro", () => {
    const p = { events: [{ id: "e", member_id: B, title: "Dentista", starts_on: "2026-05-08", ends_on: null, at_time: "09:30:00", repeats: "none" as const, place: null, remind: 1 }] };
    expect(titles(p, A, "2026-05-07")).toEqual([]);
    expect(of(p, B, "2026-05-07")[0].note.pt).toEqual({ title: "Amanhã: Dentista", body: "Às 09:30." });
  });
  it("marcos de dias juntos", () => {
    expect(titles({ started: "2026-01-01" }, A, "2026-04-11")).toEqual(["100 dias juntos!"]);
    expect(titles({ started: "2023-10-01" }, A, "2026-06-27")).toEqual(["1.000 dias juntos!"]);
  });
  it("datas do ano e lembrança do lugar", () => {
    expect(titles({}, A, "2026-06-05")).toEqual(["Dia dos Namorados em 7 dias"]);
    expect(titles({}, A, "2026-12-25")).toEqual(["Feliz Natal!"]);
    expect(titles({}, A, "2027-01-01")).toEqual(["Feliz Ano Novo!"]);
    expect(titles({ places: [{ id: "p", name: "Cantina", address: null, visited_on: "2025-05-20" }] }, A, "2026-05-20")).toEqual(["Há 1 ano, vocês em Cantina"]);
  });
  it("sem encontro há 3 semanas: quinta-feira, com um lugar que os dois querem, e só uma vez a cada 3 semanas", () => {
    const p = { outings: [{ id: "o", title: "Cinema", scheduled_on: "2026-05-01", at_time: null, place_id: null, done_at: "2026-05-01" }], places: [{ id: "p", name: "Cantina", address: null, visited_on: null }], votes: [{ place_id: "p", member_id: A, want: true }, { place_id: "p", member_id: B, want: true }] };
    expect(of(p, A, "2026-05-28")[0].note.pt).toEqual({ title: "27 dias sem encontro", body: "Que tal Cantina? Os dois querem ir." });
    expect(titles(p, A, "2026-05-27")).toEqual([]);
    expect(titles(p, A, "2026-06-04")).toEqual([]);
    expect(titles({ ...p, outings: [...p.outings, { ...p.outings[0], id: "n", scheduled_on: "2026-06-20", done_at: null }] }, A, "2026-05-28")).toEqual([]);
  });
  it("conta da casa: véspera e no dia, só se não foi paga, e só para quem costuma pagar", () => {
    const money = { ...base.money, bills: [bill] };
    expect(of({ money }, A, "2026-03-04")[0].note.pt).toEqual({ title: "Aluguel vence amanhã", body: "R$ 1.500,00, conta de vocês dois." });
    expect(titles({ money }, B, "2026-03-05")).toEqual(["Aluguel vence hoje"]);
    expect(titles({ money: { ...money, months: [{ id: "m", bill_id: "l", month: "2026-03-01", amount: null, paid_at: "2026-03-01", paid_by: A }] } }, A, "2026-03-04")).toEqual([]);
    expect(titles({ money: { ...money, bills: [{ ...bill, payer: A }] } }, B, "2026-03-04")).toEqual([]);
    // Vence dia 1: a véspera é no mês anterior.
    expect(titles({ money: { ...money, bills: [{ ...bill, due_day: 1 }] } }, A, "2026-02-28")).toEqual(["Aluguel vence amanhã"]);
  });
  it("acerto do mês no dia 1", () => {
    const money = { ...base.money, bills: [{ ...bill, end_month: "2026-02-01" }], months: [{ id: "m", bill_id: "l", month: "2026-02-01", amount: null, paid_at: "2026-02-05", paid_by: A }] };
    expect(of({ money }, B, "2026-03-01")[0].note.pt).toEqual({ title: "Acerto de fevereiro: R$ 750,00", body: "Você passa para Marina." });
    expect(of({ money }, A, "2026-03-01")[0].note.pt.body).toBe("Bruno passa para você.");
    expect(titles({ money }, B, "2026-03-02")).toEqual([]);
  });
  it("bom dia só quando não há outro aviso", () => {
    expect(titles({ started: "2023-06-15" }, A, "2026-04-14")).toEqual(["Bom dia! 1.034 dias juntos"]);
    expect(titles({ started: "2023-06-15" }, A, "2026-06-14")).not.toContain("Bom dia! 1.095 dias juntos");
  });
  it("o que a pessoa desligou não sai", () => {
    expect(titles({ started: "2023-06-15" }, A, "2026-04-14", ["morning"])).toEqual([]);
    expect(titles({ started: "2023-06-10" }, A, "2026-06-10", ["anniversary", "morning"])).toEqual([]);
  });
});

describe("juntar", () => {
  it("vários da manhã saem em um só", () => {
    const list = of({ started: "2023-06-10", money: { ...base.money, bills: [{ ...bill, due_day: 10 }] } }, A, "2026-06-10");
    const n = together(list)!;
    expect(n.pt).toEqual({ title: "Parabéns pra vocês!", body: "Hoje vocês fazem 3 anos de namoro.\nAluguel vence hoje" });
    expect(n.tag).toBe("casal-dia");
    expect(together([])).toBeNull();
  });
});

const news = (kind: string, data: Record<string, unknown> = {}) => ({ kind, data });
describe("o que o par fez", () => {
  const say = (kind: string, data?: Record<string, unknown>, n = 1) => joinNews(Array.from({ length: n }, () => news(kind, data)), "Bruno")!.pt;
  it("texto de cada um", () => {
    expect(say("gift")).toEqual({ title: "Bruno te deu um presente", body: "Toque para abrir." });
    expect(say("wish", { name: "Tênis" })).toEqual({ title: "Bruno tem um desejo novo", body: "Tênis" });
    expect(say("place", { name: "Cantina" })).toEqual({ title: "Bruno quer ir a um lugar novo", body: "Cantina. Você também quer?" });
    expect(say("dream", { name: "Praia" })).toEqual({ title: "Bruno criou um sonho", body: "Praia" });
    expect(say("saved", { name: "Praia", amount: 200, pct: 34 })).toEqual({ title: "Bruno guardou R$ 200,00", body: "Praia já tem 34%." });
    expect(say("step", { name: "Praia", pct: 50 })).toEqual({ title: "Praia chegou na metade!", body: "Vocês já guardaram 50%." });
    expect(say("step", { name: "Praia", pct: 90, missing: 80 })).toEqual({ title: "Falta pouco para Praia", body: "Só mais R$ 80,00." });
    expect(say("step", { name: "Praia", pct: 100 })).toEqual({ title: "Vocês conseguiram: Praia!", body: "O sonho está completo." });
    expect(say("paid", { name: "Aluguel", amount: 1500 })).toEqual({ title: "Bruno pagou Aluguel", body: "R$ 1.500,00" });
    expect(say("joined").title).toBe("Bruno entrou no +Couple");
    expect(say("hug")).toEqual({ title: "Bruno está pensando em você", body: "Mande um carinho de volta." });
    expect(say("arrive", { at: "home" }).title).toBe("Bruno chegou em casa");
    expect(say("arrive", { at: "work" }).title).toBe("Bruno chegou no trabalho");
    expect(say("left").title).toBe("Bruno saiu do trabalho");
    expect(say("battery", { level: 12 }).title).toBe("Bruno está com 12% de bateria");
    expect(say("near").title).toBe("Bruno está perto de você");
  });
  it("vários iguais viram um", () => {
    expect(say("wish", { name: "Tênis" }, 3)).toEqual({ title: "Bruno tem 3 desejos novos", body: "Tênis e mais 2" });
    expect(say("place", { name: "Cantina" }, 2).title).toBe("Bruno quer ir a 2 lugares novos");
  });
  it("tipo desconhecido não sai", () => expect(joinNews([news("xx")], "Bruno")).toBeNull());
});

it("cada tipo de aviso tem um botão", () => {
  expect(KINDS).toContain("anniversary");
  expect(new Set(KINDS).size).toBe(KINDS.length);
});
