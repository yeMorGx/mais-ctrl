// Sugestões de lugares: o que procurar em cada dia e o que aproveitar da resposta. Sem APIs do Deno, para rodar também nos testes (Node).

export type Suggestion = {
  id: string; name: string; kind: "eat" | "visit"; category: string | null; area: string | null; address: string | null;
  lat: number; lng: number; rating: number; reviews: number; price: string | null; photo: string | null; url: string;
};

/** Um tema para comer e um para passear por semana, para a lista mudar. Voltam depois de sete semanas. */
const THEMES: [string, string][] = [
  ["brunch", "parque"], ["cafeteria", "museu"], ["restaurante italiano", "mirante"], ["restaurante japonês", "centro cultural"],
  ["bar com música ao vivo", "teatro"], ["restaurante romântico", "ponto turístico"], ["restaurante com vista", "jardim botânico"],
];
/** O que o casal escolheu procurar. `all`: um pouco de cada. */
export type Want = "all" | "restaurant" | "cafe" | "bar" | "sight" | "nature" | "culture";
export const WANTS: Want[] = ["all", "restaurant", "cafe", "bar", "sight", "nature", "culture"];
/** Distâncias que o casal pode escolher, em quilômetros. */
export const REACH = [3, 5, 12, 25, 50];
export const DEFAULT_REACH = 12;
/** Raio curto pede um ponto mais certo: cerca de 1 km. Nos outros, cerca de 11 km. */
export const blur = (n: number, reach: number) => (reach <= 5 ? Math.round(n * 100) / 100 : Math.round(n * 10) / 10);
const BY_WANT: Record<Exclude<Want, "all">, [string, string][]> = {
  restaurant: [["restaurante italiano", "restaurante brasileiro"], ["restaurante japonês", "pizzaria"], ["restaurante romântico", "hamburgueria"], ["restaurante com vista", "churrascaria"]],
  cafe: [["cafeteria", "brunch"], ["padaria artesanal", "confeitaria"], ["casa de chá", "sorveteria"]],
  bar: [["bar com música ao vivo", "bar de drinks"], ["cervejaria artesanal", "bar de vinhos"], ["pub", "rooftop bar"]],
  sight: [["ponto turístico", "mirante"], ["monumento histórico", "atração turística"]],
  nature: [["parque", "jardim botânico"], ["trilha", "cachoeira"], ["parque ecológico", "praia"]],
  culture: [["museu", "centro cultural"], ["teatro", "galeria de arte"], ["cinema", "museu de arte"]],
};
const EATS = new Set<Want>(["restaurant", "cafe", "bar"]);
/** Para aproveitar o que já veio em outra busca, pela categoria do Google. */
const LOOKS: Record<Exclude<Want, "all">, RegExp> = {
  restaurant: /restaurante|pizz|churrasc|hamb[uú]rg|lanchonete|sushi|bistr|cantina|rod[ií]zio|gastr|steak/i,
  cafe: /caf[eé]|padaria|confeit|doceria|sorvet|brunch|casa de ch[aá]/i,
  bar: /\bbar\b|pub\b|cervej|chop|boteco|casa noturna|lounge|vinho/i,
  sight: /tur[ií]stic|mirante|monumento|hist[oó]ric|igreja|catedral|castelo|pra[cç]a|aqu[aá]rio|zool|divers/i,
  nature: /parque(?! de div)|jardim|trilha|praia|cachoeira|reserva|lago|natur|bosque|horto/i,
  culture: /museu|teatro|cultur|galeria|\barte|cinema|biblioteca|planet[aá]rio|exposi/i,
};
export const fits = (s: Pick<Suggestion, "category">, want: Want) => want === "all" || LOOKS[want].test(s.category ?? "");
export const PER_THEME = 10;
export const themesOf = (week: number, want: Want = "all") => { const list = want === "all" ? THEMES : BY_WANT[want]; return list[((week % list.length) + list.length) % list.length]; };
/** Número da semana, virando na segunda-feira. `iso`: AAAA-MM-DD. */
export const weekOf = (iso: string) => Math.floor((Date.parse(`${iso.slice(0, 10)}T00:00:00Z`) / 864e5 + 3) / 7);

export const searchInput = (lat: number, lng: number, week: number, want: Want = "all", reach = DEFAULT_REACH) => ({
  searchStringsArray: themesOf(week, want),
  customGeolocation: { type: "Point", coordinates: [lng, lat], radiusKm: reach },
  maxCrawledPlacesPerSearch: PER_THEME,
  language: "pt-BR",
});

const text = (v: unknown, max: number) => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : null);
const link = (v: unknown, host: RegExp) => {
  try { const u = new URL(String(v)); return u.protocol === "https:" && host.test(u.hostname) && u.href.length <= 2000 ? u.href : null; } catch { return null; }
};

/** Só o que é bem avaliado, está aberto e não é anúncio. Comer e passear se alternam. */
export const toSuggestions = (rows: unknown, week: number, want: Want = "all"): Suggestion[] => {
  const [eat] = themesOf(week, want), seen = new Set<string>();
  const good = (Array.isArray(rows) ? rows : []).flatMap((r: Record<string, unknown>): Suggestion[] => {
    if (!r || typeof r !== "object") return [];
    const at = r.location as { lat?: unknown; lng?: unknown } | null, id = text(r.placeId, 200), name = text(r.title, 80), url = link(r.url, /(^|\.)google\.com$/);
    const lat = Number(at?.lat ?? NaN), lng = Number(at?.lng ?? NaN), rating = Number(r.totalScore ?? 0), reviews = Number(r.reviewsCount ?? 0);
    if (!id || !name || !url || !Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180 || seen.has(id)) return [];
    if (r.permanentlyClosed === true || r.temporarilyClosed === true || r.isAdvertisement === true || !(rating >= 4.2) || !(reviews >= 40)) return [];
    seen.add(id);
    return [{ id, name, url, lat, lng, rating, reviews, kind: (want === "all" ? r.searchString === eat : EATS.has(want)) ? "eat" : "visit", category: text(r.categoryName, 60), area: text(r.neighborhood, 60) ?? text(r.city, 60), address: text(r.address, 200), price: text(r.price, 20), photo: link(r.imageUrl, /(^|\.)(googleusercontent|ggpht)\.com$/) }];
  });
  // Nota alta com muita gente avaliando vem antes de nota alta com pouca.
  const score = (s: Suggestion) => (s.rating * s.reviews + 4.2 * 200) / (s.reviews + 200);
  const by = (kind: Suggestion["kind"]) => good.filter((s) => s.kind === kind).sort((a, b) => score(b) - score(a));
  const a = by("eat"), b = by("visit");
  return Array.from({ length: Math.max(a.length, b.length) }, (_, i) => [a[i], b[i]]).flat().filter((s): s is Suggestion => !!s);
};
