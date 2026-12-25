import type { StyleSpecification } from "maplibre-gl";

/** Mapa escuro do OpenFreeMap (gratuito, sem chave), repintado nos tons do Couple. */
const URL_STYLE = "https://tiles.openfreemap.org/styles/dark";
const TONES: [RegExp, string][] = [
  [/^background$/, "#1C1210"], [/^(water|waterway)$/, "#3E1E19"], [/residential/, "#211513"], [/wood|park/, "#2A1916"], [/ice|glacier/, "#2F1F1B"],
  [/^building$/, "#281916"], [/pier|aeroway/, "#241614"], [/motorway_(casing|subtle)/, "#5E342C"], [/motorway_inner/, "#8A4A3E"], [/major_(casing|subtle)/, "#4A2B25"],
  [/major_inner/, "#5F372F"], [/minor|path/, "#352220"], [/rail/, "#3A2622"], [/boundary/, "#7A463C"],
];
let cached: Promise<StyleSpecification> | null = null;

export const loadStyle = (lang: string) => {
  cached ??= fetch(URL_STYLE).then((r) => { if (!r.ok) throw new Error(`mapa ${r.status}`); return r.json() as Promise<StyleSpecification>; });
  cached.catch(() => { cached = null; });
  return cached.then((style) => ({
    ...style,
    layers: style.layers.map((layer) => {
      if (layer.type === "symbol") {
        const paint = { ...layer.paint, "text-color": layer.id.startsWith("place") ? "#E9C6BC" : "#A67F76", "text-halo-color": "#1C1210", "text-halo-width": 1.2 };
        const names = /name_other|^place_|^water_name/.test(layer.id);
        return { ...layer, paint, layout: names ? { ...layer.layout, "text-field": ["coalesce", ["get", `name:${lang}`], ["get", "name:latin"], ["get", "name"]] } : layer.layout };
      }
      const tone = TONES.find(([id]) => id.test(layer.id))?.[1];
      if (!tone) return layer;
      const key = `${layer.type === "background" ? "background" : layer.type}-color`;
      return { ...layer, paint: { ...layer.paint, [key]: tone, ...(layer.id === "building" ? { "fill-outline-color": "#352220" } : {}) } };
    }) as StyleSpecification["layers"],
  }));
};
