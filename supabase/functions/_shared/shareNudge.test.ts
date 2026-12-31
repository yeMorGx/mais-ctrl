import { describe, expect, it } from "vitest";
import { nudge, nudgeNote, type NudgeFacts } from "./shareNudge";

const base: NudgeFacts = {
  caller: "dono", today: "2027-01-06",
  sub: { user_id: "dono", name: "Spotify", renewal_date: "2026-03-05", frequency: "monthly", is_active: true, created_at: "2026-03-01T00:00:00Z" },
  partner: { id: "p1", user_id: "ana", status: "active", value: 11.9, created_at: "2026-03-02T00:00:00Z" }, paidMonths: [],
};
const change = (o: { sub?: object; partner?: object } & Partial<Omit<NudgeFacts, "sub" | "partner">>): NudgeFacts => ({ ...base, ...o, sub: { ...base.sub, ...o.sub }, partner: { ...base.partner, ...o.partner } });

describe("avisar quem não pagou", () => {
  it("o dono avisa quem está atrasado, uma vez por dia", () => {
    expect(nudge(base)).toEqual({ ok: true, due: "2027-01-05", key: "nudge:p1:2027-01-06" });
  });
  it("só o dono avisa, e nunca a si mesmo", () => {
    expect(nudge({ ...base, caller: "ana" })).toMatchObject({ ok: false, status: 404 });
    expect(nudge(change({ partner: { user_id: "dono" } }))).toMatchObject({ ok: false, status: 400 });
  });
  it("quem não tem conta ou não entrou não recebe", () => {
    expect(nudge(change({ partner: { user_id: null } }))).toMatchObject({ ok: false });
    expect(nudge(change({ partner: { status: "pending" } }))).toMatchObject({ ok: false });
    expect(nudge(change({ sub: { is_active: false } }))).toMatchObject({ ok: false });
  });
  it("não avisa antes do vencimento, nem quem pagou, nem quem não deve", () => {
    expect(nudge({ ...base, today: "2027-01-05" })).toMatchObject({ ok: false, status: 409 });
    expect(nudge({ ...base, paidMonths: ["2027-01-01"] })).toMatchObject({ ok: false, status: 409 });
    expect(nudge(change({ partner: { value: 0 } }))).toMatchObject({ ok: false, status: 409 });
  });
  it("diz o que falta pagar, nos dois idiomas", () => {
    const n = nudgeNote("Gabriel", "Spotify", 11.9, "2027-01-05", "s1");
    expect(n.pt).toEqual({ title: "Falta sua parte do Spotify", body: "Gabriel está esperando R$ 11,90, que venceu em 5 de janeiro." });
    expect(n.en.title).toBe("Your Spotify share is due");
    expect(n.path).toBe("/divididas");
  });
});
