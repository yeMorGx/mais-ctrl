import { useMemo, type CSSProperties, type ReactNode } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { BookOpen, Dumbbell, Gift, Headphones, Heart, Lamp, Shirt, Sparkles, Ticket, X, type LucideIcon } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { pathTo } from "@/components/dashboard/shell/sections";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { WishKind } from "@/lib/coupleLife";
import { cn } from "@/lib/utils";
import { CORAL } from "./CoupleLove";

/** Papéis de presente: cor do papel, cor do desenho, cor do texto em cima. */
export const PAPERS = [
  { paper: "#FF8E78", ink: "#7A1F1A", text: "#2B0B08" },
  { paper: "#F6E3CC", ink: "#D9553F", text: "#2B130B" },
  { paper: "#8E2A2A", ink: "#FFB29F", text: "#FFE9E2" },
  { paper: "#FFC9AE", ink: "#B5402C", text: "#2B0F08" },
  { paper: "#3A1712", ink: "#FF8E78", text: "#FFE9E2" },
  { paper: "#F7B5A6", ink: "#8E2A2A", text: "#350F0C" },
] as const;
type Paper = (typeof PAPERS)[number];
/** O mesmo presente tem sempre o mesmo papel. */
const hash = (id: string) => [...id].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
export const paperOf = (id: string): Paper => PAPERS[hash(id) % PAPERS.length];

const svg = (body: string, size: number) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='${size}' height='${size}' viewBox='0 0 ${size} ${size}'>${body}</svg>`)}")`;
const HEART = "M12 21s-7.5-4.6-9.6-9C.9 8.600 2.600 4.500 6.300 4.500c2.300 0 4 1.300 5.700 3.500 1.700-2.200 3.400-3.500 5.700-3.500 3.700 0 5.400 4.100 3.900 7.500C19.500 16.400 12 21 12 21z";
/** Papel com estampa: listras, bolinhas, corações, xadrez ou ondas. */
export const wrapStyle = (id: string): CSSProperties => {
  const { paper, ink } = paperOf(id);
  const prints = [
    svg(`<path d='M-6 6 6-6M0 24 24 0M18 30 30 18' stroke='${ink}' stroke-width='5' opacity='.42'/>`, 24),
    svg(`<circle cx='7' cy='7' r='3.200' fill='${ink}' opacity='.55'/><circle cx='21' cy='21' r='3.200' fill='${ink}' opacity='.55'/>`, 28),
    svg(`<path d='${HEART}' fill='${ink}' opacity='.5' transform='translate(3 3) scale(.75)'/><path d='${HEART}' fill='${ink}' opacity='.5' transform='translate(27 27) scale(.75)'/>`, 48),
    svg(`<path d='M0 9h36M9 0v36' stroke='${ink}' stroke-width='9' opacity='.26'/>`, 36),
    svg(`<path d='M0 12q8-12 16 0t16 0M0 28q8-12 16 0t16 0' fill='none' stroke='${ink}' stroke-width='3' opacity='.45'/>`, 32),
  ];
  return { backgroundColor: paper, backgroundImage: prints[(hash(id) >>> 4) % prints.length] };
};

export const KIND: Record<WishKind, { label: string; icon: LucideIcon }> = {
  style: { label: "Roupa ou acessório", icon: Shirt }, beauty: { label: "Beleza", icon: Sparkles }, tech: { label: "Eletrônico", icon: Headphones },
  home: { label: "Para a casa", icon: Lamp }, book: { label: "Livro ou hobby", icon: BookOpen }, sport: { label: "Esporte", icon: Dumbbell },
  outing: { label: "Experiência", icon: Ticket }, other: { label: "Outro", icon: Gift },
};

