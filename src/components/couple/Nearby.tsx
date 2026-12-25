import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Heart, LocateFixed, MapPin, Star, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { serif } from "@/components/story/chapters";
import { isDemo } from "@/demo/install";
import { useNearby, type Suggestion } from "@/hooks/useNearby";
import type { Place } from "@/lib/coupleLife";
import { howFar, type Point } from "@/lib/places";
import { CORAL } from "./CoupleLove";
import { Scene } from "./scenes";
import { WhereField } from "./WhereField";

type Home = Point & { name: string };
const HIDDEN = "ctrl.couple.nearby.hidden";
const read = <T,>(key: string, fallback: T): T => { try { return JSON.parse(localStorage.getItem(key) ?? "null") ?? fallback; } catch { return fallback; } };
const write = (key: string, value: unknown) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* modo privado */ } };

/** Perto de vocês hoje: lugares bem avaliados da região, que mudam todo dia. */
export const Nearby = ({ coupleId, near, here, checking, asking: locating, onLocate, places, today, local, onWant }: { coupleId: string; near: Point | null; /** Onde a pessoa está, se ela permitiu. */ here: Point | null; checking: boolean; asking: boolean; onLocate: () => Promise<Point | null>; places: Place[]; today: string; local: boolean; onWant: (s: Suggestion) => boolean }) => {
  const still = useReducedMotion();
  const key = `ctrl.couple.home.${coupleId}`;
  const [home, setHome] = useState<Home | null>(() => read<Home | null>(key, null));
  const [asking, setAsking] = useState(false);
  const [hidden, setHidden] = useState<string[]>(() => read<string[]>(HIDDEN, []));
  // Para onde a carta sai: para o mapa, em cima, ou só some.
  const [wanted, setWanted] = useState<string | null>(null);
  // Região escolhida à mão vale mais; depois, onde a pessoa está; por fim, os lugares do casal.
  const at = home ?? here ?? (checking ? null : near);
  const locate = async () => { if (await onLocate()) { setHome(null); write(key, null); setAsking(false); } };
  const { data, isLoading, isError, refetch } = useNearby(at, today, local);
  useEffect(() => { setHome(read<Home | null>(key, null)); }, [key]);

  if (local || data?.state === "off") return null;
  const known = new Set(places.map((p) => p.name.toLocaleLowerCase()));
  const list = (data?.items ?? []).filter((s) => !hidden.includes(s.id) && !known.has(s.name.toLocaleLowerCase()));
  const searching = checking || isLoading || data?.state === "searching";
  const hide = (id: string) => { const next = [...hidden, id].slice(-300); setWanted(null); setHidden(next); write(HIDDEN, next); };

  return (
    <section aria-label="Perto de vocês hoje" className="overflow-hidden rounded-[24px] bg-card py-5 sm:py-6">
      <div className="flex flex-wrap items-end justify-between gap-3 px-5 sm:px-6">
        <div>
          <h2 className="text-[1.9rem] leading-none" style={serif}>Perto de vocês hoje</h2>
          <p role="status" className="mt-2 text-[14px] text-muted-foreground">
            {!at && !checking ? "Usem a localização ou digam a região, e todo dia chegam lugares novos." : searching ? "Buscando os lugares de hoje. Leva um ou dois minutos." : home ? `Em ${home.name}. Amanhã tem mais.` : here ? "Perto de onde você está. Amanhã tem mais." : "Na região dos lugares de vocês. Amanhã tem mais."}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {!checking && (home || !here) && <Button size="sm" disabled={locating} onClick={locate}><LocateFixed className="mr-1.5 h-3.5 w-3.5" />{locating ? "Achando você..." : "Usar minha localização"}</Button>}
          {at && !asking && <Button variant="outline" size="sm" onClick={() => setAsking(true)}><MapPin className="mr-1.5 h-3.5 w-3.5" />Trocar região</Button>}
        </div>
      </div>

      {((!at && !checking) || asking) && (
        <div className="mt-5 max-w-[460px] space-y-2 px-5 sm:px-6">
          <WhereField region value={null} near={at} onClear={() => undefined} onPick={(f) => { const next = { lat: Math.round(f.lat * 10) / 10, lng: Math.round(f.lng * 10) / 10, name: f.name }; setHome(next); write(key, next); setAsking(false); }} />
          {asking && <Button variant="ghost" size="sm" className="text-muted-foreground" onClick={() => setAsking(false)}>Cancelar</Button>}
        </div>
      )}

      {(at || checking) && (isError ? (
        <p role="alert" className="mt-5 flex flex-wrap items-center gap-3 px-5 text-[14.5px] text-muted-foreground sm:px-6">As sugestões não responderam. <Button variant="outline" size="sm" onClick={() => refetch()}>Tentar de novo</Button></p>
      ) : list.length === 0 ? (searching ? (
        <div aria-hidden className="mt-5 flex gap-3 overflow-hidden px-5 sm:px-6">{[0, 1, 2, 3].map((i) => <div key={i} className="h-[330px] w-[244px] shrink-0 animate-pulse rounded-[20px] bg-secondary" style={{ animationDelay: `${i * 160}ms` }} />)}</div>
      ) : (
        <p className="mt-5 px-5 text-[14.5px] text-muted-foreground sm:px-6">{data?.items.length ? "Vocês já viram todas de hoje." : "Hoje não veio nada para esta região. Amanhã tem busca nova."}</p>
      )) : (
        <ul className="mt-5 flex snap-x scroll-px-5 gap-3 overflow-x-auto px-5 pb-2 sm:scroll-px-6 sm:px-6">
          <AnimatePresence custom={wanted} initial={false} mode="popLayout">
            {list.map((s) => <Card key={s.id} s={s} here={here} still={!!still} wanted={wanted} onHide={() => hide(s.id)} onWant={() => { if (onWant(s)) setWanted(s.id); }} />)}
          </AnimatePresence>
        </ul>
      ))}
      {list.length > 0 && !isDemo && <p className="mt-2 px-5 text-[12.5px] text-muted-foreground sm:px-6">Notas e fotos do Google Maps</p>}
    </section>
  );
};

