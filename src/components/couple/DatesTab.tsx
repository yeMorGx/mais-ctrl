import { useEffect, useMemo, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { Cake, CalendarHeart, Flower2, Gift, Heart, Pencil, Plus, Star, Trash2, TreePine, type LucideIcon } from "lucide-react";
import { Field, Segment } from "@/components/cards/CardFields";
import { couplePath } from "@/components/dashboard/shell/sections";
import { useConfirm } from "@/components/hero/ConfirmDialog";
import { DateInput } from "@/components/hero/DateInput";
import { serif } from "@/components/story/chapters";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import type { Couple } from "@/hooks/useCouple";
import type { LifeStore } from "@/hooks/useCoupleLife";
import type { CoupleStore } from "@/hooks/useCoupleMoney";
import { isEn } from "@/i18n/lang";
import { coupleTime } from "@/lib/couple";
import { moments, type CoupleDate, type Moment } from "@/lib/coupleLife";
import { cn } from "@/lib/utils";
import { CORAL } from "./CoupleLove";
import type { DateArtKey } from "./art";
import { FormDialog } from "./CoupleDialogs";
import type { SaveLife } from "./life";
import { day, monthName, Panel, PersonPick } from "./parts";
import { useNovo } from "./useNovo";

export const HOLIDAYS = [{ id: "lovers", title: "Dia dos Namorados", day: isEn ? "02-14" : "06-12" }, { id: "xmas", title: "Natal", day: "12-25" }];
const ICON: Record<Moment["kind"], LucideIcon> = { together: Heart, birthday: Cake, holiday: Gift, own: Star };
type Dated = Pick<Moment, "id" | "kind">;
/** O símbolo de cada data: pinheiro no Natal, flor no Dia dos Namorados. */
export const dateIcon = ({ id, kind }: Dated): LucideIcon => (kind !== "holiday" ? ICON[kind] : id === "xmas" ? TreePine : id === "lovers" ? Flower2 : ICON.holiday);
export const dateArt = ({ id, kind }: Dated): DateArtKey => (kind !== "holiday" ? kind : id === "xmas" ? "xmas" : "lovers");

/** Datas do casal, com o aniversário de namoro só quando o dia foi informado. */
export const useMoments = (couple: Couple, dates: CoupleDate[], today: string) => useMemo(
  () => moments(dates, coupleTime(couple.started_at, couple.created_at, new Date()) ? couple.started_at.slice(0, 10) : null, HOLIDAYS, today),
  [couple.started_at, couple.created_at, dates, today],
);

/** Datas: a roda do ano de vocês, com a contagem para a próxima no centro. */
export const DatesTab = ({ couple, store, life, today, save }: { couple: Couple; store: CoupleStore; life: LifeStore; today: string; save: SaveLife }) => {
  const navigate = useNavigate();
  const confirm = useConfirm();
  const [form, setForm] = useState<{ editing: CoupleDate | null } | null>(null);
  const [chosen, setChosen] = useState<string | null>(null);
  useNovo({ data: () => setForm({ editing: null }) });
  const list = useMoments(couple, life.data.dates, today);
  const now = list.find((m) => m.id === chosen) ?? list[0];
  const other = store.people.find((p) => !p.me) ?? null;
  const wishes = life.data.wishes.filter((w) => w.member_id === other?.id && !w.given_at).length;
  const forOther = now && now.member !== store.me?.id && now.kind !== "own";

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:items-start">
      <Panel className="flex flex-col items-center">
        <YearWheel list={list} now={now} today={today} onPick={setChosen} />
        {forOther && other && (
          <Button className="mt-2 h-12 w-full max-w-[360px] text-[15.5px]" style={{ background: CORAL, color: "#2B0B08" }} onClick={() => { navigate(couplePath("wishes")); window.scrollTo({ top: 0 }); }}>
            <Gift className="mr-2 h-4 w-4" />{wishes ? `Ver o que ${other.name} quer ganhar` : `Ver os desejos de ${other.name}`}
          </Button>
        )}
      </Panel>
      <Panel title="Todas as datas" action={<Button size="sm" onClick={() => setForm({ editing: null })}><Plus className="mr-1.5 h-4 w-4" />Nova data</Button>}>
        <ul className="-mx-2">
          {list.map((m) => {
            const Icon = dateIcon(m);
            return (
              <li key={m.id} className={cn("flex items-center rounded-2xl transition", m.id === now?.id ? "bg-secondary/70" : "hover:bg-secondary/40")}>
                <button type="button" aria-pressed={m.id === now?.id} onClick={() => setChosen(m.id)} className="flex min-w-0 flex-1 items-center gap-3 p-2.5 text-left">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full" style={{ background: `${CORAL}22`, color: CORAL }}><Icon className="h-5 w-5" /></span>
                  <span className="min-w-0 flex-1"><span className="block truncate text-[15px] font-medium">{m.title}</span><span className="block text-[13px] text-muted-foreground">{day(m.on)}</span></span>
                  <span className="text-right"><span className="block text-[17px] font-semibold leading-tight tabular-nums">{m.days === 0 ? "Hoje" : m.days}</span>{m.days > 0 && <span className="block text-[12px] text-muted-foreground">{m.days === 1 ? "dia" : "dias"}</span>}</span>
                </button>
                {m.date && (
                  <span className="flex pr-1">
                    <Button variant="ghost" size="icon" className="h-9 w-8 text-muted-foreground" aria-label={`Editar ${m.title}`} onClick={() => setForm({ editing: m.date })}><Pencil className="h-4 w-4" /></Button>
                    <Button variant="ghost" size="icon" className="h-9 w-8 text-muted-foreground" aria-label={`Excluir ${m.title}`} onClick={async () => { if (await confirm({ title: `Excluir "${m.title}"?`, description: "A data some para vocês dois.", confirmLabel: "Excluir" })) save([{ op: "delete", in: "dates", id: m.id }], "Data excluída"); }}><Trash2 className="h-4 w-4" /></Button>
                  </span>
                )}
              </li>
            );
          })}
        </ul>
        <p className="mt-4 flex items-start gap-2 text-[13px] text-muted-foreground"><CalendarHeart className="mt-0.5 h-4 w-4 shrink-0" />Um mês, uma semana e um dia antes, a data aparece no topo de Nosso mês.</p>
      </Panel>
      <DateForm open={!!form} editing={form?.editing ?? null} store={store} today={today} save={save} onClose={() => setForm(null)} />
    </div>
  );
};

