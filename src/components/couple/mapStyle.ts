import type { StyleSpecification } from "maplibre-gl";

/** Mapa escuro do OpenFreeMap (gratuito, sem chave), repintado nos tons de cada tela. */
const URL_STYLE = "https://tiles.openfreemap.org/styles/dark";
type Look = { tones: [RegExp, string][]; place: string; label: string; halo: string; edge: string };
const LOVE: Look = { place: "#E9C6BC", label: "#A67F76", halo: "#1C1210", edge: "#352220", tones: [
  [/^background$/, "#1C1210"], [/^(water|waterway)$/, "#3E1E19"], [/residential/, "#211513"], [/wood|park/, "#2A1916"], [/ice|glacier/, "#2F1F1B"],
  [/^building$/, "#281916"], [/pier|aeroway/, "#241614"], [/motorway_(casing|subtle)/, "#5E342C"], [/motorway_inner/, "#8A4A3E"], [/major_(casing|subtle)/, "#4A2B25"],
  [/major_inner/, "#5F372F"], [/minor|path/, "#352220"], [/rail/, "#3A2622"], [/boundary/, "#7A463C"],
] };
/** Corridas: cinza esverdeado, para o preço em verde aparecer. */
export const ROADS: Look = { place: "#C9D4CF", label: "#7F8C86", halo: "#121715", edge: "#222A27", tones: [
  [/^background$/, "#121715"], [/^(water|waterway)$/, "#1B2B31"], [/residential/, "#151B18"], [/wood|park/, "#16221C"], [/ice|glacier/, "#1C2421"],
  [/^building$/, "#1A211E"], [/pier|aeroway/, "#1A211E"], [/motorway_(casing|subtle)/, "#39443F"], [/motorway_inner/, "#56645E"], [/major_(casing|subtle)/, "#2D3733"],
  [/major_inner/, "#3D4A44"], [/minor|path/, "#252E2A"], [/rail/, "#2A3330"], [/boundary/, "#4A5852"],
] };
export const MAP_LOCALE = { "CooperativeGesturesHandler.WindowsHelpText": "Segure Ctrl e role para aproximar", "CooperativeGesturesHandler.MacHelpText": "Segure ⌘ e role para aproximar", "CooperativeGesturesHandler.MobileHelpText": "Use dois dedos para mover o mapa", "Map.Title": "Mapa" };
let cached: Promise<StyleSpecification> | null = null;

export const loadStyle = (lang: string, look: Look = LOVE) => {
  cached ??= fetch(URL_STYLE).then((r) => { if (!r.ok) throw new Error(`mapa ${r.status}`); return r.json() as Promise<StyleSpecification>; });
  cached.catch(() => { cached = null; });
  return cached.then((style) => ({
    ...style,
    layers: style.layers.map((layer) => {
      if (layer.type === "symbol") {
        const paint = { ...layer.paint, "text-color": layer.id.startsWith("place") ? look.place : look.label, "text-halo-color": look.halo, "text-halo-width": 1.2 };
        const names = /name_other|^place_|^water_name/.test(layer.id);
        return { ...layer, paint, layout: names ? { ...layer.layout, "text-field": ["coalesce", ["get", `name:${lang}`], ["get", "name:latin"], ["get", "name"]] } : layer.layout };
      }
      const tone = look.tones.find(([id]) => id.test(layer.id))?.[1];
      if (!tone) return layer;
      const key = `${layer.type === "background" ? "background" : layer.type}-color`;
      return { ...layer, paint: { ...layer.paint, [key]: tone, ...(layer.id === "building" ? { "fill-outline-color": look.edge } : {}) } };
    }) as StyleSpecification["layers"],
  }));
};
