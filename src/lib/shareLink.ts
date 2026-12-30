import { supabase } from "@/integrations/supabase/client";
import { isMapLink, isShortMap } from "../../supabase/functions/_shared/mapLink";
import { placeAt, round, searchPlaces, type Found, type Point } from "./places";

/** O que chega quando a pessoa toca em Compartilhar no Google Maps, no Instagram ou em um site, e escolhe o +Ctrl. */
export type Shared = { link: string | null; from: "map" | "instagram" | "site" | null; name: string };

const LINK = /https?:\/\/[^\s<>"]+/i;
export const mapLinkIn = (text: string) => { const l = text.match(LINK)?.[0]; return l && isMapLink(l) ? l : null; };

const POST = /^\/(?:[\w.]+\/)?(p|reel|reels|tv)\/([\w-]+)/;
const HANDLE = /^[a-z0-9_](?:[a-z0-9._]{0,28}[a-z0-9_])?$/i;
const NOT_HANDLE = new Set(["p", "reel", "reels", "tv", "stories", "explore", "accounts", "direct", "share"]);
/** Aceita @perfil, perfil, link do perfil ou de uma publicação. Devolve o link limpo, sem o rastreio do Instagram. */
export const instagramOf = (raw: string): string | null => {
  const s = raw.trim();
  if (/instagram\.com|instagr\.am/i.test(s)) {
    try {
      const u = new URL(/^https?:/i.test(s) ? s : `https://${s}`);
      if (!/^(www\.|m\.)?(instagram\.com|instagr\.am)$/i.test(u.hostname)) return null;
      const post = u.pathname.match(POST);
      if (post) return `https://www.instagram.com/${post[1] === "reels" ? "reel" : post[1]}/${post[2]}/`;
      const share = u.pathname.match(/^\/share\/((?:p|reel)\/)?([\w-]+)/);
      if (share) return `https://www.instagram.com/share/${share[1] ?? ""}${share[2]}/`;
      const who = u.pathname.split("/")[1] ?? "";
      return HANDLE.test(who) && !NOT_HANDLE.has(who.toLowerCase()) ? `https://www.instagram.com/${who.toLowerCase()}/` : null;
    } catch { return null; }
  }
  const who = s.replace(/^@/, "");
  return HANDLE.test(who) && !who.includes("..") ? `https://www.instagram.com/${who.toLowerCase()}/` : null;
};
/** @perfil, ou nulo quando é uma publicação. */
export const instagramHandle = (link: string) => { const m = link.match(/instagram\.com\/([\w.]+)\/$/); return m ? `@${m[1]}` : null; };

export const readShared = (text: string): Shared => {
  const link = text.match(LINK)?.[0] ?? null;
  const insta = link && instagramOf(link);
  const from = !link ? null : isMapLink(link) ? "map" : insta ? "instagram" : "site";
  // O Instagram manda legenda e nome de usuário, não o nome do lugar.
  const line = from === "instagram" ? "" : text.replace(new RegExp(LINK, "gi"), "\n").split("\n").map((l) => l.trim()).find((l) => /[\p{L}\d]{2}/u.test(l)) ?? "";
  return { link: insta || link, from, name: line.slice(0, 80) };
};

/** Um produto compartilhado do app de uma loja. As lojas não deixam ler a página, então o nome e o preço saem só do texto. */
export type Product = { link: string | null; name: string; price: number | null; store: string | null };
const STORES: [RegExp, string][] = [
  [/(^|\.)(mercadolivre\.com(\.br)?|mercadolibre\.com|meli\.la)$/, "Mercado Livre"], [/(^|\.)(shopee\.com\.br|shope\.ee)$/, "Shopee"], [/(^|\.)(amazon\.com(\.br)?|amzn\.(to|eu)|a\.co)$/, "Amazon"],
  [/(^|\.)(magazineluiza\.com\.br|magalu\.com(\.br)?)$/, "Magalu"], [/(^|\.)shein\.com(\.br)?$/, "Shein"], [/(^|\.)aliexpress\.com$/, "AliExpress"], [/(^|\.)americanas\.com\.br$/, "Americanas"],
  [/(^|\.)casasbahia\.com\.br$/, "Casas Bahia"], [/(^|\.)netshoes\.com\.br$/, "Netshoes"], [/(^|\.)kabum\.com\.br$/, "KaBuM!"], [/(^|\.)centauro\.com\.br$/, "Centauro"], [/(^|\.)temu\.com$/, "Temu"],
];
const PRICE = /R\$\s*(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d{2}))?/;
/** Frases que a loja põe em volta do nome. */
const FILLER = [
  /(olha|veja|confira)?\s*(só\s+)?\b(o que|isso|est[ea] produto|ess[ea] produto)\b[^\n]{0,30}?\b(no|na)\s+(mercado livre|shopee|amazon|magalu|shein|aliexpress)\b[!.:]*/gi,
  /compre\s+(agora\s+)?(no|na)\s+[^\n!.]{2,30}(agora)?[!.]*/gi, /^\s*(confira|olha só|olha|veja)\b[\s:,!]*/gim, /([|–-]|\s(no|na))\s*(mercado livre|shopee( brasil)?|amazon(\.com\.br)?|magalu|shein|aliexpress)\s*[!.]*\s*$/gim,
];
export const readProduct = (text: string): Product => {
  const link = text.match(LINK)?.[0] ?? null, price = text.match(PRICE);
  let store: string | null = null;
  try { const host = link ? new URL(link).hostname : ""; store = STORES.find(([r]) => r.test(host))?.[1] ?? null; } catch { /* link quebrado: segue sem loja */ }
  let words = text.replace(new RegExp(LINK, "gi"), "\n").replace(/\s*\b(por|a partir de|de)?\s*R\$\s*[\d.]+(,\d{2})?/gi, " ");
  for (const f of FILLER) words = words.replace(f, " ");
  const name = words.split("\n").map((l) => l.replace(/\s+/g, " ").replace(/^[\s|:;,.!–-]+|[\s|:;,.–-]+$/g, "")).find((l) => /[\p{L}\d]{2}/u.test(l)) ?? "";
  return { link, name: name.slice(0, 80).trim(), price: price ? Number(`${price[1].replace(/\./g, "")}.${price[2] ?? "00"}`) : null, store };
};

