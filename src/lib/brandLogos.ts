// Tabelas e busca de logos das marcas, sem ícones nem React: usado pelo app e pelas funções da Vercel (api/).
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

export const normalize = (name: string) =>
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