/** Ângulo do dia no ano: janeiro em cima, no sentido do relógio. */
const angle = (iso: string) => {
  const y = +iso.slice(0, 4), at = Date.UTC(y, +iso.slice(5, 7) - 1, +iso.slice(8, 10)), start = Date.UTC(y, 0, 1);
  return ((at - start) / (Date.UTC(y + 1, 0, 1) - start)) * 360 - 90;
};
const at = (deg: number, r: number) => ({ x: 200 + Math.cos((deg * Math.PI) / 180) * r, y: 200 + Math.sin((deg * Math.PI) / 180) * r });

const YearWheel = ({ list, now, today, onPick }: { list: Moment[]; now?: Moment; today: string; onPick: (id: string) => void }) => {
  const still = useReducedMotion();
  const from = angle(today);
  const sweep = now ? (((angle(now.on) - from) % 360) + 360) % 360 : 0;
  const C = 2 * Math.PI * 150;
  return (
    <div className="relative mx-auto aspect-square w-full max-w-[480px]">
      <svg viewBox="0 0 400 400" className="absolute inset-0 h-full w-full" aria-hidden>
        <circle cx="200" cy="200" r="150" fill="none" stroke="var(--color-secondary)" strokeWidth="26" />
        {/* O caminho de hoje até a data escolhida. */}
        <motion.circle cx="200" cy="200" r="150" fill="none" stroke={CORAL} strokeWidth="26" strokeLinecap="round" transform={`rotate(${from} 200 200)`} strokeDasharray={C}
          initial={{ strokeDashoffset: still ? C * (1 - sweep / 360) : C }} animate={{ strokeDashoffset: C * (1 - sweep / 360) }} transition={{ duration: still ? 0 : 0.9, ease: [0.22, 1, 0.36, 1] }} opacity=".45" />
        {Array.from({ length: 12 }, (_, i) => {
          const p = at(angle(`2026-${String(i + 1).padStart(2, "0")}-15`), 184);
          return <text key={i} x={p.x} y={p.y} textAnchor="middle" dominantBaseline="central" fontSize="13" fill="var(--color-muted-foreground)">{monthName(`2026-${String(i + 1).padStart(2, "0")}-01`, "MMM").replace(".", "")}</text>;
        })}
        <circle {...{ cx: at(from, 150).x, cy: at(from, 150).y }} r="6" fill="#fff" />
      </svg>
      {list.map((m) => {
        const p = at(angle(m.on), 150), on = m.id === now?.id, Icon = dateIcon(m);
        return (
          <button key={m.id} type="button" onClick={() => onPick(m.id)} aria-label={`${m.title}, ${day(m.on)}`} aria-pressed={on}
            className={cn("absolute grid -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full transition-all duration-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white", on ? "z-10 h-12 w-12" : "h-9 w-9 hover:scale-110")}
            style={{ left: `${p.x / 4}%`, top: `${p.y / 4}%`, background: on ? CORAL : "#4A2A24", color: on ? "#2B0B08" : CORAL }}><Icon className={on ? "h-5 w-5" : "h-4 w-4"} /></button>
        );
      })}
      {now && (
        <motion.div key={now.id} initial={still ? false : { opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.35 }} className="pointer-events-none absolute inset-[22%] flex flex-col items-center justify-center text-center" aria-live="polite">
          <span className="text-[clamp(3.4rem,16vw,6.4rem)] font-semibold leading-[.88] tracking-[-.05em] tabular-nums">{now.days === 0 ? "Hoje" : now.days}</span>
          {now.days > 0 && <span className="mt-1 text-[15px] text-muted-foreground">{now.days === 1 ? "dia para" : "dias para"}</span>}
          <span className="mt-1.5 line-clamp-3 text-balance text-[clamp(1.2rem,5vw,1.65rem)] leading-[1.05]" style={serif}>{now.title}</span>
        </motion.div>
      )}
    </div>
  );
};

