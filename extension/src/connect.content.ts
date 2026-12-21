// Roda só no site do +Ctrl. Recebe a chave que o painel envia ao clicar em "Conectar extensão".
import { setToken } from "./storage";

window.addEventListener("message", async (event) => {
  if (event.source !== window || event.origin !== window.location.origin) return;
  const data = event.data as { type?: string; token?: unknown } | null;
  if (data?.type !== "maisctrl-extension-token") return;
  if (typeof data.token !== "string" || !/^mce_[A-Za-z0-9_-]{20,}$/.test(data.token)) return;
  await setToken(data.token);
  window.postMessage({ type: "maisctrl-extension-connected" }, window.location.origin);
});
