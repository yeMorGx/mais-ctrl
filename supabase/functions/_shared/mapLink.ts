// Link do Google Maps compartilhado do celular. Sem APIs do Deno, para rodar também no site e nos testes.

const SHORT = (u: URL) => u.hostname === "maps.app.goo.gl" || (u.hostname === "goo.gl" && u.pathname.startsWith("/maps"));
const GOOGLE = /^(www\.|maps\.|consent\.)?google\.(com|com\.[a-z]{2}|[a-z]{2})$/;
const parse = (raw: string) => { try { const u = new URL(raw); return u.protocol === "https:" && !u.port && !u.username ? u : null; } catch { return null; } };

export const isShortMap = (raw: string) => { const u = parse(raw); return !!u && SHORT(u); };
export const isMapLink = (raw: string) => {
  const u = parse(raw);
  return !!u && (SHORT(u) || (GOOGLE.test(u.hostname) && (u.hostname.startsWith("maps.") || u.pathname.startsWith("/maps"))));
};

/** Segue o link curto até o endereço do Google Maps. Só passa por endereços do Google e nunca lê a página. */
export const expandMapLink = async (raw: string, get: (url: string) => Promise<{ status: number; location: string | null }>): Promise<string | null> => {
  let url = parse(raw);
  if (!url || !SHORT(url)) return null;
  for (let hop = 0; hop < 5; hop++) {
    const { status, location } = await get(url.href);
    if (status < 300 || status > 399 || !location) return null;
    url = parse(new URL(location, url).href);
    if (!url) return null;
    if (url.hostname.startsWith("consent.")) url = parse(url.searchParams.get("continue") ?? "");
    if (!url) return null;
    if (isMapLink(url.href) && !SHORT(url)) return url.href;
    if (!SHORT(url)) return null;
  }
  return null;
};
