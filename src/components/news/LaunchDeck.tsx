import { useRef } from "react";
import { X } from "lucide-react";
import type { Launch } from "@/lib/launches";
import { Camera, coverOf, isLong, toneVars } from "./parts";

export const deckSize = (l: Launch) => l.chapters.length + 1;

/** O conteúdo do modal: a capa e uma tela para cada parte. */
export const LaunchDeck = ({ launch: l, slide, onSlide, onClose, onOpen, onAll }: {
  launch: Launch; slide: number; onSlide: (n: number) => void; onClose: () => void; onOpen: (path: string) => void; onAll: () => void;
}) => {
  const total = deckSize(l), at = Math.min(Math.max(slide, 0), total - 1), last = at === total - 1;
  // O modal mostra a tela da parte, então usa o primeiro passo marcado nela.
  const c = at ? l.chapters[at - 1] : null, first = c?.steps.find((s) => (s.image ?? c.image) === c.image);
  const title = (c?.title ?? l.title) || "Sem nome", text = c?.text ?? l.description;
  const touch = useRef<number | null>(null), bars = useRef<HTMLDivElement>(null);
  const go = (n: number) => { if (n >= 0 && n < total) onSlide(n); };
  return (
    <div className="nw nw-frame" style={toneVars(l.tone)}>
      <div className="nw-deck"
        onKeyDown={(e) => {
          const n = e.key === "ArrowRight" ? at + 1 : e.key === "ArrowLeft" ? at - 1 : -1;
          if (n < 0 || n >= total) return;
          go(n);
          // O foco acompanha a barra da tela que abriu.
          bars.current?.querySelectorAll("button")[n]?.focus();
        }}
        onTouchStart={(e) => { touch.current = e.touches[0].clientX; }}
        onTouchEnd={(e) => { const d = touch.current === null ? 0 : e.changedTouches[0].clientX - touch.current; touch.current = null; if (Math.abs(d) > 60) go(at + (d < 0 ? 1 : -1)); }}>
        <div className="nw-l">
          <div className="nw-seg" ref={bars}>
            {Array.from({ length: total }, (_, i) => <button key={i} type="button" className={i <= at ? "on" : undefined} aria-label={`Ir para ${i ? l.chapters[i - 1].title : l.title}`} aria-current={i === at ? "step" : undefined} onClick={() => go(i)}><i /></button>)}
          </div>
          <p className="nw-ver">{`Versão ${l.version}`}</p>
          <div key={at} className="nw-say" aria-live="polite">
            <h2 className={`nw-serif ${isLong(title) ?? ""}`}>{title}</h2>
            <p>{text}</p>
          </div>
          <div className="nw-row">
            {!last ? <button type="button" className="nw-btn" onClick={() => go(at + 1)}>{at ? "Próxima" : "Ver o que mudou"}</button>
              : c?.link ? <button type="button" className="nw-btn" onClick={() => onOpen(c.link!)}>{c.cta}</button>
                : <button type="button" className="nw-btn" onClick={onClose}>Entendi</button>}
            {last ? l.showPage && <button type="button" className="nw-btn q" onClick={onAll}>Todas as novidades</button>
              : !at ? <button type="button" className="nw-btn q" onClick={onClose}>Depois</button>
                : c?.link && <button type="button" className="nw-btn q" onClick={() => onOpen(c.link!)}>{c.cta}</button>}
          </div>
        </div>
        <Camera key={`${at}-${c?.image ?? coverOf(l)}`} intro image={c ? c.image : coverOf(l)} alt={`Tela: ${title}`} x={first?.x} y={first?.y} z={first ? Math.min(first.z, 1.6) : 1} />
        <button type="button" className="nw-x" aria-label="Fechar" onClick={onClose}><X className="h-5 w-5" /></button>
      </div>
    </div>
  );
};
