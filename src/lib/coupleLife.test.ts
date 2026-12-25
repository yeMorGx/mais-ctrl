import { describe, expect, it } from "vitest";
import { cleanUrl, drawPool, moments, nextTime, outingsIn, pick, placeState, reminder, type CoupleLife, type Outing, type Place, type PlaceVote } from "./coupleLife";

const place = (p: Partial<Place> = {}): Place => ({ id: "p", created_by: "ana", name: "Cantina", kind: "eat", url: null, instagram: null, price: 120, note: null, image_path: null, lat: null, lng: null, address: null, visited_on: null, rating: null, again: null, created_at: "", ...p });
const vote = (member_id: string, want: boolean, place_id = "p"): PlaceVote => ({ id: member_id + place_id, place_id, member_id, want });
const life = (p: Partial<CoupleLife> = {}): CoupleLife => ({ wishes: [], plans: [], places: [], votes: [], outings: [], dates: [], events: [], homes: [], budget: null, ...p });
const outing = (scheduled_on: string, amount: number | null): Outing => ({ id: scheduled_on, place_id: null, title: "x", scheduled_on, at_time: null, amount, payer: null, done_at: null });

describe("datas", () => {
  it("todo ano: hoje conta, ontem vai para o ano que vem", () => {
    expect(nextTime("1998-12-25", true, "2026-12-25")).toBe("2026-12-25");
    expect(nextTime("1998-12-24", true, "2026-12-25")).toBe("2027-12-24");
  });
  it("29 de fevereiro cai em 28 no ano comum", () => {
    expect(nextTime("2000-02-29", true, "2027-01-01")).toBe("2027-02-28");
    expect(nextTime("2000-02-29", true, "2028-01-01")).toBe("2028-02-29");
  });
  it("data única que passou some, e a lista vem em ordem", () => {
    const own = (id: string, day: string, yearly: boolean) => ({ id, member_id: null, title: id, day, yearly });
    const list = moments([own("foi", "2026-01-01", false), own("vem", "2027-01-10", false)], "2022-02-01", [{ id: "n", title: "Natal", day: "12-25" }], "2026-12-20");
    expect(list.map((m) => [m.id, m.days])).toEqual([["n", 5], ["vem", 21], ["together", 43]]);
  });
  it("faixas do aviso", () => expect([0, 1, 7, 8, 30, 31].map(reminder)).toEqual(["today", "day", "week", "month", "month", null]));
});

describe("lugares", () => {
  it("só dá match com os dois querendo", () => {
    expect(placeState(place(), [vote("ana", true), vote("bia", true)], "ana").match).toBe(true);
    expect(placeState(place(), [vote("ana", false), vote("bia", true)], "ana").match).toBe(false);
    expect(placeState(place(), [vote("bia", true)], "ana")).toEqual({ mine: null, other: true, match: false });
  });
});

describe("encontros", () => {
  it("soma só o mês e mostra o que sobra", () => {
    const list = [outing("2026-12-02", 80), outing("2026-12-30", null), outing("2027-01-02", 500)];
    expect(outingsIn(list, 300, "2026-12-01")).toMatchObject({ used: 80, left: 220 });
    expect(outingsIn(list, null, "2026-12-01").left).toBeNull();
  });
  it("respeita o filtro, o voto e o que já foi visitado", () => {
    const l = life({ places: [place(), place({ id: "caro", price: 900 }), place({ id: "foi", visited_on: "2026-01-01" }), place({ id: "nao" }), place({ id: "gratis", price: 0 })], votes: [vote("ana", true), vote("bia", true), vote("ana", false, "nao")] });
    const ids = (mode: "any" | "free" | "fits", left: number | null) => drawPool(l, "ana", mode, left).filter((x) => x.place).map((x) => x.id);
    expect(ids("fits", 200)).toEqual(["p", "p", "p", "gratis"]);
    expect(ids("free", null)).toEqual(["gratis"]);
    expect(ids("any", null)).toEqual(["p", "p", "p", "caro", "gratis"]);
  });
  it("não repete o último sorteado", () => {
    const pool = drawPool(life(), "ana", "free", null);
    expect(pick(pool, pool[0].id, () => 0)?.id).toBe(pool[1].id);
    expect(pick([pool[0]], pool[0].id)?.id).toBe(pool[0].id);
    expect(pick([], null)).toBeNull();
  });
});

it("só aceita link de site", () => {
  expect(cleanUrl("loja.com.br/tenis")).toBe("https://loja.com.br/tenis");
  expect([cleanUrl("javascript:alert(1)"), cleanUrl("qualquer coisa"), cleanUrl("")]).toEqual([null, null, null]);
});
