import { handle, sessionKey, sessionValue } from "./backend";

/**
 * Liga o /demo. Roda antes de o app carregar (main.tsx importa este arquivo primeiro).
 * Fora de /demo não faz nada: o app real segue igual.
 */
export const isDemo = typeof window !== "undefined" && window.location.pathname.replace(/\/$/, "").startsWith("/demo");

if (isDemo) {
  const realFetch = window.fetch.bind(window);
  const supaHost = (() => { try { return new URL(import.meta.env.VITE_SUPABASE_URL as string).host; } catch { return ""; } })();
  // Chamadas de cotação e de terceiros não saem do navegador no demo.
  const BLOCK = /(^|\.)(binance\.com|brapi\.dev|coingecko\.com|google-analytics\.com|googletagmanager\.com)$/;

  window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(typeof input === "string" ? input : input instanceof URL ? input.href : input.url, window.location.href);
    if (url.host === supaHost || url.hostname.endsWith(".supabase.co")) {
      const res = await handle(url, init, input);
      if (res) return res;
    }
    if (BLOCK.test(url.hostname)) return new Response("{}", { status: 404, headers: { "Content-Type": "application/json" } });
    return realFetch(input, init);
  };

  // Cotações ao vivo (Binance) não conectam no demo: o cliente fica quieto, sem preço real.
  // Links do painel levam para /dashboard (a área real). No demo, tudo fica dentro de /demo.
  const DEMO_PREFIX = "/demo";
  const keepInDemo = (url: unknown) => {
    if (typeof url !== "string") return url;
    if (url === "/dashboard" || url.startsWith("/dashboard?") || url.startsWith("/dashboard/") || url.startsWith("/dashboard#")) return DEMO_PREFIX + url.slice("/dashboard".length);
    return url;
  };
  const push = history.pushState.bind(history), replace = history.replaceState.bind(history);
  history.pushState = (state, title, url) => push(state, title, keepInDemo(url) as string | URL | null | undefined);
  history.replaceState = (state, title, url) => replace(state, title, keepInDemo(url) as string | URL | null | undefined);

  const RealWS = window.WebSocket;
  window.WebSocket = class extends EventTarget {
    readyState = 0; binaryType = "blob"; bufferedAmount = 0; extensions = ""; protocol = ""; url: string;
    onopen = null; onmessage = null; onclose = null; onerror = null;
    constructor(url: string | URL, protocols?: string | string[]) {
      super();
      this.url = String(url);
      if (!/binance\.com/.test(this.url)) return new RealWS(url, protocols) as any;
    }
    send() {} close() {}
  } as unknown as typeof WebSocket;

  const getItem = Storage.prototype.getItem;
  Storage.prototype.getItem = function (key: string) {
    if (sessionKey.test(key)) return sessionValue();
    // Avisos já vistos e o ticket do plano não aparecem no demo.
    if (/(dismissed|seen|planTicket|privacy-news|free-year)/.test(key)) return "1";
    return getItem.call(this, key);
  };
  // A sessão falsa não fica salva; preferências (idioma, privacidade) continuam funcionando.
  const setItem = Storage.prototype.setItem;
  Storage.prototype.setItem = function (key: string, value: string) {
    if (sessionKey.test(key)) return; // a sessão do demo nunca fica salva
    return setItem.call(this, key, value);
  };
}
