import { describe, expect, it } from "vitest";
import { freeWeekendDay, itemsOn, moveTo, type CoupleEvent } from "./coupleCalendar";
import type { Outing } from "./coupleLife";

const event = (p: Partial<CoupleEvent> = {}): CoupleEvent => ({ id: "e", created_by: null, member_id: null, title: "Dentista", starts_on: "2026-12-26", ends_on: null, at_time: null, repeats: "none", place: null, note: null, remind: 1, ...p });
const outing = (p: Partial<Outing> = {}): Outing => ({ id: "o", place_id: null, title: "Jantar", scheduled_on: "2026-12-26", at_time: "20:00:00", amount: null, payer: null, done_at: null, ...p });

describe("calendário do casal", () => {
  it("junta tudo do dia, na ordem", () => {
    const life = { events: [event({ id: "a", title: "Cinema", at_time: "18:30:00" }), event({ id: "b", title: "Mudança" }), event({ id: "c", starts_on: "2026-12-12", repeats: "weekly", title: "Feira", at_time: "09:00:00" })], outings: [outing()] };
    const list = itemsOn("2026-12-26", life, [{ id: "d", title: "Aniversário", kind: "birthday", day: "1995-12-26", yearly: true }], [{ id: "x", title: "Luz", day: "2026-12-26", amount: 90, paid: false }]);
    expect(list.map((i) => i.title)).toEqual(["Aniversário", "Mudança", "Feira", "Cinema", "Jantar", "Luz"]);
    expect(list[3].time).toBe("18:30");
  });
  it("acha o próximo dia livre do fim de semana", () => {
    expect(freeWeekendDay({ events: [], outings: [] }, "2026-12-25")).toBe("2026-12-26");
    expect(freeWeekendDay({ events: [event({ ends_on: "2026-12-27" })], outings: [outing({ scheduled_on: "2027-01-02" })] }, "2026-12-25")).toBe("2027-01-03");
    expect(freeWeekendDay({ events: [event({ repeats: "weekly" }), event({ starts_on: "2026-12-27", repeats: "weekly" })], outings: [] }, "2026-12-25")).toBeNull();
  });
  it("muda de dia sem mudar a duração, mesmo pego pelo meio", () => {
    const trip = event({ ends_on: "2026-12-29" });
    expect(moveTo(trip, "2027-01-02")).toEqual({ starts_on: "2027-01-02", ends_on: "2027-01-05" });
    expect(moveTo(trip, "2026-12-30", "2026-12-28")).toEqual({ starts_on: "2026-12-28", ends_on: "2026-12-31" });
  });
});
