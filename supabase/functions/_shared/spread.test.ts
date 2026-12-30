import { describe, expect, it } from "vitest";
import type { Note } from "./push";
import { BANDS, bandOf, chance, coupleBand, dueBand, ORDER, plan, sendAt } from "./spread";
import { APP_KINDS } from "../_src/rules";

const note = (title: string, body = ""): Note => ({ pt: { title, body }, en: { title, body }, path: "/", tag: "t" });
const early = new Date("2027-01-12T10:59:00Z");
const minute = (iso: string) => { const d = new Date(Date.parse(iso) - 3 * 36e5); return d.getUTCHours() * 60 + d.getUTCMinutes(); };

describe("horário dos avisos", () => {
  it("as faixas não se encostam e ficam entre 8h e 20h30", () => {
    for (let i = 1; i < ORDER.length; i++) expect(BANDS[ORDER[i]][0] - BANDS[ORDER[i - 1]][1]).toBeGreaterThanOrEqual(30);
    expect(BANDS.early[0]).toBe(480); expect(BANDS.night[1]).toBe(1230);
  });
  it("cada pessoa cai em um minuto da faixa, que muda de um dia para o outro", () => {
    const people = Array.from({ length: 300 }, (_, i) => `pessoa-${i}`), times = people.map((p) => minute(sendAt("morning", p, "2027-01-12", early)));
    for (const t of times) { expect(t).toBeGreaterThanOrEqual(570); expect(t).toBeLessThan(690); }
    expect(new Set(times).size).toBeGreaterThan(90);
    expect(sendAt("morning", "a", "2027-01-12", early)).toBe(sendAt("morning", "a", "2027-01-12", early));
    expect(new Set(Array.from({ length: 10 }, (_, i) => minute(sendAt("morning", "a", `2027-01-${12 + i}`, early)))).size).toBeGreaterThan(5);
    expect(chance("a")).toBeGreaterThanOrEqual(0); expect(chance("a")).toBeLessThan(1);
  });
  it("se a rotina atrasar, o aviso sai na hora em vez de se perder", () => {
    const late = new Date("2027-01-12T20:00:00Z");
    expect(sendAt("early", "a", "2027-01-12", late)).toBe(late.toISOString());
  });
  it("separa por faixa e junta só o que é da mesma", () => {
    const list = [{ kind: "me_today", note: note("Hoje") }, { kind: "me_task", note: note("Tarefa") }, { kind: "me_tip", note: note("Dica") }];
    const out = plan(list, (a) => bandOf(a.kind), (l) => (l.length ? note(l.map((a) => a.note.pt.title).join("+")) : null), "u", "app", "2027-01-12", early);
    expect(out.map((q) => [q.key, q.note.pt.title])).toEqual([["app:early:2027-01-12", "Hoje+Tarefa"], ["app:night:2027-01-12", "Dica"]]);
    expect(out[0].send_at < out[1].send_at).toBe(true);
  });
  it("o que é hoje sai cedo e o que é amanhã sai no fim da tarde", () => {
    expect(coupleBand("birthday", note("Hoje é aniversário de Ana"))).toBe("early");
    expect(coupleBand("anniversary", note("Amanhã é aniversário de namoro"))).toBe("dusk");
    expect(coupleBand("birthday", note("Aniversário de Ana em 7 dias"))).toBe("afternoon");
    expect(coupleBand("bill", note("Luz vence hoje"))).toBe("morning");
    expect(coupleBand("bill", note("Luz vence amanhã"))).toBe("dusk");
    expect([-1, 0, 1, 2, 3, 7].map(dueBand)).toEqual(["morning", "morning", "dusk", "lunch", "lunch", "afternoon"]);
  });
  it("os tipos do dia usam mais de quatro faixas", () => expect(new Set(APP_KINDS.map(bandOf)).size).toBeGreaterThan(4));
});
