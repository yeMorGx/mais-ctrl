import type { Product } from "../types";
import { asArray, findLd } from "./jsonld";

const clean = (s: string | null | undefined) => (s ?? "").replace(/\s+/g, " ").trim().slice(0, 160);
const httpsOnly = (s: string | null | undefined) => (s && /^https:\/\//i.test(s) ? s : null);
const NOT_PRODUCT = /logo|banner|avatar|ícone|icone|cart[aã]o|visa|mastercard|elo\b|hipercard|\bpix\b|boleto|publicidade|an[uú]ncio|propaganda|bandeira/i;
/** Daqui para baixo a loja mostra sugestões, não o que a pessoa comprou. */
const SUGGESTIONS = /recomend|tamb[eé]m (?:compr|lev|viu|viram)|quem (?:comprou|viu)|talvez|patrocinad|inspirad|voc[eê] (?:pode|vai|poder[aá]) gostar|mais vendid|ofertas?\b|relacionad|vistos? recente/i;
const MAX_ITEMS = 12;

/** Produtos comprados, pelo nome e foto que a página de confirmação mostra. Na dúvida, devolve lista vazia. */
export function readBoughtProducts(doc: Document): Product[] {
  const out: Product[] = [];
  for (const el of doc.querySelectorAll("h1,h2,h3,h4,img[alt]")) {
    if (el.tagName !== "IMG") {
      if (SUGGESTIONS.test(el.textContent ?? "")) break;
      continue;
    }
    if (el.closest("header,footer,nav")) continue;
    const name = clean(el.getAttribute("alt"));
    if (name.length < 8 || NOT_PRODUCT.test(name) || out.some((p) => p.name === name)) continue;
    const src = httpsOnly((el as HTMLImageElement).currentSrc) ?? httpsOnly(el.getAttribute("src")) ?? httpsOnly(el.getAttribute("data-src"));
    out.push({ name, image: src });
  }
  return out.length > MAX_ITEMS ? [] : out;
}

/** Produto de uma página de produto (antes da compra). */
export function readViewedProduct(doc: Document): Product | null {
  const ld = findLd(doc, "Product");
  if (typeof ld?.name === "string" && ld.name.trim()) {
    const img = asArray(ld.image)[0];
    return { name: clean(ld.name), image: httpsOnly(typeof img === "string" ? img : img?.url) };
  }
  const title = clean(doc.querySelector("#productTitle, h1.ui-pdp-title")?.textContent);
  if (!title) return null;
  const img = doc.querySelector("#landingImage, .ui-pdp-gallery__figure img");
  const og = doc.querySelector('meta[property="og:image"]')?.getAttribute("content");
  return { name: title, image: httpsOnly(img?.getAttribute("src")) ?? httpsOnly(og) };
}

/** Nome do plano de uma assinatura ("Plano Padrão", "Premium Família"). */
export function readPlanName(doc: Document): string | null {
  for (const el of doc.querySelectorAll("h1,h2,h3,h4,p,span,strong,li,dd,td,div")) {
    if (el.children.length) continue;
    const t = clean(el.textContent);
    if (t.length <= 45 && /^(plano|premium)\s+\S/i.test(t)) return t;
  }
  return null;
}
