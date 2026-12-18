import { Music, Tv, Gamepad2, Cloud, Dumbbell, Film, Wifi, ShoppingBag, Book, Headphones, Code, CreditCard } from "lucide-react";

export const subscriptionLogos: Record<string, { icon: any; color: string; bgColor: string }> = {
  // Streaming de Música
  "spotify": { icon: Music, color: "#1DB954", bgColor: "bg-[#1DB954]/10" },
  "apple music": { icon: Music, color: "#FA243C", bgColor: "bg-red-500/10" },
  "youtube music": { icon: Music, color: "#FF0000", bgColor: "bg-red-600/10" },
  "deezer": { icon: Music, color: "#FF0000", bgColor: "bg-red-600/10" },
  "tidal": { icon: Music, color: "#000000", bgColor: "bg-gray-900/10" },

  // Streaming de Vídeo
  "netflix": { icon: Tv, color: "#E50914", bgColor: "bg-red-600/10" },
  "prime video": { icon: Tv, color: "#00A8E1", bgColor: "bg-blue-500/10" },
  "disney+": { icon: Film, color: "#113CCF", bgColor: "bg-blue-700/10" },
  "hbo max": { icon: Tv, color: "#B200ED", bgColor: "bg-primary/10" },
  "paramount+": { icon: Tv, color: "#0064FF", bgColor: "bg-blue-600/10" },
  "star+": { icon: Film, color: "#FFEB3B", bgColor: "bg-yellow-400/10" },
  "globoplay": { icon: Tv, color: "#FF6600", bgColor: "bg-orange-500/10" },
  "crunchyroll": { icon: Film, color: "#F47521", bgColor: "bg-orange-500/10" },

  // Gaming
  "ps plus": { icon: Gamepad2, color: "#003791", bgColor: "bg-blue-900/10" },
  "playstation": { icon: Gamepad2, color: "#003791", bgColor: "bg-blue-900/10" },
  "xbox game pass": { icon: Gamepad2, color: "#107C10", bgColor: "bg-green-600/10" },
  "nintendo online": { icon: Gamepad2, color: "#E60012", bgColor: "bg-red-600/10" },
  "steam": { icon: Gamepad2, color: "#171A21", bgColor: "bg-gray-900/10" },

  // Cloud Storage
  "google drive": { icon: Cloud, color: "#4285F4", bgColor: "bg-blue-500/10" },
  "google one": { icon: Cloud, color: "#4285F4", bgColor: "bg-blue-500/10" },
  "dropbox": { icon: Cloud, color: "#0061FF", bgColor: "bg-blue-600/10" },
  "icloud": { icon: Cloud, color: "#3693F3", bgColor: "bg-blue-500/10" },
  "onedrive": { icon: Cloud, color: "#0078D4", bgColor: "bg-blue-600/10" },

  // Fitness & Saúde
  "academia": { icon: Dumbbell, color: "#FF6B6B", bgColor: "bg-red-400/10" },
  "smart fit": { icon: Dumbbell, color: "#FFD700", bgColor: "bg-yellow-500/10" },
  "gympass": { icon: Dumbbell, color: "#FF6900", bgColor: "bg-orange-500/10" },

  // Audiobooks
  "audible": { icon: Headphones, color: "#FF9900", bgColor: "bg-orange-500/10" },

  // Educação
  "duolingo": { icon: Book, color: "#58CC02", bgColor: "bg-green-500/10" },
  "coursera": { icon: Book, color: "#0056D2", bgColor: "bg-blue-600/10" },
  "udemy": { icon: Book, color: "#A435F0", bgColor: "bg-primary/10" },

  // Desenvolvimento
  "github": { icon: Code, color: "#181717", bgColor: "bg-gray-900/10" },
  "gitlab": { icon: Code, color: "#FC6D26", bgColor: "bg-orange-500/10" },

  // Internet & Telefonia
  "internet": { icon: Wifi, color: "#4A90E2", bgColor: "bg-blue-500/10" },
  "telefone": { icon: Wifi, color: "#34D399", bgColor: "bg-green-400/10" },

  // E-commerce
  "mercado livre": { icon: ShoppingBag, color: "#FFE600", bgColor: "bg-yellow-400/10" },

  // Default
  "default": { icon: CreditCard, color: "#1FD18A", bgColor: "bg-primary/10" }
};

/**
 * Mapa de nome/sinônimo → slug do CDN Simple Icons (https://cdn.simpleicons.org/<slug>).
 * Serve a logo oficial em SVG para milhares de marcas, sem chave de API.
 */
