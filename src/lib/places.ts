import type { PlaceKind } from "./coupleLife";

/** Busca de endereço e contas do mapa de Lugares. A busca é o Photon, com dados do OpenStreetMap: sem chave e sem conta. */
export type Point = { lat: number; lng: number };
export type Found = Point & { id: string; name: string; address: string; kind: PlaceKind | null };
type Props = Partial<Record<"osm_key" | "osm_value" | "osm_type" | "type" | "name" | "street" | "housenumber" | "district" | "city" | "state" | "country" | "countrycode", string>> & { osm_id?: number };
export type Feature = { properties: Props; geometry: { coordinates: [number, number] } };

const API = "https://photon.komoot.io";
const EAT = new Set(["restaurant", "cafe", "bar", "pub", "fast_food", "ice_cream", "food_court", "biergarten", "bakery", "pastry", "confectionery"]);
const SEE = new Set(["tourism", "leisure", "historic", "natural"]);
const SHOWS = new Set(["theatre", "cinema", "arts_centre", "marketplace", "planetarium"]);

const kindOf = (p: Props): PlaceKind | null => {
  const key = p.osm_key ?? "", value = p.osm_value ?? "";
  if (EAT.has(value)) return "eat";
  if (["city", "state", "country"].includes(p.type ?? "") || (key === "place" && ["town", "village", "island", "archipelago"].includes(value))) return "trip";
  return SEE.has(key) || SHOWS.has(value) ? "visit" : null;
};

export const toFound = (f: Feature): Found => {
  const p = f.properties, [lng, lat] = f.geometry.coordinates;
  const street = [p.street, p.housenumber].filter(Boolean).join(", ");
  const name = p.name || street || p.district || p.city || p.state || "";
  const abroad = p.countrycode && p.countrycode !== "BR" ? p.country : null;
  const address = [...new Set([street, p.district, p.city, p.state, abroad])].filter((x) => x && x !== name).join(", ");
  return { id: `${p.osm_type ?? ""}${p.osm_id ?? ""}:${lat},${lng}`, name: name.slice(0, 80), address: address.slice(0, 200), kind: kindOf(p), lat: round(lat), lng: round(lng) };
};
export const round = (n: number) => Math.round(n * 1e6) / 1e6;

const ask = async (path: string, params: Record<string, string>, signal?: AbortSignal) => {
  const res = await fetch(`${API}${path}?${new URLSearchParams(params)}`, { signal, referrerPolicy: "no-referrer" });
  if (!res.ok) throw new Error(`photon ${res.status}`);
  const seen = new Set<string>();
  // O mesmo lugar costuma vir repetido no OpenStreetMap.
  return ((await res.json()).features as Feature[]).map(toFound).filter((f) => { const k = `${f.name}|${f.address}`; return !!f.name && !seen.has(k) && !!seen.add(k); });
};
/** `near`: puxa para perto do que o casal já marcou, com precisão de cidade. */
export const searchPlaces = (q: string, near: Point | null, signal?: AbortSignal) =>
  ask("/api/", { q, limit: "8", ...(near ? { lat: near.lat.toFixed(1), lon: near.lng.toFixed(1) } : {}) }, signal).then((r) => r.slice(0, 5));
/** O que fica neste ponto do mapa. */
export const placeAt = async (p: Point, signal?: AbortSignal) => (await ask("/reverse", { lat: String(p.lat), lon: String(p.lng), limit: "1" }, signal))[0] ?? null;

const rad = (d: number) => (d * Math.PI) / 180;
export const km = (a: Point, b: Point) => {
  const h = Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
};
/** Distância para ler: de 50 em 50 metros, depois quilômetros. */
export const howFar = (a: Point, b: Point) => {
  const d = km(a, b);
  return d < 0.95 ? `${Math.max(50, Math.round(d * 20) * 50)} m` : `${d.toLocaleString("pt-BR", { maximumFractionDigits: d < 9.95 ? 1 : 0 })} km`;
};
/** Onde o casal marcou mais: o maior grupo de pontos próximos. O mapa abre ali, e não no país inteiro por causa de uma viagem. */
export const homeArea = <T extends Point>(all: T[], reach = 60): T[] =>
  all.reduce<T[]>((best, p) => { const group = all.filter((q) => km(p, q) <= reach); return group.length > best.length ? group : best; }, []);
