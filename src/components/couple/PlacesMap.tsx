import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { LngLatBounds, Map as MapLibre, Marker, setWorkerUrl } from "maplibre-gl";
// Só `?url`: o arquivo já vem pronto, e o esbuild do Vite 5 o quebra ao compactar ("e is not defined"), deixando o mapa vazio.
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?url";
import "maplibre-gl/dist/maplibre-gl.css";
import { Coffee, Heart, House as HouseIcon, Landmark, LocateFixed, Maximize2, UsersRound, MapPinPlus, Minus, Pizza, Plane, Plus, TreePalm, Trees, Utensils, type LucideIcon } from "lucide-react";
import { serif } from "@/components/story/chapters";
import { Button } from "@/components/ui/button";
import type { Place, PlaceKind } from "@/lib/coupleLife";
import { homeArea, howFar, km, round, type Point } from "@/lib/places";
import type { Me } from "@/hooks/useMyPlace";
import { cn } from "@/lib/utils";
import type { Person } from "@/hooks/useCoupleMoney";
import { isTogether, type Home, type Spot } from "@/lib/where";
import { artOf } from "./art";
import { CORAL } from "./CoupleLove";
import { loadStyle, MAP_LOCALE } from "./mapStyle";
import { Face } from "./parts";
import { Picture } from "./scenes";

setWorkerUrl(workerUrl);

/** Os dois com a localização ligada. */
export type Pair = { me: Person; other: Person; mine: Spot; theirs: Spot; /** O que vai escrito embaixo do rosto do par, e dos dois quando estão juntos. */ tag: string; together: string; /** A casa em que os dois estão. */ inside: Home | null; old: boolean; /** Os dois mandando a posição agora, mesmo com o app fechado. */ live?: boolean };
/** Uma casa no mapa. `lit`: tem alguém lá agora. `mine`: a pessoa pode mudar. */
export type House = { home: Home; label: string; lit: boolean; mine: boolean };
export type PinState = "both" | "one" | "been";
export type Pin = { place: Place & Point; state: PinState; label: string };
const ICON: Record<PlaceKind, LucideIcon> = { eat: Utensils, visit: Landmark, trip: Plane };
/** Quando o nome já diz o que é, o alfinete mostra isso. */
const BY_ART: Partial<Record<ReturnType<typeof artOf>, LucideIcon>> = { park: Trees, picnic: Trees, beach: TreePalm, breakfast: Coffee, pizza: Pizza };
const LOOK: Record<PinState, { fill: string; ink: string; edge: string }> = {
  both: { fill: CORAL, ink: "#2B0B08", edge: "#FFD9CC" }, one: { fill: "#4A1B15", ink: "#FFB9A8", edge: CORAL }, been: { fill: "#FBF0E1", ink: "#8E2A2A", edge: "#FBF0E1" },
};
const ORDER: PinState[] = ["both", "one", "been"];
const BRAZIL: [number, number] = [-52, -15];
const language = () => (document.documentElement.lang.toLowerCase().startsWith("en") ? "en" : "pt");

