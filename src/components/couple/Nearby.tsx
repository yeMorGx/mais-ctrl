import { useCallback, useEffect, useRef, useState } from "react";
import useEmblaCarousel from "embla-carousel-react";
import { useReducedMotion } from "framer-motion";
import { ChevronLeft, ChevronRight, Coffee, Heart, Landmark, LocateFixed, MapPin, Palette, Search, Sparkles, Star, Trees, Utensils, Wine, X, type LucideIcon } from "lucide-react";
import { Segment } from "@/components/cards/CardFields";
import { Button } from "@/components/ui/button";
import { serif } from "@/components/story/chapters";
import { isDemo } from "@/demo/install";
import { useNearby, type Choice, type Suggestion } from "@/hooks/useNearby";
import type { Place } from "@/lib/coupleLife";
import { howFar, km, type Point } from "@/lib/places";
import { cn } from "@/lib/utils";
import { weekStart } from "../../../supabase/functions/_shared/calendar";
import { DEFAULT_REACH, fits, REACH, WANTS, type Want } from "../../../supabase/functions/_shared/nearby";
import { CORAL } from "./CoupleLove";
import { Scene } from "./scenes";
import { WhereField } from "./WhereField";

type Home = Point & { name: string };
const KINDS: Record<Want, [string, LucideIcon]> = {
  all: ["Tudo", Sparkles], restaurant: ["Restaurantes", Utensils], cafe: ["Cafés e doces", Coffee], bar: ["Bares", Wine], sight: ["Pontos turísticos", Landmark], nature: ["Natureza", Trees], culture: ["Cultura", Palette],
};
const ANY: Choice = { want: "all", reach: DEFAULT_REACH };
const readChoice = (key: string): Choice => { const c = read<Partial<Choice>>(key, ANY); return { want: WANTS.includes(c.want as Want) ? c.want! : "all", reach: REACH.includes(c.reach as number) ? c.reach! : DEFAULT_REACH }; };
const HIDDEN = "ctrl.couple.nearby.hidden";
const read = <T,>(key: string, fallback: T): T => { try { return JSON.parse(localStorage.getItem(key) ?? "null") ?? fallback; } catch { return fallback; } };
const write = (key: string, value: unknown) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* modo privado */ } };

