import { useRef } from "react";
import { ImagePlus } from "lucide-react";
import { shrink } from "@/hooks/useCoupleCover";
import { cn } from "@/lib/utils";

export type Picked = { blob: Blob; url: string };
/** Escolhe uma foto do aparelho e já devolve reduzida. */
export const PhotoField = ({ shown, alt, className, onPick, onError }: { shown: string | null; alt: string; className?: string; onPick: (p: Picked) => void; onError: (text: string) => void }) => {
  const input = useRef<HTMLInputElement>(null);
  const choose = async (file?: File) => {
    if (!file) return;
    if (file.size > 25 * 1024 * 1024) return onError("Essa foto passa de 25 MB. Escolha uma menor.");
    try { const blob = await shrink(file); onPick({ blob, url: URL.createObjectURL(blob) }); } catch { onError("Não deu para abrir essa imagem. Tente uma foto em JPG ou PNG."); }
  };
  return (
    <>
      <input ref={input} type="file" accept="image/*" className="hidden" onChange={(e) => { choose(e.target.files?.[0]); e.target.value = ""; }} />
      <button type="button" onClick={() => input.current?.click()} className={cn("group relative grid h-36 w-full shrink-0 place-items-center overflow-hidden rounded-2xl bg-secondary/60 text-[14px] font-medium text-muted-foreground transition hover:text-foreground", className)}>
        {shown && <img src={shown} alt={alt} referrerPolicy="no-referrer" className="absolute inset-0 h-full w-full object-cover" />}
        <span className={shown ? "absolute bottom-2.5 right-2.5 flex items-center gap-2 rounded-full bg-black/65 px-3.5 py-2 text-[13px] text-white" : "flex items-center gap-2"}><ImagePlus className="h-5 w-5" />{shown ? "Trocar foto" : "Colocar uma foto"}</span>
      </button>
    </>
  );
};