export type MapPlace = { name: string; query: string; at: Point | null; around: Point | null };
const point = (lat?: string, lng?: string): Point | null => {
  const a = Number(lat), b = Number(lng);
  return lat && lng && Math.abs(a) <= 90 && Math.abs(b) <= 180 ? { lat: round(a), lng: round(b) } : null;
};
const COORDS = /^\s*(-?\d{1,2}\.\d+)\s*,\s*\+?(-?\d{1,3}\.\d+)\s*$/;
/** Lê o lugar do endereço completo do Google Maps. `at` é o ponto do lugar; `around`, só o meio da tela de quem compartilhou. */
export const readMapUrl = (raw: string): MapPlace | null => {
  if (!isMapLink(raw) || isShortMap(raw)) return null;
  const u = new URL(raw);
  let label = u.pathname.match(/\/maps\/(?:place|search)\/([^/@]+)/)?.[1] ?? "";
  try { label = decodeURIComponent(label.replace(/\+/g, " ")); } catch { label = ""; }
  const query = (label || u.searchParams.get("query") || u.searchParams.get("q") || u.searchParams.get("destination") || "").trim();
  const pin = raw.match(/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/), view = u.pathname.match(/@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/), typed = query.match(COORDS);
  const at = point(pin?.[1], pin?.[2]) ?? point(typed?.[1], typed?.[2]), around = point(view?.[1], view?.[2]);
  // "19°28'26.4"S 42°..." é um ponto solto, sem nome.
  const words = typed || /^\d+°/.test(query) ? "" : query;
  return words || at || around ? { name: words.split(",")[0].trim().slice(0, 80), query: words, at, around } : null;
};

const expand = async (link: string) => {
  const { data, error } = await supabase.functions.invoke("expand-map-link", { body: { url: link } });
  if (error) throw error;
  return (data?.url as string | null) ?? null;
};
/** Do link do Google Maps ao ponto no nosso mapa. `hint`: nome que veio junto no compartilhar. */
export const placeFromLink = async (link: string, hint = "", signal?: AbortSignal): Promise<Found | null> => {
  const full = isShortMap(link) ? await expand(link) : link;
  const place = full ? readMapUrl(full) : null;
  if (!place) return null;
  const name = hint || place.name;
  if (place.at) {
    const near = await placeAt(place.at, signal).catch(() => null);
    const rest = place.query.split(",").slice(1).join(",").trim();
    return { ...place.at, id: link, name: name || near?.name || "", address: (rest || near?.address || "").slice(0, 200), kind: near?.name === name ? near.kind : null };
  }
  // Sem o ponto no link: procura pelo nome com o endereço e, se não achar, só pelo endereço.
  const parts = place.query.split(/,|\s-\s/).map((x) => x.trim()).filter((x) => x && !/^\d{5}-?\d{3}$/.test(x));
  for (const q of [parts.slice(0, 4).join(", "), parts.slice(1, 5).join(", ")]) {
    const hit = q && (await searchPlaces(q, place.around, signal))[0];
    if (hit) return { ...hit, id: link, name, address: parts.slice(1).join(", ").slice(0, 200) || hit.address };
  }
  return place.around && !place.query ? { ...place.around, id: link, name, address: "", kind: null } : null;
};