/** Perto de vocês esta semana: lugares bem avaliados da região, que mudam toda segunda-feira. */
export const Nearby = ({ coupleId, near, atHome, here, checking, asking: locating, onLocate, places, today, local, onWant }: { coupleId: string; near: Point | null; /** `near` é a casa. */ atHome: boolean; /** Onde a pessoa está, se ela permitiu. */ here: Point | null; checking: boolean; asking: boolean; onLocate: () => Promise<Point | null>; places: Place[]; today: string; local: boolean; onWant: (s: Suggestion) => boolean }) => {
  const still = useReducedMotion();
  const key = `ctrl.couple.home.${coupleId}`;
  const [home, setHome] = useState<Home | null>(() => read<Home | null>(key, null));
  const [asking, setAsking] = useState(false);
  // Quem está saindo continua na lista até a animação acabar.
  const [leaving, setLeaving] = useState<{ id: string; to: "map" | "away" } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const [hidden, setHidden] = useState<string[]>(() => read<string[]>(HIDDEN, []));
  // Região escolhida à mão vale mais; depois, onde a pessoa está; por fim, os lugares do casal.
  const at = home ?? here ?? (checking ? null : near);
  const locate = async () => { if (await onLocate()) { setHome(null); write(key, null); setAsking(false); } };
  // `choice`: o que é buscado, toda semana. `draft`: o que está marcado agora, que antes de buscar só filtra o que já veio.
  const choiceKey = `ctrl.couple.nearby.choice.${coupleId}`;
  const [choice, setChoice] = useState<Choice>(() => readChoice(choiceKey));
  const [draft, setDraft] = useState(choice);
  // No celular a lista de tipos rola: o escolhido fica à vista.
  const kinds = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const box = kinds.current, on = box?.querySelector<HTMLElement>("[aria-checked=true]");
    if (box && on) box.scrollTo({ left: on.offsetLeft - box.offsetLeft - (box.clientWidth - on.offsetWidth) / 2, behavior: still ? "auto" : "smooth" });
  }, [draft.want, still, at]);
  const asked = draft.want === choice.want && draft.reach === choice.reach;
  const { data, isLoading, isError, refetch } = useNearby(at, weekStart(today), local, choice);
  useEffect(() => { const c = readChoice(choiceKey); setChoice(c); setDraft(c); }, [choiceKey]);
  useEffect(() => { setHome(read<Home | null>(key, null)); }, [key]);

  if (local || data?.state === "off") return null;
  const known = new Set(places.map((p) => p.name.toLocaleLowerCase()));
  const items = data?.items ?? [], spare = data?.spare ?? [];
  const pool = (asked && items.length ? items : [...items, ...spare.filter((s) => !items.some((x) => x.id === s.id))].filter((s) => fits(s, draft.want))).filter((s) => !at || km(at, s) <= draft.reach);
  const list = pool.filter((s) => s.id === leaving?.id || (!hidden.includes(s.id) && !known.has(s.name.toLocaleLowerCase())));
  const searching = checking || isLoading || data?.state === "searching";
  const leave = (id: string, to: "map" | "away") => {
    const next = [...hidden, id].slice(-300);
    write(HIDDEN, next);
    setHidden(next); setLeaving({ id, to });
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setLeaving(null), still ? 0 : 420);
  };

  return (
    <section aria-label="Perto de vocês esta semana" className="overflow-hidden rounded-[24px] bg-card py-5 sm:py-6">
      <div className="flex flex-wrap items-end justify-between gap-3 px-5 sm:px-6">
        <div>
          <h2 className="text-[1.9rem] leading-none" style={serif}>Perto de vocês esta semana</h2>
          <p role="status" className="mt-2 text-[14px] text-muted-foreground">
            {!at && !checking ? "Usem a localização ou digam a região, e toda semana chegam lugares novos." : searching ? "Buscando os lugares da semana. Leva um ou dois minutos." : data?.limited ? "As buscas de hoje acabaram. Amanhã chegam lugares novos com essa escolha." : home ? `Em ${home.name}. Semana que vem tem mais.` : here ? "Perto de onde você está. Semana que vem tem mais." : atHome ? "Perto de casa. Semana que vem tem mais." : "Na região dos lugares de vocês. Semana que vem tem mais."}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {!checking && (home || !here) && <Button size="sm" disabled={locating} onClick={locate}><LocateFixed className="mr-1.5 h-3.5 w-3.5" />{locating ? "Achando você..." : "Usar minha localização"}</Button>}
          {at && !asking && <Button variant="outline" size="sm" onClick={() => setAsking(true)}><MapPin className="mr-1.5 h-3.5 w-3.5" />Trocar região</Button>}
        </div>
      </div>

      {((!at && !checking) || asking) && (
        <div className="mt-5 max-w-[460px] space-y-2 px-5 sm:px-6">
          <WhereField region value={null} near={at} onClear={() => undefined} onPick={(f) => { const next = { lat: Math.round(f.lat * 100) / 100, lng: Math.round(f.lng * 100) / 100, name: f.name }; setHome(next); write(key, next); setAsking(false); }} />
          {asking && <Button variant="ghost" size="sm" className="text-muted-foreground" onClick={() => setAsking(false)}>Cancelar</Button>}
        </div>
      )}

      {at && (
        <div className="mt-5 space-y-3">
          <div ref={kinds} role="radiogroup" aria-label="O que procurar" className="flex gap-2 overflow-x-auto px-5 [scrollbar-width:none] sm:flex-wrap sm:px-6">
            {WANTS.map((w) => {
              const [name, Icon] = KINDS[w], on = draft.want === w;
              return (
                <button key={w} type="button" role="radio" aria-checked={on} onClick={() => setDraft((d) => ({ ...d, want: w }))}
                  className={cn("flex h-10 shrink-0 items-center gap-2 rounded-full px-4 text-[14px] font-medium transition active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF8E78]", on ? "bg-[#FF8E78] text-[#2B0B08]" : "bg-secondary hover:bg-foreground/15")}>
                  <Icon aria-hidden className="h-4 w-4" />{name}
                </button>
              );
            })}
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 sm:px-6">
            <span className="text-[14px] text-muted-foreground">Até onde vocês vão</span>
            <div className="w-full sm:w-[360px]"><Segment label="Até onde vocês vão" value={String(draft.reach)} options={REACH.map((r) => [String(r), `${r} km`])} onChange={(v) => setDraft((d) => ({ ...d, reach: Number(v) }))} /></div>
          </div>
          {!asked && (
            <div className="mx-5 flex flex-wrap items-center justify-between gap-3 rounded-[18px] p-3 pl-4 sm:mx-6" style={{ background: CORAL, color: "#2B0B08" }}>
              <p aria-live="polite" className="text-[14.5px] font-medium">{list.length === 0 ? "Nada do que já veio combina com essa escolha." : list.length === 1 ? "1 lugar que já veio combina com essa escolha." : `${list.length} lugares que já vieram combinam com essa escolha.`}</p>
              <button type="button" onClick={() => { setChoice(draft); write(choiceKey, draft); }} className="flex h-10 items-center gap-2 rounded-full bg-[#2B0B08] px-5 text-[14px] font-semibold text-[#FBF0E1] transition hover:bg-[#3d130e] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2B0B08]"><Search aria-hidden className="h-4 w-4" />Buscar novos</button>
            </div>
          )}
        </div>
      )}

      {(at || checking) && (isError ? (
        <p role="alert" className="mt-5 flex flex-wrap items-center gap-3 px-5 text-[14.5px] text-muted-foreground sm:px-6">As sugestões não responderam. <Button variant="outline" size="sm" onClick={() => refetch()}>Tentar de novo</Button></p>
      ) : list.length === 0 ? (!asked ? null : searching ? (
        <div aria-hidden className="mt-5 flex gap-3 overflow-hidden px-5 sm:px-6">{[0, 1, 2, 3].map((i) => <div key={i} className="h-[330px] w-[244px] shrink-0 animate-pulse rounded-[20px] bg-secondary" style={{ animationDelay: `${i * 160}ms` }} />)}</div>
      ) : (
        <p className="mt-5 px-5 text-[14.5px] text-muted-foreground sm:px-6">{pool.length ? "Vocês já viram todas desta semana." : data?.limited ? "Nada do que já veio combina com essa escolha." : items.length ? "Nada a essa distância. Escolham um raio maior." : "Ainda não veio nada para esta região. Amanhã tentamos de novo."}</p>
      )) : (
        <Carousel key={`${draft.want}${draft.reach}`} list={list} here={here} still={!!still} leaving={leaving} onHide={(s) => leave(s.id, "away")} onWant={(s) => { if (onWant(s)) leave(s.id, "map"); }} />
      ))}
      {list.length > 0 && !isDemo && <p className="mt-3 px-5 text-center text-[12.5px] text-muted-foreground sm:px-6">Notas e fotos do Google Maps</p>}
    </section>
  );
};

