import { useEffect, useRef, useState, type ReactNode } from "react";
import { animate, motion, useReducedMotion } from "framer-motion";
import { Camera, Heart, ImagePlus, MoveVertical, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useConfirm } from "@/components/hero/ConfirmDialog";
import type { Couple } from "@/hooks/useCouple";
import { shrink, useCoupleCover } from "@/hooks/useCoupleCover";
import type { Person } from "@/hooks/useCoupleMoney";
import { useToast } from "@/hooks/use-toast";
import { coupleTime, togetherFor } from "@/lib/couple";
import { cn } from "@/lib/utils";
import { CORAL, FloatingHearts } from "./CoupleLove";
import { Face, FormError } from "./parts";

/** Mesma proporção da janela de ajuste (aspect-[2.64]): o que foi enquadrado lá é o que aparece aqui. */
const SHAPE = "sm:aspect-[2.64]";

/** Topo do +2: foto do casal, nomes e há quanto tempo estão juntos. Sem foto, fica o fundo coral. */
export const CoupleBanner = ({ couple, people, settings, demo }: { couple: Couple; people: Person[]; settings?: ReactNode; demo?: boolean }) => {
  const cover = useCoupleCover(couple, !demo);
  const [open, setOpen] = useState(false);
  // Na prévia local a foto fica só na memória.
  const [local, setLocal] = useState<{ url: string | null; y: number }>({ url: null, y: 50 });
  const url = demo ? local.url : cover.url;
  const y = demo ? local.y : couple.cover_y ?? 50;
  const names = people.map((p) => p.name).join(" e ");
  const since = togetherFor(couple.started_at, couple.created_at, new Date());
  const time = coupleTime(couple.started_at, couple.created_at, new Date());
  const line = [couple.couple_name ? names : null, since ? `juntos há ${since}` : null].filter(Boolean).join(", ");

  return (
    <header className={cn("relative isolate flex items-end overflow-hidden rounded-[20px]", url ? `h-72 sm:h-auto ${SHAPE}` : "h-56 sm:h-48")}
      style={{ background: `radial-gradient(120% 140% at 12% 0%, ${CORAL}40, transparent 60%), radial-gradient(90% 120% at 95% 110%, ${CORAL}2e, transparent 60%), hsl(var(--c-card))` }}>
      {url ? (
        <>
          <motion.img key={url} src={url} alt="Foto do casal" draggable={false} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }}
            className="absolute inset-0 -z-10 h-full w-full object-cover" style={{ objectPosition: `50% ${y}%` }} />
          <span aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-black/80 via-black/15 to-transparent" />
        </>
      ) : <FloatingHearts count={9} />}

      <div className="absolute right-3 top-3 z-10 flex gap-2 sm:right-4 sm:top-4 [&_button]:border-transparent [&_button]:bg-black/45 [&_button]:text-white [&_button]:backdrop-blur-md [&_button:hover]:bg-black/65">
        <Button variant="outline" size={url ? "icon" : "sm"} className="h-10 rounded-full" aria-label={url ? "Trocar ou ajustar a foto" : undefined} onClick={() => setOpen(true)}>
          {url ? <Camera className="h-4 w-4" /> : <><ImagePlus className="mr-2 h-4 w-4" />Colocar foto</>}
        </Button>
        {settings}
      </div>

      <div className="flex w-full min-w-0 flex-col gap-3 p-5 sm:flex-row sm:items-end sm:gap-4 sm:p-6">
        <span className="flex shrink-0 -space-x-3">
          {people.map((p) => <span key={p.id} className="rounded-full bg-[#161616] p-[3px]"><Face person={p} size={54} /></span>)}
        </span>
        <div className="min-w-0 pb-0.5">
          <h1 className="line-clamp-2 text-balance text-[1.6rem] font-semibold leading-[1.12] tracking-tight text-white sm:text-[2rem]">{couple.couple_name || names}</h1>
          {line && <p className="mt-1 text-[14px] leading-snug text-white/80 first-letter:uppercase">{line}</p>}
        </div>
        {time && <Together {...time} />}
      </div>

      <CoverDialog open={open} onClose={() => setOpen(false)} url={url} y={y}
        onSave={async (photo, pos) => { if (demo) setLocal((l) => ({ url: photo ? URL.createObjectURL(photo) : l.url, y: pos })); else await cover.save(photo, pos); }}
        onRemove={async () => { if (demo) setLocal({ url: null, y: 50 }); else await cover.remove(); }} />
    </header>
  );
};

