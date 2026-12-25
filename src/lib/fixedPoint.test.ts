import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const gps = (lat: number, accuracy = 20) => ({ lat, lng: -46.63, accuracy });
const casa = { lat: -23.552, lng: -46.632 };
const abrir = async () => { vi.resetModules(); return import("./fixedPoint"); };

describe("ponto arrastado", () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => localStorage.clear());
  it("continua valendo ao abrir de novo, enquanto o aparelho errar no mesmo lugar", async () => {
    const a = await abrir();
    expect(a.settle(gps(-23.55))).toEqual(gps(-23.55));
    a.dragTo(casa);
    const b = await abrir();
    expect(b.settle(gps(-23.55))).toEqual({ ...casa, accuracy: 0 });
    expect(b.settle(gps(-23.5505))).toEqual({ ...casa, accuracy: 0 });
  });
  it("não vale em outro lugar, e volta a valer na volta", async () => {
    const a = await abrir();
    a.settle(gps(-23.55)); a.dragTo(casa);
    expect(a.settle(gps(-23.6))).toEqual(gps(-23.6));
    expect(a.settle(gps(-23.55))).toMatchObject(casa);
  });
  it("guarda um acerto por lugar, e arrastar de novo troca", async () => {
    const a = await abrir();
    a.settle(gps(-23.55)); a.dragTo(casa);
    a.settle(gps(-23.6)); a.dragTo({ lat: -23.603, lng: -46.63 });
    a.dragTo({ lat: -23.602, lng: -46.63 });
    expect(a.settle(gps(-23.6))).toMatchObject({ lat: -23.602 });
    expect(a.settle(gps(-23.55))).toMatchObject(casa);
    expect(JSON.parse(localStorage.getItem("ctrl.place.fixed")!)).toHaveLength(2);
  });
  it("sinal de rede: o GPS que chega depois decide", async () => {
    const a = await abrir();
    a.settle(gps(-23.55, 3000)); a.dragTo(casa);
    expect(a.settle(gps(-23.55, 3000))).toMatchObject(casa);
    expect(a.settle({ ...casa, accuracy: 15 })).toMatchObject({ ...casa, accuracy: 0 });
    expect(a.settle(gps(-23.57, 15))).toMatchObject({ lat: -23.57 });
  });
  it("arrastado antes do primeiro sinal, espera por ele", async () => {
    const a = await abrir();
    a.dragTo(casa);
    expect(a.settle(gps(-23.55))).toMatchObject(casa);
  });
});
