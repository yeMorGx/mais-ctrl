import { describe, expect, it } from "vitest";
import { isTogether, seenText, shouldSend, spotOf, togetherOf, type Where } from "./where";

const row = (user_id: string, lat: number | null = null): Where => ({ user_id, lat, lng: lat, accuracy: lat === null ? null : 10, seen_at: lat === null ? null : "2026-12-25T12:00:00Z" });
const at = Date.parse("2026-12-25T12:00:00Z");
const praca = { lat: -23.55, lng: -46.65, accuracy: 10 };

describe("localização do casal", () => {
  it("só fica completa quando os dois ligam", () => {
    expect(togetherOf([], "eu")).toBe("none");
    expect(togetherOf([row("par")], "eu")).toBe("asked");
    expect(togetherOf([row("eu", 1)], "eu")).toBe("waiting");
    expect(togetherOf([row("eu", 1), row("par", 1)], "eu")).toBe("both");
  });
  it("ligada sem posição não vira ponto no mapa", () => {
    expect(spotOf(row("par"))).toBeNull();
    expect(spotOf(undefined)).toBeNull();
    expect(spotOf(row("par", 1))).toMatchObject({ lat: 1, lng: 1, accuracy: 10 });
  });
  it("diz há quanto tempo é a posição", () => {
    expect(seenText("2026-12-25T12:00:00Z", at + 60_000)).toBe("agora");
    expect(seenText("2026-12-25T12:00:00Z", at + 12 * 60_000)).toBe("há 12 min");
    expect(seenText("2026-12-25T12:00:00Z", at + 185 * 60_000)).toBe("há 3 h");
    expect(seenText("2026-12-25T12:00:00Z", at - 5_000)).toBe("agora");
  });
  it("reconhece quando estão juntos", () => {
    expect(isTogether(praca, { ...praca, lat: -23.5505 })).toBe(true);
    expect(isTogether(praca, { ...praca, lat: -23.56 })).toBe(false);
    // Sinal péssimo não vira "juntos" a quarteirões de distância.
    expect(isTogether({ ...praca, accuracy: 5000 }, { ...praca, lat: -23.555, accuracy: 5000 })).toBe(false);
  });
  it("não manda posição à toa", () => {
    const last = { ...praca, at };
    expect(shouldSend(null, praca, at)).toBe(true);
    expect(shouldSend(last, { ...praca, lat: -23.6 }, at + 5_000)).toBe(false);
    expect(shouldSend(last, praca, at + 30_000)).toBe(false);
    expect(shouldSend(last, { ...praca, lat: -23.551 }, at + 30_000)).toBe(true);
    expect(shouldSend(last, praca, at + 121_000)).toBe(true);
    expect(shouldSend(last, { ...praca, lat: -23.7, accuracy: 3000 }, at + 130_000)).toBe(false);
  });
});
