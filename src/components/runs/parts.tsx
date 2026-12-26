import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { tv } from "@/i18n/values";
import { cn } from "@/lib/utils";
import { FUELS, sourceOf, type Fuel, type Vehicle } from "@/lib/runs";

export const brl = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
export const fmt = (iso: string, pattern: string) => format(parseISO(iso), pattern, { locale: ptBR });
export const hours = (minutes: number) => `${Math.floor(minutes / 60)}h${minutes % 60 ? String(minutes % 60).padStart(2, "0") : ""}`;
export const kmText = (km: number) => km.toLocaleString("pt-BR", { maximumFractionDigits: 1 });

export const VEHICLES: { value: Vehicle; label: string }[] = [{ value: "carro", label: "Carro" }, { value: "moto", label: "Moto" }, { value: "bicicleta", label: "Bicicleta" }];
export const fuelName = (f: Fuel | null) => tv(FUELS.find((x) => x.value === f)?.label ?? "Combustível");
/** GNV é vendido por metro cúbico. */
export const fuelUnit = (f: Fuel | null) => (f === "gnv" ? "m³" : "litro");

/** Marca do app ou, sem logo, a inicial. */
export const SourceMark = ({ id, className }: { id: string; className?: string }) => {
  const s = sourceOf(id);
  if (s.logo) return <img src={s.logo} alt="" className={cn("h-9 w-9 shrink-0 rounded-xl object-cover", className)} />;
  return <span aria-hidden className={cn("grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-foreground/10 text-[13px] font-semibold", className)}>{/^\d+/.exec(s.label)?.[0] ?? s.label.charAt(0)}</span>;
};
export const sourceName = (id: string, label?: string | null) => label?.trim() || tv(sourceOf(id).label);

export const Chip = ({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) => (
  <button type="button" aria-pressed={on} onClick={onClick}
    className={cn("inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-[14px] font-medium transition-colors", on ? "bg-primary/15 text-primary" : "bg-secondary text-muted-foreground hover:text-foreground")}>{children}</button>
);
