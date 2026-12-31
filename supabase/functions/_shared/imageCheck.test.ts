import { describe, expect, it } from "vitest";
import { ownImage, saysSafe } from "./imageCheck.ts";

describe("conferência de foto", () => {
  it("unsafe não é safe", () => {
    expect(saysSafe("unsafe")).toBe(false);
    expect(saysSafe("This is UNSAFE")).toBe(false);
    expect(saysSafe("not safe")).toBe(false);
    expect(saysSafe('"Safe".')).toBe(true);
    expect(saysSafe("")).toBe(false);
  });
  it("só confere foto do nosso armazenamento", () => {
    const base = "https://abc.supabase.co";
    expect(ownImage(`${base}/storage/v1/object/public/avatars/u/1.jpg`, base)).toBe(true);
    expect(ownImage("https://mau.com/storage/v1/object/public/x.jpg", base)).toBe(false);
    expect(ownImage(`${base}.mau.com/storage/v1/object/public/x.jpg`, base)).toBe(false);
    expect(ownImage(`${base}/storage/v1/object/public/../../../auth/v1/x`, base)).toBe(false);
    expect(ownImage(null, base)).toBe(false);
  });
});
