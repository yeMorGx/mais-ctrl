import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useMyPlace } from "./useMyPlace";

type Got = ReturnType<typeof useMyPlace>;
const spot = { coords: { latitude: -23.55, longitude: -46.63, accuracy: 30 } };
let root: Root;
const open = async (permission: string | null, answer: "ok" | 1 | 3) => {
  const ask = vi.fn((ok: (p: typeof spot) => void, no: (e: object) => void) => (answer === "ok" ? ok(spot) : no({ code: answer, PERMISSION_DENIED: 1 })));
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("navigator", { geolocation: { getCurrentPosition: ask }, permissions: permission ? { query: async () => ({ state: permission }) } : undefined });
  const seen: { now: Got } = { now: null as unknown as Got };
  const Probe = () => { seen.now = useMyPlace(); return null; };
  root = createRoot(document.createElement("div"));
  await act(async () => { root.render(createElement(Probe)); });
  return { seen, ask };
};

describe("onde a pessoa está", () => {
  afterEach(() => { act(() => root.unmount()); vi.unstubAllGlobals(); });
  it("não pergunta sozinho: só quando a pessoa toca", async () => {
    const { seen, ask } = await open("prompt", "ok");
    expect(ask).not.toHaveBeenCalled();
    expect(seen.now).toMatchObject({ me: null, checking: false });
    await act(async () => { await seen.now.locate(); });
    expect(seen.now).toMatchObject({ me: { lat: -23.55, lng: -46.63, accuracy: 30 }, asking: false });
  });
  it("quem já permitiu é achado ao abrir", async () => {
    const { seen } = await open("granted", "ok");
    expect(seen.now).toMatchObject({ me: { lat: -23.55 }, checking: false });
  });
  it("separa permissão negada de sinal que não veio, e funciona sem a API de permissões", async () => {
    const denied = await open("denied", 1);
    let got: unknown;
    await act(async () => { got = await denied.seen.now.locate(); });
    expect(got).toBe("denied");
    expect(denied.seen.now).toMatchObject({ me: null, asking: false });
    act(() => root.unmount());
    const late = await open(null, 3);
    expect(late.seen.now.checking).toBe(false);
    await act(async () => { got = await late.seen.now.locate(); });
    expect(got).toBe("error");
  });
});
