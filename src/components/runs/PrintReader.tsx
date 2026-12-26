import { useEffect, useRef, useState } from "react";
import { ScanLine } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { shrink } from "@/hooks/useCoupleCover";
import { cn } from "@/lib/utils";
import { MAX_IMAGES, type Reading } from "../../../supabase/functions/_shared/earnings";

export type PrintReading = Extract<Reading, { state: "ok" }>;
type Answer = (Reading & { example?: boolean }) | { state: "limit" | "off" | "down" };
const PROBLEM: Record<Exclude<Answer["state"], "ok">, string> = {
  period: "O print mostra o total de mais de um dia, ou não diz de que dia é. Abra um dia só no app e mande o print dele.",
  unread: "Não achei o total do dia neste print. Mande a tela de ganhos do app ou digite abaixo.",
  limit: "Você já usou as leituras de hoje. Dá para digitar abaixo.",
  off: "A leitura de print não está disponível agora. Dá para digitar abaixo.",
  down: "A leitura não respondeu. Tente de novo ou digite abaixo.",
};
const asText = (b: Blob) => new Promise<string>((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.onerror = no; r.readAsDataURL(b); });

/** Lê o print da tela de ganhos e devolve os valores para a pessoa conferir. O print não é guardado. */
export const PrintReader = ({ onRead }: { /** Preenche a tela e devolve a frase do que mudou. */ onRead: (r: PrintReading) => string }) => {
  const [shots, setShots] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ text: string; ok: boolean } | null>(null);
  const input = useRef<HTMLInputElement>(null);
  // Fechou a janela ou mandou outro print: a resposta antiga não mexe mais na tela.
  const turn = useRef(0);
  useEffect(() => () => { turn.current++; }, []);

  // A pessoa pode mexer na tela enquanto o print é lido: vale o que estiver lá quando a resposta chegar.
  const fill = useRef(onRead);
  fill.current = onRead;

  const read = async (files: File[]) => {
    const mine = ++turn.current, late = () => mine !== turn.current;
    setNote(null); setShots([]); setBusy(true);
    const end = (text: string, ok = false) => { if (!late()) { setNote({ text, ok }); setBusy(false); } };
    let images: string[];
    try { images = await Promise.all(files.slice(0, MAX_IMAGES).map(async (f) => asText(await shrink(f, 2000)))); }
    catch { return end("Esse arquivo não abriu como imagem. Mande o print em PNG ou JPG."); }
    if (late()) return;
    setShots(images);
    const { data, error } = await supabase.functions.invoke<Answer>("read-earnings", { body: { images } });
    if (late()) return;
    if (error || !data?.state) return end(PROBLEM.down);
    if (data.state !== "ok") return end(PROBLEM[data.state]);
    const done = fill.current(data);
    end(data.example ? `${done} Na demonstração, a leitura é um exemplo.` : done, true);
  };
  const latest = useRef(read);
  latest.current = read;
  useEffect(() => {
    const paste = (e: ClipboardEvent) => {
      const files = [...(e.clipboardData?.files ?? [])].filter((f) => f.type.startsWith("image/"));
      if (files.length) { e.preventDefault(); latest.current(files); }
    };
    window.addEventListener("paste", paste);
    return () => window.removeEventListener("paste", paste);
  }, []);

  return (
    <div className="rounded-2xl bg-secondary/50 p-4">
      <input ref={input} type="file" accept="image/*" multiple hidden aria-label="Print dos ganhos" onInput={(e) => e.stopPropagation()}
        onChange={(e) => { const files = [...(e.target.files ?? [])]; e.target.value = ""; if (files.length) read(files); }} />
      <div className="flex min-h-[116px] items-center gap-4">
        <div aria-hidden className="relative h-[92px] w-[76px] shrink-0">
          {shots.length ? shots.slice(0, 3).map((s, i, all) => (
            <span key={i} className="absolute inset-y-0 left-1/2 w-[50px] overflow-hidden rounded-[10px] border-2 border-foreground/25 bg-background" style={{ transform: `translateX(-50%) translateX(${(i - (all.length - 1) / 2) * 13}px) rotate(${(i - (all.length - 1) / 2) * 7}deg)` }}>
              <img src={s} alt="" className="h-full w-full object-cover object-top" />
              {busy && <span className="print-scan" />}
            </span>
          )) : (
            <span className="absolute inset-y-0 left-1/2 flex w-[50px] -translate-x-1/2 -rotate-6 flex-col gap-[5px] rounded-[10px] border-2 border-foreground/25 bg-background p-1.5 pt-3">
              <i className="h-[3px] w-4 rounded-full bg-foreground/25" /><i className="h-2 w-8 rounded-full bg-primary" />
              <i className="mt-1 flex h-6 items-end gap-[3px]">{[45, 70, 35, 100, 60].map((h) => <b key={h} className={cn("flex-1 rounded-[2px]", h === 100 ? "bg-primary" : "bg-foreground/20")} style={{ height: `${h}%` }} />)}</i>
              <i className="h-[3px] w-6 rounded-full bg-foreground/20" />
              {busy && <span className="print-scan" />}
            </span>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[15px] font-medium">{busy ? "Lendo o print..." : note?.ok ? "Confira antes de salvar" : "Preencher com um print"}</p>
          <p role="status" className="mt-1 text-[13.5px] leading-snug text-muted-foreground">{busy ? "Leva alguns segundos." : note?.text ?? "Mande o print da tela de ganhos do dia. A IA lê os valores e o +Ctrl não guarda a imagem."}</p>
          {!busy && <button type="button" onClick={() => input.current?.click()} className="mt-2.5 inline-flex h-9 items-center gap-2 rounded-full bg-foreground/10 px-4 text-[13.5px] font-medium transition-colors hover:bg-foreground/15"><ScanLine className="h-4 w-4" />{note ? "Mandar outro print" : "Escolher print"}</button>}
        </div>
      </div>
    </div>
  );
};
