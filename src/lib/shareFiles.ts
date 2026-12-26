export const download = (file: File) => {
  const url = URL.createObjectURL(file), a = document.createElement("a");
  a.href = url; a.download = file.name; a.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
};
/** O Chrome recusa mais de 10 arquivos ou mais de 50 MB por vez, com o mesmo erro de quem precisa tocar de novo. */
const tooMuch = (files: File[]) => files.length > 10 || files.reduce((t, f) => t + f.size, 0) > 50 * 1024 * 1024;
const cancelled = (e: unknown) => (e as Error | null)?.name === "AbortError";

/** Manda pelo compartilhar do aparelho. Onde ele não existe ou não aguenta, baixa. */
export const sendFiles = async (files: File[], text: string): Promise<"shared" | "downloaded" | "cancelled"> => {
  if (tooMuch(files) || typeof navigator.canShare !== "function" || !navigator.canShare({ files })) { files.forEach(download); return "downloaded"; }
  try { await navigator.share({ files, text }); return "shared"; }
  catch (e) { if (cancelled(e)) return "cancelled"; throw e; }
};

export const sendText = async (text: string): Promise<"shared" | "copied" | "cancelled"> => {
  if (typeof navigator.share !== "function") { await navigator.clipboard.writeText(text); return "copied"; }
  try { await navigator.share({ text }); return "shared"; }
  catch (e) { if (cancelled(e)) return "cancelled"; throw e; }
};
