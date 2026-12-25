import type { ReactNode } from "react";
import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Person } from "@/hooks/useCoupleMoney";
import { shiftMonth } from "@/lib/cardMonth";
import { cn } from "@/lib/utils";
import { CORAL } from "./CoupleLove";

export const brl = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
export const day = (iso: string) => format(parseISO(iso), "d 'de' MMM", { locale: ptBR });
export const monthName = (month: string, pattern = "MMMM") => format(parseISO(month), pattern, { locale: ptBR });

/** Hora digitada só com números: 2030 vira 20:30. */
export const timeMask = (v: string) => { const d = v.replace(/\D/g, "").slice(0, 4); return d.length > 2 ? `${d.slice(0, 2)}:${d.slice(2)}` : d; };
export const timeOk = (v: string) => !v || /^([01]?\d|2[0-3]):[0-5]\d$/.test(v);

export const Face = ({ person, size = 32, className }: { person: Person | null; size?: number; className?: string }) => (
  <span aria-hidden className={cn("grid shrink-0 place-items-center overflow-hidden rounded-full font-semibold", className)}
    style={{ width: size, height: size, fontSize: size * 0.4, background: `${CORAL}26`, color: CORAL }}>
    {person?.avatar ? <img src={person.avatar} alt="" className="h-full w-full object-cover" /> : (person?.name[0] ?? "?").toUpperCase()}
  </span>
);

export const Panel = ({ title, action, children, className }: { title?: string; action?: ReactNode; children: ReactNode; className?: string }) => (
  <section className={cn("rounded-[20px] bg-card p-5 sm:p-6", className)}>
    {(title || action) && <div className="mb-4 flex min-h-9 items-center justify-between gap-3">{title && <h2 className="text-[17px] font-semibold">{title}</h2>}{action}</div>}
    {children}
  </section>
);

export const MonthNav = ({ month, onChange }: { month: string; onChange: (m: string) => void }) => (
  <div className="flex items-center">
    <Button variant="ghost" size="icon" className="h-9 w-9" aria-label="Mês anterior" onClick={() => onChange(shiftMonth(month, -1))}><ChevronLeft className="h-4 w-4" /></Button>
    <span className="min-w-[150px] text-center text-[15px] font-semibold first-letter:uppercase">{monthName(month, "MMMM 'de' yyyy")}</span>
    <Button variant="ghost" size="icon" className="h-9 w-9" aria-label="Próximo mês" onClick={() => onChange(shiftMonth(month, 1))}><ChevronRight className="h-4 w-4" /></Button>
  </div>
);

export const FormError = ({ children }: { children: ReactNode }) => (children ? <p role="alert" className="rounded-xl bg-destructive/10 px-3.5 py-2.5 text-[13.5px]">{children}</p> : null);

/** Escolha entre os dois (ou os dois e mais uma opção). */
export const PersonPick = ({ label, people, value, onChange, none }: { label: string; people: Person[]; value: string | null; onChange: (id: string | null) => void; none?: string }) => (
  <div role="radiogroup" aria-label={label} className="flex gap-2">
    {people.map((p) => (
      <button key={p.id} type="button" role="radio" aria-checked={value === p.id} onClick={() => onChange(p.id)}
        className={cn("flex h-11 min-w-0 flex-1 items-center justify-center gap-2 rounded-xl bg-secondary px-3 text-[14px] font-medium transition", value === p.id ? "ring-2 ring-primary" : "text-muted-foreground hover:text-foreground")}>
        <Face person={p} size={24} /><span className="truncate">{p.name}</span>
      </button>
    ))}
    {none && <button type="button" role="radio" aria-checked={value === null} onClick={() => onChange(null)}
      className={cn("h-11 flex-1 rounded-xl bg-secondary px-3 text-[14px] font-medium transition", value === null ? "ring-2 ring-primary" : "text-muted-foreground hover:text-foreground")}>{none}</button>}
  </div>
);
