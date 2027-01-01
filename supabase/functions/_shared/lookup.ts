// Um lugar procurado pelo nome: o pedido ao buscador e o que aproveitar da resposta. Sem APIs do Deno, para rodar também nos testes (Node).

export type Looked = { id: string; name: string; address: string | null; lat: number; lng: number; category: string | null; photo: string | null; url: string };

/** `region`: o lugar fica em algum canto da região do casal. `point`: a pessoa tocou nele no mapa. */
export type Scope = "region" | "point";
const KM: Record<Scope, number> = { region: 80, point: 1 };
/** Cada lugar que volta é cobrado. A função claim_place_lookup conta com estes números. */
const PLACES: Record<Scope, number> = { region: 3, point: 1 };
/** Na região, o ponto vai sem precisão: cerca de 11 km. */
export const around = (n: number, scope: Scope) => (scope === "region" ? Math.round(n * 10) / 10 : Math.round(n * 1000) / 1000);
/** O mesmo nome escrito de outro jeito não paga outra busca. */
export const keyOf = (q: string) => q.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean).join(" ").slice(0, 120);

export const lookupInput = (q: string, lat: number, lng: number, scope: Scope) => ({
  searchStringsArray: [q], customGeolocation: { type: "Point", coordinates: [lng, lat], radiusKm: KM[scope] }, maxCrawledPlacesPerSearch: PLACES[scope], language: "pt-BR",
});

const text = (v: unknown, max: number) => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : null);
const link = (v: unknown, host: RegExp) => {
  try { const u = new URL(String(v)); return u.protocol === "https:" && host.test(u.hostname) && u.href.length <= 2000 ? u.href : null; } catch { return null; }
};
/** Na ordem do Google, sem anúncio e sem o que fechou de vez. */
export const toPlaces = (rows: unknown): Looked[] => {
  const seen = new Set<string>();
  return (Array.isArray(rows) ? rows : []).flatMap((r: Record<string, unknown>): Looked[] => {
    if (!r || typeof r !== "object" || r.permanentlyClosed === true || r.isAdvertisement === true) return [];
    const at = r.location as { lat?: unknown; lng?: unknown } | null, id = text(r.placeId, 200), name = text(r.title, 80), url = link(r.url, /(^|\.)google\.com$/), lat = Number(at?.lat ?? NaN), lng = Number(at?.lng ?? NaN);
    if (!id || !name || !url || seen.has(id) || !(Math.abs(lat) <= 90) || !(Math.abs(lng) <= 180)) return [];
    seen.add(id);
    return [{ id, name, address: text(r.address, 200), lat, lng, category: text(r.categoryName, 60), photo: link(r.imageUrl, /(^|\.)(googleusercontent|ggpht)\.com$/), url }];
  }).slice(0, PLACES.region);
};
