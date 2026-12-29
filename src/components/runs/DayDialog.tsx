import { useEffect, useMemo, useRef, useState } from "react";
import { Plus, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Field, Segment } from "@/components/cards/CardFields";
import { DateInput } from "@/components/hero/DateInput";
import type { DayDraft, EarningDraft, FuelPrice } from "@/hooks/useRuns";
import { dayResult, earningTotal, isoDay, lastLike, shiftDate, sourceOf, type PayKind, type RunDay, type RunEarning, type RunProfile } from "@/lib/runs";
import { mergePrint } from "@/lib/printRead";
import { cn } from "@/lib/utils";
import { tv } from "@/i18n/values";
import { brl, Chip, fmt, fuelName, fuelUnit, SourceMark, sourceName } from "./parts";
import { PrintReader, type PrintReading } from "./PrintReader";

type Line = { key: string; source: string; label: string; kind: PayKind; amount: string; base: string; units: string; unit_price: string; received_on: string | null; entry?: RunEarning["entry"]; /** Acabou de vir do print e ninguém mexeu. */ fresh?: boolean };
const text = (n: number | null | undefined) => (n ? String(n) : "");
const money = (l: Line) => earningTotal({ kind: l.kind, amount: Number(l.amount), base: Number(l.base), units: Number(l.units), unit_price: Number(l.unit_price) });
const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
const fromSaved = (e: RunEarning): Line => ({ key: e.id, source: e.source, label: e.label ?? "", kind: e.kind, amount: text(e.amount), base: text(e.base), units: text(e.units), unit_price: text(e.unit_price), received_on: e.received_on, entry: e.entry });
const FRESH = "border-primary/60 bg-primary/10 text-primary in-[.app-theme]:border-primary/60 in-[.app-theme]:bg-primary/10";

