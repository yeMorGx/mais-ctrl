import { useEffect, useRef, useState } from "react";
import { Download, ImagePlus, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { Segment } from "@/components/cards/CardFields";
import { isNativeApp, publicOrigin } from "@/lib/native";
import { drawRun, type RunBackground } from "@/lib/runPoster";
import { dayResult, type RunDay } from "@/lib/runs";
import { cn } from "@/lib/utils";
import { fmt } from "./parts";

/** O dia vira uma imagem para o story: a estrada, os km e o tempo. Os valores em reais só entram se a pessoa ligar. */
const ShareRun = ({ day, onClose }: { day: RunDay; onClose: () => void }) => {
  const [background, setBackground] = useState<RunBackground>("escuro");
  const [photo, setPhoto] = useState<HTMLImageElement | null>(null);
  const [values, setValues] = useState(false);
  const [image, setImage] = useState<{ url: string; file: File; background: RunBackground; values: boolean; photo: HTMLImageElement | null } | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const picker = useRef<HTMLInputElement>(null);
  const old = useRef<string | null>(null);
  const waiting = background === "foto" && !photo;
  // A imagem na tela pode ser a da escolha anterior: não deixa salvar com os valores que a pessoa acabou de esconder.
  const ready = !!image && !waiting && image.background === background && image.values === values && image.photo === photo;

  useEffect(() => {
    if (waiting) return;
    let alive = true;
    drawRun(day, { background, photo, values, date: fmt(day.work_date, "d 'de' MMMM"), host: new URL(publicOrigin()).host }).then((blob) => {
      if (!alive) return;
      const url = URL.createObjectURL(blob);
      if (old.current) URL.revokeObjectURL(old.current);
      old.current = url;
      setImage({ url, file: new File([blob], `corridas-${day.work_date}.png`, { type: "image/png" }), background, values, photo });
    }).catch(() => alive && setStatus("Não deu para montar a imagem neste aparelho."));
    return () => { alive = false; };
  }, [day, background, photo, values, waiting]);
  useEffect(() => () => { if (old.current) URL.revokeObjectURL(old.current); }, []);

  const pick = (file?: File) => {
    if (!file) return;
    setStatus(null);
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => { setPhoto(img); URL.revokeObjectURL(url); };
    img.onerror = () => { URL.revokeObjectURL(url); setStatus("Não deu para abrir essa foto. Tente outra."); };
    img.src = url;
  };
  const canShare = !!image && typeof navigator.canShare === "function" && navigator.canShare({ files: [image.file] });
  const save = () => {
    if (!image || !ready) return;
    const a = document.createElement("a");
    a.href = image.url; a.download = image.file.name; a.click();
    setStatus("Imagem salva.");
  };
  const share = async () => {
    if (!image || !ready) return;
    try { await navigator.share({ files: [image.file] }); }
    catch (e) { if ((e as Error).name !== "AbortError") setStatus("Não deu para compartilhar. Salve a imagem e poste por lá."); }
  };

  return (
    <Dialog open onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="max-h-[96dvh] overflow-y-auto sm:max-w-[760px]">
        <div className="grid gap-5 sm:grid-cols-[auto_minmax(0,1fr)] sm:gap-8">
          <div className={cn("mx-auto aspect-[9/16] h-[44dvh] overflow-hidden rounded-2xl sm:h-[min(72dvh,620px)]", background === "transparente" ? "bg-[repeating-conic-gradient(#3a3a3a_0_25%,#2b2b2b_0_50%)] bg-[length:22px_22px]" : "bg-secondary")}>
            {waiting ? (
              <button type="button" onClick={() => picker.current?.click()} className="flex h-full w-full flex-col items-center justify-center gap-3 px-6 text-center text-[14px] text-muted-foreground transition-colors hover:text-foreground"><ImagePlus className="h-7 w-7" />Escolher foto</button>
            ) : image && <img src={image.url} alt="Prévia da imagem do seu dia" className="h-full w-full object-contain" />}
          </div>
          <div className="flex min-w-0 flex-col justify-center gap-4 sm:gap-5">
            <DialogHeader><DialogTitle>Imagem para postar</DialogTitle><DialogDescription>No tamanho do story. Mostra os km, o tempo e até onde o dia pagou o combustível.</DialogDescription></DialogHeader>
            <Segment label="Fundo" value={background} onChange={(b: RunBackground) => { setBackground(b); setStatus(null); }} options={[["escuro", "Escuro"], ["foto", "Sua foto"], ["transparente", "Figurinha"]]} />
            {background === "transparente" && <p className="text-[13px] text-muted-foreground">Fundo transparente, para colocar por cima de uma foto ou vídeo no story.</p>}
            {background === "foto" && <p className="text-[13px] text-muted-foreground">A foto fica no seu aparelho, não vai para o +Ctrl.{photo && <> <button type="button" onClick={() => picker.current?.click()} className="font-medium text-primary hover:underline">Trocar foto</button></>}</p>}
            {dayResult(day).net > 0 && (
              <label className="flex items-center justify-between gap-4 rounded-2xl bg-secondary/60 px-4 py-3.5 text-[14px]">
                <span>Mostrar valores em reais<span className="mt-0.5 block text-[13px] text-muted-foreground">{values ? "Quem vir a imagem sabe quanto sobrou no seu dia." : "A imagem sai sem nenhum valor em dinheiro."}</span></span>
                <Switch checked={values} onCheckedChange={(v) => { setValues(v); setStatus(null); }} />
              </label>
            )}
            {isNativeApp() && !canShare ? <p className="rounded-xl bg-warning/10 px-3.5 py-2.5 text-[13.5px]">Nesta versão do app ainda não dá para salvar a imagem. Abra o +Ctrl no navegador do celular para postar.</p> : (
              <div className="flex gap-2">
                {canShare && <Button type="button" disabled={!ready} onClick={share} className="h-12 flex-1 font-semibold"><Share2 className="h-4 w-4" />Compartilhar</Button>}
                <Button type="button" variant={canShare ? "outline" : "default"} disabled={!ready} onClick={save} className="h-12 flex-1 font-semibold"><Download className="h-4 w-4" />Salvar imagem</Button>
              </div>
            )}
            <p role="status" className="min-h-5 text-[13.5px] text-muted-foreground">{status}</p>
          </div>
        </div>
        <input ref={picker} type="file" accept="image/*" hidden aria-label="Escolher foto" onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ""; }} />
      </DialogContent>
    </Dialog>
  );
};
export default ShareRun;
