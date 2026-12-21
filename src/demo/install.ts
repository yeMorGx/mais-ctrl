import { handle, sessionKey, sessionValue } from "./backend";

/**
 * Liga o /demo. Roda antes de o app carregar (main.tsx importa este arquivo primeiro).
 * Fora de /demo não faz nada: o app real segue igual.
 *
 * Regra: o demo nunca toca no que é de verdade. Nada vai ao Supabase, e o que o app grava no
 * navegador fica só na memória (senão "Sair" no demo apagaria o login real da pessoa).
 */
export const inDemoPath = () => /^\/demo(\/|$)/.test(window.location.pathname);
export const isDemo = typeof window !== "undefined" && inDemoPath();

if (isDemo) {
  const realFetch = window.fetch.bind(window);
  const supaHost = (() => { try { return new URL(import.meta.env.VITE_SUPABASE_URL as string).host; } catch { return ""; } })();
  // Chamadas de cotação e de terceiros não saem do navegador no demo.
  const BLOCK = /(^|\.)(binance\.com|brapi\.dev|coingecko\.com|google-analytics\.com|googletagmanager\.com)$/;
  const refuse = (status: number, body = "{}") => new Response(body, { status, headers: { "Content-Type": "application/json" } });

  window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(typeof input === "string" ? input : input instanceof URL ? input.href : input.url, window.location.href);
    if (url.host === supaHost || url.hostname.endsWith(".supabase.co"))
      return (await handle(url, init, input)) ?? refuse(400, JSON.stringify({ message: "Indisponível na demonstração" }));
    if (BLOCK.test(url.hostname)) return refuse(404);
    return realFetch(input, init);
  };

  // Links do painel levam para /dashboard (a área real). No demo, tudo fica dentro de /demo.
  const keepInDemo = (url: string | URL | null | undefined) =>
    typeof url === "string" && /^\/dashboard([?/#]|$)/.test(url) ? "/demo" + url.slice("/dashboard".length) : url;
  const push = history.pushState.bind(history), replace = history.replaceState.bind(history);
  history.pushState = (state, title, url) => push(state, title, keepInDemo(url));
  history.replaceState = (state, title, url) => replace(state, title, keepInDemo(url));

  // Nenhuma conexão ao vivo: nem cotação, nem o Supabase de verdade.
  window.WebSocket = class extends EventTarget {
    static CONNECTING = 0; static OPEN = 1; static CLOSING = 2; static CLOSED = 3;
    readyState = 0; binaryType = "blob"; bufferedAmount = 0; extensions = ""; protocol = ""; url: string;
    onopen = null; onmessage = null; onclose = null; onerror = null;
    constructor(url: string | URL) { super(); this.url = String(url); }
    send() {} close() {}
  } as unknown as typeof WebSocket;
  // O login avisa as outras abas por aqui: a sessão falsa não pode chegar numa aba com o painel real.
  window.BroadcastChannel = class extends EventTarget {
    onmessage = null; onmessageerror = null;
    constructor(public name: string) { super(); }
    postMessage() {} close() {}
  } as unknown as typeof BroadcastChannel;

  // Armazenamento em memória. Só o idioma é o de verdade.
  const real = { get: Storage.prototype.getItem, set: Storage.prototype.setItem };
  const memory = new Map<string, string>([["mc:salary-visible", "1"]]);
  const shared = (key: string) => key === "mc:lang";
  Storage.prototype.getItem = function (key: string) {
    if (sessionKey.test(key)) return sessionValue();
    if (shared(key)) return real.get.call(this, key);
    // Avisos de novidade não aparecem por cima da demonstração.
    if (/(dismissed|privacy-news|free-year)/.test(key)) return "1";
    return memory.get(key) ?? null;
  };
  Storage.prototype.setItem = function (key: string, value: string) {
    if (shared(key)) return real.set.call(this, key, value);
    if (!sessionKey.test(key)) memory.set(key, String(value));
  };
  Storage.prototype.removeItem = function (key: string) { memory.delete(key); };
  Storage.prototype.clear = function () { memory.clear(); };
}
