import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { getAppIconUrl, getBrandLogoUrl, getSubscriptionLogo } from "@/lib/subscriptionLogos";

/**
 * Logo de uma assinatura (ou cartão) dentro da plataforma. Um só lugar para todas as telas:
 * 1) ícone oficial do app (public/brands/app), 2) logo do Simple Icons, 3) ícone genérico da categoria.
 */
export const SubscriptionLogo = ({ name, size = 40, className }: { name: string; size?: number; className?: string }) => {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [name]);

  const box = { width: size, height: size };
  const app = getAppIconUrl(name);
  if (app && !failed) {
    return (
      <img src={app} alt="" draggable={false} loading="lazy" onError={() => setFailed(true)}
        className={cn("shrink-0 rounded-xl object-cover", className)} style={box} />
    );
  }

  const url = app ? null : getBrandLogoUrl(name);
  if (url && !failed) {
    return (
      <span className={cn("grid shrink-0 place-items-center overflow-hidden rounded-xl bg-secondary", className)} style={box}>
        <img src={url} alt="" draggable={false} loading="lazy" onError={() => setFailed(true)}
          style={{ width: size * 0.56, height: size * 0.56 }} className="object-contain" />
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
