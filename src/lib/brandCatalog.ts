// Catálogo de serviços conhecidos (nome bonito + site). Alimenta a sugestão fantasma do nome,
// a sugestão do site e a busca da logo pelo ícone do site. Sem React: pode ser usado em qualquer lugar.
import { normalize } from "./brandLogos";

export type CatalogBrand = { name: string; domain: string };

export const BRAND_CATALOG: CatalogBrand[] = [
  // Vídeo
  { name: "Netflix", domain: "netflix.com" },
  { name: "Prime Video", domain: "primevideo.com" },
  { name: "Amazon Prime", domain: "amazon.com.br" },
  { name: "Disney+", domain: "disneyplus.com" },
  { name: "Max", domain: "max.com" },
  { name: "HBO Max", domain: "max.com" },
  { name: "Globoplay", domain: "globoplay.globo.com" },
  { name: "Paramount+", domain: "paramountplus.com" },
  { name: "Crunchyroll", domain: "crunchyroll.com" },
  { name: "Apple TV+", domain: "tv.apple.com" },
  { name: "YouTube +Premium", domain: "youtube.com" },
  { name: "Mubi", domain: "mubi.com" },
  { name: "Telecine", domain: "telecine.com.br" },
  { name: "Pluto TV", domain: "pluto.tv" },
  // Música e áudio
  { name: "Spotify", domain: "spotify.com" },
  { name: "Apple Music", domain: "music.apple.com" },
  { name: "YouTube Music", domain: "music.youtube.com" },
  { name: "Deezer", domain: "deezer.com" },
  { name: "Tidal", domain: "tidal.com" },
  { name: "Amazon Music", domain: "music.amazon.com.br" },
  { name: "SoundCloud", domain: "soundcloud.com" },
  { name: "Audible", domain: "audible.com" },
  { name: "Kindle Unlimited", domain: "amazon.com.br" },
  // IA e criação
  { name: "ChatGPT Plus", domain: "chatgpt.com" },
  { name: "ChatGPT", domain: "chatgpt.com" },
  { name: "Claude", domain: "claude.ai" },
  { name: "Gemini", domain: "gemini.google.com" },
  { name: "Perplexity", domain: "perplexity.ai" },
  { name: "Midjourney", domain: "midjourney.com" },
  { name: "ElevenLabs", domain: "elevenlabs.io" },
  { name: "Cursor", domain: "cursor.com" },
  { name: "GitHub Copilot", domain: "github.com" },
  { name: "Lovable", domain: "lovable.dev" },
  { name: "Runway", domain: "runwayml.com" },
  { name: "Suno", domain: "suno.com" },
  { name: "Canva", domain: "canva.com" },
  { name: "Figma", domain: "figma.com" },
  { name: "Adobe Creative Cloud", domain: "adobe.com" },
  { name: "CapCut", domain: "capcut.com" },
  { name: "Notion", domain: "notion.so" },
  { name: "Grammarly", domain: "grammarly.com" },
  // Nuvem e trabalho
  { name: "Google One", domain: "one.google.com" },
  { name: "Google Workspace", domain: "workspace.google.com" },
  { name: "iCloud+", domain: "icloud.com" },
  { name: "Microsoft 365", domain: "microsoft.com" },
  { name: "Dropbox", domain: "dropbox.com" },
  { name: "OneDrive", domain: "onedrive.live.com" },
  { name: "GitHub", domain: "github.com" },
  { name: "Vercel", domain: "vercel.com" },
  { name: "Hostinger", domain: "hostinger.com.br" },
  { name: "Zoom", domain: "zoom.us" },
  { name: "Slack", domain: "slack.com" },
  { name: "LinkedIn +Premium", domain: "linkedin.com" },
  { name: "Discord Nitro", domain: "discord.com" },
  { name: "Telegram +Premium", domain: "telegram.org" },
  { name: "X +Premium", domain: "x.com" },
  { name: "Twitch", domain: "twitch.tv" },
  { name: "Tinder", domain: "tinder.com" },
  { name: "Bumble", domain: "bumble.com" },
  // Games
  { name: "PlayStation Plus", domain: "playstation.com" },
  { name: "Xbox Game Pass", domain: "xbox.com" },
  { name: "Nintendo Switch Online", domain: "nintendo.com" },
  { name: "Steam", domain: "steampowered.com" },
  { name: "EA Play", domain: "ea.com" },
  // Educação
  { name: "Duolingo", domain: "duolingo.com" },
  { name: "Coursera", domain: "coursera.org" },
  { name: "Udemy", domain: "udemy.com" },
  { name: "Alura", domain: "alura.com.br" },
  { name: "Skeelo", domain: "skeelo.app" },
  // Compras, delivery e transporte
  { name: "iFood", domain: "ifood.com.br" },
  { name: "Uber One", domain: "uber.com" },
  { name: "Uber", domain: "uber.com" },
  { name: "Rappi", domain: "rappi.com.br" },
  { name: "Mercado Livre", domain: "mercadolivre.com.br" },
  { name: "Meli+", domain: "mercadolivre.com.br" },
  { name: "Magalu", domain: "magazineluiza.com.br" },
  { name: "Shopee", domain: "shopee.com.br" },
  { name: "Sem Parar", domain: "semparar.com.br" },
  { name: "Veloe", domain: "veloe.com.br" },
  // Saúde e academia
  { name: "Smart Fit", domain: "smartfit.com.br" },
  { name: "Wellhub", domain: "wellhub.com" },
  { name: "Gympass", domain: "wellhub.com" },
  { name: "TotalPass", domain: "totalpass.com.br" },
  { name: "Strava", domain: "strava.com" },
  // Bancos e telefonia
  { name: "Nubank", domain: "nubank.com.br" },
  { name: "Itaú", domain: "itau.com.br" },
  { name: "Bradesco", domain: "bradesco.com.br" },
  { name: "Santander", domain: "santander.com.br" },
  { name: "Inter", domain: "bancointer.com.br" },
  { name: "C6 Bank", domain: "c6bank.com.br" },
  { name: "PicPay", domain: "picpay.com" },
  { name: "Mercado Pago", domain: "mercadopago.com.br" },
  { name: "Vivo", domain: "vivo.com.br" },
  { name: "Claro", domain: "claro.com.br" },
  { name: "TIM", domain: "tim.com.br" },
  { name: "Oi", domain: "oi.com.br" },
];