const Card = ({ s, here, still, wanted, onWant, onHide, ref }: { s: Suggestion; here: Point | null; still: boolean; wanted: string | null; onWant: () => void; onHide: () => void; ref?: React.Ref<HTMLLIElement> }) => {
  const [broken, setBroken] = useState(false);
  return (
    <motion.li ref={ref} layout={!still} custom={wanted} exit="exit" transition={{ type: "spring", stiffness: 300, damping: 30 }}
      variants={{ exit: (id: string | null) => (still ? { opacity: 0 } : id === s.id ? { y: -220, scale: 0.4, opacity: 0, transition: { duration: 0.5, ease: [0.5, 0, 0.8, 0.4] } } : { scale: 0.85, opacity: 0, transition: { duration: 0.2 } }) }}
      className="group relative h-[330px] w-[244px] shrink-0 snap-start overflow-hidden rounded-[20px] bg-secondary text-white">
      {s.photo && !broken ? <img src={s.photo} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setBroken(true)} className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105 motion-reduce:transition-none" /> : <Scene kind={s.kind} seed={s.id} className="absolute inset-0 h-full w-full" />}
      <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-[#1c0806] via-[#1c0806]/45 to-transparent" />
      <button type="button" aria-label={`Não mostrar ${s.name}`} onClick={onHide} className="absolute right-2.5 top-2.5 grid h-10 w-10 place-items-center rounded-full bg-black/55 transition hover:bg-black/80 active:scale-90"><X className="h-4 w-4" /></button>
      <div className="absolute inset-x-4 bottom-4">
        <p className="flex items-center gap-1.5 text-[14px] font-semibold tabular-nums"><Star aria-hidden className="h-4 w-4" fill={CORAL} stroke={CORAL} /><span className="sr-only">Nota</span>{s.rating.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}<span className="font-normal text-white/75">{`${s.reviews.toLocaleString("pt-BR")} avaliações`}</span></p>
        <a href={s.url} target="_blank" rel="noopener noreferrer" className="mt-1.5 line-clamp-2 text-[1.55rem] leading-[1.05] hover:underline" style={serif}>{s.name}</a>
        <p className="mt-1.5 line-clamp-1 text-[13.5px] text-white/80">{[s.category, s.area].filter(Boolean).join(", ")}</p>
        {here && <p className="mt-1 flex items-center gap-1.5 text-[13.5px] font-medium tabular-nums" style={{ color: "#FFB9A8" }}><LocateFixed aria-hidden className="h-3.5 w-3.5" />{`a ${howFar(here, s)} de você`}</p>}
        <Button className="mt-3.5 h-11 w-full" style={{ background: CORAL, color: "#2B0B08" }} onClick={onWant}><Heart className="mr-2 h-4 w-4" fill="currentColor" />Quero ir</Button>
      </div>
    </motion.li>
  );
};
