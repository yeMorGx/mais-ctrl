import { afterEach, describe, expect, it, vi } from "vitest";
import { sendFiles, sendText } from "./shareFiles";

const files = [new File(["a"], "resumo.pdf", { type: "application/pdf" })];
const setup = (x: Record<string, unknown>) => { for (const [k, value] of Object.entries(x)) Object.defineProperty(navigator, k, { value, configurable: true }); };
afterEach(() => { setup({ share: undefined, canShare: undefined, clipboard: undefined }); vi.restoreAllMocks(); });

describe("mandar arquivos", () => {
  it("usa o compartilhar do aparelho", async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    setup({ share, canShare: () => true });
    expect(await sendFiles(files, "Junho")).toBe("shared");
    expect(share).toHaveBeenCalledWith({ files, text: "Junho" });
  });
  it("fechar o compartilhar não conta como enviado", async () => {
    setup({ share: vi.fn().mockRejectedValue(new DOMException("x", "AbortError")), canShare: () => true });
    expect(await sendFiles(files, "")).toBe("cancelled");
  });
  it("sem suporte, baixa cada arquivo", async () => {
    const names: string[] = [];
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) { names.push(this.download); });
    URL.createObjectURL = () => "blob:x"; URL.revokeObjectURL = () => {};
    expect(await sendFiles(files, "")).toBe("downloaded");
    expect(names).toEqual(["resumo.pdf"]);
  });
  it("erro de verdade sobe para a tela", async () => {
    setup({ share: vi.fn().mockRejectedValue(new DOMException("x", "NotAllowedError")), canShare: () => true });
    await expect(sendFiles(files, "")).rejects.toMatchObject({ name: "NotAllowedError" });
  });
  it("texto: compartilha ou copia", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    setup({ clipboard: { writeText } });
    expect(await sendText("oi")).toBe("copied");
    expect(writeText).toHaveBeenCalledWith("oi");
  });
});
