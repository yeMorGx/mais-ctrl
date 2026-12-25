import { describe, expect, it } from "vitest";
import { fallsOn, monthGrid, nextStart, remindersFor, weekStart, type Remindable } from "./calendar";
import { reminderContent, reminderSubject } from "../couple-reminders/email";

const item = (p: Partial<Remindable> = {}): Remindable => ({ id: "a", kind: "event", title: "Dentista", starts_on: "2026-12-26", repeats: "none", to: ["u1", "u2"], leads: [1], ...p });

describe("calendário do casal", () => {
  it("sabe em que dias cada repetição cai", () => {
    const on = (starts_on: string, repeats: Remindable["repeats"], day: string, ends_on?: string) => fallsOn({ starts_on, repeats, ends_on }, day);
    expect([on("2026-12-20", "none", "2026-12-22", "2026-12-23"), on("2026-12-20", "none", "2026-12-24", "2026-12-23")]).toEqual([true, false]);
    expect([on("2026-12-20", "weekly", "2027-01-03"), on("2026-12-20", "weekly", "2027-01-04"), on("2026-12-20", "weekly", "2026-12-13")]).toEqual([true, false, false]);
    expect([on("2026-10-31", "monthly", "2027-02-28"), on("2026-10-31", "monthly", "2026-12-30")]).toEqual([true, false]);
    expect([on("2024-02-29", "yearly", "2027-02-28"), on("2024-02-29", "yearly", "2028-02-28"), on("2024-02-29", "yearly", "2028-02-29")]).toEqual([true, false, true]);
  });
  it("monta a folha do mês com semanas inteiras", () => {
    const g = monthGrid("2026-12-01");
    expect([g[0], g[g.length - 1], g.length]).toEqual(["2026-11-29", "2027-01-02", 35]);
    expect(monthGrid("2026-02-01")).toHaveLength(28);
    expect([weekStart("2026-12-27"), weekStart("2026-12-28")]).toEqual(["2026-12-21", "2026-12-28"]);
  });
  it("não avisa de novo o começo de uma viagem que já começou", () => expect(nextStart({ starts_on: "2026-12-20", ends_on: "2026-12-28", repeats: "none" }, "2026-12-25", 7)).toBeNull());
});

describe("avisos por e-mail", () => {
  const today = "2026-12-25";
  it("avisa cada pessoa no dia certo", () => {
    expect(remindersFor([item()], today).map((r) => [r.user, r.days, r.key])).toEqual([["u1", 1, "event:a:2026-12-26:1"], ["u2", 1, "event:a:2026-12-26:1"]]);
    expect(remindersFor([item({ starts_on: "2026-12-28" }), item({ leads: [] }), item({ starts_on: "2026-12-24" })], today)).toEqual([]);
  });
  it("o que foi marcado em cima da hora ainda é avisado, com a mesma chave", () => expect(remindersFor([item({ starts_on: today, to: ["u1"] })], today)[0]).toMatchObject({ days: 0, key: "event:a:2026-12-25:1" }));
  it("data avisa uma semana e um dia antes, com chaves diferentes", () => {
    const d = item({ kind: "date", starts_on: "1995-01-01", repeats: "yearly", to: ["u1"], leads: [7, 1] });
    expect(remindersFor([d], today)[0].key).toBe("date:a:2027-01-01:7");
    expect(remindersFor([d], "2026-12-29")[0].key).toBe("date:a:2027-01-01:7");
    expect(remindersFor([d], "2026-12-31")[0].key).toBe("date:a:2027-01-01:1");
  });
  it("escreve o assunto e protege o texto do casal", () => {
    const list = remindersFor([item({ to: ["u1"], title: "<b>Oi</b>", at_time: "20:00:00" })], today);
    expect(reminderSubject(list)).toBe("Amanhã, às 20:00: <b>Oi</b>");
    const html = reminderContent(list, (s) => String(s).replace(/</g, "&lt;"));
    expect(html).toContain("&lt;b>Oi");
    expect(html).toContain("Amanhã, sábado, às 20:00");
  });
});
