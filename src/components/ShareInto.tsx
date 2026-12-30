import { motion, useReducedMotion } from "framer-motion";
import { MapPin, X } from "lucide-react";
import { Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { CORAL } from "@/components/couple/CoupleLove";
import { Bow, wrapStyle } from "@/components/couple/gift";
import { brl } from "@/components/couple/parts";
import type { Novo } from "@/components/couple/useNovo";
import { couplePath } from "@/components/dashboard/shell/sections";
import { serif } from "@/components/story/chapters";
import { siteOf } from "@/lib/coupleLife";
import { readProduct, readShared } from "@/lib/shareLink";

const INK = "#FFF3E6";

/**
 * Endereço que o celular abre quando a pessoa compartilha algo com o +Ctrl.
 * Mapa e Instagram vão direto para um lugar novo. Um produto pergunta antes: desejo ou sonho. O formulário já abre preenchido.
 */
export const ShareInto = () => {
  const [params] = useSearchParams(), navigate = useNavigate(), reduce = useReducedMotion();
  const text = ["title", "text", "url"].map((k) => (params.get(k) ?? "").trim()).reduce((all, part) => (!part || all.includes(part) ? all : `${all}\n${part}`), "").trim().slice(0, 2000);
  const to = (section: Parameters<typeof couplePath>[0], novo: Novo) => `${couplePath(section)}?${new URLSearchParams({ novo, ...(text ? { compartilhado: text } : {}) })}`;
  const { from } = readShared(text);
  if (!text || from === "map" || from === "instagram") return <Navigate replace to={to("places", "lugar")} />;

  const item = readProduct(text), shop = item.store ?? (item.link ? siteOf(item.link) : "");
  const go = (path: string) => navigate(path, { replace: true });
  const enter = (i: number) => (reduce ? {} : { initial: { opacity: 0, y: 28 }, animate: { opacity: 1, y: 0 }, transition: { delay: 0.08 + i * 0.09, type: "spring" as const, stiffness: 170, damping: 22 } });

  return (
    <main className="dark min-h-dvh bg-background px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-[max(1.25rem,env(safe-area-inset-top))] text-foreground">
      <div className="mx-auto flex max-w-[440px] flex-col gap-3">
        <button type="button" aria-label="Fechar" onClick={() => go(couplePath("month"))} className="grid h-11 w-11 place-items-center rounded-full bg-secondary"><X className="h-5 w-5" /></button>
        <motion.header {...enter(0)} className="pb-4 pt-3">
          {shop && <p className="text-[14.5px] text-muted-foreground">{shop}</p>}
          <h1 className="mt-1 line-clamp-3 break-words text-[2rem] leading-[1.1]" style={serif}>{item.name || "Onde guardar este link?"}</h1>
          {item.price !== null && <p className="mt-2 text-[17px] font-semibold tabular-nums">{brl(item.price)}</p>}
        </motion.header>

        <motion.button {...enter(1)} whileTap={{ scale: 0.98 }} type="button" onClick={() => go(to("wishes", "desejo"))} className="relative flex min-h-[176px] w-full items-end overflow-hidden rounded-[26px] p-5 text-left" style={wrapStyle(item.name || "desejo")}>
          <span aria-hidden className="absolute inset-y-0 right-[66px] w-5" style={{ background: INK }} />
          <Bow className="absolute right-[16px] top-4 w-[120px] drop-shadow-lg" />
          <span className="relative max-w-[245px] rounded-2xl px-4 py-3 text-[#2B0B08] shadow-lg" style={{ background: INK }}>
            <span className="block text-[1.6rem] leading-tight" style={serif}>Desejo</span>
            <span className="block text-[14px] font-medium">Quero ganhar do meu par</span>
          </span>
        </motion.button>

        <motion.button {...enter(2)} whileTap={{ scale: 0.98 }} type="button" onClick={() => go(to("dreams", "sonho"))} className="relative flex min-h-[176px] w-full items-end overflow-hidden rounded-[26px] bg-card p-5 text-left">
          <svg aria-hidden viewBox="0 0 400 176" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
            <motion.path d="M0 96C60 70 110 118 180 92S310 44 400 66V176H0Z" fill={CORAL} opacity={0.35} initial={reduce ? false : { y: 90 }} animate={{ y: 0 }} transition={{ delay: 0.3, duration: 1, ease: [0.22, 1, 0.36, 1] }} />
            <motion.path d="M0 122C70 100 130 142 210 118S330 82 400 98V176H0Z" fill={CORAL} initial={reduce ? false : { y: 90 }} animate={{ y: 0 }} transition={{ delay: 0.42, duration: 1, ease: [0.22, 1, 0.36, 1] }} />
          </svg>
          <span className="relative max-w-[245px] rounded-2xl px-4 py-3 text-[#2B0B08] shadow-lg" style={{ background: INK }}>
            <span className="block text-[1.6rem] leading-tight" style={serif}>Sonho</span>
            <span className="block text-[14px] font-medium">Vamos juntar dinheiro para isso</span>
          </span>
        </motion.button>

        {!item.store && <button type="button" onClick={() => go(to("places", "lugar"))} className="mt-1 flex min-h-[48px] items-center justify-center gap-2 rounded-full text-[15px] font-medium text-muted-foreground hover:text-foreground"><MapPin className="h-4 w-4" />É um lugar para conhecer</button>}
      </div>
    </main>
  );
};
