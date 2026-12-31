import { describe, expect, it } from "vitest";
import { APP_KINDS, blank, newsNote, pushWanted, scheduled, type UserData } from "./rules";

const run = (over: Partial<UserData>, today: string, slot: Parameters<typeof scheduled>[2] = "morning", off: string[] = []) => scheduled({ ...blank("u"), ...over }, today, slot, off);
const kinds = (l: { kind: string }[]) => l.map((a) => a.kind);
const sub = (id: string, name: string, extra = {}) => ({ id, name, value: 40, frequency: "monthly", renewal_date: "2027-01-20", card_id: null, next_value: null, website: null, trial_end_date: null, ...extra });

describe("meu espaço", () => {
  it("avisa o salário no dia em que cai", () => {
    const income = { work: "clt" as const, pays: [{ amount: 3000, when: { on: "day" as const, day: 12 } }], varies: false, months: {} };
    expect(kinds(run({ income }, "2027-01-12"))).toContain("me_salary");
    expect(kinds(run({ income }, "2027-01-13"))).not.toContain("me_salary");
  });
  it("junta as contas de hoje só quando são duas ou mais", () => {
    const subscriptions = [sub("a", "Netflix"), sub("b", "Gym")];
    const list = run({ sources: { ...blank("u").sources, subscriptions } }, "2027-01-20");
    expect(list.find((a) => a.kind === "me_today")?.note.pt.body).toContain("R$ 80,00 em 2 contas");
    expect(kinds(run({ sources: { ...blank("u").sources, subscriptions: [subscriptions[0]] } }, "2027-01-20"))).not.toContain("me_today");
  });
  it("avisa assinatura que vai ficar mais cara dez dias antes e respeita o desligado", () => {
    const sources = { ...blank("u").sources, subscriptions: [sub("a", "Netflix", { next_value: 55 })] };
    expect(kinds(run({ sources }, "2027-01-10"))).toContain("me_pricier");
    expect(kinds(run({ sources }, "2027-01-10", "morning", ["me_pricier"]))).not.toContain("me_pricier");
  });
  it("avisa duas assinaturas de vídeo parecidas no dia 20", () => {
    const sources = { ...blank("u").sources, subscriptions: [sub("a", "Netflix"), sub("b", "Disney+")] };
    expect(kinds(run({ sources }, "2027-01-20"))).toContain("me_similar");
  });
  it("lembra a tarefa de hoje e a cobrança a receber", () => {
    const list = run({ tasks: [{ title: "Ligar", due_date: "2027-01-12", completed: false }], owed: [{ person_name: "Ana", amount: 50, day: "2027-01-12" }] }, "2027-01-12");
    expect(kinds(list)).toEqual(expect.arrayContaining(["me_task", "me_debt"]));
  });
  it("avisa o lembrete da tarefa no dia marcado, sem repetir a que já é de hoje", () => {
    const task = { title: "Renovar CNH", due_date: "2027-01-20", completed: false, reminder_enabled: true, reminder_date: "2027-01-12T00:00:00+00:00" };
    const at = (t: object) => run({ tasks: [{ ...task, ...t }] }, "2027-01-12").filter((a) => a.kind === "me_task");
    expect(at({})[0]?.note.pt).toMatchObject({ title: "Lembrete: Renovar CNH", body: "É para 20/01." });
    expect(at({ due_date: null })[0]?.note.pt.body).toBe("Você pediu para lembrar hoje.");
    expect(at({ due_date: "2027-01-12" })).toHaveLength(1);
    expect(at({ due_date: "2027-01-12" })[0].note.pt.title).toBe("Tarefa de hoje");
    for (const off of [{ completed: true }, { reminder_enabled: false }, { reminder_date: null }, { reminder_date: "2027-01-13T00:00:00+00:00" }]) expect(at(off), JSON.stringify(off)).toHaveLength(0);
  });
  it("avisa a chegada da compra e o prazo de desistência", () => {
    const purchases = [{ id: "p", store: "Loja", item: "Tênis", amount: 90, purchased_on: "2027-01-02", arrives_on: "2027-01-12", kind: "purchase" }];
    expect(kinds(run({ purchases }, "2027-01-12"))).toContain("me_arrives");
    expect(kinds(run({ purchases }, "2027-01-18"))).toContain("me_return");
  });
});