/** Número que conta do zero até o valor ao aparecer. */
const CountUp = ({ to }: { to: number }) => {
  const still = useReducedMotion();
  const [n, setN] = useState(still ? to : 0);
  useEffect(() => {
    if (still) return setN(to);
    const run = animate(0, to, { duration: 1.4, delay: 0.2, ease: [0.16, 1, 0.3, 1], onUpdate: (v) => setN(Math.round(v)) });
    return () => run.stop();
  }, [to, still]);
  return <>{n.toLocaleString("pt-BR")}</>;
};

/** Dias juntos e um anel que enche até o próximo aniversário de namoro. */
const Together = ({ days, years, until }: { days: number; years: number; until: number }) => {
  const still = useReducedMotion();
  const R = 21, C = 2 * Math.PI * R;
  const done = Math.min(1, Math.max(0.02, 1 - until / 365));
  const yearsLabel = `${years} ${years === 1 ? "ano" : "anos"}`;
  return (
    <motion.div initial={{ opacity: 0, y: 12, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ delay: 0.1, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className="flex shrink-0 items-center gap-3.5 self-start rounded-[22px] border border-white/10 bg-black/40 py-3 pl-3 pr-5 text-white backdrop-blur-xl sm:ml-auto sm:self-end">
      <span className="relative grid h-[52px] w-[52px] shrink-0 place-items-center">
        <svg viewBox="0 0 52 52" className="absolute inset-0 -rotate-90" aria-hidden>
          <circle cx="26" cy="26" r={R} fill="none" stroke="rgba(255,255,255,.14)" strokeWidth="4" />
          <motion.circle cx="26" cy="26" r={R} fill="none" stroke={CORAL} strokeWidth="4" strokeLinecap="round" strokeDasharray={C}
            initial={{ strokeDashoffset: still ? C * (1 - done) : C }} animate={{ strokeDashoffset: C * (1 - done) }} transition={{ delay: 0.3, duration: 1.4, ease: [0.16, 1, 0.3, 1] }} />
        </svg>
        <motion.span animate={still ? undefined : { scale: [1, 1.18, 1, 1.12, 1] }} transition={{ duration: 1.3, repeat: Infinity, repeatDelay: 1.6, ease: "easeInOut" }}>
          <Heart className="h-[18px] w-[18px]" style={{ color: CORAL, fill: CORAL }} />
        </motion.span>
      </span>
      <span className="min-w-0">
        <span className="flex items-baseline gap-1.5">
          <span className="text-[1.6rem] font-semibold leading-none tracking-tight tabular-nums"><CountUp to={days} /></span>
          <span className="text-[13px] font-medium text-white/80">{days === 1 ? "dia juntos" : "dias juntos"}</span>
        </span>
        <span className="mt-1.5 block text-[12.5px] leading-tight text-white/65">
          {until === 0 ? `Hoje vocês fazem ${yearsLabel}` : `Faltam ${until} ${until === 1 ? "dia" : "dias"} para ${yearsLabel}`}
        </span>
      </span>
    </motion.div>
  );
};

const CoverDialog = ({ open, onClose, url, y, onSave, onRemove }: {
  open: boolean; onClose: () => void; url: string | null; y: number; onSave: (photo: Blob | null, y: number) => Promise<void>; onRemove: () => Promise<void>;
}) => {
  const confirm = useConfirm();
  const { toast } = useToast();
  const input = useRef<HTMLInputElement>(null);
  const image = useRef<HTMLImageElement>(null);
  const drag = useRef<{ from: number; y: number } | null>(null);
  const [photo, setPhoto] = useState<{ blob: Blob; url: string } | null>(null);
  const [pos, setPos] = useState(y);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (open) { setPhoto(null); setPos(y); setError(null); } }, [open]);
  useEffect(() => () => { if (photo) URL.revokeObjectURL(photo.url); }, [photo]);
  const shown = photo?.url ?? url;
  const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));

  const choose = async (file?: File) => {
    if (!file) return;
    setError(null);
    if (file.size > 25 * 1024 * 1024) return setError("Essa foto passa de 25 MB. Escolha uma menor.");
    setBusy(true);
    try { const blob = await shrink(file); setPhoto({ blob, url: URL.createObjectURL(blob) }); setPos(50); }
    catch { setError("Não deu para abrir essa imagem. Tente uma foto em JPG ou PNG."); }
    finally { setBusy(false); }
  };
  const run = async (job: () => Promise<void>, done: string) => {
    setBusy(true); setError(null);
    try { await job(); toast({ title: done }); onClose(); }
    catch { setError("Não deu para salvar agora. Confira a internet e tente de novo."); }
    finally { setBusy(false); }
  };
  /** Quanto a foto sobra para cima e para baixo do recorte, em pixels. */
  const spare = () => {
    const i = image.current;
    return i?.naturalWidth ? (i.clientWidth / i.naturalWidth) * i.naturalHeight - i.clientHeight : 0;
  };

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o && !busy) onClose(); }}>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader><DialogTitle>Foto do casal</DialogTitle><DialogDescription>Só vocês dois veem. O local e o aparelho gravados na foto são retirados.</DialogDescription></DialogHeader>
        <input ref={input} type="file" accept="image/*" className="hidden" onChange={(e) => { choose(e.target.files?.[0]); e.target.value = ""; }} />
        {shown ? (
          <div role="slider" tabIndex={0} aria-label="Posição da foto" aria-orientation="vertical" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pos}
            className="group relative aspect-[2.64] cursor-grab touch-none select-none overflow-hidden rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-primary active:cursor-grabbing"
            onKeyDown={(e) => { const d = { ArrowUp: -4, ArrowDown: 4 }[e.key]; if (d) { e.preventDefault(); setPos((p) => clamp(p + d)); } }}
            onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); drag.current = { from: e.clientY, y: pos }; }}
            onPointerMove={(e) => { const s = spare(); if (drag.current && s > 0) setPos(clamp(drag.current.y - ((e.clientY - drag.current.from) / s) * 100)); }}
            onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }}>
            <img ref={image} src={shown} alt="" draggable={false} className="h-full w-full object-cover" style={{ objectPosition: `50% ${pos}%` }} />
            <span className="pointer-events-none absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-1.5 whitespace-nowrap rounded-full bg-black/60 px-3 py-1.5 text-[12.5px] font-medium text-white backdrop-blur"><MoveVertical className="h-3.5 w-3.5" />Arraste para ajustar</span>
          </div>
        ) : (
          <button type="button" disabled={busy} onClick={() => input.current?.click()} className="grid h-52 w-full place-items-center rounded-2xl border border-dashed border-foreground/15 transition-colors hover:bg-secondary/50">
            <span className="flex flex-col items-center gap-3"><span className="grid h-12 w-12 place-items-center rounded-full text-[#111]" style={{ background: CORAL }}><ImagePlus className="h-5 w-5" /></span><span className="text-[15px] font-medium">{busy ? "Abrindo..." : "Escolher uma foto"}</span></span>
          </button>
        )}
        <FormError>{error}</FormError>
        <div className="flex flex-wrap items-center justify-end gap-2">
          {url && !photo && <Button variant="ghost" className="mr-auto text-muted-foreground" disabled={busy} onClick={async () => { if (await confirm({ title: "Remover a foto?", description: "Ela é apagada para os dois.", confirmLabel: "Remover" })) run(onRemove, "Foto removida"); }}><Trash2 className="mr-2 h-4 w-4" />Remover</Button>}
          {shown && <Button variant="outline" disabled={busy} onClick={() => input.current?.click()}>Trocar foto</Button>}
          <Button disabled={busy || !shown || (!photo && pos === y)} onClick={() => run(() => onSave(photo?.blob ?? null, pos), "Foto salva")}>{busy && shown ? "Salvando..." : "Salvar"}</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
