import { beforeEach, describe, expect, it } from "vitest";
import { clearSignupPhoto, cropSquare, keepPhoto, photoExt, readSignupPhoto, saveSignupPhoto } from "./signupPhoto";

const store = new Map<string, string>();
beforeEach(() => {
  store.clear();
  Object.defineProperty(globalThis, "localStorage", { configurable: true, value: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) } });
});

describe("foto do cadastro", () => {
  it("recorta o meio da foto em um quadrado, sem esticar nem aumentar", () => {
    expect(cropSquare(4000, 3000, 640)).toEqual({ x: 500, y: 0, side: 3000, out: 640 });
    expect(cropSquare(900, 1600, 640)).toEqual({ x: 0, y: 350, side: 900, out: 640 });
    expect(cropSquare(200, 200, 640)).toEqual({ x: 0, y: 0, side: 200, out: 200 });
  });

  it("guarda a foto até a conta existir e some depois", () => {
    expect(readSignupPhoto()).toBeNull();
    expect(saveSignupPhoto("data:image/jpeg;base64,AAAA")).toBe(true);
    expect(readSignupPhoto()).toBe("data:image/jpeg;base64,AAAA");
    clearSignupPhoto();
    expect(readSignupPhoto()).toBeNull();
  });
  it("ignora o que não for uma foto", () => {
    store.set("maisctrl_onboarding_photo", "javascript:alert(1)");
    expect(readSignupPhoto()).toBeNull();
  });
  it("sem espaço no navegador, avisa em vez de quebrar o cadastro", () => {
    localStorage.setItem = () => { throw new Error("QuotaExceededError"); };
    expect(saveSignupPhoto("data:image/jpeg;base64,AAAA")).toBe(false);
  });

  it("não troca a foto de quem já tinha conta e entrou pelo Google", () => {
    const now = Date.parse("2026-12-30T12:00:00Z");
    expect(keepPhoto("https://x/foto.jpg", "2026-01-01T00:00:00Z", now)).toBe(true);
    // Conta nova: a foto do Google dá lugar à que a pessoa acabou de escolher.
    expect(keepPhoto("https://google/foto.jpg", "2026-12-30T11:59:00Z", now)).toBe(false);
    expect(keepPhoto(null, "2026-01-01T00:00:00Z", now)).toBe(false);
  });
  it("a extensão segue o tipo do arquivo", () => {
    expect(photoExt("image/jpeg")).toBe("jpeg");
    expect(photoExt("image/webp")).toBe("webp");
  });
});
