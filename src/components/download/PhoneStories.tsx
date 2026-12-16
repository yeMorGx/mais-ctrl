import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { INK, MINT, PAPER } from "@/components/story/chapters";

export const STORIES = [
  { img: "/landing/m-0.webp", k: "Painel", t: "Assinaturas, parcelas, faturas e dívidas na mesma tela." },
  { img: "/landing/m-1.webp", k: "Totais", t: "Quanto sai no mês, quanto falta pagar e o que vence em seguida." },
  { img: "/landing/m-2.webp", k: "Histórico", t: "Quanto você gastou em cada mês do ano." },
  { img: "/landing/m-3.webp", k: "Pra onde vai", t: "Os maiores gastos, separados por cartão e por tipo." },
];

const DURATION = 4200;

/**
 * Apresentação curta no formato de stories: barrinhas no topo, troca sozinha,
 * toque na metade direita avança e na esquerda volta. Segurar pausa.
 */
export const PhoneStories = ({ onIndex }: { onIndex?: (i: number) => void }) => {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const [progress, setProgress] = useState(0);
  const start = useRef(performance.now());
  const elapsed = useRef(0);
  const pressedAt = useRef(0);
  // segurar pausa; soltar depois de segurar não troca de tela
  const press = () => { pressedAt.current = performance.now(); setPaused(true); };
  const release = () => setPaused(false);
  const tap = (n: number) => { if (performance.now() - pressedAt.current < 250) go(n); };

  useEffect(() => { onIndex?.(i); }, [i, onIndex]);

  useEffect(() => {
    start.current = performance.now() - elapsed.current;
    if (paused) return;
    let raf = 0;
    const tick = (now: number) => {
      const e = now - start.current;
      elapsed.current = e;
      if (e >= DURATION) {
        elapsed.current = 0;
        setProgress(0);
        setI((x) => (x + 1) % STORIES.length);
        return;
      }
      setProgress(e / DURATION);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [i, paused]);

  const go = (n: number) => {
    elapsed.current = 0;
    setProgress(0);
    setI((n + STORIES.length) % STORIES.length);
  };

  const s = STORIES[i];
  return (
    <div className="relative mx-auto w-full max-w-[300px] lg:max-w-[340px]">
      {/* aparelho: moldura simples, sem 3D */}
      <div className="relative rounded-[2.6rem] border p-2.5" style={{ background: "#050706", borderColor: "rgba(244,241,234,.14)", boxShadow: `0 60px 120px -40px ${MINT}55, 0 30px 60px -30px rgba(0,0,0,.9)` }}>
        <div className="relative aspect-[9/19] overflow-hidden rounded-[2.1rem]" style={{ background: INK }}>
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.img
              key={s.img}
              src={s.img}
              alt={`Tela do app: ${s.k}`}
              width={600}
              height={1298}
              draggable={false}
              className="absolute inset-0 h-full w-full object-cover object-top"
              initial={{ opacity: 0, scale: 1.04 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            />
          </AnimatePresence>
          <div className="pointer-events-none absolute inset-x-0 top-0 h-24" style={{ background: "linear-gradient(180deg, rgba(0,0,0,.75), transparent)" }} />
          <div className="absolute inset-x-3 top-3 flex gap-1">
            {STORIES.map((_, k) => (
              <span key={k} className="h-[3px] flex-1 overflow-hidden rounded-full" style={{ background: "rgba(244,241,234,.25)" }}>
                <span className="block h-full rounded-full" style={{ background: PAPER, width: `${k < i ? 100 : k === i ? progress * 100 : 0}%` }} />
              </span>
            ))}
          </div>
          {/* toques: esquerda volta, direita avança, segurar pausa */}
          <button type="button" aria-label="Tela anterior" className="absolute inset-y-0 left-0 w-1/3"
            onClick={() => tap(i - 1)} onPointerDown={press} onPointerUp={release} onPointerLeave={release} />
          <button type="button" aria-label="Próxima tela" className="absolute inset-y-0 right-0 w-2/3"
            onClick={() => tap(i + 1)} onPointerDown={press} onPointerUp={release} onPointerLeave={release} />
        </div>
      </div>
    </div>
  );
};
