import { useMemo, type ReactNode } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Heart } from "lucide-react";
import { serif } from "@/components/story/chapters";

/** Cor de destaque do espaço Couple (coral quente). Só aqui; o resto do painel segue verde. */
export const CORAL = "#FF8E78";

/** Corações bem suaves subindo devagar ao fundo do cartão. */
export const FloatingHearts = ({ count = 14 }: { count?: number }) => {
  const reduce = useReducedMotion();
  const hearts = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        left: (i * 97) % 100,
        size: 10 + ((i * 37) % 16),
        delay: (i * 1.7) % 12,
        duration: 14 + ((i * 53) % 10),
        opacity: 0.08 + ((i * 13) % 10) / 100,
      })),
    [count],
  );
  if (reduce) return null;
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      {hearts.map((h, i) => (
        <motion.span
          key={i}
          className="absolute bottom-[-30px]"
          style={{ left: `${h.left}%`, color: CORAL, opacity: h.opacity }}
          initial={{ y: 0 }}
          animate={{ y: -620, x: [0, 10, -8, 0] }}
          transition={{ duration: h.duration, delay: h.delay, repeat: Infinity, ease: "linear" }}
        >
          <Heart style={{ width: h.size, height: h.size }} fill="currentColor" strokeWidth={0} />
        </motion.span>
      ))}
    </div>
  );
};

/** Você e o lugar do par; quanto maior `closeness` (0 a 1), mais perto e mais cheio o coração. */
export const TwoHearts = ({
  me,
  partner,
  closeness,
}: {
  me: { name: string; avatarUrl?: string | null };
  partner?: { name: string; avatarUrl?: string | null } | null;
  closeness: number;
}) => {
  const gap = 56 - 40 * closeness;
  return (
    <div className="relative mx-auto flex h-24 items-center justify-center">
      <motion.div animate={{ x: -gap }} transition={{ type: "spring", stiffness: 120, damping: 16 }} className="absolute">
        <Person {...me} />
      </motion.div>
      <motion.div
        animate={{ scale: 0.8 + 0.45 * closeness }}
        transition={{ type: "spring", stiffness: 160, damping: 12 }}
        className="relative z-10 grid h-9 w-9 place-items-center rounded-full"
        style={{ background: `color-mix(in srgb, ${CORAL} ${Math.round(18 + 70 * closeness)}%, #111)` }}
      >
        <Heart className="h-4 w-4" style={{ color: closeness > 0.5 ? "#111" : CORAL }} fill={closeness > 0.5 ? "#111" : "none"} />
      </motion.div>
      <motion.div animate={{ x: gap }} transition={{ type: "spring", stiffness: 120, damping: 16 }} className="absolute">
        {partner ? (
          <Person {...partner} />
        ) : (
          <div
            className="grid h-14 w-14 place-items-center rounded-full border-2 border-dashed text-lg font-semibold"
            style={{ borderColor: `${CORAL}88`, color: CORAL }}
          >
            ?
          </div>
        )}
      </motion.div>
    </div>
  );
};

const Person = ({ name, avatarUrl }: { name: string; avatarUrl?: string | null }) =>
  avatarUrl ? (
    <img src={avatarUrl} alt={name} className="h-14 w-14 rounded-full object-cover ring-4 ring-[#111]" />
  ) : (
    <div className="grid h-14 w-14 place-items-center rounded-full text-lg font-semibold ring-4 ring-[#111]" style={{ background: `${CORAL}26`, color: CORAL }}>
      {(name || "?")[0].toUpperCase()}
    </div>
  );

/** Cartão no estilo convite: nome do casal em serifa, linha fina e data. */
export const InviteCard = ({ title, placeholder, footer }: { title: string; placeholder: string; footer: ReactNode }) => (
  <div className="relative rounded-[20px] px-6 py-6 text-center" style={{ background: `linear-gradient(180deg, ${CORAL}14, transparent)` }}>
    <p className="text-[10px] font-semibold uppercase tracking-[.3em]" style={{ color: `${CORAL}cc` }}>Espaço Couple</p>
    <p
      className="mt-2 min-h-[2.75rem] break-words text-[2.4rem] leading-[1.05] tracking-[-0.01em]"
      style={{ ...serif, color: title ? "hsl(40 20% 95%)" : "hsl(0 0% 40%)", fontStyle: title ? "normal" : "italic" }}
    >
      {title || placeholder}
    </p>
    <div className="mx-auto my-3 flex max-w-[180px] items-center gap-2" style={{ color: `${CORAL}99` }}>
      <span className="h-px flex-1" style={{ background: "currentColor" }} />
      <Heart className="h-3 w-3" fill="currentColor" strokeWidth={0} />
      <span className="h-px flex-1" style={{ background: "currentColor" }} />
    </div>
    <div className="text-xs text-muted-foreground">{footer}</div>
  </div>
);