/** Tira acentos e deixa minúsculo, para comparar "itau" com "Itaú". */
export const fold = (s: string) => normalize(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "");

/** Nome do catálogo que começa com o que foi digitado (mín. 2 letras). Não sugere o que já está completo. */
export const suggestBrand = (typed: string): CatalogBrand | null => {
  const t = fold(typed);
  if (t.length < 2) return null;
  return BRAND_CATALOG.find((b) => {
    const n = fold(b.name);
    return n.startsWith(t) && n !== t;
  }) ?? null;
};

/** Site conhecido para o nome (exato; senão a marca mais longa contida no nome, ex.: "Spotify Família"). */
export const catalogDomain = (name: string): string | null => {
  const n = fold(name);
  if (!n) return null;
  const exact = BRAND_CATALOG.find((b) => fold(b.name) === n);
  if (exact) return exact.domain;
  const part = BRAND_CATALOG
    .filter((b) => { const k = fold(b.name); return k.length >= 4 && (n.startsWith(k + " ") || n.endsWith(" " + k)); })
    .sort((a, b) => b.name.length - a.name.length)[0];
  return part?.domain ?? null;
};

/** Limpa o que a pessoa colou ("https://www.elevenlabs.io/pricing" → "elevenlabs.io"); null se não parecer um site. */
export const cleanDomain = (input: string | null | undefined): string | null => {
  if (!input) return null;
  const d = input.trim().toLowerCase()
    .replace(/^[a-z]+:\/\//, "").replace(/^www\./, "").split(/[/?#\s]/)[0].replace(/:\d+$/, "");
  return /^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(d) && d.length <= 253 ? d : null;
};

/** Ícone do site (serviço público de favicons do Google, em 128 px). */
export const faviconUrl = (domain: string) =>
  `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=128`;

/** Palpite de slug do Simple Icons a partir do nome ("Eleven Labs" → "elevenlabs"). */
export const guessSlug = (name: string): string | null => {
  const s = fold(name).replace(/\+/g, "plus").replace(/[^a-z0-9]/g, "");
  return s.length >= 3 && s.length <= 40 ? s : null;
};