/** Lançar os ganhos do dia: quanto entrou de cada lugar, km e horas. Mostra a sobra enquanto a pessoa digita. */
export const DayDialog = ({ open, onClose, editing, start, profile, days, fuelOf, prints, gps, onSave, onDelete }: {
  /** Mostra o envio do print. */ prints?: boolean; /** O que o GPS contou, ao encerrar o dia no app. */ gps?: { date: string; km: number; minutes: number } | null; open: boolean; onClose: () => void; editing: RunDay | null; /** Quem pagou, quando a pessoa já tocou em um na tela. */ start?: string | null; profile: RunProfile; days: RunDay[]; fuelOf: (f: RunProfile["fuel"]) => FuelPrice | null;
  onSave: (d: DayDraft, e: EarningDraft[]) => Promise<boolean>; onDelete: (d: RunDay) => Promise<boolean>;
}) => {
  const [date, setDate] = useState("");
  const [lines, setLines] = useState<Line[]>([]);
  const [f, setF] = useState({ km: "", h: "", min: "", price: "", typed: false, loaded: null as RunDay | null, freshKm: false, freshTime: false });
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  // Depois que a pessoa mexe em algo, trocar o dia não apaga o que ela preencheu.
  const touched = useRef(false);
  const today = isoDay(new Date());
  // Dia antigo continua com o combustível e o consumo da época.
  const fuel = f.loaded ? f.loaded.fuel ?? profile.fuel : profile.fuel;
  const use = f.loaded?.km_per_liter ?? profile.km_per_liter;

  /** Uma origem nova já vem com o combinado da última vez: diária e valor por entrega. */
  const blank = (source: string, label = ""): Line => {
    const s = sourceOf(source), last = lastLike(days, source, label || null);
    return { key: crypto.randomUUID(), source, label, kind: last?.kind ?? s.kind, amount: "", base: label ? text(last?.base) : "", units: "", unit_price: label || !s.named ? text(last?.unit_price) : "", received_on: s.later ? null : today };
  };
  /** O último preço digitado vale por dez dias; depois volta o da pesquisa. */
  const startPrice = () => {
    const recent = days[0], age = recent ? (Date.now() - new Date(`${recent.work_date}T12:00:00`).getTime()) / 86_400_000 : 99;
    if (recent?.fuel_typed && recent.fuel === profile.fuel && age <= 10) return { price: text(recent.fuel_price), typed: true };
    const anp = fuelOf(profile.fuel);
    return { price: anp ? (Math.round(anp.avg_price * 100) / 100).toFixed(2) : "", typed: false };
  };
  const load = (d: RunDay | null, on: string) => {
    setDate(on); setError(null); touched.current = false;
    if (d) {
      setLines(d.driver_earnings.map(fromSaved));
      setF({ km: text(d.km), h: d.minutes ? String(Math.floor(d.minutes / 60)) : "", min: d.minutes ? text(d.minutes % 60) : "", price: d.fuel_price ? String(d.fuel_price) : startPrice().price, typed: d.fuel_typed, loaded: d, freshKm: false, freshTime: false });
    } else {
      const only = profile.sources.length === 1 && !sourceOf(profile.sources[0]).named;
      setLines(start ? [blank(start)] : only ? [blank(profile.sources[0])] : []);
      setF({ km: "", h: "", min: "", ...startPrice(), loaded: null, freshKm: false, freshTime: false });
    }
  };
  useEffect(() => {
    if (!open) return;
    const on = editing?.work_date ?? gps?.date ?? shiftDate(new Date()), saved = editing ?? days.find((d) => d.work_date === on) ?? null;
    load(saved, on);
    if (gps) {
      // Segundo turno do mesmo dia: soma com o que já estava salvo.
      const km = Math.round(((Number(saved?.km) || 0) + gps.km) * 10) / 10, min = Math.min(1440, (saved?.minutes ?? 0) + gps.minutes);
      setF((v) => ({ ...v, km: text(km), h: min >= 60 ? String(Math.floor(min / 60)) : "", min: text(min % 60), freshKm: km > 0, freshTime: min > 0 }));
      touched.current = true;
    }
    // Preenche só quando a janela abre.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  const changeDate = (on: string) => {
    if (!on) return;
    const saved = days.find((d) => d.work_date === on) ?? null;
    if (touched.current) { setDate(on); setError(null); setF((v) => ({ ...v, loaded: saved })); }
    else if (saved) load(saved, on);
    else if (f.loaded) load(null, on);
    else { setDate(on); setError(null); }
  };

  /** Põe na tela o que veio do print e conta o que mudou. Nada é salvo aqui. */
  const fillFrom = (r: PrintReading) => {
    const other = r.date && r.date !== date ? r.date : null, saved = days.find((d) => d.work_date === other) ?? null;
    // O primeiro print escolhe o dia. Depois disso a tela já tem dados de um dia: só avisa, para não misturar dois.
    const move = !editing && !f.freshKm && !f.freshTime && !lines.some((l) => l.fresh) ? other : null;
    if (move && (saved || f.loaded)) load(saved, move);
    else if (move) setDate(move);
    setLines((v) => mergePrint(v, r.earnings, profile.sources, (s) => blank(s), (l, amount, units) => ({ ...l, kind: "total", amount, units, base: "", unit_price: "", entry: "print", fresh: true })));
    setF((v) => ({ ...v, ...(r.km && { km: String(r.km), freshKm: true }), ...(r.minutes && { h: String(Math.floor(r.minutes / 60)), min: String(r.minutes % 60), freshTime: true }) }));
    setError(null); touched.current = true;
    const day = move ? `O dia mudou para ${fmt(move, "d/MM")}, como está no print.` : other ? `Atenção: o print é de ${fmt(other, "d/MM")}.` : r.date ? "" : "O print não diz o dia: confira a data.";
    const kept = move ? saved?.km : f.km, missing = r.km || kept || !fuel ? "" : "Faltam os km.";
    const green = "O que veio do print está em verde.";
    return (other && !move ? [day, green, missing] : [green, day, missing]).filter(Boolean).join(" ");
  };

  const set = (key: string, p: Partial<Line>) => { setLines((v) => v.map((l) => (l.key === key ? { ...l, ...p, ...("amount" in p && { entry: "typed" as const, fresh: false }) } : l))); setError(null); };
  const known = useMemo(() => {
    const names = days.flatMap((d) => d.driver_earnings).filter((e) => e.label && sourceOf(e.source).named);
    return names.filter((e, i) => names.findIndex((x) => x.source === e.source && same(x.label!, e.label!)) === i).slice(0, 6).map((e) => ({ source: e.source, label: e.label! }));
  }, [days]);

  const minutes = (Number(f.h) || 0) * 60 + (Number(f.min) || 0);
  const used = lines.map((l) => ({ l, total: money(l) })).filter((x) => x.total > 0);
  const draft: DayDraft = {
    work_date: date, km: Number(f.km) || null, minutes: minutes || null, fuel,
    fuel_price: fuel ? Number(f.price) || null : null, fuel_typed: !!fuel && f.typed && Number(f.price) > 0, km_per_liter: fuel ? use : null,
  };
  const r = dayResult({ ...draft, driver_earnings: used.map((x) => ({ amount: x.total, units: x.l.kind === "total" ? Number(x.l.units) || null : Number(x.l.units) || null })) });
  const anp = fuelOf(fuel);

  const submit = async () => {
    if (!date || date > today) return setError("Escolha um dia até hoje.");
    if (!used.length) return setError("Coloque pelo menos um ganho.");
    if (used.length < lines.length) return setError("Preencha o valor de cada ganho ou tire o que não teve.");
    const unnamed = lines.find((l) => sourceOf(l.source).named && !l.label.trim());
    if (unnamed) return setError("Diga o nome de quem paga.");
    if (Number(f.km) > 3000) return setError("Confira os km do dia.");
    if (minutes > 1440 || Number(f.min) > 59) return setError("Confira as horas do dia.");
    setSaving(true);
    const ok = await onSave(draft, used.map(({ l, total }) => ({
      source: l.source, label: l.label.trim() || null, kind: l.kind, amount: total, base: l.kind === "daily" ? Number(l.base) || 0 : null,
      units: Math.round(Number(l.units)) || null, unit_price: l.kind === "total" ? null : Number(l.unit_price) || 0, received_on: l.received_on, entry: l.entry ?? "typed",
    })));
    setSaving(false);
    if (ok) onClose();
  };
  const remove = async () => { if (f.loaded && (await onDelete(f.loaded))) onClose(); };

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="flex max-h-[94dvh] flex-col gap-0 overflow-hidden p-0 sm:max-w-[500px]">
        <DialogHeader className="px-6 pb-4 pt-6">
          <DialogTitle>{gps ? "Quanto você ganhou hoje?" : f.loaded ? `Dia ${fmt(f.loaded.work_date, "d/MM")}` : "Lançar ganhos"}</DialogTitle>
          <DialogDescription>{gps ? (f.loaded ? "Os km e as horas do GPS foram somados ao que esse dia já tinha. Corrija se precisar." : "Os km e as horas vieram do GPS. Corrija se precisar.") : f.loaded ? "Esse dia já tem ganhos. Salvar troca o que está lá." : "Coloque o total do dia de uma vez. Quem passa da meia-noite usa o dia em que começou."}</DialogDescription>
        </DialogHeader>
        <form noValidate id="runs-day" className="min-h-0 flex-1 space-y-5 overflow-y-auto px-6 pb-6" onInput={() => { touched.current = true; }} onSubmit={(e) => { e.preventDefault(); submit(); }}>
          {!editing && !gps && <div onInput={(e) => e.stopPropagation()}><Field label="Dia"><DateInput aria-label="Dia" value={date} max={today} onChange={(e) => changeDate(e.target.value)} /></Field></div>}

          {prints && <PrintReader onRead={fillFrom} />}

          <div className="space-y-3" onClick={() => { touched.current = true; }}>
            <p className="text-sm font-medium">Quem pagou?</p>
            <div className="flex flex-wrap gap-2">
              {profile.sources.filter((id) => !sourceOf(id).named).map((id) => {
                const on = lines.some((l) => l.source === id);
                return <Chip key={id} on={on} onClick={() => { setError(null); setLines((v) => (on ? v.filter((l) => l.source !== id) : [...v, blank(id)])); }}>{tv(sourceOf(id).label)}</Chip>;
              })}
              {known.filter((k) => profile.sources.includes(k.source)).map((k) => {
                const mine = (l: Line) => l.source === k.source && same(l.label, k.label), on = lines.some(mine);
                return <Chip key={k.source + k.label} on={on} onClick={() => { setError(null); setLines((v) => (on ? v.filter((l) => !mine(l)) : [...v, blank(k.source, k.label)])); }}><span>{k.label}</span></Chip>;
              })}
              {profile.sources.filter((id) => sourceOf(id).named).map((id) => <Chip key={id} on={false} onClick={() => setLines((v) => [...v, blank(id)])}><Plus className="h-4 w-4" />{tv(sourceOf(id).label)}</Chip>)}
            </div>
            {lines.map((l, i) => {
              const s = sourceOf(l.source), rideOnly = !s.works.some((w) => w === "encomenda" || w === "loja");
              return (
                <div key={l.key} className="space-y-3 rounded-2xl bg-secondary/50 p-4">
                  <div className="flex items-center gap-3">
                    <SourceMark id={l.source} />
                    {s.named ? <Input aria-label="Nome de quem paga" maxLength={60} autoComplete="off" placeholder={l.source === "loja" ? "Nome da loja" : "Nome de quem paga"} value={l.label} onChange={(e) => set(l.key, { label: e.target.value })} />
                      : <span className="flex-1 text-[15px] font-medium">{tv(s.label)}</span>}
                    {rideOnly && <Input aria-label={`Ganho em ${s.label}`} type="number" step="0.01" min={0} placeholder="0,00" className={cn("max-w-[130px] text-right text-base font-semibold", l.fresh && FRESH)} value={l.amount} onChange={(e) => set(l.key, { amount: e.target.value })} />}
                    <button type="button" aria-label="Tirar este ganho" onClick={() => { setError(null); setLines((v) => v.filter((x) => x.key !== l.key)); }} className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-foreground/10 hover:text-foreground"><X className="h-4 w-4" /></button>
                  </div>
                  {!rideOnly && <>
                    <Segment label={`Como pagou, ganho ${i + 1}`} value={l.kind} onChange={(kind) => set(l.key, { kind })} options={[["total", "Valor fechado"], ["unit", "Por entrega"], ["daily", "Diária"]]} />
                    <div className={cn("grid gap-3", l.kind === "daily" ? "grid-cols-3" : "grid-cols-2")}>
                      {l.kind === "total" && <Field label="Valor (R$)" htmlFor={`a-${l.key}`}><Input id={`a-${l.key}`} type="number" step="0.01" min={0} placeholder="0,00" className={cn(l.fresh && FRESH)} value={l.amount} onChange={(e) => set(l.key, { amount: e.target.value })} /></Field>}
                      {l.kind === "daily" && <Field label="Diária (R$)" htmlFor={`b-${l.key}`}><Input id={`b-${l.key}`} type="number" step="0.01" min={0} placeholder="0,00" value={l.base} onChange={(e) => set(l.key, { base: e.target.value })} /></Field>}
                      <Field label="Entregas" htmlFor={`u-${l.key}`}><Input id={`u-${l.key}`} type="number" inputMode="numeric" min={0} max={5000} placeholder={l.kind === "total" ? "Opcional" : "0"} className={cn(l.fresh && l.units && FRESH)} value={l.units} onChange={(e) => set(l.key, { units: e.target.value })} /></Field>
                      {l.kind !== "total" && <Field label="Cada (R$)" htmlFor={`p-${l.key}`}><Input id={`p-${l.key}`} type="number" step="0.01" min={0} placeholder="0,00" value={l.unit_price} onChange={(e) => set(l.key, { unit_price: e.target.value })} /></Field>}
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <label className="flex items-center gap-2.5 text-[14px]"><Switch checked={!!l.received_on} onCheckedChange={(on) => set(l.key, { received_on: on ? today : null })} />{l.received_on ? "Já caiu na conta" : "Ainda vou receber"}</label>
                      <span className="text-[15px] font-semibold tabular-nums">{brl(money(l))}</span>
                    </div>
                  </>}
                </div>
              );
            })}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Field label={gps && f.freshKm ? "Km rodados, pelo GPS" : "Km rodados"} htmlFor="runs-km"><Input id="runs-km" type="number" step="0.01" min={0} placeholder="0" className={cn(f.freshKm && FRESH)} value={f.km} onChange={(e) => { setF({ ...f, km: e.target.value, freshKm: false }); setError(null); }} /></Field>
            <Field label={gps && f.freshTime ? "Tempo na rua, pelo GPS" : "Tempo na rua"}>
              <div className="grid grid-cols-2 gap-2">
                <Input aria-label="Horas" type="number" inputMode="numeric" min={0} max={24} placeholder="h" className={cn(f.freshTime && FRESH)} value={f.h} onChange={(e) => { setF({ ...f, h: e.target.value, freshTime: false }); setError(null); }} />
                <Input aria-label="Minutos" type="number" inputMode="numeric" min={0} max={59} placeholder="min" className={cn(f.freshTime && FRESH)} value={f.min} onChange={(e) => { setF({ ...f, min: e.target.value, freshTime: false }); setError(null); }} />
              </div>
            </Field>
          </div>
          {fuel && (
            <Field label={`${fuelName(fuel)}: preço do ${fuelUnit(fuel)} (R$)`} htmlFor="runs-price"
              hint={f.typed ? "Preço que você digitou." : anp ? `Média da ANP em ${anp.city_key === "*" ? anp.state : anp.city}, até ${fmt(anp.last_day, "d/MM")}. Troque se pagou outro valor.` : "Não temos o preço da sua cidade. Digite o que você pagou."}>
              <Input id="runs-price" type="number" step="0.01" min={0} placeholder="0,00" value={f.price} onChange={(e) => { setF({ ...f, price: e.target.value, typed: true }); setError(null); }} />
            </Field>
          )}
          {fuel && !use && <p className="rounded-xl bg-warning/10 px-3.5 py-2.5 text-[13.5px]">Falta dizer quantos km o veículo faz por {fuelUnit(fuel)}. Sem isso, o combustível não entra na conta. Dá para preencher em Meu cadastro.</p>}
          {f.loaded && <button type="button" onClick={remove} className="inline-flex items-center gap-1.5 text-[13.5px] text-muted-foreground hover:text-foreground"><Trash2 className="h-4 w-4" /> Excluir este dia</button>}
        </form>
        <div className="border-t border-border px-6 py-4">
          {error && <p role="alert" className="mb-3 rounded-xl bg-destructive/10 px-3.5 py-2.5 text-[13.5px]">{error}</p>}
          <div className="flex items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="text-[13px] text-muted-foreground">{r.fuel > 0 ? `Sobra, fora ${brl(r.fuel)} de combustível` : "Total do dia"}</p>
              <p className={cn("text-[1.6rem] font-semibold leading-tight tracking-tight tabular-nums", r.net < 0 && "text-warning")}>{brl(r.net)}</p>
            </div>
            <Button type="submit" form="runs-day" disabled={saving} className="h-12 shrink-0 px-6 text-[15px] font-semibold">{saving ? "Salvando..." : gps ? "Salvar o dia" : "Salvar"}</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
