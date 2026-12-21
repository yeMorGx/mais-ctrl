import type { CSSProperties } from "react";
import { SubscriptionLogo } from "@/components/dashboard/SubscriptionLogo";
import { bankSite, KIND_LABEL, NETWORKS, themeOf, type CardDraft } from "@/lib/userCards";
import { cn } from "@/lib/utils";
import { CardNetworkLogo } from "./CardNetworkLogo";

const Chip = () => (
  <svg viewBox="0 0 48 36" className="h-full w-auto" aria-hidden>
    <defs>
      <linearGradient id="chip-metal" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#F4E3B2" /><stop offset=".5" stopColor="#CDAA62" /><stop offset="1" stopColor="#EED697" />
      </linearGradient>
    </defs>
    <rect width="48" height="36" rx="7" fill="url(#chip-metal)" />
    <path d="M0 12h15M0 24h15M33 12h15M33 24h15M15 0v36M33 0v36M15 18h18" stroke="#7A5C22" strokeOpacity=".55" strokeWidth="1.2" fill="none" />
    <rect x="15" y="9" width="18" height="18" rx="5" fill="url(#chip-metal)" stroke="#7A5C22" strokeOpacity=".55" strokeWidth="1.2" />
  </svg>
);

const Contactless = () => (
  <svg viewBox="0 0 24 24" className="h-full w-auto" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
    <path d="M6 8.5a7 7 0 0 1 0 7M10 6a12 12 0 0 1 0 12M14 3.5a17 17 0 0 1 0 17" />
  </svg>
);

/**
 * Frente do cartão. As medidas usam cqw (largura do próprio cartão), então ele fica igual em qualquer tamanho.
 * Mostra só apelido, banco, bandeira e os 4 últimos números.
 */
export const CardFace = ({ card, className, style }: { card: CardDraft; className?: string; style?: CSSProperties }) => {
  const t = themeOf(card.color);
  const light = t.ink === "light";
  const network = NETWORKS.find((n) => n.key === card.network);
  return (
    <div style={{ containerType: "inline-size", ...style }} className={cn("w-full select-none", className)}>
      <div
        className="relative aspect-[1.586] w-full overflow-hidden"
        style={{
          borderRadius: "5cqw",
          color: light ? "#fff" : "#15171A",
          background: `radial-gradient(90% 120% at 8% -10%, ${t.glow}66 0%, transparent 60%), linear-gradient(135deg, ${t.from} 0%, ${t.to} 100%)`,
          boxShadow: `inset 0 0 0 1px rgb(255 255 255 / ${light ? 0.12 : 0.4}), inset 0 1.5px 0 rgb(255 255 255 / ${light ? 0.24 : 0.7})`,
        }}
      >
        {/* relevo: arcos finos saindo do canto, como a gravação do cartão */}
        <svg viewBox="0 0 317 200" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden
          fill="none" stroke={light ? "#fff" : "#000"} strokeOpacity={light ? 0.07 : 0.06}>
          {[70, 100, 130, 160, 190, 220, 250].map((r) => <circle key={r} cx="300" cy="215" r={r} strokeWidth="9" />)}
        </svg>

        <div className="absolute inset-x-[5.5cqw] top-[3.6cqw] flex h-[9cqw] items-center gap-[2.6cqw]">
          {card.bank && (
            <span className="grid h-[8.4cqw] w-[8.4cqw] shrink-0 place-items-center overflow-hidden bg-white" style={{ borderRadius: "2.2cqw" }}>
              <SubscriptionLogo name={card.bank} website={bankSite(card.bank)} size={96}
                className="!h-full !w-full !rounded-none !bg-white [&>img]:!h-[74%] [&>img]:!w-[74%]" />
            </span>
          )}
          <span className="min-w-0 flex-1 truncate font-semibold tracking-[-0.01em]" style={{ fontSize: "5.2cqw" }}>
            {card.name || "Seu cartão"}
          </span>
          <span className="shrink-0 font-medium opacity-80" style={{ fontSize: "3.6cqw" }}>{KIND_LABEL[card.kind]}</span>
        </div>

        <div className="absolute left-[5.5cqw] top-[23cqw] flex h-[9cqw] items-center gap-[3cqw]">
          {card.format === "physical" ? <Chip /> : (
            <span className="rounded-full px-[3cqw] py-[1cqw] font-medium"
              style={{ fontSize: "3.4cqw", background: light ? "rgb(255 255 255 / .16)" : "rgb(0 0 0 / .1)" }}>Virtual</span>
          )}
          <span className="h-[6.4cqw] opacity-80"><Contactless /></span>
        </div>

        <p className="absolute bottom-[5cqw] left-[5.5cqw] flex items-center gap-[2.4cqw] font-medium tabular-nums tracking-[0.08em]" style={{ fontSize: "5.4cqw" }}>
          <span aria-hidden className="tracking-[0.12em] opacity-75">••••</span>
          <span><span className="sr-only">final </span>{card.last4.padEnd(4, "•")}</span>
        </p>
        {network && (
          <span className="absolute bottom-[4.6cqw] right-[5.5cqw] flex h-[11cqw] items-end">
            <CardNetworkLogo network={network.key} ink={t.ink} height="11cqw" label={network.label} />
          </span>
        )}
      </div>
    </div>
  );
};