export const brandSlugs: Record<string, string> = {
  // Streaming de vídeo
  "netflix": "netflix",
  "prime video": "primevideo",
  "amazon prime": "primevideo",
  "prime": "primevideo",
  "disney+": "disneyplus",
  "disney plus": "disneyplus",
  "disney": "disneyplus",
  "hbo": "hbo",
  "hbo max": "hbo",
  "max": "hbo",
  "paramount": "paramountplus",
  "paramount+": "paramountplus",
  "paramount plus": "paramountplus",
  "star+": "disneyplus",
  "star plus": "disneyplus",
  "globoplay": "globo",
  "globo": "globo",
  "crunchyroll": "crunchyroll",
  "apple tv": "appletv",
  "apple tv+": "appletv",
  "youtube premium": "youtube",
  "youtube": "youtube",

  // Música
  "spotify": "spotify",
  "apple music": "applemusic",
  "youtube music": "youtubemusic",
  "deezer": "deezer",
  "tidal": "tidal",
  "amazon music": "amazonmusic",
  "amazon": "amazon",
  "kindle": "amazon",
  "kindle unlimited": "amazon",
  "99": "99",
  "99app": "99",
  "soundcloud": "soundcloud",

  // Games
  "playstation": "playstation",
  "ps plus": "playstation",
  "ps+": "playstation",
  "xbox": "xbox",
  "xbox game pass": "xbox",
  "game pass": "xbox",
  "nintendo": "nintendoswitch",
  "nintendo online": "nintendoswitch",
  "nintendo switch": "nintendoswitch",
  "steam": "steam",
  "epic games": "epicgames",
  "ea play": "ea",

  // Cloud & Produtividade
  "google drive": "googledrive",
  "google one": "googledrive",
  "google workspace": "google",
  "dropbox": "dropbox",
  "icloud": "icloud",
  "icloud+": "icloud",
  "onedrive": "onedrive",
  "microsoft 365": "microsoft365",
  "office 365": "microsoft365",
  "notion": "notion",
  "figma": "figma",
  "canva": "canva",
  "chatgpt": "openai",
  "openai": "openai",
  "chatgpt plus": "openai",

  // Educação / Livros
  "duolingo": "duolingo",
  "coursera": "coursera",
  "udemy": "udemy",
  "audible": "audible",

  // Dev
  "github": "github",
  "github copilot": "github",
  "gitlab": "gitlab",

  // Bancos & Fintechs (BR)
  "nubank": "nubank",
  "itau": "itau",
  "itaú": "itau",
  "bradesco": "bradesco",
  "santander": "santander",
  "picpay": "picpay",
  "mercado pago": "mercadopago",

  // E-commerce & Delivery
  "mercado livre": "mercadolibre",
  "meli+": "mercadolibre",
  "meli mais": "mercadolibre",
  "magalu": "magazineluiza",
  "magazine luiza": "magazineluiza",
  "ifood": "ifood",
  "uber": "uber",
  "uber eats": "ubereats",
  "uber one": "uber",
  "rappi": "rappi",
  "shopee": "shopee",
  "aliexpress": "aliexpress",

  // Comunicação / Social
  "discord nitro": "discord",
  "discord": "discord",
  "twitch": "twitch",
  "telegram premium": "telegram",
  "telegram": "telegram",
  "whatsapp": "whatsapp",
  "x premium": "x",
  "twitter blue": "x",
  "linkedin premium": "linkedin",
  "linkedin": "linkedin",

  // Apple genérico
  "apple": "apple",
  "apple one": "apple",

  // Fitness
  "smart fit": "smart",
  "gympass": "gympass",
  "strava": "strava",
};

const normalize = (name: string) =>
  name.toLowerCase().trim().replace(/\s+/g, " ");

// Marcas com logo preta/escura somem no painel preto: pedimos a versão clara ao CDN.
const DARK_BRANDS = new Set(["apple", "hbo", "appletv", "notion", "tidal", "openai", "epicgames", "steam", "github", "uber", "x", "vercel", "amazon", "ea"]);
// Slugs que o CDN não serve (marca retirada do Simple Icons): usam o ícone genérico.
export const NO_CDN_LOGO = new Set(["amazon", "amazonmusic", "99"]);
export const brandLogoUrl = (slug: string) =>
  `https://cdn.simpleicons.org/${slug}${DARK_BRANDS.has(slug) ? "/F4F1EA" : ""}`;