/** O mapa do casal: o que os dois querem, o que falta decidir e onde já foram. `focus`: lugar que acabou de entrar. */
const PlacesMap = ({ pins, photo, here, hereTag, pair, look, houses, adjusting, onAdjust, onAdjusted, onHome, asking, focus, onLocate, onCorrect, onOpen, onMark }: { pins: Pin[]; /** A foto do lugar, se houver. */ photo: (path: string | null) => string | null; /** Onde a pessoa está, se ela permitiu. */ here: Me | null; /** Em casa ou num lugar marcado. */ hereTag: string | null; houses: House[]; /** A casa que a pessoa está arrastando para o ponto certo. */ adjusting: string | null; onAdjust: (p: Point) => void; onAdjusted: () => void; /** Abre a casa, ou a pergunta de onde ela fica. */ onHome: (h: Home | null) => void; /** Os dois, quando os dois ligaram. */ pair: Pair | null; /** Muda quando a pessoa pede para ver os dois. */ look: number; asking: boolean; onLocate: () => Promise<Me | null>; /** A pessoa arrastou o próprio ponto. */ onCorrect: (p: Point) => void; focus: string | null; onOpen: (id: string) => void; onMark: (p: Point) => void }) => {
  const box = useRef<HTMLDivElement>(null), rail = useRef<HTMLUListElement>(null);
  const [map, setMap] = useState<MapLibre | null>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [far, setFar] = useState(true);
  const [only, setOnly] = useState<PinState | null>(null);
  const [chosen, setChosen] = useState<string | null>(null);
  const [marking, setMarking] = useState(false);
  const shown = useMemo(() => pins.filter((p) => !only || p.state === only).sort((a, b) => (here ? km(here, a.place) - km(here, b.place) : ORDER.indexOf(a.state) - ORDER.indexOf(b.state))), [pins, only, here]);

  const fit = (m: MapLibre, points: Point[], duration = 1400, padding = { top: 175, bottom: 125, left: 44, right: 64 }) => {
    if (!points.length) return;
    const bounds = points.reduce((b, p) => b.extend([p.lng, p.lat]), new LngLatBounds());
    m.fitBounds(bounds, { padding, maxZoom: 14, duration });
  };

  const two = pair ? [pair.mine, pair.theirs] : null, twoRef = useRef(two);
  twoRef.current = two;
  const close = !!pair && (!!pair.inside || isTogether(pair.mine, pair.theirs));
  const middle = pair && { lat: (pair.mine.lat + pair.theirs.lat) / 2, lng: (pair.mine.lng + pair.theirs.lng) / 2 };

  const start = useRef(pins);
  start.current = pins;
  useEffect(() => {
    let live = true, made: MapLibre | null = null;
    setFailed(false);
    loadStyle(language()).then((style) => {
      if (!live || !box.current) return;
      const home = homeArea(start.current.map((p) => p.place));
      const m = new MapLibre({
        container: box.current, style, attributionControl: false, dragRotate: false, pitchWithRotate: false, cooperativeGestures: true, maxZoom: 18,
        center: home[0] ? [home[0].lng, home[0].lat] : BRAZIL, zoom: home[0] ? 7 : 3,
        locale: MAP_LOCALE,
      });
      made = m;
      m.touchZoomRotate.disableRotation();
      const zoom = () => setFar(m.getZoom() < 9);
      m.on("zoom", zoom);
      zoom();
      m.once("load", () => { setReady(true); if (!follow.current && !twoRef.current) fit(m, home, 1800); });
      setMap(m);
    }).catch(() => { if (live) setFailed(true); });
    return () => { live = false; made?.remove(); setMap(null); setReady(false); };
  }, [attempt]);

  // Chega perto de onde a pessoa está, tanto quanto o sinal permite. Enquanto o ponto se afina, o mapa acompanha.
  const follow = useRef(false);
  const showMe = (at: Me) => {
    if (!map) return;
    setChosen(null);
    follow.current = true;
    map.flyTo({ center: [at.lng, at.lat], zoom: closeUp(at), duration: 1600 });
    rail.current?.scrollTo({ left: 0, behavior: "smooth" });
  };
  const locate = async () => { const at = await onLocate(); if (at) showMe(at); };
  useEffect(() => {
    if (!map) return;
    const free = () => { follow.current = false; };
    map.on("dragstart", free);
    return () => { map.off("dragstart", free); };
  }, [map]);
  useEffect(() => { if (map && here && follow.current) map.easeTo({ center: [here.lng, here.lat], zoom: closeUp(here), duration: 900 }); }, [map, here]);
  // Quem já permitiu e ainda não marcou nada abre o mapa onde está.
  const alone = !!map && !!here && pins.length === 0;
  useEffect(() => { if (alone && here) map.jumpTo({ center: [here.lng, here.lat], zoom: closeUp(here) }); }, [alone, here, map]);

  // Com os dois ligados, o mapa abre mostrando os dois. Depois, só quando a pessoa pedir.
  const seeTwo = () => {
    if (!map || !twoRef.current) return;
    follow.current = false;
    setChosen(null);
    // Os rostos são maiores que os pontos, e o nome fica embaixo deles.
    fit(map, twoRef.current, 1800, { top: 160, bottom: 190, left: 80, right: 110 });
  };
  const seeTwoRef = useRef(seeTwo);
  seeTwoRef.current = seeTwo;
  const paired = ready && !!pair;
  useEffect(() => { if (paired) seeTwoRef.current(); }, [paired, look]);

  const go = (id: string) => {
    const pin = pins.find((p) => p.place.id === id);
    if (!pin || !map) return;
    follow.current = false;
    setChosen(id);
    map.flyTo({ center: [pin.place.lng, pin.place.lat], zoom: Math.max(map.getZoom(), pin.place.kind === "trip" ? 10 : 14.5), offset: [0, -20], duration: 1600 });
    const card = rail.current?.querySelector<HTMLElement>(`[data-id="${id}"]`);
    if (card && rail.current) rail.current.scrollTo({ left: card.offsetLeft - 12, behavior: "smooth" });
  };
  const goRef = useRef(go);
  goRef.current = go;
  const house = houses.find((h) => h.home.id === adjusting)?.home ?? null, mine = houses.find((h) => h.mine);
  const goHome = (h: Home) => { follow.current = false; setChosen(null); map?.flyTo({ center: [h.lng, h.lat], zoom: 16, offset: [0, 20], duration: 1600 }); };
  // Para acertar a casa, o mapa chega bem perto dela. Depois não se mexe mais.
  const found = useRef(house);
  found.current = house;
  useEffect(() => {
    const h = found.current;
    if (!map || !adjusting || !h) return;
    follow.current = false;
    setMarking(false); setChosen(null);
    map.flyTo({ center: [h.lng, h.lat], zoom: 17, duration: 1600 });
  }, [map, adjusting]);
  const busy = marking || !!house;
  const known = pins.some((p) => p.place.id === focus);
  useEffect(() => { if (focus && known && map) { setOnly(null); goRef.current(focus); } }, [focus, known, map]);

  const markRef = useRef(onMark);
  markRef.current = onMark;
  useEffect(() => {
    if (!map || !marking) return;
    const click = (e: { lngLat: { lat: number; lng: number } }) => { const p = e.lngLat; setMarking(false); markRef.current({ lat: round(p.lat), lng: round(p.lng) }); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setMarking(false); };
    map.on("click", click);
    map.getCanvas().style.cursor = "crosshair";
    window.addEventListener("keydown", esc);
    return () => { map.off("click", click); map.getCanvas().style.cursor = ""; window.removeEventListener("keydown", esc); };
  }, [map, marking]);

  const count = (s: PinState) => pins.filter((p) => p.state === s).length;
  const filters: [PinState, string][] = [["both", "Os dois querem"], ["one", "Falta decidir"], ["been", "Já fomos"]];
  return (
    <section aria-label="Nosso mapa" className="couple-map relative h-[470px] overflow-hidden rounded-[24px] bg-[#1C1210] sm:h-[520px]" data-far={far || undefined}>
      <div ref={box} className="isolate h-full w-full" />
      {map && shown.map((p, i) => <PinOnMap key={p.place.id} map={map} pin={p} photo={photo(p.place.image_path)} order={i} on={chosen === p.place.id} quiet={busy} onClick={() => (chosen === p.place.id ? onOpen(p.place.id) : go(p.place.id))} />)}
      {map && houses.filter((h) => !!house || h.home.id !== pair?.inside?.id).map((h) => <HouseOnMap key={h.home.id} map={map} house={h} moving={h.home.id === adjusting} quiet={busy} onMove={onAdjust} onClick={() => (h.mine ? onHome(h.home) : goHome(h.home))} />)}
      {map && !house && pair && close && middle && !pair.inside && <BothOnMap map={map} at={middle} pair={pair} />}
      {map && !house && pair?.inside && <BothAtHome map={map} home={pair.inside} pair={pair} quiet={busy} onClick={() => { const h = houses.find((x) => x.home.id === pair.inside?.id); if (h) (h.mine ? onHome : goHome)(h.home); }} />}
      {map && !house && ready && pair && !close && <Between map={map} a={pair.mine} b={pair.theirs} />}
      {map && !house && pair && !close && <PersonOnMap map={map} at={pair.theirs} face={pair.other} up={pair.theirs.lat > pair.mine.lat} old={pair.old} tag={pair.tag} />}
      {map && !house && here && !close && <PersonOnMap map={map} at={here} face={pair?.me} up={!!pair && pair.mine.lat >= pair.theirs.lat} tag={here.accuracy > 150 ? "Você está por aqui. Arraste para acertar" : hereTag ?? "Você está aqui"} onMove={(p) => { follow.current = false; onCorrect(p); }} />}
      <span aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-36 bg-gradient-to-b from-[#1C1210] to-transparent" />
      <div className="pointer-events-none absolute inset-x-4 top-4 sm:inset-x-6 sm:top-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-[2rem] leading-none text-[#FFE9E2] sm:text-[2.4rem]" style={serif}>Nosso mapa</h2>
            {pair?.live && <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-[#2B0B08] px-3 py-1 text-[13px] font-medium text-[#FFE9E2]"><span aria-hidden className="h-2 w-2 rounded-full bg-[#FF8E78] motion-safe:animate-pulse" />Ao vivo</p>}
          </div>
          {map && !busy && <Button size="sm" className="pointer-events-auto" onClick={() => setMarking(true)}><MapPinPlus className="mr-1.5 h-4 w-4" />Marcar no mapa</Button>}
        </div>
        {pins.length > 0 && !busy && (
          <div className="pointer-events-auto mt-3 flex gap-2 overflow-x-auto [scrollbar-width:none]">
            {filters.filter(([s]) => count(s) > 0).map(([s, text]) => (
              <button key={s} type="button" aria-pressed={only === s} onClick={() => { const next = only === s ? null : s; setOnly(next); follow.current = false; if (map) fit(map, next ? pins.filter((p) => p.state === next).map((p) => p.place) : homeArea(pins.map((p) => p.place))); }}
                className={cn("flex h-9 shrink-0 items-center gap-2 rounded-full px-3.5 text-[13px] font-medium transition-colors", only === s ? "bg-[#FFE9E2] text-[#2B0B08]" : "bg-[#2E1A16]/90 text-[#FFE9E2] hover:bg-[#43251F]")}>
                <span aria-hidden className="h-3 w-3 rounded-full border-2" style={{ background: LOOK[s].fill, borderColor: LOOK[s].edge }} />{text}<span className="tabular-nums opacity-70">{count(s)}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {marking && (
        <div role="status" className="absolute inset-x-4 bottom-4 flex items-center justify-between gap-3 rounded-[18px] bg-[#FBF0E1] py-2 pl-4 pr-2 text-[#2B0B08] sm:left-1/2 sm:right-auto sm:w-[380px] sm:-translate-x-1/2">
          <span className="text-[14.5px] font-medium">Toque no ponto onde fica o lugar</span>
          <button type="button" onClick={() => setMarking(false)} className="h-10 rounded-xl px-3.5 text-[14px] font-semibold hover:bg-[#2B0B08]/10">Cancelar</button>
        </div>
      )}
      {house && (
        <div role="status" className="absolute inset-x-4 bottom-4 flex items-center justify-between gap-3 rounded-[18px] bg-[#FBF0E1] py-2 pl-4 pr-2 text-[#2B0B08] sm:left-1/2 sm:right-auto sm:w-[400px] sm:-translate-x-1/2">
          <span className="text-[14.5px] font-medium">Arraste a casa até o ponto certo</span>
          <button type="button" onClick={onAdjusted} className="h-10 rounded-xl bg-[#2B0B08] px-5 text-[14px] font-semibold text-[#FBF0E1] hover:bg-[#3d130e]">Pronto</button>
        </div>
      )}
      {map && !busy && (
        <div className="absolute right-3 top-[112px] flex flex-col overflow-hidden rounded-2xl bg-[#2E1A16]/90 text-[#FFE9E2] sm:right-6">
          <Tool label="Onde estou" busy={asking} onClick={locate}><LocateFixed className={cn("h-4 w-4", here && "text-[#FF8E78]", asking && "animate-pulse")} /></Tool>
          {pair && <Tool label="Ver nós dois" onClick={seeTwo}><UsersRound className="h-4 w-4 text-[#FF8E78]" /></Tool>}
          <Tool label={mine ? "Ver a casa" : "Pôr a casa no mapa"} onClick={() => (mine ? goHome(mine.home) : onHome(null))}><HouseIcon className={cn("h-4 w-4", mine && "text-[#FF8E78]")} /></Tool>
          <Tool label="Aproximar" onClick={() => map.zoomIn()}><Plus className="h-4 w-4" /></Tool>
          <Tool label="Afastar" onClick={() => map.zoomOut()}><Minus className="h-4 w-4" /></Tool>
          {shown.length > 1 && <Tool label="Ver todos os pontos" onClick={() => { follow.current = false; setChosen(null); fit(map, shown.map((p) => p.place)); }}><Maximize2 className="h-4 w-4" /></Tool>}
        </div>
      )}
      {map && !busy && shown.length > 0 && (
        <ul ref={rail} aria-label="Lugares no mapa" className="absolute inset-x-0 bottom-0 flex snap-x gap-3 overflow-x-auto px-3 pb-3 pt-8 [scrollbar-width:none] sm:px-6 sm:pb-5">
          {!here && (
            <li className="shrink-0 snap-start scroll-ml-3">
              <button type="button" disabled={asking} onClick={locate} className="flex w-[250px] items-center gap-3 rounded-[18px] bg-[#FBF0E1] p-2 text-left text-[#2B0B08] transition-colors hover:bg-white">
                <span className="grid h-14 w-14 shrink-0 place-items-center rounded-[12px] bg-[#FF8E78]"><LocateFixed className="h-6 w-6" /></span>
                <span className="min-w-0 flex-1 pr-1">
                  <span className="block truncate text-[1.15rem] leading-tight" style={serif}>{asking ? "Achando você..." : "Onde você está?"}</span>
                  <span className="mt-0.5 block truncate text-[12.5px] font-medium opacity-80">Veja o que fica mais perto</span>
                </span>
              </button>
            </li>
          )}
          {!mine && (
            <li className="shrink-0 snap-start scroll-ml-3">
              <button type="button" onClick={() => onHome(null)} className="flex w-[250px] items-center gap-3 rounded-[18px] bg-[#FBF0E1] p-2 text-left text-[#2B0B08] transition-colors hover:bg-white">
                <span className="grid h-14 w-14 shrink-0 place-items-center rounded-[12px] bg-[#FF8E78]"><HouseIcon className="h-6 w-6" /></span>
                <span className="min-w-0 flex-1 pr-1">
                  <span className="block truncate text-[1.15rem] leading-tight" style={serif}>Onde fica a casa?</span>
                  <span className="mt-0.5 block truncate text-[12.5px] font-medium opacity-80">Veja quem já chegou nela</span>
                </span>
              </button>
            </li>
          )}
          {shown.map((p) => {
            const on = chosen === p.place.id;
            return (
              <li key={p.place.id} data-id={p.place.id} className="shrink-0 snap-start scroll-ml-3">
                <button type="button" aria-pressed={on} onClick={() => (on ? onOpen(p.place.id) : go(p.place.id))}
                  className={cn("flex w-[250px] items-center gap-3 rounded-[18px] p-2 text-left transition-colors duration-300", on ? "bg-[#FF8E78] text-[#2B0B08]" : "bg-[#2A1714]/95 text-[#FFE9E2] hover:bg-[#3D221C]")}>
                  <Picture kind={p.place.kind} seed={p.place.id} name={p.place.name} src={photo(p.place.image_path)} className="h-14 w-14 shrink-0 rounded-[12px]" />
                  <span className="min-w-0 flex-1 pr-1">
                    <span className="block truncate text-[1.15rem] leading-tight" style={serif}>{p.place.name}</span>
                    <span className="mt-0.5 block truncate text-[12.5px] font-medium opacity-80">{on ? "Toque para abrir" : here ? `A ${howFar(here, p.place)} de você` : p.label}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {map && !busy && pins.length === 0 && (
        <div className="absolute inset-x-4 bottom-4 rounded-[18px] bg-[#FBF0E1] p-4 text-[#2B0B08] sm:inset-x-6 sm:max-w-[380px]">
          <p className="text-[1.4rem] leading-tight" style={serif}>Marquem o primeiro ponto</p>
          <p className="mt-1 text-[14px] opacity-80">Vale o restaurante do primeiro encontro ou aquele lugar que vocês vivem adiando.</p>
          {!here && <Button size="sm" className="mt-3" disabled={asking} onClick={locate}><LocateFixed className="mr-1.5 h-4 w-4" />{asking ? "Achando você..." : "Mostrar onde estou"}</Button>}
        </div>
      )}
      {failed && (
        <div role="alert" className="absolute inset-0 grid place-items-center p-6 text-center text-[#FFE9E2]">
          <div><p className="text-[1.6rem]" style={serif}>O mapa não carregou</p><p className="mt-1 text-[14px] opacity-80">Os lugares de vocês continuam salvos.</p><Button className="mt-4" onClick={() => setAttempt((n) => n + 1)}>Tentar de novo</Button></div>
        </div>
      )}
    </section>
  );
};
export default PlacesMap;

const Tool = ({ label, busy = false, onClick, children }: { label: string; busy?: boolean; onClick: () => void; children: ReactNode }) => (
  <button type="button" aria-label={label} title={label} disabled={busy} onClick={onClick} className="grid h-10 w-10 place-items-center transition-colors hover:bg-[#43251F]">{children}</button>
);

const closeUp = (me: Me) => (me.accuracy <= 150 ? 15.5 : me.accuracy <= 1000 ? 14 : me.accuracy <= 4000 ? 12 : 10);

/** Uma pessoa no mapa. O círculo mostra a margem de erro do sinal. Com `onMove`, dá para arrastar o ponto para o lugar certo. */
const PersonOnMap = ({ map, at, tag, face, up = false, old = false, onMove }: { map: MapLibre; at: Me; tag: string; face?: Person; /** Nome em cima, para não cobrir a linha entre os dois. */ up?: boolean; /** Posição de um tempo atrás. */ old?: boolean; onMove?: (p: Point) => void }) => {
  const [el] = useState(() => document.createElement("div"));
  const { lat, lng, accuracy } = at;
  const drag = !!onMove, move = useRef(onMove);
  move.current = onMove;
  useEffect(() => {
    const marker = new Marker({ element: el, anchor: "center", draggable: drag }).setLngLat([lng, lat]).addTo(map);
    for (const a of ["role", "tabindex", "aria-label"]) el.removeAttribute(a);
    el.style.zIndex = "4";
    marker.on("dragend", () => { const p = marker.getLngLat(); move.current?.({ lat: p.lat, lng: p.lng }); });
    // Metros viram pixels conforme a aproximação do mapa.
    const size = () => el.style.setProperty("--around", `${(2 * accuracy * 2 ** map.getZoom()) / (78271.517 * Math.cos((lat * Math.PI) / 180))}px`);
    size();
    map.on("zoom", size);
    return () => { map.off("zoom", size); marker.remove(); };
  }, [map, el, lat, lng, accuracy, drag]);
  return createPortal(
    <span className="couple-me" data-face={face ? true : undefined} data-old={old || undefined} data-up={up || undefined} data-still={!drag || undefined}>
      {accuracy > 30 && <span aria-hidden className="couple-me-around" />}
      {face ? <Face person={face} size={48} className="couple-me-face" /> : <span className="couple-me-dot" />}
      <span className="couple-me-tag">{tag}</span>
    </span>, el);
};

/** Os dois no mesmo lugar: um ponto só, com os dois rostos. */
const BothOnMap = ({ map, at, pair }: { map: MapLibre; at: Point; pair: Pair }) => {
  const [el] = useState(() => document.createElement("div"));
  const { lat, lng } = at;
  useEffect(() => {
    const marker = new Marker({ element: el, anchor: "center" }).setLngLat([lng, lat]).addTo(map);
    for (const a of ["role", "tabindex", "aria-label"]) el.removeAttribute(a);
    el.style.zIndex = "4";
    return () => { marker.remove(); };
  }, [map, el, lat, lng]);
  return createPortal(
    <span className="couple-me" data-face data-both data-still>
      <span className="relative flex"><Face person={pair.me} size={48} className="couple-me-face" /><Face person={pair.other} size={48} className="couple-me-face -ml-3" /></span>
      <span className="couple-me-tag"><Heart aria-hidden className="mr-1 inline h-3 w-3 align-[-1px]" fill="currentColor" />{pair.together}</span>
    </span>, el);
};

/** Os dois em casa: a casa fica larga e cada um aparece em uma janela. */
const BothAtHome = ({ map, home, pair, quiet, onClick }: { map: MapLibre; home: Home; pair: Pair; quiet: boolean; onClick: () => void }) => {
  const [el] = useState(() => document.createElement("div"));
  const { lat, lng } = home;
  useEffect(() => {
    const marker = new Marker({ element: el, anchor: "bottom" }).setLngLat([lng, lat]).addTo(map);
    for (const a of ["role", "tabindex", "aria-label"]) el.removeAttribute(a);
    el.style.zIndex = "4";
    return () => { marker.remove(); };
  }, [map, el, lat, lng]);
  useEffect(() => { el.style.pointerEvents = quiet ? "none" : ""; }, [el, quiet]);
  return createPortal(
    <button type="button" onClick={(e) => { e.stopPropagation(); onClick(); }} className="couple-home couple-home-wide" data-lit>
      <span aria-hidden className="couple-home-glow" />
      <Heart aria-hidden className="couple-home-smoke" fill="currentColor" /><Heart aria-hidden className="couple-home-smoke" fill="currentColor" />
      <svg viewBox="0 0 160 104" className="relative h-full w-full" aria-hidden>
        <path d="M118 10h15v32h-15z" fill="#C9543F" />
        <path d="M14 42h132v56a6 6 0 0 1-6 6H20a6 6 0 0 1-6-6z" fill="#FBF0E1" />
        <path d="M76 5.400a9 9 0 0 1 8 0l69.500 34.200c5.400 2.700 3.500 10.400-2.500 10.400H9c-6 0-7.900-7.700-2.500-10.400z" fill="#FF8E78" stroke="#2B0B08" strokeOpacity=".18" />
        <path d="M69 104V79a11 11 0 0 1 22 0v25z" fill="#8E2A2A" /><circle cx="86" cy="88" r="1.800" fill="#FFC94D" />
        <path d="M80 41c-5.400-4.200-9-7.300-9-11.200a4.900 4.900 0 0 1 9-2.500 4.900 4.900 0 0 1 9 2.500c0 3.900-3.600 7-9 11.200z" fill="#2B0B08" />
      </svg>
      <span className="couple-home-pane left-[21px]"><Face person={pair.me} size={42} className="couple-home-guest" /></span>
      <span className="couple-home-pane right-[21px]"><Face person={pair.other} size={42} className="couple-home-guest" /></span>
      <span className="couple-me-tag couple-home-tag">{pair.together}</span>
    </button>, el);
};

/** A casa. Com alguém dentro, as janelas acendem e sobe um coração da chaminé. */
const HouseOnMap = ({ map, house, moving, quiet, onMove, onClick }: { map: MapLibre; house: House; moving: boolean; quiet: boolean; onMove: (p: Point) => void; onClick: () => void }) => {
  const [el] = useState(() => document.createElement("div"));
  const { lat, lng } = house.home, lit = house.lit && !moving;
  const move = useRef(onMove);
  move.current = onMove;
  useEffect(() => {
    // Com gente em casa, ela fica logo atrás do rosto.
    const marker = new Marker({ element: el, anchor: "bottom", draggable: moving, offset: lit ? [0, -14] : [0, 0] }).setLngLat([lng, lat]).addTo(map);
    for (const a of ["role", "tabindex", "aria-label"]) el.removeAttribute(a);
    marker.on("dragend", () => { const p = marker.getLngLat(); move.current({ lat: round(p.lat), lng: round(p.lng) }); });
    return () => { marker.remove(); };
  }, [map, el, lat, lng, moving, lit]);
  useEffect(() => { el.style.zIndex = moving ? "5" : "2"; el.style.pointerEvents = quiet && !moving ? "none" : ""; }, [el, moving, quiet]);
  return createPortal(
    <button type="button" aria-label={house.label} onClick={(e) => { e.stopPropagation(); if (!moving) onClick(); }} className="couple-home" data-lit={lit || undefined} data-moving={moving || undefined}>
      <span aria-hidden className="couple-home-glow" />
      {lit && <><Heart aria-hidden className="couple-home-smoke" fill="currentColor" /><Heart aria-hidden className="couple-home-smoke" fill="currentColor" /></>}
      <svg viewBox="0 0 64 60" className="relative h-full w-full" aria-hidden>
        <path d="M43 8h8v16h-8z" fill="#C9543F" />
        <path d="M12 28h40v27a4 4 0 0 1-4 4H16a4 4 0 0 1-4-4z" fill="#FBF0E1" />
        <path d="M29.4 5.2 4.9 27.4c-2.6 2.4-.9 6.6 2.6 6.6h49c3.5 0 5.200-4.200 2.600-6.600L34.600 5.200a3.900 3.900 0 0 0-5.200 0z" fill="#FF8E78" stroke="#2B0B08" strokeOpacity=".18" />
        <path d="M27 59V47a5 5 0 0 1 10 0v12z" fill="#8E2A2A" />
        <rect x="16.500" y="38.500" width="7.500" height="9" rx="1.800" className="couple-home-window" /><rect x="40" y="38.500" width="7.500" height="9" rx="1.800" className="couple-home-window" />
        <path d="M32 26.500c-3-2.300-5-4-5-6.200a2.700 2.700 0 0 1 5-1.400 2.700 2.700 0 0 1 5 1.400c0 2.200-2 3.900-5 6.200z" fill="#2B0B08" />
      </svg>
      {!lit && !moving && <span className="couple-me-tag couple-home-tag">{house.label}</span>}
    </button>, el);
};

/** A linha entre os dois, em arco, com a distância no meio. */
const Between = ({ map, a, b }: { map: MapLibre; a: Point; b: Point }) => {
  const [el] = useState(() => document.createElement("div"));
  const curve = arc(a, b), top = curve[Math.floor(curve.length / 2)];
  const key = `${a.lat},${a.lng},${b.lat},${b.lng}`;
  useEffect(() => {
    const id = "couple-between";
    map.addSource(id, { type: "geojson", data: { type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: curve } } });
    map.addLayer({ id, type: "line", source: id, layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": CORAL, "line-width": 3.5, "line-dasharray": [0.2, 2] } });
    const marker = new Marker({ element: el, anchor: "center" }).setLngLat(top).addTo(map);
    for (const x of ["role", "tabindex", "aria-label"]) el.removeAttribute(x);
    el.style.zIndex = "3";
    return () => {
      marker.remove();
      // Ao sair da tela o mapa já foi desmontado, e a linha foi junto.
      try { map.removeLayer(id); map.removeSource(id); } catch { /* mapa desmontado */ }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, el, key]);
  return createPortal(<span className="couple-between"><Heart aria-hidden className="h-3.5 w-3.5" fill="currentColor" />{howFar(a, b)}</span>, el);
};
/** Curva entre dois pontos, com a barriga para cima. */
const arc = (a: Point, b: Point): [number, number][] => {
  const [l, r] = a.lng <= b.lng ? [a, b] : [b, a], dx = r.lng - l.lng, dy = r.lat - l.lat;
  const mid = { lng: l.lng + dx / 2 - dy * 0.22, lat: l.lat + dy / 2 + dx * 0.22 };
  return Array.from({ length: 41 }, (_, i) => { const t = i / 40, u = 1 - t; return [u * u * l.lng + 2 * u * t * mid.lng + t * t * r.lng, u * u * l.lat + 2 * u * t * mid.lat + t * t * r.lat]; });
};

const PinOnMap = ({ map, pin, photo, order, on, quiet, onClick }: { map: MapLibre; pin: Pin; photo: string | null; order: number; on: boolean; quiet: boolean; onClick: () => void }) => {
  const [el] = useState(() => document.createElement("div"));
  const { lat, lng, kind, name } = pin.place;
  useEffect(() => {
    const marker = new Marker({ element: el, anchor: "bottom" }).setLngLat([lng, lat]).addTo(map);
    // Quem recebe foco e nome é o botão de dentro.
    for (const a of ["role", "tabindex", "aria-label"]) el.removeAttribute(a);
    return () => { marker.remove(); };
  }, [map, el, lat, lng]);
  useEffect(() => { el.style.zIndex = on ? "3" : pin.state === "both" ? "2" : "1"; el.style.pointerEvents = quiet ? "none" : ""; }, [el, on, pin.state, quiet]);
  const look = LOOK[pin.state], Icon = pin.state === "both" ? Heart : BY_ART[artOf(kind, pin.place.id, name)] ?? ICON[kind];
  return createPortal(
    <button type="button" aria-label={`${name}. ${pin.label}`} aria-pressed={on} onClick={(e) => { e.stopPropagation(); onClick(); }} className="couple-pin" data-on={on || undefined} data-state={pin.state} data-photo={photo ? true : undefined} style={{ animationDelay: `${300 + order * 90}ms`, color: look.ink }}>
      <svg viewBox="0 0 44 54" className="absolute inset-0 h-full w-full" aria-hidden><path d="M22 52C13 41 4 33 4 21a18 18 0 0 1 36 0c0 12-9 20-18 31z" fill={look.fill} stroke={look.edge} strokeWidth="2.5" /></svg>
      <Picture kind={kind} seed={pin.place.id} name={name} src={photo} className="absolute left-[14.5%] top-[14.2%] h-[51.5%] w-[71%] rounded-full"
        empty={<Icon className="absolute left-1/2 top-[20%] h-[37%] w-[45%] -translate-x-1/2" fill={pin.state === "both" ? "currentColor" : "none"} strokeWidth={2.2} />} />
      {photo && pin.state === "both" && <span aria-hidden className="absolute -right-0.5 top-0 grid h-5 w-5 place-items-center rounded-full" style={{ background: look.fill, boxShadow: `0 0 0 2px ${look.edge}` }}><Heart className="h-3 w-3" fill="currentColor" /></span>}
    </button>, el);
};
