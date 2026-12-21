/** Entrega a chave à +Ctrl Extension nesta aba. true só quando a extensão confirma que guardou. */
export function deliverToken(token: string, timeoutMs = 2000): Promise<boolean> {
  return new Promise((resolve) => {
    const finish = (ok: boolean) => {
      window.clearTimeout(timer);
      window.removeEventListener("message", onMessage);
      resolve(ok);
    };
    const onMessage = (e: MessageEvent) => {
      if (e.source !== window || e.origin !== window.location.origin) return;
      if (e.data?.type === "maisctrl-extension-connected") finish(true);
    };
    const timer = window.setTimeout(() => finish(false), timeoutMs);
    window.addEventListener("message", onMessage);
    window.postMessage({ type: "maisctrl-extension-token", token }, window.location.origin);
  });
}
