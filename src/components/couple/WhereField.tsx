import { useEffect, useId, useState } from "react";
import { MapPin, X } from "lucide-react";
import { Field } from "@/components/cards/CardFields";
import { Input } from "@/components/ui/input";
import { searchPlaces, type Found, type Point } from "@/lib/places";
import { mapLinkIn, placeFromLink, readShared } from "@/lib/shareLink";
import { cn } from "@/lib/utils";
import { CORAL } from "./CoupleLove";

export type Where = Point & { address: string };

/** Busca no mapa: escreve, escolhe e o ponto fica marcado. */
export const WhereField = ({ value, near, region = false, home = false, start = "", onPick, onClear }: { value: Where | null; /** Escolhe a cidade ou o bairro, e não um lugar. */ region?: boolean; /** Endereço de casa. */ home?: boolean; /** O que já vem escrito na busca. */ start?: string; near: Point | null; /** `link`: endereço do Google Maps colado aqui. */ onPick: (f: Found, link?: string) => void; onClear: () => void }) => {
  const id = useId();
  const [text, setText] = useState(start);
  const [state, setState] = useState<"idle" | "wait" | "done" | "error" | "nolink">("idle");
  const [list, setList] = useState<Found[]>([]);
  const [at, setAt] = useState(0);
  const q = text.trim(), lat = near?.lat, lng = near?.lng;
  const link = region ? null : mapLinkIn(q);
  useEffect(() => { setText(start); }, [start]);
  useEffect(() => {
    setList([]);
    // Link do Google Maps colado: marca o ponto sem precisar escolher na lista.
    if (link) {
      setState("wait");
      const stop = new AbortController();
      placeFromLink(link, readShared(q).name, stop.signal)
        .then((f) => { if (stop.signal.aborted) return; if (f) choose(f, link); else setState("nolink"); })
        .catch(() => { if (!stop.signal.aborted) setState("nolink"); });
      return () => stop.abort();
    }
    if (q.length < 3) { setState("idle"); return; }
    setState("wait");
    const stop = new AbortController();
    const timer = setTimeout(() => {
      searchPlaces(q, lat === undefined || lng === undefined ? null : { lat, lng }, stop.signal)
        .then((r) => { setList(r); setAt(0); setState("done"); })
        .catch(() => { if (!stop.signal.aborted) setState("error"); });
    }, 350);
    return () => { clearTimeout(timer); stop.abort(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, lat, lng]);
  const choose = (f: Found, from?: string) => { onPick(f, from); setText(""); };

  if (value) return (
    <Field label={home ? "Endereço" : "Onde fica"}>
      <div className="flex items-center gap-3 rounded-xl bg-secondary/60 py-1.5 pl-3.5 pr-1.5">
        <MapPin className="h-4 w-4 shrink-0" style={{ color: CORAL }} />
        <span className="min-w-0 flex-1 truncate text-[14px]">{value.address || "Ponto marcado no mapa"}</span>
        <button type="button" aria-label="Tirar do mapa" onClick={onClear} className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-muted-foreground hover:bg-foreground/10 hover:text-foreground"><X className="h-4 w-4" /></button>
      </div>
    </Field>
  );
  return (
    <Field label={region ? "Região de vocês" : home ? "Endereço" : "Onde fica"} htmlFor={id}>
      <Input id={id} role="combobox" aria-expanded={list.length > 0} aria-controls={`${id}-list`} aria-activedescendant={list[at] ? `${id}-${at}` : undefined} aria-autocomplete="list" autoComplete="off" maxLength={2000}
        placeholder={region ? "Cidade ou bairro" : home ? "Rua, número e cidade" : "Nome, rua ou link do Google Maps"} value={text} onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && q) { e.preventDefault(); if (list[at]) choose(list[at]); }
          if (list.length && (e.key === "ArrowDown" || e.key === "ArrowUp")) { e.preventDefault(); setAt((i) => (i + (e.key === "ArrowDown" ? 1 : list.length - 1)) % list.length); }
        }} />
      <ul id={`${id}-list`} role="listbox" aria-label="Lugares encontrados" className={cn("rounded-xl bg-secondary/60 p-1", !list.length && "hidden")}>
        {list.map((f, i) => (
          <li key={f.id} id={`${id}-${i}`} role="option" aria-selected={i === at} onMouseEnter={() => setAt(i)} onMouseDown={(e) => e.preventDefault()} onClick={() => choose(f)}
            className={cn("flex cursor-pointer items-center gap-3 rounded-lg px-2.5 py-2", i === at && "bg-foreground/10")}>
            <MapPin className="h-4 w-4 shrink-0" style={{ color: CORAL }} />
            <span className="min-w-0"><span className="block truncate text-[14px] font-medium">{f.name}</span><span className="block truncate text-[12.5px] text-muted-foreground">{f.address}</span></span>
          </li>
        ))}
      </ul>
      <p role="status" className="text-[12.5px] text-muted-foreground empty:hidden">
        {state === "wait" ? "Procurando..." : state === "nolink" ? "Esse link não mostrou o lugar. Escreva o nome para procurar." : state === "error" ? region || home ? "A busca do mapa não respondeu. Tente de novo." : "A busca do mapa não respondeu. Dá para salvar assim mesmo." : state === "done" && !list.length ? region ? "Nada com esse nome. Tente a cidade." : home ? "Nada com esse endereço. Tente só a rua e a cidade: depois você acerta o ponto no mapa." : "Nada com esse nome. Tente a rua, ou use Marcar no mapa." : null}
      </p>
    </Field>
  );
};
