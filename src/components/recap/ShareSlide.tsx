import { useEffect, useRef, useState } from "react";
import { Check, Download, Share2 } from "lucide-react";
import { motion } from "framer-motion";
import { publicOrigin } from "@/lib/native";
import type { Recap } from "@/lib/recap";
import { drawPoster } from "@/lib/recapPoster";
import { EASE, Fade, GREEN, INK, Rise } from "./parts";

const button = "flex h-14 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-full px-3 text-[1rem] sm:text-[1.05rem] font-semibold transition-transform active:scale-[0.97] disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";

/** Última tela: a imagem pronta para postar. Começa sem valores em reais. */
export const ShareSlide = ({ recap, name }: { recap: Recap; name: string }) => {
  const [values, setValues] = useState(false);
  const [image, setImage] = useState<{ url: string; file: File } | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const old = useRef<string | null>(null);

  useEffect(() => {
    let alive = true;
    drawPoster(recap, name, values, new URL(publicOrigin()).host).then((blob) => {
      if (!alive) return;
      const url = URL.createObjectURL(blob);
      if (old.current) URL.revokeObjectURL(old.current);
      old.current = url;
      setImage({ url, file: new File([blob], `recap-${recap.year}.png`, { type: "image/png" }) });
    }).catch(() => alive && setStatus("Não deu para montar a imagem neste aparelho."));
    return () => { alive = false; };
  }, [recap, name, values]);
  useEffect(() => () => { if (old.current) URL.revokeObjectURL(old.current); }, []);

  const canShare = !!image && typeof navigator.canShare === "function" && navigator.canShare({ files: [image.file] });
  const save = () => {
    if (!image) return;
    const a = document.createElement("a");
    a.href = image.url; a.download = image.file.name; a.click();
    setStatus("Imagem salva.");
  };
  const share = async () => {
    if (!image) return;
    try { await navigator.share({ files: [image.file] }); }
    catch (e) { if ((e as Error).name !== "AbortError") setStatus("Não deu para compartilhar. Salve a imagem e poste por lá."); }
  };

  return (
    <div className="flex h-full w-full flex-col items-center gap-[2.6cqh] px-[6cqw] pb-[max(4cqh,env(safe-area-inset-bottom))] pt-[max(10cqh,80px)] md:flex-row md:justify-center md:gap-[7cqw]">
      <motion.div className="flex min-h-0 flex-1 items-center justify-center md:h-full md:flex-none" initial={{ y: "60%", rotate: -14, opacity: 0 }} animate={{ y: 0, rotate: -3, opacity: 1 }} transition={{ delay: 0.25, duration: 1, ease: EASE }}>
        {image ? <img src={image.url} alt={`Imagem do seu recap de ${recap.year}`} draggable={false} className="h-full max-h-full w-auto rounded-[22px] object-contain md:h-[78cqh]" /> : <span className="aspect-[9/16] h-full rounded-[22px] bg-white/5 md:h-[78cqh]" />}
      </motion.div>
      <div className="w-full max-w-[440px] shrink-0">
        <Rise delay={0.4} className="hidden text-[clamp(2rem,5.4cqh,3.4rem)] font-bold leading-none tracking-tight md:block">Imagem para postar</Rise>
        <Fade delay={0.7} className="md:mt-8">
          <button type="button" role="switch" aria-checked={values} onClick={() => { setValues((v) => !v); setStatus(null); }} className="flex w-full items-center justify-between gap-4 rounded-[24px_8px] bg-white/[0.08] px-5 py-4 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-white">
            <span><span className="block text-[1.05rem] font-semibold">Mostrar valores em reais</span><span className="mt-0.5 block text-[0.92rem] text-white/60">{values ? "Quem vir a imagem vê quanto você gastou." : "A imagem mostra só porcentagens e quantidades."}</span></span>
            <span className="flex h-8 w-14 shrink-0 items-center rounded-full p-1 transition-colors" style={{ background: values ? GREEN : "#3a3a3a", justifyContent: values ? "flex-end" : "flex-start" }}>
              <motion.span layout className="grid h-6 w-6 place-items-center rounded-full bg-white" transition={{ type: "spring", stiffness: 500, damping: 34 }}>{values && <Check className="h-3.5 w-3.5" color={INK} strokeWidth={3} />}</motion.span>
            </span>
          </button>
          <div className="mt-3 flex gap-3">
            {canShare && <button type="button" onClick={share} className={button} style={{ background: GREEN, color: INK }}><Share2 className="h-5 w-5" />Compartilhar</button>}
            <button type="button" onClick={save} disabled={!image} className={button} style={canShare ? { background: "rgba(255,255,255,.12)" } : { background: GREEN, color: INK }}><Download className="h-5 w-5" />Salvar imagem</button>
          </div>
          <p role="status" className="mt-3 min-h-5 text-center text-[0.95rem] text-white/70">{status}</p>
        </Fade>
      </div>
    </div>
  );
};