/** Laço de fita, desenhado. */
export const Bow = ({ className, color = "#FFF3E6" }: { className?: string; color?: string }) => (
  <svg viewBox="0 0 120 84" className={className} aria-hidden>
    <g fill={color} stroke="rgba(60,10,5,.28)" strokeWidth="1.500" strokeLinejoin="round">
      <path d="M56 46 34 80l12-3 6 7 14-36zM64 46l22 34-12-3-6 7-14-36z" />
      <path d="M56 40C42 14 12 2 6 16c-6 15 14 34 50 28z" />
      <path d="M64 40C78 14 108 2 114 16c6 15-14 34-50 28z" />
      <rect x="49" y="29" width="22" height="22" rx="8" />
    </g>
    <path d="M48 36C38 24 24 16 17 18M72 36c10-12 24-20 31-18" fill="none" stroke="rgba(60,10,5,.28)" strokeWidth="1.500" strokeLinecap="round" />
  </svg>
);

const EASE = [0.65, 0, 0.35, 1] as const;
/** Embrulha o que estiver embaixo: as duas abas do papel fecham, a fita passa e o laço prende. Ao sair, desfaz na ordem contrária. */
export const Wrapping = ({ id, wrapped, children }: { id: string; wrapped: boolean; children?: ReactNode }) => {
  const still = useReducedMotion();
  const t = (delay: number, duration: number) => (still ? { duration: 0 } : { delay, duration, ease: EASE });
  const paper = wrapStyle(id);
  return (
    <AnimatePresence initial={false}>
      {wrapped && (
        <motion.div key="wrap" className="absolute inset-0 z-10 overflow-hidden rounded-[inherit]" exit={{ opacity: 1, transition: { duration: still ? 0 : 0.9 } }}>
          <motion.span aria-hidden className="absolute inset-y-0 left-0 w-1/2 origin-left" style={paper} initial={{ scaleX: 0 }} animate={{ scaleX: 1, transition: t(0, 0.35) }} exit={{ scaleX: 0, transition: t(0.4, 0.4) }} />
          <motion.span aria-hidden className="absolute inset-y-0 right-0 w-1/2 origin-right" style={paper} initial={{ scaleX: 0 }} animate={{ scaleX: 1, transition: t(0.12, 0.35) }} exit={{ scaleX: 0, transition: t(0.4, 0.4) }} />
          <motion.span aria-hidden className="absolute inset-y-0 left-1/2 w-[9%] origin-top bg-[#FFF3E6] shadow-[0_0_10px_rgba(40,5,0,.25)]" initial={{ scaleY: 0, x: "-50%" }} animate={{ scaleY: 1, x: "-50%", transition: t(0.42, 0.28) }} exit={{ scaleY: 0, x: "-50%", transition: t(0.15, 0.25) }} />
          <motion.span aria-hidden className="absolute inset-x-0 top-[42%] h-[9%] origin-left bg-[#FFF3E6] shadow-[0_0_10px_rgba(40,5,0,.25)]" initial={{ scaleX: 0 }} animate={{ scaleX: 1, transition: t(0.58, 0.28) }} exit={{ scaleX: 0, transition: t(0.15, 0.25) }} />
          <motion.span aria-hidden className="absolute left-1/2 top-[46.5%] w-[52%] max-w-[190px]" initial={{ scale: 0, x: "-50%", y: "-58%" }} animate={{ scale: 1, x: "-50%", y: "-58%", transition: still ? { duration: 0 } : { delay: 0.8, type: "spring", stiffness: 320, damping: 13 } }} exit={{ scale: 1.5, opacity: 0, x: "-50%", y: "-160%", transition: t(0, 0.35) }}>
            <Bow className="w-full drop-shadow-[0_4px_8px_rgba(40,5,0,.3)]" />
          </motion.span>
          <motion.div className="absolute inset-x-0 bottom-0 p-3" initial={{ opacity: 0 }} animate={{ opacity: 1, transition: t(0.95, 0.2) }} exit={{ opacity: 0, transition: { duration: 0.1 } }}>{children}</motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

/** Corações que saltam do centro, uma vez. */
export const HeartsBurst = ({ count = 22 }: { count?: number }) => {
  const still = useReducedMotion();
  const hearts = useMemo(() => Array.from({ length: count }, (_, i) => {
    const a = (i / count) * Math.PI * 2 + (i % 3) * 0.2, r = 130 + ((i * 67) % 150);
    return { x: Math.cos(a) * r, y: Math.sin(a) * r * 0.85 - 30, size: 12 + ((i * 7) % 18), color: PAPERS[i % PAPERS.length].paper, turn: ((i * 41) % 90) - 45 };
  }), [count]);
  if (still) return null;
  return (
    <span aria-hidden className="pointer-events-none absolute left-1/2 top-1/2 z-20">
      {hearts.map((h, i) => (
        <motion.span key={i} className="absolute" style={{ color: h.color }} initial={{ x: 0, y: 0, scale: 0, opacity: 1 }}
          animate={{ x: h.x, y: [0, h.y, h.y + 90], scale: [0, 1, 0.9], opacity: [1, 1, 0], rotate: h.turn }} transition={{ duration: 1.5, ease: [0.16, 1, 0.3, 1] }}>
          <Heart style={{ width: h.size, height: h.size }} fill="currentColor" strokeWidth={0} />
        </motion.span>
      ))}
    </span>
  );
};

/** Tela cheia para um momento: abrir um presente, dar match. */
export const Moment = ({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) => (
  <DialogPrimitive.Root open={open} onOpenChange={(o) => { if (!o) onClose(); }}>
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md data-[state=open]:animate-in data-[state=open]:fade-in-0" />
      <DialogPrimitive.Content aria-describedby={undefined} className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-y-auto overflow-x-hidden p-6 text-center text-white outline-none">
        <DialogPrimitive.Title className="sr-only">{title}</DialogPrimitive.Title>
        {children}
        <DialogPrimitive.Close aria-label="Fechar" className="absolute right-4 top-4 grid h-11 w-11 place-items-center rounded-full bg-white/10 text-white transition hover:bg-white/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"><X className="h-5 w-5" /></DialogPrimitive.Close>
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  </DialogPrimitive.Root>
);

/** Limite do grátis: diz o que abre com o +Premium e que um plano vale para os dois. */
export const PremiumAsk = ({ what, onClose }: { what: string | null; onClose: () => void }) => {
  const navigate = useNavigate();
  return (
    <Dialog open={!!what} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="sm:max-w-[420px]">
        <DialogHeader><DialogTitle>{what}</DialogTitle><DialogDescription>Um assina o +Premium e os dois usam.</DialogDescription></DialogHeader>
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" onClick={onClose}>Agora não</Button>
          <Button onClick={() => navigate(pathTo("account", "plan"))}>Ver o +Premium</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

/** Nota de 1 a 5 em corações. */
export const Hearts = ({ value, onChange, size = 18, className }: { value: number; onChange?: (n: number) => void; size?: number; className?: string }) =>
  onChange ? (
    <div role="radiogroup" aria-label="Nota" className={cn("flex", className)}>
      {[1, 2, 3, 4, 5].map((n) => (
        <button key={n} type="button" role="radio" aria-checked={value === n} aria-label={`${n} de 5`} onClick={() => onChange(n)} className="grid h-11 w-11 place-items-center rounded-full transition active:scale-90">
          <Heart style={{ width: size + 8, height: size + 8, color: CORAL, opacity: n <= value ? 1 : 0.35 }} fill={n <= value ? "currentColor" : "none"} />
        </button>
      ))}
    </div>
  ) : (
    <span role="img" aria-label={`Nota ${value} de 5`} className={cn("flex gap-0.5", className)}>
      {[1, 2, 3, 4, 5].map((n) => <Heart key={n} aria-hidden style={{ width: size, height: size, opacity: n <= value ? 1 : 0.3 }} fill={n <= value ? "currentColor" : "none"} />)}
    </span>
  );
