export const download = (file: File) => {
  const url = URL.createObjectURL(file), a = document.createElement("a");
  a.href = url; a.download = file.name; a.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
};
const cancelled = (e: unknown) => (e as Error | null)?.name === "AbortError";

/** Manda pelo compartilhar do aparelho. Onde ele não existe, baixa. */
export const sendFiles = async (files: File[], text: string): Promise<"shared" | "downloaded" | "cancelled"> => {
  if (typeof navigator.canShare !== "function" || !navigator.canShare({ files })) { files.forEach(download); return "downloaded"; }
  try { await navigator.share({ files, text }); return "shared"; }
  catch (e) { if (cancelled(e)) return "cancelled"; throw e; }
};

export const sendText = async (text: string): Promise<"shared" | "copied" | "cancelled"> => {
  if (typeof navigator.share !== "function") { await navigator.clipboard.writeText(text); return "copied"; }
  try { await navigator.share({ text }); return "shared"; }
  catch (e) { if (cancelled(e)) return "cancelled"; throw e; }
};