/** Uma carta grande no meio e as vizinhas menores dos lados. Vai de seta, de dedo, de mouse ou pelo teclado. */
const Carousel = ({ list, here, still, leaving, onWant, onHide }: { list: Suggestion[]; here: Point | null; still: boolean; leaving: { id: string; to: "map" | "away" } | null; onWant: (s: Suggestion) => void; onHide: (s: Suggestion) => void }) => {
  const [view, api] = useEmblaCarousel({ loop: list.length > 5, align: "center", containScroll: false, skipSnaps: true });
  const [first] = useState(list.length > 2 ? 1 : 0);
  const [at, setAt] = useState(first);
  // Começa na segunda carta, com vizinha dos dois lados, quando há três ou mais. Fora das opções, para não voltar ao começo quando uma carta sai.
  useEffect(() => { api?.scrollTo(first, true); }, [api, first]);
  // Tamanho e brilho acompanham a distância até o meio, durante o arrasto também.
  const paint = useCallback(() => {
    if (!api) return;
    const box = api.rootNode().getBoundingClientRect(), middle = box.left + box.width / 2;
    const cards = api.slideNodes().map((n) => [n.firstElementChild as HTMLElement | null, n.getBoundingClientRect()] as const);
    for (const [card, r] of cards) {
      if (!card) continue;
      const off = Math.min(1, Math.abs(r.left + r.width / 2 - middle) / r.width);
      card.style.transform = still ? "" : `scale(${1 - off * 0.14})`;
      card.style.setProperty("--dim", String(off * 0.55));
    }
  }, [api, still]);
  useEffect(() => {
    if (!api) return;
    const pick = () => { setAt(api.selectedScrollSnap()); paint(); };
    pick();
    api.on("select", pick).on("reInit", pick).on("scroll", paint).on("resize", paint);
    return () => { api.off("select", pick).off("reInit", pick).off("scroll", paint).off("resize", paint); };
  }, [api, paint]);
  const go = (by: number) => { if (by < 0) api?.scrollPrev(still); else api?.scrollNext(still); };
  const now = Math.min(at, list.length - 1), loop = list.length > 5;
  const arrow = "grid h-12 w-12 place-items-center rounded-full bg-secondary transition hover:bg-[#FF8E78] hover:text-[#2B0B08] active:scale-90 disabled:pointer-events-none disabled:opacity-30 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF8E78]";
  return (
    <div role="group" aria-roledescription="carrossel" aria-label="Lugares da semana" className="mt-5"
      onKeyDown={(e) => { if (e.key === "ArrowLeft" || e.key === "ArrowRight") { e.preventDefault(); go(e.key === "ArrowLeft" ? -1 : 1); } }}>
      <div ref={view} className="cursor-grab overflow-hidden active:cursor-grabbing">
        <ul className="flex touch-pan-y touch-pinch-zoom">
          {list.map((s, i) => (
            <li key={s.id} aria-label={`${i + 1} de ${list.length}`} className="w-[272px] shrink-0 grow-0 px-1 sm:w-[318px]">
              <Card s={s} here={here} still={still} on={i === now} leaving={leaving?.id === s.id ? leaving.to : null} onFocus={() => api?.scrollTo(i, still)} onHide={() => onHide(s)} onWant={() => onWant(s)} />
            </li>
          ))}
        </ul>
      </div>
      <div className="mt-4 flex items-center justify-center gap-5">
        <button type="button" className={arrow} aria-label="Lugar anterior" disabled={!loop && now <= 0} onClick={() => go(-1)}><ChevronLeft className="h-5 w-5" /></button>
        <span aria-live="polite" className="min-w-[72px] text-center text-[15px] font-medium tabular-nums">{`${now + 1} de ${list.length}`}</span>
        <button type="button" className={arrow} aria-label="Próximo lugar" disabled={!loop && now >= list.length - 1} onClick={() => go(1)}><ChevronRight className="h-5 w-5" /></button>
      </div>
    </div>
  );
};

