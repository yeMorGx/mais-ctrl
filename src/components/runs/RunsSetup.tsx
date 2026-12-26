import { useState } from "react";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Field, Segment } from "@/components/cards/CardFields";
import { HeroSelect } from "@/components/hero/HeroSelect";
import { useFuelCities } from "@/hooks/useRuns";
import { FUELS, SOURCES, WORKS, type Fuel, type RunProfile, type Vehicle, type Work } from "@/lib/runs";
import { cn } from "@/lib/utils";
import { tv } from "@/i18n/values";
import { brl, Chip, VEHICLES } from "./parts";

const STATES = ["AC", "AL", "AM", "AP", "BA", "CE", "DF", "ES", "GO", "MA", "MG", "MS", "MT", "PA", "PB", "PE", "PI", "PR", "RJ", "RN", "RO", "RR", "RS", "SC", "SE", "SP", "TO"];
const OTHER = "__outra";
type Draft = Omit<RunProfile, "user_id">;
const EMPTY: Draft = { works: [], sources: [], vehicle: "moto", fuel: "gasolina", km_per_liter: null, state: null, city_key: null, same_income: false, costs_on_card: false };

/** Cadastro de quem roda: em que trabalha, veículo e cidade. O que pular pode ser preenchido depois. */
export const RunsSetup = ({ profile, income, onSave, onCancel }: { profile: RunProfile | null; /** Renda já cadastrada no +Ctrl. */ income: number; onSave: (d: Draft) => Promise<boolean>; onCancel?: () => void }) => {
  const [d, setD] = useState<Draft>(() => { if (!profile) return EMPTY; const { works, sources, vehicle, fuel, km_per_liter, state, city_key, same_income, costs_on_card } = profile; return { works, sources, vehicle, fuel, km_per_liter, state, city_key, same_income, costs_on_card }; });
  const [use, setUse] = useState(d.km_per_liter ? String(d.km_per_liter) : "");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const cities = useFuelCities(d.state);
  const set = (p: Partial<Draft>) => { setD((v) => ({ ...v, ...p })); setError(null); };
  const choices = SOURCES.filter((s) => s.works.some((w) => d.works.includes(w)));

  const toggleWork = (w: Work) => {
    const works = d.works.includes(w) ? d.works.filter((x) => x !== w) : [...d.works, w];
    const open = SOURCES.filter((s) => s.works.some((x) => works.includes(x))).map((s) => s.id);
    // Loja é uma origem só: já vem marcada.
    const add = w === "loja" && works.includes(w) ? ["loja"] : [];
    set({ works, sources: [...new Set([...d.sources, ...add])].filter((s) => open.includes(s)) });
  };
  const submit = async () => {
    const bike = d.vehicle === "bicicleta", kml = Number(use);
    if (!d.works.length) return setError("Escolha pelo menos um tipo de trabalho.");
    if (!d.sources.length) return setError("Escolha de onde vem o seu dinheiro.");
    if (!bike && use && !(kml > 0 && kml <= 200)) return setError("Confira quantos km o veículo faz.");
    setSaving(true);
    await onSave({ ...d, fuel: bike ? null : d.fuel ?? "gasolina", km_per_liter: bike || !kml ? null : Math.round(kml * 10) / 10 });
    setSaving(false);
  };

  return (
    <form noValidate className="space-y-7" onSubmit={(e) => { e.preventDefault(); submit(); }}>
      <fieldset>
        <legend className="text-[15px] font-semibold">Como você trabalha?</legend>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {WORKS.map((w) => {
            const on = d.works.includes(w.id);
            return (
              <button key={w.id} type="button" aria-pressed={on} onClick={() => toggleWork(w.id)}
                className={cn("flex min-h-[64px] items-center gap-3 rounded-2xl px-4 py-3 text-left transition-colors", on ? "bg-primary/15" : "bg-secondary hover:bg-secondary/70")}>
                <span className="min-w-0 flex-1"><span className="block text-[15px] font-medium">{w.label}</span><span className="block text-[13px] text-muted-foreground">{w.hint}</span></span>
                <span className={cn("grid h-6 w-6 shrink-0 place-items-center rounded-full", on ? "bg-primary text-primary-foreground" : "bg-foreground/10")}>{on && <Check className="h-4 w-4" strokeWidth={3} />}</span>
              </button>
            );
          })}
        </div>
      </fieldset>
      {choices.length > 1 && (
        <fieldset>
          <legend className="text-[15px] font-semibold">De onde vem o dinheiro?</legend>
          <div className="mt-3 flex flex-wrap gap-2">
            {choices.map((s) => <Chip key={s.id} on={d.sources.includes(s.id)} onClick={() => set({ sources: d.sources.includes(s.id) ? d.sources.filter((x) => x !== s.id) : [...d.sources, s.id] })}>{tv(s.label)}</Chip>)}
          </div>
        </fieldset>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Veículo" className="sm:col-span-2"><Segment label="Veículo" value={d.vehicle} onChange={(vehicle: Vehicle) => set({ vehicle, fuel: vehicle === "bicicleta" ? null : d.fuel ?? "gasolina" })} options={VEHICLES.map((v) => [v.value, v.label])} /></Field>
        {d.vehicle !== "bicicleta" && <>
          <Field label="Combustível"><HeroSelect aria-label="Combustível" value={d.fuel ?? "gasolina"} onChange={(f) => set({ fuel: f as Fuel })} options={FUELS} /></Field>
          <Field label={d.fuel === "gnv" ? "Km por m³" : "Km por litro"} htmlFor="runs-use" hint={`Não sabe? Divida os km rodados pelos ${d.fuel === "gnv" ? "m³" : "litros"} do último abastecimento.`}>
            <Input id="runs-use" type="number" step="0.01" min={0} placeholder={d.vehicle === "moto" ? "Ex.: 35" : "Ex.: 11"} value={use} onChange={(e) => { setUse(e.target.value); setError(null); }} />
          </Field>
          <Field label="Estado"><HeroSelect aria-label="Estado" value={d.state ?? ""} onChange={(state) => set({ state, city_key: null })} options={STATES.map((s) => ({ value: s, label: s }))} /></Field>
          {d.state && (
            <Field label="Cidade" hint={d.city_key ? undefined : "Se a sua não está na lista, usamos o preço médio do estado."}>
              <HeroSelect aria-label="Cidade" value={d.city_key ?? OTHER} onChange={(c) => set({ city_key: c === OTHER ? null : c })}
                options={[{ value: OTHER, label: "Não está na lista" }, ...(cities.data ?? []).map((c) => ({ value: c.city_key, label: c.city }))]} />
            </Field>
          )}
        </>}
      </div>
      <div className="space-y-2">
        {income > 0 && (
          <label className="flex items-center justify-between gap-4 rounded-2xl bg-secondary/60 px-4 py-3.5 text-[14px]">
            <span>A renda de {brl(income)} que cadastrei já é este dinheiro<span className="mt-0.5 block text-[13px] text-muted-foreground">Ligado, a Visão geral não soma as corridas de novo.</span></span>
            <Switch checked={d.same_income} onCheckedChange={(same_income) => set({ same_income })} />
          </label>
        )}
        <label className="flex items-center justify-between gap-4 rounded-2xl bg-secondary/60 px-4 py-3.5 text-[14px]">
          <span>{d.vehicle === "bicicleta" ? "Pago os gastos do trabalho num cartão que cadastrei" : "Pago combustível e gastos num cartão que cadastrei"}<span className="mt-0.5 block text-[13px] text-muted-foreground">Ligado, a Visão geral não desconta de novo o que já está na fatura.</span></span>
          <Switch checked={d.costs_on_card} onCheckedChange={(costs_on_card) => set({ costs_on_card })} />
        </label>
      </div>
      {error && <p role="alert" className="rounded-xl bg-destructive/10 px-3.5 py-2.5 text-[13.5px]">{error}</p>}
      <div className="flex justify-end gap-2">
        {onCancel && <Button type="button" variant="outline" onClick={onCancel}>Cancelar</Button>}
        <Button type="submit" disabled={saving} className={cn(!onCancel && "h-12 w-full text-[15px] font-semibold sm:w-auto sm:px-8")}>{saving ? "Salvando..." : profile ? "Salvar" : "Começar"}</Button>
      </div>
    </form>
  );
};