describe("share, invest e driver", () => {
  const group = { id: "g", name: "Spotify", owner: true, renewal_date: "2027-01-10", frequency: "monthly", mine: 10, others: [{ id: "p", name: "Bia", paid: false }], tracked: true, pendingSince: [] as string[] };
  it("avisa o dono de quem não marcou que pagou, só em grupo que usa a marcação", () => {
    expect(kinds(run({ share: [group] }, "2027-01-11"))).toContain("sh_late");
    expect(kinds(run({ share: [{ ...group, tracked: false }] }, "2027-01-11"))).not.toContain("sh_late");
  });
  it("lembra a parte de quem não é dono na véspera", () => {
    expect(kinds(run({ share: [{ ...group, owner: false }] }, "2027-01-09"))).toContain("sh_due");
  });
  it("avisa provento que caiu e renda fixa vencendo", () => {
    const list = run({ assets: [{ id: "1", name: "PETR4", ticker: "PETR4", qty: 10, value: 300, changePct: 0, maturity: null, dividends: [{ exDate: "2027-01-02", paymentDate: "2027-01-12", rate: 1.5 }] }, { id: "2", name: "CDB", ticker: null, qty: 0, value: 1000, changePct: null, maturity: "2027-01-19", dividends: [] }] }, "2027-01-12");
    expect(list.find((a) => a.kind === "in_dividend")?.note.pt.body).toContain("R$ 15,00");
    expect(kinds(list)).toContain("in_maturity");
  });
  it("no fechamento conta a carteira, o recorde e a meta", () => {
    const assets = [{ id: "1", name: "PETR4", ticker: "PETR4", qty: 10, value: 1100, changePct: 10, maturity: null, dividends: [] }];
    const list = run({ assets, record: 1000, goals: { net_worth: 1050 } }, "2027-01-12", "close");
    expect(kinds(list)).toEqual(expect.arrayContaining(["in_market", "in_move", "in_record", "in_goal"]));
  });
  it("driver fica calado para quem não ligou", () => {
    const day = { work_date: "2027-01-12", km: 100, earned: 200, spent: 50 };
    expect(kinds(run({ runs: [day] }, "2027-01-12", "evening"))).not.toContain("dr_day");
    expect(kinds(run({ runs: [day], driverOn: true }, "2027-01-12", "evening"))).toContain("dr_day");
  });
});

describe("eventos", () => {
  it("junta convites e escreve nos dois idiomas", () => {
    const n = newsNote([{ kind: "sh_invite", data: { name: "Spotify", who: "Bia" } }]);
    expect(n?.pt.title).toContain("Bia");
    expect(n?.en.title).toContain("Bia");
  });
  it("meta do dia batida e falta pouco", () => {
    expect(newsNote([{ kind: "dr_goal", data: { total: 210, goal: 200 } }])?.pt.title).toContain("batida");
    expect(newsNote([{ kind: "dr_goal", data: { total: 180, goal: 200 } }])?.pt.title).toContain("Falta pouco");
  });
  it("respeita os botões", () => {
    expect(pushWanted("sh_invite", ["sh_invite"], false)).toBe(false);
    expect(pushWanted("dr_goal", [], false)).toBe(false);
    expect(new Set(APP_KINDS).size).toBe(APP_KINDS.length);
  });
});

describe("+Share: pagamento que o dono confirma", () => {
  const say = (kind: string, data: Record<string, unknown>) => newsNote([{ kind, data: { name: "Spotify", ...data } }])!.pt;
  it("chama o dono para conferir só quando falta confirmar", () => {
    expect(say("sh_paid", { who: "Ana", check: true })).toEqual({ title: "Ana disse que pagou", body: "Spotify. Confira e confirme." });
    expect(say("sh_paid", { who: "Ana" })).toEqual({ title: "Ana pagou a parte", body: "Spotify" });
  });
  it("conta a resposta do dono para quem pagou", () => {
    expect(say("sh_ok", {}).title).toBe("Pagamento confirmado");
    expect(say("sh_no", {}).title).toBe("Seu pagamento não foi confirmado");
  });
});
