import { lazy, Suspense, useCallback, useEffect, useMemo, useState, type ComponentType, type ReactNode } from "react";
import { LocateFixed, Navigation } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { useMyPlace } from "@/hooks/useMyPlace";
import { useStationSpots, type FuelPrice } from "@/hooks/useRuns";
import { howFar, km, type Point } from "@/lib/places";
import { cn } from "@/lib/utils";
import { brl, fmt, fuelName } from "./parts";
import type { MapProps } from "./StationsMap";

/** Sem internet ou sem suporte ao mapa, a lista continua: aqui só avisa que falhou. */
const NoMap = ({ onFail }: { onFail: () => void }) => { useEffect(onFail, [onFail]); return null; };
const StationsMap = lazy((): Promise<{ default: ComponentType<MapProps> }> => import("./StationsMap").catch(() => ({ default: NoMap })));
const W = 340, STEP = 6;
/** Cada bolinha é um posto pesquisado, do mais barato ao mais caro. Aparece quando não há mapa. */
const Spread = ({ row }: { row: FuelPrice }) => {
  const list = row.prices.map(Number), low = list[0], high = list[list.length - 1], range = high - low || 1;
  const x = (v: number) => 4 + ((v - low) / range) * (W - 8);
  const stacks = new Map<number, number>();
  const dots = list.map((v) => { const c = Math.round(x(v) / STEP) * STEP, n = stacks.get(c) ?? 0; stacks.set(c, n + 1); return { c, n, v }; });
  const tall = Math.max(...stacks.values()), gap = Math.min(5.6, 60 / tall), avg = Math.min(Math.max(x(row.avg_price), 100), W - 90), roof = 62 - tall * gap;
  return (
    <svg viewBox={`-3 ${roof} ${W + 6} ${92 - roof}`} className="w-full" role="img" aria-label={`Preços de ${brl(low)} a ${brl(high)}, média ${brl(row.avg_price)}`}>
      {dots.map((d, i) => <circle key={i} cx={d.c} cy={68 - d.n * gap} r="2.6" fill={i < 5 ? "hsl(var(--c-primary))" : "hsl(var(--c-foreground) / .32)"} />)}
      <g fontSize="12.5" className="tabular-nums">
        <text x="0" y="88" fill="hsl(var(--c-primary))">{brl(low)}</text>
        <text x={avg} y="88" textAnchor="middle" fill="hsl(var(--c-foreground))">média {brl(row.avg_price)}</text>
        <text x={W} y="88" textAnchor="end" fill="hsl(var(--c-foreground) / .6)">{brl(high)}</text>
      </g>
    </svg>
  );
};

