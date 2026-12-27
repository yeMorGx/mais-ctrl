import { useCallback, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import {
  ArrowRight, Cake, Coffee, FileText, Flame, Hammer, Heart, Home, Landmark, Megaphone, Package, Palette, Paperclip, PartyPopper, Pill, School, ShoppingBag, Store, Truck, User, UtensilsCrossed, Wifi, Zap, type LucideIcon,
} from "lucide-react";
import { serif } from "@/components/story/chapters";
import { ToastAction } from "@/components/ui/toast";
import { useToast } from "@/hooks/use-toast";
import { RECEIPT_MAX, RECEIPT_TYPES, type Business } from "@/hooks/useBusiness";
import { dateOf, type BizData, type BizEntry } from "@/lib/business";
import { cn } from "@/lib/utils";

export const G = "#1fd18a", GREEN_DARK = "#168a5c", AMBER = "#e6c375";
export type TabProps = { biz: Business; d: BizData; today: string };

export const brl = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
export const brl0 = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
/** Valor para dentro de um campo de texto. */
export const asText = (n: number | null | undefined) => (n ? Number(n).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : "");
export const fmt = (iso: string, pattern: string) => format(dateOf(iso), pattern, { locale: ptBR }).replace("-feira", "");
export const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
export const monthName = (month: string) => fmt(`${month}-01`, "MMMM");
/** "janeiro, fevereiro e março". */
export const monthList = (months: string[]) => {
  const names = months.map(monthName), end = names.pop()!;
  return names.length ? `${names.join(", ")} e ${end}` : end;
};
export const dayTitle = (iso: string) => cap(fmt(iso, "EEEE, d 'de' MMMM"));
export const daysBetween = (a: string, b: string) => Math.round((dateOf(b).getTime() - dateOf(a).getTime()) / 86_400_000);

export const card = "min-w-0 rounded-[24px] bg-card p-5 sm:p-6";
const pill = "inline-flex min-h-11 items-center justify-center gap-2 whitespace-nowrap rounded-full text-[14px] transition active:scale-[.98] disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";
export const btnP = cn(pill, "bg-primary px-5 font-semibold text-primary-foreground hover:brightness-110");
export const btnS = cn(pill, "bg-secondary px-[18px] font-medium hover:bg-foreground/15");
export const COLS = "grid grid-cols-1 gap-3 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]";

export const H2 = ({ children, className }: { children: ReactNode; className?: string }) => <h2 className={cn("text-[17px] font-semibold tracking-[-.01em]", className)}>{children}</h2>;
export const Muted = ({ children, className }: { children: ReactNode; className?: string }) => <p className={cn("text-[14px] leading-normal text-muted-foreground", className)}>{children}</p>;
export const B = ({ children, className }: { children: ReactNode; className?: string }) => <b className={cn("font-semibold text-foreground", className)}>{children}</b>;
export const Big = ({ children, className }: { children: ReactNode; className?: string }) => <p className={cn("mt-3 text-[3.1rem] leading-[.98] tracking-[-.02em] tabular-nums sm:text-[4.2rem]", className)} style={serif}>{children}</p>;
export const Group = ({ children, late }: { children: ReactNode; late?: boolean }) => <h3 className={cn("mb-0.5 mt-4 font-sans text-[12.5px] font-medium", late ? "text-warning" : "text-muted-foreground")}>{children}</h3>;
export const GoTo = ({ to, children }: { to: string; children: ReactNode }) => (
  <Link to={to} onClick={() => window.scrollTo({ top: 0 })} className="inline-flex min-h-7 shrink-0 items-center gap-1.5 text-[13px] font-medium text-primary transition-colors hover:text-primary/80">{children} <ArrowRight className="h-3.5 w-3.5" /></Link>
);
export const Title = ({ title, sub, children }: { title: string; sub: string; children?: ReactNode }) => (
  <div className="flex flex-wrap items-center justify-between gap-3 px-1 pb-4">
    <div><h1 className="text-[22px] font-semibold tracking-[-.02em] sm:text-[26px]">{title}</h1><p className="mt-1 text-[14.5px] text-muted-foreground">{sub}</p></div>
    {children && <div className="flex flex-wrap gap-2">{children}</div>}
  </div>
);
/** No dia em que o caixa foi informado, o mesmo dinheiro pode entrar duas vezes. */
export const CashDayNote = ({ d, on }: { d: BizData; on: string }) => on !== d.profile.start_on ? null : (
  <p className="text-[13px] leading-normal text-warning">Você informou o caixa em {fmt(on, "dd/MM")}. Se ele já contava este valor, não anote de novo.</p>
);
export const FormError = ({ children }: { children: ReactNode }) => children ? <p role="alert" className="rounded-xl bg-destructive/10 px-3.5 py-2.5 text-[13.5px]">{children}</p> : null;

const BY_NAME: [RegExp, LucideIcon][] = [
  [/escola|col[eé]gio|curso/i, School], [/casamento|noiv/i, Heart], [/anivers|festa/i, PartyPopper], [/caf[eé]|cafeteria|padaria/i, Coffee], [/buffet|restaurante|bar /i, UtensilsCrossed],
  [/embalage|caixa/i, Package], [/bolo|doce|ch[aá] de/i, Cake], [/aluguel/i, Home], [/luz|energia/i, Zap], [/internet|wi-?fi/i, Wifi], [/\bdas\b|imposto/i, Landmark], [/farm[aá]cia|rem[eé]dio/i, Pill], [/g[aá]s\b/i, Flame], [/canva|design/i, Palette],
  [/balc[aã]o|loja|pedidos/i, Store],
];
const BY_CATEGORY: Record<string, LucideIcon> = {
  Clientes: User, "Vendas no balcão": Store, Insumos: ShoppingBag, Embalagens: Package, Aluguel: Home, "Luz e internet": Zap, Ferramentas: Hammer, Frete: Truck, "Divulgação": Megaphone, Impostos: Landmark, Contador: FileText,
};
/** O nome da pessoa ajuda a achar a linha: "Escola Girassol" ganha o ícone de escola. */
const iconOf = (title: string, category: string) => BY_NAME.find(([re]) => re.test(title))?.[1] ?? BY_CATEGORY[category] ?? FileText;

export const Tile = ({ title, category }: { title: string; category: string }) => {
  const Icon = iconOf(title, category);
  return <span aria-hidden className="grid h-10 w-10 shrink-0 place-items-center rounded-[13px] bg-secondary text-foreground/80"><Icon className="h-[17px] w-[17px]" strokeWidth={1.8} /></span>;
};

export const Row = ({ title, category, sub, value, late, tone, onClick, label, className, children }: {
  title: string; category: string; sub?: ReactNode; value: string; late?: boolean; tone?: "in"; /** Abre o lançamento. */ onClick?: () => void; label?: string; className?: string; children?: ReactNode;
}) => {
  const inner = (
    <>
      <Tile title={title} category={category} />
      <span className="min-w-0 flex-1">
        <span className="line-clamp-2 break-words text-[15px] font-medium leading-snug">{title}</span>
        {sub && <span className={cn("block text-[13px] leading-snug", late ? "text-warning" : "text-muted-foreground")}>{sub}</span>}
      </span>
      <span className={cn("whitespace-nowrap text-[15px] font-semibold tabular-nums", tone === "in" && "text-primary")}>{value}</span>
    </>
  );
  const box = "flex min-w-0 flex-1 items-center gap-3.5 text-left";
  return (
    <li className={cn("flex items-center gap-3 py-[9px]", className)}>
      {onClick ? <button type="button" onClick={onClick} aria-label={label} className={cn(box, "-mx-2 rounded-2xl px-2 py-0.5 transition-colors hover:bg-secondary/50")}>{inner}</button> : <span className={box}>{inner}</span>}
      {children}
    </li>
  );
};

export type Seg = { label: string; value: number; color: string };
export const SegBar = ({ label, segs, wide }: { label: string; segs: Seg[]; wide?: boolean }) => {
  const shown = segs.filter((s) => s.value > 0);
  if (!shown.length) return null;
  return (
    <>
      <div role="img" aria-label={label} className="mt-6 flex h-3.5 gap-[3px] overflow-hidden rounded-full">
        {shown.map((s) => <span key={s.label} className="min-w-1 transition-[flex-grow] duration-500 motion-reduce:transition-none" style={{ flex: `${s.value} 1 0`, background: s.color }} />)}
      </div>
      <ul className={cn("mt-5 grid grid-cols-2 gap-x-5 gap-y-3.5", wide ? "sm:grid-cols-4" : "sm:flex sm:flex-wrap sm:gap-x-9")}>
        {shown.map((s) => (
          <li key={s.label} className="flex gap-2.5">
            <span aria-hidden className="mt-[5px] h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: s.color }} />
            <span className="min-w-0 text-[13px] text-muted-foreground">{s.label}<span className="mt-0.5 block text-[15px] font-semibold tabular-nums text-foreground">{brl(s.value)}</span></span>
          </li>
        ))}
      </ul>
    </>
  );
};

/** Grava, avisa e, quando dá, oferece desfazer. Devolve se deu certo. */
export const useAct = () => {
  const { toast } = useToast();
  return useCallback(async (what: () => Promise<unknown>, done: string, undo?: () => Promise<unknown>) => {
    const failed = () => { toast({ title: "Não deu para salvar", description: "Confira a internet e tente de novo.", variant: "destructive" }); };
    try { await what(); } catch { failed(); return false; }
    toast({ title: done, action: undo && <ToastAction altText="Desfazer" onClick={() => { undo().catch(failed); }}>Desfazer</ToastAction> });
    return true;
  }, [toast]);
};

export const Attach = ({ biz, entry, className }: { biz: Business; entry: Pick<BizEntry, "id" | "title" | "receipt_path">; className?: string }) => {
  const act = useAct(), { toast } = useToast(), input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const pick = async (file: File | undefined) => {
    if (!file) return;
    if (!RECEIPT_TYPES[file.type] || file.size > RECEIPT_MAX) { toast({ title: "Este arquivo não serve", description: "Escolha uma foto (JPG, PNG ou WebP) ou um PDF de até 5 MB.", variant: "destructive" }); return; }
    setBusy(true);
    await act(() => biz.attach(entry, file), "Comprovante guardado");
    setBusy(false);
  };
  return (
    <>
      <input ref={input} type="file" accept={Object.keys(RECEIPT_TYPES).join(",")} className="hidden" aria-label={`Comprovante de ${entry.title}`} onChange={(e) => { void pick(e.target.files?.[0]); e.target.value = ""; }} />
      <button type="button" disabled={busy} onClick={() => input.current?.click()} className={cn(btnS, "px-3.5", className)}><Paperclip className="h-4 w-4" /> {busy ? "Guardando..." : entry.receipt_path ? "Trocar" : "Anexar"}</button>
    </>
  );
};

export const AMBER_STRIPES = "repeating-linear-gradient(135deg,#a08a55 0 3px,transparent 3px 8px)";
/** Botões de escolha única, em pílula. */
export const Choice = <T extends string | number>({ label, value, onChange, options, className }: { label: string; value: T; onChange: (v: T) => void; options: [T, string][]; className?: string }) => (
  <div role="group" aria-label={label} className={cn("flex flex-wrap gap-1.5", className)}>
    {options.map(([v, text]) => <button key={v} type="button" aria-pressed={v === value} onClick={() => onChange(v)} className={cn(btnS, "min-w-0 px-4", v === value && "bg-foreground text-background hover:bg-foreground")}>{text}</button>)}
  </div>
);
export const RangeRow = ({ id, label, value, min, max, step, onChange, show }: { id: string; label: string; value: number; min: number; max: number; step: number; onChange: (n: number) => void; show: string }) => (
  <div>
    <div className="flex items-baseline justify-between gap-3"><label htmlFor={id} className="text-[14px] text-muted-foreground">{label}</label><span className="whitespace-nowrap text-[18px] font-semibold tabular-nums">{show}</span></div>
    <input id={id} type="range" min={min} max={max} step={step} value={value} aria-valuetext={show} onChange={(e) => onChange(Number(e.target.value))} className="biz-range" />
  </div>
);
/** 6% ou 11,2%, sem zeros sobrando. */
export const pct = (rate: number, digits = 2) => `${(rate * 100).toLocaleString("pt-BR", { maximumFractionDigits: digits })}%`;
