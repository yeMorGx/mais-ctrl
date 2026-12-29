import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Couple } from "@/hooks/useCouple";

const sent = vi.fn(), rpc = vi.fn();
vi.mock("@/hooks/useAuth", () => ({ useAuth: () => ({ user: USER }) }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { rpc: (...a: unknown[]) => rpc(...a), from: () => ({ update: (row: object) => ({ eq: async () => { sent(row); return { error: null }; } }) }) } }));
const USER = { id: "eu" };
const couple = { id: "c", owner_id: "eu", partner_id: "par", status: "active" } as Couple;
const on = (id: string) => ({ user_id: id, lat: null, lng: null, accuracy: null, seen_at: null });

let root: Root, move: (lat: number, accuracy?: number) => Promise<void>;
const PHONE = "Mozilla/5.0 (Linux; Android 10; K) Mobile", PC = "Mozilla/5.0 (Windows NT 10.0; Win64; x64)";
const open = async (rows: object[], permission: string, userAgent = PHONE) => {
  const { useWhereSender } = await import("./useWhere");
  rpc.mockResolvedValue({ data: rows, error: null });
  let got: (p: object) => void = () => undefined;
  const watch = vi.fn((ok: typeof got) => { got = ok; return 7; }), clear = vi.fn();
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("navigator", { userAgent, onLine: true, geolocation: { watchPosition: watch, clearWatch: clear }, permissions: { query: async () => ({ state: permission }) } });
  move = (lat, accuracy = 10) => act(async () => { got({ coords: { latitude: lat, longitude: -46.63, accuracy } }); await vi.advanceTimersByTimeAsync(5); });
  const Probe = () => { useWhereSender(couple); return null; };
  root = createRoot(document.createElement("div"));
  await act(async () => { root.render(createElement(QueryClientProvider, { client: new QueryClient({ defaultOptions: { queries: { retry: false } } }) }, createElement(Probe))); });
  await act(async () => { await vi.advanceTimersByTimeAsync(50); });
  return { watch, clear };
};

describe("envio da localização para o par", () => {
  beforeEach(() => { vi.useFakeTimers(); vi.resetModules(); });
  afterEach(() => { act(() => root.unmount()); vi.unstubAllGlobals(); vi.useRealTimers(); sent.mockReset(); rpc.mockReset(); });
  it("não lê o aparelho de quem não ligou, mesmo se o par ligou", async () => {
    const { watch } = await open([on("par")], "granted");
    expect(watch).not.toHaveBeenCalled();
  });
  it("não faz o navegador perguntar sozinho", async () => {
    const { watch } = await open([on("eu")], "prompt");
    expect(watch).not.toHaveBeenCalled();
  });
  const phone = (minutes: number) => ({ ...on("eu"), lat: -23.5, lng: -46.6, accuracy: 10, seen_at: new Date(Date.now() - minutes * 60_000).toISOString(), always: true });
  it("não manda por cima do celular que está mandando com o app fechado", async () => {
    const { watch } = await open([phone(3), on("par")], "granted");
    expect(watch).not.toHaveBeenCalled();
  });
  it("o computador nunca manda a posição", async () => {
    const { watch } = await open([on("eu"), on("par")], "granted", PC);
    expect(watch).not.toHaveBeenCalled();
  });
  it("volta a mandar quando o celular fica mudo", async () => {
    const { watch } = await open([phone(20), on("par")], "granted");
    expect(watch).toHaveBeenCalled();
  });
  it("manda ao abrir, ao andar e de tempos em tempos parado, e para ao sair", async () => {
    const { clear } = await open([on("eu"), on("par")], "granted");
    await move(-23.55);
    expect(sent).toHaveBeenLastCalledWith({ lat: -23.55, lng: -46.63, accuracy: 10 });
    await act(async () => { await vi.advanceTimersByTimeAsync(20_000); });
    await move(-23.55001);
    expect(sent).toHaveBeenCalledTimes(1);
    await move(-23.56);
    expect(sent).toHaveBeenCalledTimes(2);
    await act(async () => { await vi.advanceTimersByTimeAsync(245_000); });
    expect(sent.mock.calls.length).toBeGreaterThanOrEqual(3);
    act(() => root.unmount());
    expect(clear).toHaveBeenCalledWith(7);
    const total = sent.mock.calls.length;
    await vi.advanceTimersByTimeAsync(300_000);
    expect(sent).toHaveBeenCalledTimes(total);
    root = createRoot(document.createElement("div"));
  });
});