/** Postos da pesquisa da ANP na cidade da pessoa: no mapa e em lista, do mais barato ou do mais perto. */
export const Stations = ({ row, other, vehicle }: { row: FuelPrice; /** Gasolina e etanol, para comparar os dois. */ other: { gas: FuelPrice; ethanol: FuelPrice } | null; /** O desenho do veículo, para o mapa. */ vehicle: ReactNode }) => {
  const spots = useStationSpots(row.state, row.city_key);
  const { me, asking, locate } = useMyPlace();
  const [close, setClose] = useState(false);
  const [chosen, setChosen] = useState<string | null>(null);
  const [top, setTop] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const fail = useCallback(() => setFailed(true), []);
  const [blocked, setBlocked] = useState<string | null>(null);

  const list = useMemo(() => row.cheapest.map((s, i) => ({ ...s, price: Number(s.price), key: s.id ?? `${i}`, at: (s.id && spots.data?.get(s.id)) || null as Point | null })), [row, spots.data]);
  const pumps = useMemo(() => list.flatMap((s) => (s.at ? [{ id: s.key, name: s.name, price: s.price, ...s.at }] : [])), [list]);
  const byDistance = close && me ? list.filter((s) => s.at).sort((a, b) => km(me, a.at!) - km(me, b.at!)) : null;
  const first = (byDistance ?? list).slice(0, 5), tapped = list.find((s) => s.key === top);
  // O posto tocado no mapa sobe para o topo, logo abaixo do mapa. Tocar na lista não muda a ordem.
  const shown = tapped ? [tapped, ...first.filter((s) => s !== tapped)] : first;
  const choose = (key: string | null) => { setChosen(key); setTop(key); };
  const share = other ? Math.round((other.ethanol.avg_price / other.gas.avg_price) * 100) : 0;
  const withMap = pumps.length > 0 && !failed;

  const find = async () => {
    setBlocked(null);
    const got = await locate();
    if (got === "denied") return setBlocked("A localização está bloqueada para este site. Libere nas permissões do navegador.");
    if (got === "error") return setBlocked("Não deu para achar você agora. Tente de novo em um lugar aberto.");
    choose(null); setClose(true);
  };

  return (
    <section className="rounded-[20px] bg-card p-6">
      <h2 className="text-[17px] font-semibold">{fuelName(row.fuel)} em <span>{row.city}</span></h2>
      <p className="mt-1 text-[13px] text-muted-foreground">Média de {brl(row.avg_price)} em {row.stations === 1 ? "1 posto" : `${row.stations} postos`}. Pesquisa da ANP até {fmt(row.last_day, "d/MM")}, o preço pode ter mudado.</p>
      <div className="mt-4">
        {spots.isPending ? <Skeleton className="h-[300px] rounded-2xl sm:h-[340px]" /> : withMap ? (
          <>
            <Suspense fallback={<Skeleton className="h-[300px] rounded-2xl sm:h-[340px]" />}>
              <StationsMap key={`${row.city_key}${row.fuel}`} pumps={pumps} best={shown.map((s) => s.key)} chosen={chosen} onChoose={choose} me={me} vehicle={vehicle} onFail={fail} />
            </Suspense>
            <p className="mt-1.5 text-right text-[12px] text-muted-foreground"><a className="hover:underline" href="https://openfreemap.org" target="_blank" rel="noopener noreferrer">OpenFreeMap</a>, <a className="hover:underline" href="https://www.openmaptiles.org/" target="_blank" rel="noopener noreferrer">© OpenMapTiles</a>, <a className="hover:underline" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap</a></p>
          </>
        ) : row.prices.length >= 8 && <Spread row={row} />}
      </div>
      {withMap && (
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" aria-pressed={!byDistance} onClick={() => { choose(null); setClose(false); }} className={tab(!byDistance)}>Mais baratos</button>
          <button type="button" aria-pressed={!!byDistance} disabled={asking} onClick={() => (me ? (choose(null), setClose(true)) : find())} className={tab(!!byDistance)}><LocateFixed className={cn("h-4 w-4", asking && "animate-pulse")} />{asking ? "Achando você..." : "Mais perto de mim"}</button>
        </div>
      )}
      {blocked && <p role="alert" className="mt-3 rounded-xl bg-destructive/10 px-3.5 py-2.5 text-[13.5px]">{blocked}</p>}
      <ul className="mt-3 space-y-1">
        {shown.map((s) => {
          const place = `${s.name}, ${s.address}, ${row.city} ${row.state}`, on = s.key === chosen;
          const text = <><span className="block truncate text-[14px] font-medium">{s.name}</span><span className="block truncate text-[13px] text-muted-foreground">{me && s.at ? <>{howFar(me, s.at)}, <span>{s.address}</span></> : <span>{s.address}</span>}</span></>;
          return (
            <li key={s.key} className={cn("-mx-3 flex items-center gap-1 rounded-xl pr-1.5 transition-colors", on ? "bg-secondary" : "hover:bg-secondary/60")}>
              {s.at && withMap ? <button type="button" aria-pressed={on} onClick={() => setChosen(on ? null : s.key)} className="flex min-w-0 flex-1 items-center gap-3 py-2.5 pl-3 text-left"><span className="min-w-0 flex-1">{text}</span><Price value={s.price} /></button>
                : <div className="flex min-w-0 flex-1 items-center gap-3 py-2.5 pl-3"><span className="min-w-0 flex-1">{text}</span><Price value={s.price} /></div>}
              <a href={s.at ? `https://www.google.com/maps/dir/?api=1&destination=${s.at.lat},${s.at.lng}` : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place)}`} target="_blank" rel="noopener noreferrer" aria-label={`Rota até ${s.name}`} title="Abrir a rota no Google Maps" className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-foreground/10 hover:text-foreground"><Navigation className="h-4 w-4" /></a>
            </li>
          );
        })}
      </ul>
      {other && <p className="mt-4 rounded-2xl bg-secondary/60 px-4 py-3 text-[13.5px] text-muted-foreground">O etanol custa em média {share}% da gasolina. {share <= 70 ? "Até 70%, costuma compensar em carro ou moto flex." : "Acima de 70%, a gasolina costuma compensar em carro ou moto flex."}</p>}
    </section>
  );
};
const tab = (on: boolean) => cn("inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-[14px] font-medium transition-colors", on ? "bg-primary/15 text-primary" : "bg-secondary text-muted-foreground hover:text-foreground");
const Price = ({ value }: { value: number }) => <span className="shrink-0 text-[15px] font-semibold tabular-nums">{brl(value)}</span>;