const DateForm = ({ open, editing, store, today, save, onClose }: { open: boolean; editing: CoupleDate | null; store: CoupleStore; today: string; save: SaveLife; onClose: () => void }) => {
  const [f, setF] = useState({ kind: "own" as "own" | "birthday", title: "", day: "", yearly: true, member: null as string | null });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!open) return;
    setError(null);
    setF(editing ? { kind: editing.member_id ? "birthday" : "own", title: editing.title, day: editing.day.slice(0, 10), yearly: editing.yearly, member: editing.member_id } : { kind: "birthday", title: "", day: "", yearly: true, member: store.people.find((p) => !p.me)?.id ?? null });
    // Preenche só quando a janela abre.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, editing]);
  const set = (p: Partial<typeof f>) => { setF((x) => ({ ...x, ...p })); setError(null); };
  const submit = async () => {
    const who = f.kind === "birthday" ? store.person(f.member) : null;
    const title = who ? `Aniversário: ${who.name}` : f.title.trim();
    if (f.kind === "birthday" && !who) return setError("Escolha de quem é o aniversário.");
    if (!title) return setError("Dê um nome à data.");
    if (!f.day) return setError("Escolha o dia.");
    const yearly = !!who || f.yearly;
    if (!yearly && f.day < today) return setError("Essa data já passou. Escolha outra ou marque que se repete.");
    setBusy(true);
    const row = { title: title.slice(0, 60), day: f.day, yearly, member_id: who?.id ?? null };
    const ok = await save([editing ? { op: "update", in: "dates", id: editing.id, row } : { op: "insert", in: "dates", row }], editing ? "Data atualizada" : "Data guardada");
    setBusy(false);
    if (ok) onClose();
  };
  return (
    <FormDialog open={open} onClose={onClose} title={editing ? "Editar data" : "Nova data"} error={error} saving={busy} submit={submit} action={editing ? "Salvar" : "Guardar"}>
      <Segment label="Tipo de data" value={f.kind} onChange={(kind) => set({ kind })} options={[["birthday", "Aniversário"], ["own", "Outra data"]]} />
      {f.kind === "birthday" ? <Field label="De quem"><PersonPick label="De quem" people={store.people} value={f.member} onChange={(member) => set({ member })} /></Field>
        : <Field label="Nome" htmlFor="ct-title"><Input id="ct-title" maxLength={60} placeholder="Ex.: Primeira viagem juntos" value={f.title} onChange={(e) => set({ title: e.target.value })} /></Field>}
      <Field label="Dia" htmlFor="ct-day" hint={f.kind === "birthday" ? "O ano não aparece em lugar nenhum." : undefined}><DateInput id="ct-day" aria-label="Dia" value={f.day} onChange={(e) => set({ day: e.target.value })} /></Field>
      {f.kind === "own" && <label className="flex items-center justify-between gap-3 rounded-xl bg-secondary/60 px-4 py-3 text-[14.5px] font-medium">Repete todo ano<Switch checked={f.yearly} onCheckedChange={(yearly) => set({ yearly })} /></label>}
    </FormDialog>
  );
};
