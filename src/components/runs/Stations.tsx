import { MapPin } from "lucide-react";
import type { FuelPrice } from "@/hooks/useRuns";
import { brl, fmt, fuelName } from "./parts";

const W = 340, STEP = 6;
/** Cada bolinha é um posto pesquisado, do mais barato ao mais caro. */
const Spread = ({ row }: { row: FuelPrice }) => {
  const list = row.prices.map(Number), low = list[0], high = list[list.length - 1], range = high - low || 1;
  const x = (v: number) => 4 + ((v - low) / range) * (W - 8);
  const stacks = new Map<number, number>();
  const dots = list.map((v) => { const c = Math.round(x(v) / STEP) * STEP, n = stacks.get(c) ?? 0; stacks.set(c, n + 1); return { c, n, v }; });
  const gap = Math.min(5.6, 60 / Math.max(...stacks.values())), avg = Math.min(Math.max(x(row.avg_price), 100), W - 90);
  return (
    <svg viewBox={`-3 0 ${W + 6} 92`} className="mt-4 w-full" role="img" aria-label={`Preços de ${brl(low)} a ${brl(high)}, média ${brl(row.avg_price)}`}>
      {dots.map((d, i) => <circle key={i} cx={d.c} cy={68 - d.n * gap} r="2.6" fill={i < 5 ? "hsl(var(--c-primary))" : "hsl(var(--c-foreground) / .32)"} />)}
      <g fontSize="12.5" className="tabular-nums">
        <text x="0" y="88" fill="hsl(var(--c-primary))">{brl(low)}</text>
        <text x={avg} y="88" textAnchor="middle" fill="hsl(var(--c-foreground))">média {brl(row.avg_price)}</text>
        <text x={W} y="88" textAnchor="end" fill="hsl(var(--c-foreground) / .6)">{brl(high)}</text>
      </g>
    </svg>
  );
};

/** Postos mais baratos da pesquisa da ANP na cidade da pessoa. */
export const Stations = ({ row, other }: { row: FuelPrice; /** Gasolina e etanol, para comparar os dois. */ other: { gas: FuelPrice; ethanol: FuelPrice } | null }) => {
  const share = other ? Math.round((other.ethanol.avg_price / other.gas.avg_price) * 100) : 0;
  return (
    <section className="rounded-[20px] bg-card p-6">
      <h2 className="text-[17px] font-semibold">{fuelName(row.fuel)} em <span>{row.city}</span></h2>
      <p className="mt-1 text-[13px] text-muted-foreground">{row.stations === 1 ? "1 posto pesquisado" : `${row.stations} postos pesquisados`} pela ANP de {fmt(row.first_day, "d/MM")} a {fmt(row.last_day, "d/MM")}. O preço pode ter mudado.</p>
      {row.prices.length >= 8 && <Spread row={row} />}
      <ul className="mt-4 space-y-1">
        {row.cheapest.slice(0, 5).map((s, i) => (
          <li key={i}>
            <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${s.name}, ${s.address}, ${row.city} ${row.state}`)}`} target="_blank" rel="noopener noreferrer" className="-mx-3 flex items-center gap-3 rounded-xl px-3 py-2.5 transition-colors hover:bg-secondary">
              <MapPin className="h-4 w-4 shrink-0 text-muted-foreground" />
              <span className="min-w-0 flex-1"><span className="block truncate text-[14px] font-medium">{s.name}</span><span className="block truncate text-[13px] text-muted-foreground">{s.address}</span></span>
              <span className="text-[15px] font-semibold tabular-nums">{brl(s.price)}</span>
            </a>
          </li>
        ))}
      </ul>
      {other && <p className="mt-4 rounded-2xl bg-secondary/60 px-4 py-3 text-[13.5px] text-muted-foreground">O etanol custa em média {share}% da gasolina. {share <= 70 ? "Até 70%, costuma compensar em carro ou moto flex." : "Acima de 70%, a gasolina costuma compensar em carro ou moto flex."}</p>}
    </section>
  );
};