// Ícones oficiais dos apps (App Store) já baixados em public/brands/app. Têm prioridade sobre o CDN.
const APP_ICONS: Record<string, string> = {
  "amazon prime": "amazon-prime", "prime video": "amazon-prime", "prime": "amazon-prime",
  "apple music": "apple-music", "apple tv": "apple-tv", "apple tv+": "apple-tv",
  "chatgpt": "chatgpt", "chatgpt plus": "chatgpt", "openai": "chatgpt",
  "crunchyroll": "crunchyroll", "deezer": "deezer",
  "disney+": "disney-plus", "disney plus": "disney-plus", "disney": "disney-plus", "star+": "disney-plus",
  "duolingo": "duolingo", "globoplay": "globoplay", "globo": "globoplay", "google one": "google-one",
  "hbo": "hbo-max", "hbo max": "hbo-max", "max": "hbo-max", "ifood": "ifood", "netflix": "netflix",
  "paramount": "paramount-plus", "paramount+": "paramount-plus", "paramount plus": "paramount-plus",
  "playstation": "playstation", "ps plus": "playstation", "ps+": "playstation", "spotify": "spotify", "uber": "uber",
  "xbox": "xbox", "xbox game pass": "xbox", "game pass": "xbox", "youtube": "youtube", "youtube premium": "youtube",
};
const appIconKey = (n: string) =>
  APP_ICONS[n] ? n : Object.keys(APP_ICONS)
    .filter((k) => k.length > 2 && n.startsWith(k + " "))
    .sort((x, y) => y.length - x.length)[0];

/** Distância de edição contando troca de letras vizinhas como 1 erro ("netfilx" ≈ "netflix"). */
const editDistance = (a: string, b: string) => {
  const d = Array.from({ length: a.length + 1 }, (_, i) =>
    Array.from({ length: b.length + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)));
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  }
  return d[a.length][b.length];
};

/** Corrige erro de digitação ("crounchyroll" → "crunchyroll"). Só marcas com 5+ letras, para não trocar nomes curtos. */
const fuzzyBrandKey = (n: string): string | null => {
  const tries = [n, n.split(" ")[0]];
  let best: { key: string; d: number } | null = null;
  for (const key of new Set([...Object.keys(APP_ICONS), ...Object.keys(brandSlugs)])) {
    if (key.length < 5) continue;
    const limit = key.length >= 8 ? 2 : 1;
    for (const t of tries) {
      if (t.length < 4) continue;
      const d = editDistance(t, key);
      if (d > 0 && d <= limit && (!best || d < best.d)) best = { key, d };
    }
  }
  return best?.key ?? null;
};

export const getAppIconUrl = (name: string): string | null => {
  const n = normalize(name);
  // Exato primeiro; senão o nome mais longo contido (ex.: "playstation plus" → "playstation", "uber one" → "uber").
  const key = appIconKey(n) ?? (() => {
    const f = fuzzyBrandKey(n);
    return f ? appIconKey(f) : undefined;
  })();
  return key ? `/brands/app/${APP_ICONS[key]}.png` : null;
};

/** Retorna a URL da logo oficial: ícone local do app, senão Simple Icons; null se não houver mapeamento. */
export const getBrandLogoUrl = (name: string): string | null => {
  const n = normalize(name);
  const local = getAppIconUrl(n);
  if (local) return local;
  const fixed = fuzzyBrandKey(n);
  if (fixed && !brandSlugs[n] && !Object.keys(brandSlugs).some((k) => n.includes(k))) {
    return NO_CDN_LOGO.has(brandSlugs[fixed] ?? "") ? null : brandSlugs[fixed] ? brandLogoUrl(brandSlugs[fixed]) : null;
  }
  if (brandSlugs[n]) return NO_CDN_LOGO.has(brandSlugs[n]) ? null : brandLogoUrl(brandSlugs[n]);

  const partial = Object.keys(brandSlugs).find(
    (key) => n.includes(key) || key.includes(n)
  );
  if (partial) return NO_CDN_LOGO.has(brandSlugs[partial]) ? null : brandLogoUrl(brandSlugs[partial]);
  return null;
};

export const getSubscriptionLogo = (name: string) => {
  const normalizedName = normalize(name);

  if (subscriptionLogos[normalizedName]) {
    return subscriptionLogos[normalizedName];
  }

  const partialMatch = Object.keys(subscriptionLogos).find(key =>
    normalizedName.includes(key) || key.includes(normalizedName)
  );

  if (partialMatch) {
    return subscriptionLogos[partialMatch];
  }

  return subscriptionLogos.default;
};
