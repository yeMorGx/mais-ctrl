import { afterEach, describe, expect, it, vi } from "vitest";
import { deviceOf, hasPhone, lastSeen, onComputer, type Device } from "./devices";

const MOTO = "Mozilla/5.0 (Linux; Android 10; moto g(7) Build/QPUS30.52-16-2-13; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/159.0.8154.1 Mobile Safari/537.36";
const CHROME = "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Mobile Safari/537.36";
const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.2 Mobile/15E148 Safari/604.1";
const OPERA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36 OPR/142.0.0.0";
const now = Date.parse("2026-12-29T12:00:00Z");
const device = (agent: string | null, days = 0): Device => ({ id: agent ?? "x", agent, created_at: "2026-01-01T00:00:00Z", seen_at: new Date(now - days * 86_400_000).toISOString(), current: false });

describe("aparelhos conectados", () => {
  afterEach(() => vi.unstubAllGlobals());
  it.each([
    [MOTO, "app", "moto g(7)", "App +Ctrl"],
    ["Mozilla/5.0 (Linux; Android 14; SM-S911B; wv) AppleWebKit/537.36 Version/4.0 Chrome/120 Mobile Safari/537.36", "app", "SM-S911B", "App +Ctrl"],
    [CHROME, "phone", "Celular Android", "Chrome"],
    [IPHONE, "phone", "iPhone", "Safari"],
    [IPHONE.replace("Version/27.2", "CriOS/159.0"), "phone", "iPhone", "Chrome"],
    ["Expo/1017909 CFNetwork/3896.200.61 Darwin/27.2.0", "app", "iPhone", "App +Ctrl"],
    [OPERA, "computer", "Windows", "Opera"],
    ["Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:162.0) Gecko/20100101 Firefox/162.0", "computer", "Windows", "Firefox"],
    ["Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17 Safari/605.1.15", "computer", "Mac", "Safari"],
  ])("lê %s", (agent, kind, name, via) => expect(deviceOf(agent)).toEqual({ kind, name, via }));
  it("não inventa o que não conhece", () => expect(deviceOf(null)).toEqual({ kind: "computer", name: "Outro aparelho", via: null }));

  it("conta como celular o app e o iPhone, não o navegador do Android", () => {
    expect(hasPhone([device(MOTO)], now)).toBe(true);
    expect(hasPhone([device(IPHONE)], now)).toBe(true);
    expect(hasPhone([device(CHROME), device(OPERA)], now)).toBe(false);
  });
  it("app parado há mais de 30 dias não conta", () => expect(hasPhone([device(MOTO, 31)], now)).toBe(false));

  it("diz quando foi usado", () => {
    expect(lastSeen(device(MOTO).seen_at, now)).toBe("Usado hoje");
    expect(lastSeen(device(MOTO, 1).seen_at, now)).toBe("Usado ontem");
    expect(lastSeen(device(MOTO, 9).seen_at, now)).toBe("Usado há 9 dias");
  });
  it("sabe se a tela é de computador", () => {
    vi.stubGlobal("navigator", { userAgent: OPERA, platform: "Win32", maxTouchPoints: 10 });
    expect(onComputer()).toBe(true);
    vi.stubGlobal("navigator", { userAgent: CHROME, platform: "Linux", maxTouchPoints: 5 });
    expect(onComputer()).toBe(false);
    vi.stubGlobal("navigator", { userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)", platform: "MacIntel", maxTouchPoints: 5 });
    expect(onComputer()).toBe(false);
  });
});
