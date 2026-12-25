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
export const PER_THEME = 10;
export const themesOf = (week: number) => THEMES[((week % 7) + 7) % 7];
/** Número da semana, virando na segunda-feira. `iso`: AAAA-MM-DD. */
export const weekOf = (iso: string) => Math.floor((Date.parse(`${iso.slice(0, 10)}T00:00:00Z`) / 864e5 + 3) / 7);

export const searchInput = (lat: number, lng: number, week: number) => ({
  searchStringsArray: themesOf(week),
  customGeolocation: { type: "Point", coordinates: [lng, lat], radiusKm: 12 },
  maxCrawledPlacesPerSearch: PER_THEME,
  language: "pt-BR",
});

const text = (v: unknown, max: number) => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : null);
const link = (v: unknown, host: RegExp) => {
  try { const u = new URL(String(v)); return u.protocol === "https:" && host.test(u.hostname) && u.href.length <= 2000 ? u.href : null; } catch { return null; }
};

/** Só o que é bem avaliado, está aberto e não é anúncio. Comer e passear se alternam. */
export const toSuggestions = (rows: unknown, week: number): Suggestion[] => {
  const [eat] = themesOf(week), seen = new Set<string>();
  const good = (Array.isArray(rows) ? rows : []).flatMap((r: Record<string, unknown>): Suggestion[] => {
    if (!r || typeof r !== "object") return [];
    const at = r.location as { lat?: unknown; lng?: unknown } | null, id = text(r.placeId, 200), name = text(r.title, 80), url = link(r.url, /(^|\.)google\.com$/);
    const lat = Number(at?.lat ?? NaN), lng = Number(at?.lng ?? NaN), rating = Number(r.totalScore ?? 0), reviews = Number(r.reviewsCount ?? 0);
    if (!id || !name || !url || !Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180 || seen.has(id)) return [];
    if (r.permanentlyClosed === true || r.temporarilyClosed === true || r.isAdvertisement === true || !(rating >= 4.2) || !(reviews >= 40)) return [];
    seen.add(id);
    return [{ id, name, url, lat, lng, rating, reviews, kind: r.searchString === eat ? "eat" : "visit", category: text(r.categoryName, 60), area: text(r.neighborhood, 60) ?? text(r.city, 60), address: text(r.address, 200), price: text(r.price, 20), photo: link(r.imageUrl, /(^|\.)(googleusercontent|ggpht)\.com$/) }];
  });
  // Nota alta com muita gente avaliando vem antes de nota alta com pouca.
  const score = (s: Suggestion) => (s.rating * s.reviews + 4.2 * 200) / (s.reviews + 200);
  const by = (kind: Suggestion["kind"]) => good.filter((s) => s.kind === kind).sort((a, b) => score(b) - score(a));
  const a = by("eat"), b = by("visit");
  return Array.from({ length: Math.max(a.length, b.length) }, (_, i) => [a[i], b[i]]).flat().filter((s): s is Suggestion => !!s);
};
