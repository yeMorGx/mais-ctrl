import { useEffect, useRef, useState, type CSSProperties } from "react";
import { lang } from "@/i18n/lang";
import { frame, TONES, type Launch, type NoteKind, type Tone } from "@/lib/launches";
import "./news.css";

export const toneVars = (t: Tone) => ({ "--a": TONES[t].bg, "--ai": TONES[t].ink, "--on": TONES[t].on }) as CSSProperties;
export const NOTE: Record<NoteKind, string> = { new: "Novo", improvement: "Melhoria", fix: "Correção" };
export const longDate = (iso: string) => new Date(iso).toLocaleDateString(lang, { day: "numeric", month: "long", year: "numeric" });
export const when = (iso: string) => new Date(iso).toLocaleString(lang, { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
export const coverOf = (l: Launch) => l.cover ?? l.chapters.find((c) => c.image)?.image ?? null;
export const isLong = (title: string) => (title.split(/\s+/).some((w) => w.length > 9) || title.length > 16 ? "long" : undefined);

/** Mostra a imagem inteira cobrindo a caixa e se aproxima do ponto (x, y, em %). `intro`: começa aberta e chega perto depois. */
export const Camera = ({ image, alt, x = 50, y = 50, z = 1, pin, intro }: { image: string | null; alt: string; x?: number; y?: number; z?: number; pin?: number; intro?: boolean }) => {
  const box = useRef<HTMLDivElement>(null), img = useRef<HTMLImageElement>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const [photo, setPhoto] = useState<{ src: string; w: number; h: number } | null>(null);
  const [broken, setBroken] = useState<string | null>(null);
  const [near, setNear] = useState(!intro);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const read = () => setSize({ w: el.clientWidth, h: el.clientHeight });
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, [image, broken]);
  const loaded = () => { const i = img.current; if (image && i?.naturalWidth) setPhoto({ src: image, w: i.naturalWidth, h: i.naturalHeight }); };
  // A imagem que já estava no navegador pode terminar antes do onLoad.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (img.current?.complete) loaded(); }, [image]);
  const ready = !!size?.w && !!photo && photo.src === image;
  useEffect(() => {
    if (!ready || near) return;
    const t = window.setTimeout(() => setNear(true), 350);
    return () => window.clearTimeout(t);
  }, [ready, near]);
  if (!image || broken === image) return <div className="nw-cam nw-cam-off">{image ? "A imagem não carregou." : "Sem imagem ainda."}</div>;
  const wide = ready ? frame(size, photo, 50, 50, 1) : null;
  const now = ready ? (near ? frame(size, photo, x, y, z) : { ...wide!, pin: { x: wide!.left + (wide!.w * x) / 100, y: wide!.top + (wide!.h * y) / 100 } }) : null;
  return (
    <div ref={box} className="nw-cam">
      <img ref={img} src={image} alt={alt} draggable={false} onLoad={loaded} onError={() => setBroken(image)}
        style={now ? { width: wide!.w, height: wide!.h, transform: `translate(${now.left}px, ${now.top}px) scale(${now.w / wide!.w})` } : { opacity: 0 }} />
      {now && pin && <span aria-hidden className="nw-pin" style={{ transform: `translate(${now.pin.x}px, ${now.pin.y}px)` }}>{pin}</span>}
    </div>
  );
};
