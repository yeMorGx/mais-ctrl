import { useEffect, useMemo, useState } from "react";
import { Trash2 } from "lucide-react";
import { Field } from "@/components/cards/CardFields";
import { useConfirm } from "@/components/hero/ConfirmDialog";
import { DateInput } from "@/components/hero/DateInput";
import { HeroSelect } from "@/components/hero/HeroSelect";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import type { LifeStore } from "@/hooks/useCoupleLife";
import type { CoupleStore } from "@/hooks/useCoupleMoney";
import { addDays, type CoupleEvent, type Repeats } from "@/lib/coupleCalendar";
import { cn } from "@/lib/utils";
import { FormDialog } from "./CoupleDialogs";
import type { SaveLife } from "./life";
import { PersonPick, timeMask, timeOk } from "./parts";
import { Picture } from "./scenes";

export type EventDraft = { editing: CoupleEvent | null; day: string };
const REPEATS: { value: Repeats; label: string }[] = [{ value: "none", label: "Não repete" }, { value: "weekly", label: "Toda semana" }, { value: "monthly", label: "Todo mês" }, { value: "yearly", label: "Todo ano" }];
const REMIND = [{ value: "1", label: "Um dia antes" }, { value: "0", label: "No próprio dia" }, { value: "7", label: "Uma semana antes" }, { value: "off", label: "Não avisar" }];