const Card = ({ s, here, still, on, leaving, onFocus, onWant, onHide }: { s: Suggestion; here: Point | null; still: boolean; /** No meio. */ on: boolean; leaving: "map" | "away" | null; onFocus: () => void; onWant: () => void; onHide: () => void }) => {
  const [broken, setBroken] = useState(false);
  return (
    // Fora do meio, o toque só traz a carta para a frente.
    <div onClickCapture={(e) => { if (!on) { e.preventDefault(); e.stopPropagation(); onFocus(); } }}
      className="origin-center will-change-transform">
      <article inert={!!leaving} className={cn("group relative h-[380px] overflow-hidden rounded-[24px] bg-secondary text-white sm:h-[420px]", !still && "transition duration-[420ms] ease-in", leaving === "map" && "-translate-y-56 scale-[0.35] opacity-0", leaving === "away" && "scale-90 opacity-0")}>
      {s.photo && !broken ? <img src={s.photo} alt="" draggable={false} loading="lazy" referrerPolicy="no-referrer" onError={() => setBroken(true)} className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105 motion-reduce:transition-none" /> : <Scene kind={s.kind} seed={s.id} name={`${s.category ?? ""} ${s.name}`} className="absolute inset-0 h-full w-full" />}
      <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-[#1c0806] via-[#1c0806]/45 to-transparent" />
      <span aria-hidden className="pointer-events-none absolute inset-0 z-10 bg-[#140504]" style={{ opacity: "var(--dim, 0)" }} />
      <button type="button" aria-label={`Não mostrar ${s.name}`} onClick={onHide} className="absolute right-2.5 top-2.5 grid h-10 w-10 place-items-center rounded-full bg-black/55 transition hover:bg-black/80 active:scale-90"><X className="h-4 w-4" /></button>
      <div className="absolute inset-x-5 bottom-5">
        <p className="flex items-center gap-1.5 text-[14px] font-semibold tabular-nums"><Star aria-hidden className="h-4 w-4" fill={CORAL} stroke={CORAL} /><span className="sr-only">Nota</span>{s.rating.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}<span className="font-normal text-white/75">{`${s.reviews.toLocaleString("pt-BR")} avaliações`}</span></p>
        <a href={s.url} target="_blank" rel="noopener noreferrer" className="mt-1.5 line-clamp-2 text-[1.95rem] leading-[1.02] hover:underline" style={serif}>{s.name}</a>
        <p className="mt-1.5 line-clamp-1 text-[13.5px] text-white/80">{[s.category, s.area].filter(Boolean).join(", ")}</p>
        {here && <p className="mt-1 flex items-center gap-1.5 text-[13.5px] font-medium tabular-nums" style={{ color: "#FFB9A8" }}><LocateFixed aria-hidden className="h-3.5 w-3.5" />{`a ${howFar(here, s)} de você`}</p>}
        <Button className="mt-3.5 h-11 w-full" style={{ background: CORAL, color: "#2B0B08" }} onClick={onWant}><Heart className="mr-2 h-4 w-4" fill="currentColor" />Quero ir</Button>
      </div>
      </article>
    </div>
  );
};
