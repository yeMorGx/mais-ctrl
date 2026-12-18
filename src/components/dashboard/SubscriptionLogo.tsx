import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { getAppIconUrl, getBrandLogoUrl, getSubscriptionLogo, subscriptionLogos } from "@/lib/subscriptionLogos";
import { catalogDomain, cleanDomain, faviconUrl, guessSlug } from "@/lib/brandCatalog";

type Found = { url: string; kind: "brand" | "favicon" };

// Resultado da busca por nome+site, guardado enquanto a página estiver aberta (as listas repetem nomes).
const cache = new Map<string, Promise<Found | null>>();

/** Logo do Simple Icons pelo palpite de slug. Marca preta some no fundo escuro: pede a versão clara. */
const trySimpleIcon = async (slug: string): Promise<Found | null> => {
  try {
    const res = await fetch(`https://cdn.simpleicons.org/${slug}`);
    if (!res.ok) return null;
    const hex = (await res.text()).match(/fill="#([0-9a-f]{6})"/i)?.[1];
    let dark = false;
    if (hex) {
      const [r, g, b] = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
      dark = 0.2126 * r + 0.7152 * g + 0.0722 * b < 0.22;
    }
    return { url: `https://cdn.simpleicons.org/${slug}${dark ? "/F4F1EA" : ""}`, kind: "brand" };
  } catch {
    return null;
  }
};

/** Ícone do site. O serviço responde erro quando o site não tem ícone; ícones minúsculos também ficam de fora. */
const tryFavicon = (domain: string): Promise<Found | null> =>
  new Promise((resolve) => {
    const url = faviconUrl(domain);
    const img = new Image();
    img.onload = () => resolve(img.naturalWidth >= 32 ? { url, kind: "favicon" } : null);
    img.onerror = () => resolve(null);
    img.src = url;
  });

const search = (name: string, site: string | null): Promise<Found | null> => {
  const key = `${name.toLowerCase().trim()}|${site ?? ""}`;
  let p = cache.get(key);
  if (!p) {
    p = (async () => {
      if (site) {
        const f = await tryFavicon(site);
        if (f) return f;
      }
      // Nome genérico de categoria ("Academia", "Internet") fica com o ícone da categoria.
      const generic = getSubscriptionLogo(name) !== subscriptionLogos.default;
      const slug = generic ? null : guessSlug(name);
      if (slug) {
        const s = await trySimpleIcon(slug);
        if (s) return s;
      }
      const known = catalogDomain(name);
      if (known && known !== site) return tryFavicon(known);
      return null;
    })();
    cache.set(key, p);
  }
  return p;
};

/**
 * Logo de uma assinatura (ou cartão) dentro da plataforma. Um só lugar para todas as telas:
 * 1) site informado pela pessoa, 2) ícone oficial do app (public/brands/app), 3) logo do Simple Icons (mapa ou palpite pelo nome),
 * 4) ícone do site conhecido do catálogo, 5) ícone genérico da categoria.
 */
export const SubscriptionLogo = ({ name, website, size = 40, className }: {
  name: string; website?: string | null; size?: number; className?: string;
}) => {
  const site = cleanDomain(website);
  const [failed, setFailed] = useState(false);
  // undefined = ainda procurando; null = nada achado.
  const [found, setFound] = useState<Found | null | undefined>(undefined);
  useEffect(() => { setFailed(false); setFound(undefined); }, [name, site]);

  // O site informado vence; se ele não tiver ícone, valem o ícone local e o mapa de marcas.
  const quick = !site || found === null;
  const app = quick ? getAppIconUrl(name) : null;
  const mapped = quick && !app ? getBrandLogoUrl(name) : null;

  // Sem resposta rápida (local ou mapa), procura pelo site e pelo nome.
  const needSearch = !!name.trim() && (!!site || (!app && !mapped) || failed);
  useEffect(() => {
    if (!needSearch) return;
    let alive = true;
    search(name, site).then((r) => { if (alive) setFound(r); });
    return () => { alive = false; };
  }, [needSearch, name, site]);

  const box = { width: size, height: size };

  if (app && !failed) {
    return (
      <img src={app} alt="" draggable={false} loading="lazy" onError={() => setFailed(true)}
        className={cn("shrink-0 rounded-xl object-cover", className)} style={box} />
    );
  }

  const shown = mapped && !failed ? { url: mapped, kind: "brand" as const } : found;
  if (shown) {
    const inner = shown.kind === "favicon" ? 0.62 : 0.56;
    return (
      <span className={cn("grid shrink-0 place-items-center overflow-hidden rounded-xl bg-secondary", className)} style={box}>
        <img src={shown.url} alt="" draggable={false} loading="lazy"
          onError={() => (shown === found ? setFound(null) : setFailed(true))}
          style={{ width: size * inner, height: size * inner }}
          className={cn("object-contain", shown.kind === "favicon" && "rounded-md")} />
      </span>
    );
  }

  const g = getSubscriptionLogo(name);
  const Icon = g.icon;
  return (
    <span className={cn("grid shrink-0 place-items-center rounded-xl bg-secondary", className)} style={box}>
      <Icon style={{ width: size * 0.5, height: size * 0.5, color: g.color }} aria-hidden />
    </span>
  );
};