/** Marcar ou ajustar um compromisso. */
export const EventDialog = ({ draft, store, life, save, onClose, onSaved }: { draft: EventDraft | null; store: CoupleStore; life: LifeStore; save: SaveLife; onClose: () => void; onSaved: (day: string) => void }) => {
  const confirm = useConfirm();
  const [f, setF] = useState({ title: "", member: null as string | null, on: "", long: false, until: "", time: "", repeats: "none" as Repeats, place: "", note: "", remind: "1" });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!draft) return;
    const e = draft.editing;
    setError(null);
    setF({ title: e?.title ?? "", member: e?.member_id ?? null, on: e?.starts_on.slice(0, 10) ?? draft.day, long: !!e?.ends_on, until: e?.ends_on?.slice(0, 10) ?? "", time: e?.at_time?.slice(0, 5) ?? "", repeats: e?.repeats ?? "none", place: e?.place ?? "", note: e?.note ?? "", remind: e ? (e.remind === null ? "off" : String(e.remind)) : "1" });
  }, [draft]);
  const set = (p: Partial<typeof f>) => { setF((x) => ({ ...x, ...p })); setError(null); };
  const editing = draft?.editing ?? null, long = f.long && f.repeats === "none";
  const who = store.person(f.member);
  // Um lugar salvo leva a foto dele para o calendário.
  const typed = f.place.trim().toLocaleLowerCase();
  const saved = useMemo(() => life.data.places.filter((p) => (typed ? p.name.toLocaleLowerCase().includes(typed) : !p.visited_on)).slice(0, 6), [life.data.places, typed]);
  const submit = async () => {
    if (!f.title.trim()) return setError("Diga o que é.");
    if (!f.on) return setError("Escolha o dia.");
    if (!timeOk(f.time)) return setError("A hora vai de 00:00 a 23:59.");
    if (long && !(f.until > f.on)) return setError("O último dia precisa vir depois do primeiro.");
    if (long && f.until > addDays(f.on, 365)) return setError("O compromisso pode durar até um ano.");
    const row = { title: f.title.trim(), member_id: f.member, starts_on: f.on, ends_on: long ? f.until : null, at_time: f.time || null, repeats: f.repeats, place: f.place.trim() || null, note: f.note.trim() || null, remind: f.remind === "off" ? null : Number(f.remind) };
    setBusy(true);
    const ok = await save([editing ? { op: "update", in: "events", id: editing.id, row } : { op: "insert", in: "events", row }], editing ? "Compromisso atualizado" : "Compromisso marcado");
    setBusy(false);
    if (ok) { onSaved(f.on); onClose(); }
  };
  const remove = async () => {
    if (!editing || !(await confirm({ title: `Excluir "${editing.title}"?`, description: editing.repeats === "none" ? "Ele some para vocês dois." : "Ele some de todos os dias em que se repete, para vocês dois.", confirmLabel: "Excluir" }))) return;
    if (await save([{ op: "delete", in: "events", id: editing.id }], "Compromisso excluído")) onClose();
  };
  return (
    <FormDialog open={!!draft} onClose={onClose} title={editing ? "Editar compromisso" : "Novo compromisso"} error={error} saving={busy} submit={submit} action={editing ? "Salvar" : "Marcar"}>
      <Field label="O que é" htmlFor="ce-title"><Input id="ce-title" maxLength={80} autoComplete="off" placeholder="Ex.: Consulta no dentista" value={f.title} onChange={(e) => set({ title: e.target.value })} /></Field>
      <Field label="De quem"><PersonPick label="De quem" people={store.people} value={f.member} onChange={(member) => set({ member })} none="Dos dois" /></Field>
      <div className="grid grid-cols-[1fr_120px] gap-3">
        <Field label={long ? "Primeiro dia" : "Dia"} htmlFor="ce-on"><DateInput id="ce-on" aria-label="Dia" value={f.on} onChange={(e) => set({ on: e.target.value })} /></Field>
        <Field label="Hora" htmlFor="ce-time"><Input id="ce-time" inputMode="numeric" maxLength={5} placeholder="Dia todo" value={f.time} onChange={(e) => set({ time: timeMask(e.target.value) })} /></Field>
      </div>
      <Field label="Repetição"><HeroSelect aria-label="Repetição" value={f.repeats} onChange={(v) => set({ repeats: v as Repeats })} options={REPEATS} /></Field>
      {f.repeats === "none" && <label className="flex items-center justify-between gap-3 rounded-xl bg-secondary/60 px-4 py-3 text-[14.5px] font-medium">Dura mais de um dia<Switch checked={f.long} onCheckedChange={(v) => set({ long: v, until: v && !(f.until > f.on) && f.on ? addDays(f.on, 1) : f.until })} /></label>}
      {long && <Field label="Último dia" htmlFor="ce-until"><DateInput id="ce-until" aria-label="Último dia" min={f.on || undefined} value={f.until} onChange={(e) => set({ until: e.target.value })} /></Field>}
      <Field label="Onde" htmlFor="ce-place"><Input id="ce-place" maxLength={120} placeholder="Opcional" value={f.place} onChange={(e) => set({ place: e.target.value })} />
        {saved.length > 0 && (
          <div role="group" aria-label="Lugares salvos" className="flex gap-2 overflow-x-auto pt-1 [scrollbar-width:none]">
            {saved.map((p) => {
              const on = p.name.toLocaleLowerCase() === typed;
              return (
                <button key={p.id} type="button" aria-pressed={on} onClick={() => set({ place: on ? "" : p.name })} className={cn("flex h-11 shrink-0 items-center gap-2.5 rounded-full py-1 pl-1 pr-4 text-[13.5px] font-medium transition active:scale-95", on ? "bg-[#FF8E78] text-[#2B0B08]" : "bg-secondary hover:bg-foreground/15")}>
                  <Picture kind={p.kind} seed={p.id} name={p.name} src={life.photo(p.image_path)} className="h-9 w-9 rounded-full" />{p.name}
                </button>
              );
            })}
          </div>
        )}</Field>
      <Field label="Observação" htmlFor="ce-note"><Input id="ce-note" maxLength={300} placeholder="Opcional" value={f.note} onChange={(e) => set({ note: e.target.value })} /></Field>
      <Field label="Avisar por e-mail" hint={f.remind === "off" ? undefined : who ? `Chega às 8h para ${who.name}.` : "Chega às 8h para vocês dois."}><HeroSelect aria-label="Avisar por e-mail" value={f.remind} onChange={(remind) => set({ remind })} options={REMIND} /></Field>
      {editing && <Button type="button" variant="ghost" className="-ml-2 text-muted-foreground" onClick={remove}><Trash2 className="mr-2 h-4 w-4" />Excluir compromisso</Button>}
    </FormDialog>
  );
};
