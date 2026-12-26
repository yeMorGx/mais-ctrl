import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { LngLatBounds, Map as MapLibre, Marker, setWorkerUrl } from "maplibre-gl";
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?url";
import "maplibre-gl/dist/maplibre-gl.css";
import { Minus, Plus } from "lucide-react";
import { loadStyle, MAP_LOCALE, ROADS } from "@/components/couple/mapStyle";
import { km, type Point } from "@/lib/places";
import { cn } from "@/lib/utils";
import { brl } from "./parts";

setWorkerUrl(workerUrl);

export type Pump = Point & { id: string; name: string; price: number };
const language = () => (document.documentElement.lang.toLowerCase().startsWith("en") ? "en" : "pt");

export type MapProps = {
  /** Do mais barato ao mais caro. */ pumps: Pump[]; /** Os que mostram o preço mesmo com o mapa afastado. */ best: string[];
  chosen: string | null; onChoose: (id: string) => void; me: Point | null; vehicle: ReactNode; onFail: () => void;
};
/** Postos da cidade com o preço em cima, e o veículo da pessoa quando ela mostra onde está. */
const StationsMap = ({ pumps, best, chosen, onChoose, me, vehicle, onFail }: MapProps) => {
  const box = useRef<HTMLDivElement>(null), start = useRef(pumps), fail = useRef(onFail);
  fail.current = onFail;
  const [map, setMap] = useState<MapLibre | null>(null);
  const [near, setNear] = useState(false);
  const still = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

  const fit = (m: MapLibre, points: Point[], duration: number) => {
    const bounds = points.reduce((b, p) => b.extend([p.lng, p.lat]), new LngLatBounds());
    m.fitBounds(bounds, { padding: { top: 64, bottom: 36, left: 44, right: 72 }, maxZoom: 14.5, duration });
  };
  useEffect(() => {
    let live = true, made: MapLibre | null = null;
    loadStyle(language(), ROADS).then((style) => {
      if (!live || !box.current) return;
      const m = new MapLibre({ container: box.current, style, attributionControl: false, dragRotate: false, pitchWithRotate: false, cooperativeGestures: true, maxZoom: 18, center: [start.current[0].lng, start.current[0].lat], zoom: 11, locale: MAP_LOCALE });
      made = m;
      m.touchZoomRotate.disableRotation();
      const zoom = () => setNear(m.getZoom() >= 13);
      m.on("zoom", zoom);
      fit(m, start.current, 0);
      zoom();
      setMap(m);
    }).catch(() => { if (live) fail.current(); });
    return () => { live = false; made?.remove(); setMap(null); };
  }, []);

  // Quem mostra onde está vê a si e os postos mais perto. Longe da cidade, o mapa fica nos postos.
  const { lat, lng } = me ?? {};
  useEffect(() => {
    if (!map || lat === undefined || lng === undefined) return;
    const at = { lat, lng }, around = [...start.current].sort((a, b) => km(at, a) - km(at, b)).slice(0, 4);
    if (km(at, around[0]) < 40) fit(map, [at, ...around], still ? 0 : 1400);
  }, [map, lat, lng, still]);

  const target = pumps.find((p) => p.id === chosen);
  useEffect(() => { if (map && target) map.easeTo({ center: [target.lng, target.lat], zoom: Math.max(map.getZoom(), 14), duration: still ? 0 : 900 }); }, [map, target, still]);

  return (
    <div className="runs-map group/map relative h-[300px] overflow-hidden rounded-2xl bg-[#121715] sm:h-[340px]" data-near={near || undefined}>
      <div ref={box} className="isolate h-full w-full" />
      {map && pumps.map((p) => <PumpOnMap key={p.id} map={map} pump={p} top={best.includes(p.id)} on={p.id === chosen} onClick={() => onChoose(p.id)} />)}
      {map && me && <VehicleOnMap map={map} at={me}>{vehicle}</VehicleOnMap>}
      {map && (
        <div className="absolute right-3 top-3 flex flex-col overflow-hidden rounded-xl bg-[#1d2421]/95">
          <button type="button" aria-label="Aproximar" onClick={() => map.zoomIn()} className="grid h-10 w-10 place-items-center transition-colors hover:bg-[#2a332f]"><Plus className="h-4 w-4" /></button>
          <button type="button" aria-label="Afastar" onClick={() => map.zoomOut()} className="grid h-10 w-10 place-items-center transition-colors hover:bg-[#2a332f]"><Minus className="h-4 w-4" /></button>
        </div>
      )}
    </div>
  );
};
export default StationsMap;

/** Prende um elemento num ponto do mapa. */
const usePin = (map: MapLibre, { lat, lng }: Point, z: number) => {
  const [el] = useState(() => document.createElement("div"));
  useEffect(() => {
    const marker = new Marker({ element: el, anchor: "bottom" }).setLngLat([lng, lat]).addTo(map);
    // O botão de dentro já diz o que é.
    for (const a of ["role", "tabindex", "aria-label"]) el.removeAttribute(a);
    return () => { marker.remove(); };
  }, [map, el, lat, lng]);
  useEffect(() => { el.style.zIndex = String(z); }, [el, z]);
  return el;
};

const PumpOnMap = ({ map, pump, top, on, onClick }: { map: MapLibre; pump: Pump; top: boolean; on: boolean; onClick: () => void }) => {
  const el = usePin(map, pump, on ? 4 : top ? 3 : 1), open = on || top;
  return createPortal(
    <button type="button" aria-pressed={on} aria-label={`${pump.name}, ${brl(pump.price)}`} onClick={onClick} className="flex flex-col items-center outline-none focus-visible:ring-2 focus-visible:ring-ring">
      <span className={cn("rounded-full px-2.5 py-1 text-[13px] font-semibold leading-none tabular-nums", on ? "scale-125 bg-white text-[#0c1512]" : top ? "bg-primary text-[#06150e]" : "hidden bg-[#2a332f] text-[#e6ece9] group-data-[near]/map:block", "origin-bottom transition-transform")}>{pump.price.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
      <span className={cn("h-0 w-0 border-x-[5px] border-t-[6px] border-x-transparent", on ? "border-t-white" : top ? "border-t-primary" : "hidden border-t-[#2a332f] group-data-[near]/map:block")} />
      {!open && <span className="m-1.5 h-2.5 w-2.5 rounded-full bg-[#94a39c] group-data-[near]/map:hidden" />}
    </button>, el);
};

const VehicleOnMap = ({ map, at, children }: { map: MapLibre; at: Point; children: ReactNode }) => {
  const el = usePin(map, at, 5);
  return createPortal(
    <span className="pointer-events-none flex flex-col items-center" role="img" aria-label="Você está aqui">
      {/* Contorno branco de adesivo: qualquer cor de pintura aparece no mapa escuro. */}
      <span className="block w-[84px] [filter:drop-shadow(1.5px_0_0_#fff)_drop-shadow(-1.5px_0_0_#fff)_drop-shadow(0_1.5px_0_#fff)_drop-shadow(0_-1.5px_0_#fff)]">{children}</span>
      <span className="mt-1 h-3.5 w-3.5 rounded-full border-[3px] border-white bg-primary" />
    </span>, el);
};
