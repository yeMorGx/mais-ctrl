import { useEffect, useRef, useState, type ReactNode } from "react";
import { ImagePlus, Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

/** Campo de texto nas duas línguas: em inglês, o português fica de referência no fundo. */
export const TextField = ({ id, label, pt, en, english, max, area, onPt, onEn }: { id: string; label: string; pt: string; en?: string; english: boolean; max: number; area?: boolean; onPt: (v: string) => void; onEn: (v: string) => void }) => {
  const props = { id, maxLength: max, value: english ? en ?? "" : pt, placeholder: english ? pt : undefined, onChange: (e: { target: { value: string } }) => (english ? onEn : onPt)(e.target.value), autoComplete: "off" };
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      {area ? <Textarea {...props} rows={2} className="min-h-[68px] resize-none [field-sizing:content]" /> : <Input {...props} />}
    </div>
  );
};

export const Panel = ({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) => (
  <section className="space-y-4 rounded-3xl bg-card p-5 sm:p-6">
    <div><h2 className="text-[17px] font-semibold">{title}</h2>{hint && <p className="mt-0.5 text-sm text-muted-foreground">{hint}</p>}</div>
    {children}
  </section>
);

/** Escolha única em botões. */
export const Choice = <T extends string>({ label, value, options, onChange, className }: { label: string; value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; className?: string }) => (
  <div role="radiogroup" aria-label={label} className={cn("flex flex-wrap gap-2", className)}>
    {options.map((o) => (
      <button key={o.value} type="button" role="radio" aria-checked={value === o.value} onClick={() => onChange(o.value)}
        className={cn("rounded-full px-4 py-2 text-sm font-medium transition-colors", value === o.value ? "bg-foreground text-background" : "bg-secondary text-foreground hover:bg-secondary/70")}>{o.label}</button>
    ))}
  </div>
);

/** Escolher, arrastar ou colar uma imagem. */
export const ImageDrop = ({ label, busy, small, onFile }: { label: string; busy: boolean; small?: boolean; onFile: (f: File) => void }) => {
  const [over, setOver] = useState(false);
  const take = (f?: File | null) => { if (f?.type.startsWith("image/") && !busy) onFile(f); };
  return (
    <label onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); take(e.dataTransfer.files[0]); }} onPaste={(e) => take(e.clipboardData.files[0])}
      className={cn("flex cursor-pointer items-center justify-center gap-3 rounded-2xl bg-secondary text-sm font-medium transition-colors focus-within:ring-2 focus-within:ring-ring hover:bg-secondary/70", small ? "h-11 px-4" : "h-40 flex-col", over && "bg-primary/15")}>
      <input type="file" accept="image/*" className="sr-only" disabled={busy} onChange={(e) => { take(e.target.files?.[0]); e.target.value = ""; }} />
      {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <ImagePlus className="h-5 w-5" />}
      <span>{busy ? "Enviando" : label}</span>
      {!small && !busy && <span className="font-normal text-muted-foreground">Ou arraste a imagem para cá</span>}
    </label>
  );
};

/** Desenha algo em tamanho real e encolhe para caber na prévia. */
export const Scaled = ({ w, h, children }: { w: number; h: number; children: ReactNode }) => {
  const box = useRef<HTMLDivElement>(null);
  const [k, setK] = useState(0);
  useEffect(() => {
    const el = box.current!;
    const read = () => setK(Math.min(1, el.clientWidth / w));
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, [w]);
  return <div ref={box} className="overflow-hidden" style={{ height: h * k }}>{k > 0 && <div style={{ width: w, height: h, transform: `scale(${k})`, transformOrigin: "0 0" }}>{children}</div>}</div>;
};
