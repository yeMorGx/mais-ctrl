import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, Bike, Calculator, Car, Check, ChevronRight, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Field } from "@/components/cards/CardFields";
import { HeroSelect } from "@/components/hero/HeroSelect";
import { useFuelCities, useFuelPrices } from "@/hooks/useRuns";
import { FUELS, SOURCES, sourceOf, WORKS, type Fuel, type RunProfile, type Vehicle, type Work } from "@/lib/runs";
import { findModels, modelOf, officialUse, PAINTS, type Model } from "@/lib/vehicles";
import { cn } from "@/lib/utils";
import { tv } from "@/i18n/values";
import { brl, Chip, fuelName, fuelUnit, kmText, VEHICLES } from "./parts";
import { Ride, VehicleArt } from "./VehicleArt";

const STATES = ["AC", "AL", "AM", "AP", "BA", "CE", "DF", "ES", "GO", "MA", "MG", "MS", "MT", "PA", "PB", "PE", "PI", "PR", "RJ", "RN", "RO", "RR", "RS", "SC", "SE", "SP", "TO"];
const OTHER = "__outra";
const FUEL_HINT: Partial<Record<Fuel, string>> = { gasolina: "A comum", aditivada: "V-Power, Grid, Ipimax", gnv: "Vendido por m³" };
type Saved = Omit<RunProfile, "user_id">;
type Draft = Omit<Saved, "vehicle"> & { vehicle: Vehicle | null };
type Step = "works" | "sources" | "vehicle" | "model" | "color" | "city" | "fuel" | "use" | "money";
const EMPTY: Draft = { works: [], sources: [], vehicle: null, model: null, color: null, fuel: null, km_per_liter: null, state: null, city_key: null, same_income: false, costs_on_card: false };
const draftOf = (p: RunProfile | null): Draft => {
  if (!p) return EMPTY;
  const { works, sources, vehicle, model, color, fuel, km_per_liter, state, city_key, same_income, costs_on_card } = p;
  return { works, sources, vehicle, model: model ?? null, color: color ?? null, fuel, km_per_liter, state, city_key, same_income, costs_on_card };
};
/** No primeiro acesso passa por tudo. Ao mudar um item, passa só pelo que depende dele. */
const stepsOf = (root: Step | null, vehicle: Vehicle | null): Step[] => {
  const motor = vehicle !== "bicicleta";
  if (!root) return motor ? ["works", "sources", "vehicle", "model", "color", "city", "fuel", "use", "money"] : ["works", "sources", "vehicle", "color", "money"];
  if (root === "works") return ["works", "sources"];
  if (root === "vehicle") return motor ? ["vehicle", "model", "color", "fuel", "use"] : ["vehicle", "color"];
  if (root === "model" || root === "fuel") return [root, "use"];
  return [root];
};

const Moto = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden className={className}>
    <path d="m18 14-1-3" /><path d="m3 9 6 2a2 2 0 0 1 2-2h2a2 2 0 0 1 1.99 1.81" /><path d="M8 17h3a1 1 0 0 0 1-1 6 6 0 0 1 6-6 1 1 0 0 0 1-1v-.75A5 5 0 0 0 17 5" /><circle cx="19" cy="17" r="3" /><circle cx="5" cy="17" r="3" />
  </svg>
);
const VehicleIcon = ({ vehicle, className }: { vehicle: Vehicle | null; className?: string }) => (vehicle === "carro" ? <Car className={className} /> : vehicle === "bicicleta" ? <Bike className={className} /> : <Moto className={className} />);

const years = (m: Model) => (m.to ? `até ${m.to}` : m.from ? `${m.from} em diante` : "");
const modelName = (id: string | null | undefined) => { const m = modelOf(id); return m ? [`${m.brand} ${m.name}`, years(m)].filter(Boolean).join(", ") : id ?? ""; };

/** O avanço do cadastro: o veículo anda pela estrada a cada resposta. */
const Trip = ({ at, of, vehicle, model, color }: { at: number; of: number; vehicle: Vehicle | null; model?: string | null; color?: string | null }) => {
  const still = useReducedMotion(), left = `${(at / Math.max(of - 1, 1)) * 100}%`, transition = still ? { duration: 0 } : { duration: 0.6, ease: [0.22, 1, 0.36, 1] as const };
  return (
    <div role="progressbar" aria-label="Avanço do cadastro" aria-valuemin={1} aria-valuemax={of} aria-valuenow={at + 1} className="relative h-11 rounded-full bg-secondary">
      <div className="absolute inset-x-[22px] inset-y-0">
        <span className="absolute inset-x-0 top-1/2 h-[3px] -translate-y-1/2 bg-[repeating-linear-gradient(90deg,hsl(var(--c-foreground)/.22)_0_12px,transparent_12px_22px)]" />
        <motion.span className="absolute left-0 top-1/2 h-[3px] -translate-y-1/2 rounded-full bg-primary" initial={false} animate={{ width: left }} transition={transition} />
        {color && vehicle
          ? <motion.span className="absolute bottom-1/2 -ml-[34px] w-[68px]" initial={false} animate={{ left }} transition={transition}><VehicleArt vehicle={vehicle} model={model} color={color} className="w-full" /></motion.span>
          : <motion.span className="absolute top-1/2 -ml-[22px] -mt-[22px] grid h-11 w-11 place-items-center rounded-full bg-primary text-primary-foreground" initial={false} animate={{ left }} transition={transition}><VehicleIcon vehicle={vehicle} className="h-[22px] w-[22px]" /></motion.span>}
      </div>
    </div>
  );
};

const option = (on: boolean) => cn("flex min-h-[60px] w-full items-center gap-3 rounded-2xl px-4 py-3 text-left transition-colors", on ? "bg-primary/15" : "bg-secondary hover:bg-secondary/70");
const Tick = ({ on }: { on: boolean }) => <span className={cn("grid h-6 w-6 shrink-0 place-items-center rounded-full", on ? "bg-primary text-primary-foreground" : "bg-foreground/10")}>{on && <Check className="h-4 w-4" strokeWidth={3} />}</span>;

/** Cadastro de quem roda, uma pergunta por vez. Quem já tem cadastro vê a lista e muda só o que quiser. */
export const RunsSetup = ({ profile, income, first = null, onSave }: { profile: RunProfile | null; /** Item que já abre para mudar. */ first?: Step | null; /** Renda já cadastrada no +Ctrl. */ income: number; onSave: (d: Saved) => Promise<boolean> }) => {
  const [root, setRoot] = useState<Step | null>(first);
  const [at, setAt] = useState<Step | null>(profile ? first : "works");
  const [back, setBack] = useState(false);
  const [d, setD] = useState<Draft>(() => draftOf(profile));
  const [use, setUse] = useState(d.km_per_liter ? String(d.km_per_liter) : "");
  const [search, setSearch] = useState("");
  const [typing, setTyping] = useState(false);
  const [tank, setTank] = useState<{ km: string; liters: string } | null>(null);
  /** A pessoa disse que a cidade dela não está na lista (diferente de ainda não ter escolhido). */
  const [unlisted, setUnlisted] = useState(!!profile?.state && !profile.city_key);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const title = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);
  const still = useReducedMotion();
  const cities = useFuelCities(d.state);
  const prices = useFuelPrices(d.state, d.city_key);
  useEffect(() => { if (moved.current) title.current?.focus({ preventScroll: true }); }, [at]);

  const set = (p: Partial<Draft>) => { setD((v) => ({ ...v, ...p })); setError(null); };
  const steps = stepsOf(root, d.vehicle), index = at ? steps.indexOf(at) : 0, last = index === steps.length - 1;
  const show = (s: Step | null, isBack: boolean) => { moved.current = true; setBack(isBack); setError(null); setTank(null); setSearch(""); setAt(s); };
  const open = (s: Step) => { const p = draftOf(profile); setD(p); setUse(p.km_per_liter ? String(p.km_per_liter) : ""); setTyping(!!p.model && !modelOf(p.model)); setRoot(s); show(s, false); };

  const toggleWork = (w: Work) => {
    const works = d.works.includes(w) ? d.works.filter((x) => x !== w) : [...d.works, w];
    const allowed = SOURCES.filter((s) => s.works.some((x) => works.includes(x))).map((s) => s.id);
    // Loja é uma origem só: já vem marcada.
    const add = w === "loja" && works.includes(w) ? ["loja"] : [];
    set({ works, sources: [...new Set([...d.sources, ...add])].filter((s) => allowed.includes(s)) });
  };

  const next = async (patch: Partial<Draft> = {}, kml = use) => {
    const n = { ...d, ...patch }, bike = n.vehicle === "bicicleta", value = Number(kml);
    if (at === "works" && !n.works.length) return setError("Escolha pelo menos um tipo de trabalho.");
    if ((at === "sources") && !n.sources.length) return setError("Escolha de onde vem o seu dinheiro.");
    if (at === "vehicle" && !n.vehicle) return setError("Escolha o veículo.");
    if (at === "color" && !n.color) return setError("Escolha uma cor.");
    if (at === "fuel" && !n.fuel) return setError("Escolha o combustível.");
    if (at === "use" && kml && !(value > 0 && value <= 200)) return setError("Confira quantos km o veículo faz.");
    setD(n); setUse(kml);
    const list = stepsOf(root, n.vehicle), i = list.indexOf(at!);
    if (i < list.length - 1) return show(list[i + 1], false);
    setSaving(true);
    const ok = await onSave({ ...n, vehicle: n.vehicle!, model: bike ? null : n.model?.trim() || null, fuel: bike ? null : n.fuel ?? "gasolina", km_per_liter: bike || !value ? null : Math.round(value * 10) / 10 });
    setSaving(false);
    if (ok && profile) { setRoot(null); show(null, true); }
  };
  const previous = () => (index > 0 ? show(steps[index - 1], true) : (setRoot(null), show(null, true)));

  const pickVehicle = (vehicle: Vehicle) => {
    if (vehicle === d.vehicle) return next();
    setTyping(false);
    next(vehicle === "bicicleta" ? { vehicle, model: null, fuel: null, km_per_liter: null } : { vehicle, model: null, fuel: null }, "");
  };
  const pickModel = (id: string) => { setTyping(false); next({ model: id }, id === d.model ? use : String(officialUse(id, d.fuel) ?? "")); };
  const pickFuel = (fuel: Fuel) => {
    const gas = (f: Fuel | null) => f === "gasolina" || f === "aditivada";
    // Entre comum e aditivada o consumo que a pessoa digitou continua valendo.
    const keep = !!use && (fuel === d.fuel || (gas(fuel) && gas(d.fuel)));
    next({ fuel }, keep ? use : String(officialUse(d.model, fuel) ?? ""));
  };
  const fillTank = (t: { km: string; liters: string }) => {
    setTank(t); setError(null);
    const v = Number(t.km) / Number(t.liters);
    if (v > 0 && v <= 200) setUse(String(Math.round(v * 10) / 10));
  };

  /* ---- quem já tem cadastro ---- */
  if (!at && profile) {
    const city = cities.data?.find((c) => c.city_key === profile.city_key)?.city, motor = profile.vehicle !== "bicicleta";
    const rows: [Step, string, string][] = [
      ["works", "Trabalho", profile.works.map((w) => WORKS.find((x) => x.id === w)?.label).filter(Boolean).join(", ")],
      ["sources", "De onde vem o dinheiro", profile.sources.map((s) => tv(sourceOf(s).label)).join(", ")],
      ["vehicle", "Veículo", VEHICLES.find((v) => v.value === profile.vehicle)?.label ?? ""],
      ["color", "Cor", tv(PAINTS.find((c) => c.id === profile.color)?.label ?? "")],
      ...(motor ? [
        ["model", "Modelo", modelName(profile.model)], ["fuel", "Combustível", fuelName(profile.fuel)],
        ["use", profile.fuel === "gnv" ? "Km por m³" : "Km por litro", profile.km_per_liter ? kmText(Number(profile.km_per_liter)) : ""],
        ["city", "Cidade", city ?? (profile.state ? `${profile.state}, média do estado` : "")],
      ] as [Step, string, string][] : []),
      ["money", "Na Visão geral", profile.same_income || profile.costs_on_card ? "Com ajustes" : "Soma ganhos e desconta gastos"],
    ];
    return (
      <ul className="min-w-0 space-y-1.5">
        {rows.map(([step, label, value]) => (
          <li key={step}>
            <button type="button" onClick={() => open(step)} className="flex min-h-[60px] w-full items-center gap-3 rounded-2xl bg-secondary/60 px-4 py-2.5 text-left transition-colors hover:bg-secondary">
              <span className="min-w-0 flex-1"><span className="block text-[13px] text-muted-foreground">{label}</span><span className={cn("block truncate text-[15px] font-medium", !value && "text-primary")}>{value || "Preencher"}</span></span>
              <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
            </button>
          </li>
        ))}
      </ul>
    );
  }

  const choices = SOURCES.filter((s) => s.works.some((w) => d.works.includes(w)));
  const official = officialUse(d.model, d.fuel), chosen = modelOf(d.model), price = prices.of(d.fuel);
  const found = d.vehicle === "carro" || d.vehicle === "moto" ? findModels(d.vehicle, search) : [];
  const kml = Number(use), unit = fuelUnit(d.fuel);
  const text: Record<Step, [string, string]> = {
    works: ["Como você trabalha?", "Pode marcar mais de um."],
    sources: ["De onde vem o dinheiro?", "Marque os que você usa. Dá para mudar depois."],
    vehicle: ["Com o que você roda?", "O combustível entra na conta do que sobra."],
    model: d.vehicle === "carro" ? ["Qual é o seu carro?", "Se tivermos o consumo dele, já preenchemos."] : ["Qual é a sua moto?", "Se tivermos o consumo dela, já preenchemos."],
    color: [d.vehicle === "carro" ? "Qual é a cor do carro?" : d.vehicle === "bicicleta" ? "Qual é a cor da bicicleta?" : "Qual é a cor da moto?", "O desenho aparece na sua tela e no mapa dos postos."],
    city: ["Em que cidade você abastece?", "Usamos o preço médio da pesquisa semanal da ANP."],
    fuel: ["O que você coloca no tanque?", d.state ? "Preço médio da semana na sua região." : "Escolha o que você mais usa."],
    use: [d.fuel === "gnv" ? "Quantos km faz por m³?" : "Quantos km faz por litro?", modelName(d.model) || "Pode deixar em branco e preencher depois."],
    money: ["Como isso entra na Visão geral?", "Para o mesmo dinheiro não contar duas vezes."],
  };
  if (!at) return null;

  return (
    <form noValidate className="min-w-0" onSubmit={(e) => { e.preventDefault(); next(); }}>
      {!root && <div className="mb-8"><Trip at={index} of={steps.length} vehicle={d.vehicle} model={d.model} color={d.color} /></div>}
      <motion.div key={at} initial={still ? false : { opacity: 0, x: back ? -28 : 28 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }} className={cn(!root && "min-h-[340px]")}>
        <h2 ref={title} tabIndex={-1} className="text-[1.7rem] font-semibold leading-tight tracking-tight outline-none">{text[at][0]}</h2>
        <p className="mb-6 mt-1.5 text-[15px] text-muted-foreground">{at === "model" && typing ? "Depois você coloca quantos km faz por litro." : text[at][1]}</p>

        {at === "works" && (
          <div className="grid gap-2 sm:grid-cols-2">
            {WORKS.map((w) => {
              const on = d.works.includes(w.id);
              return <button key={w.id} type="button" aria-pressed={on} onClick={() => toggleWork(w.id)} className={option(on)}><span className="min-w-0 flex-1"><span className="block text-[15px] font-medium">{w.label}</span><span className="block text-[13px] text-muted-foreground">{w.hint}</span></span><Tick on={on} /></button>;
            })}
          </div>
        )}
        {at === "sources" && (
          <div className="flex flex-wrap gap-2">
            {choices.map((s) => <Chip key={s.id} on={d.sources.includes(s.id)} onClick={() => set({ sources: d.sources.includes(s.id) ? d.sources.filter((x) => x !== s.id) : [...d.sources, s.id] })}>{tv(s.label)}</Chip>)}
          </div>
        )}
        {at === "vehicle" && (
          <div className="grid grid-cols-3 gap-2">
            {VEHICLES.map((v) => (
              <button key={v.value} type="button" aria-pressed={d.vehicle === v.value} onClick={() => pickVehicle(v.value)} className={cn("flex aspect-[4/5] flex-col items-center justify-center gap-3 rounded-2xl text-[15px] font-medium transition-colors sm:aspect-square", d.vehicle === v.value ? "bg-primary/15 text-primary" : "bg-secondary hover:bg-secondary/70")}>
                <VehicleIcon vehicle={v.value} className="h-11 w-11 [stroke-width:1.5]" />{v.label}
              </button>
            ))}
          </div>
        )}
        {at === "model" && (typing ? (
          <div className="space-y-3">
            <Input autoFocus aria-label="Nome do modelo" maxLength={60} autoComplete="off" placeholder="Marca e modelo" value={modelOf(d.model) ? "" : d.model ?? ""} onChange={(e) => { set({ model: e.target.value }); setUse(""); }} className="h-12 text-base" />
            <button type="button" onClick={() => { setTyping(false); set({ model: null }); }} className="text-[14px] font-medium text-primary hover:underline">Voltar para a lista</button>
          </div>
        ) : (
          <>
            <div className="relative">
              <Search className="pointer-events-none absolute left-4 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input aria-label="Buscar modelo" autoComplete="off" placeholder={d.vehicle === "carro" ? "Buscar: Onix, HB20, Kwid" : "Buscar: CG, Biz, PCX"} value={search} onChange={(e) => setSearch(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && search && found.length) { e.preventDefault(); pickModel(found[0].id); } }} className="h-12 pl-11 text-base" />
            </div>
            <div className="mt-3 max-h-[300px] space-y-1.5 overflow-y-auto overscroll-contain rounded-2xl">
              {found.map((m) => (
                <button key={m.id} type="button" aria-pressed={d.model === m.id} onClick={() => pickModel(m.id)} className={option(d.model === m.id)}>
                  <span className="min-w-0 flex-1"><span className="block text-[15px] font-medium">{m.name}</span><span className="block text-[13px] text-muted-foreground"><span>{m.brand}</span>{years(m) && `, ${years(m)}`}</span></span>
                  {m.kml && <span className="shrink-0 text-[14px] tabular-nums text-muted-foreground">{kmText(m.kml.gasolina)} km/l</span>}
                </button>
              ))}
              <button type="button" onClick={() => { setTyping(true); set({ model: search || (modelOf(d.model) ? null : d.model) }); setUse(""); }} className={option(false)}><span className="flex-1 text-[15px] font-medium">Não está na lista</span><ChevronRight className="h-4 w-4 text-muted-foreground" /></button>
            </div>
          </>
        ))}
        {at === "color" && d.vehicle && (
          <>
            <Ride vehicle={d.vehicle} model={d.model} color={d.color} className="mx-auto w-full max-w-[290px]" />
            <div role="radiogroup" aria-label="Cor" className="mt-6 grid grid-cols-5 gap-y-4">
              {PAINTS.map((c) => (
                <button key={c.id} type="button" role="radio" aria-checked={d.color === c.id} onClick={() => set({ color: c.id })} className="group flex flex-col items-center gap-1.5 text-[13px] text-muted-foreground">
                  <span className={cn("grid h-11 w-11 place-items-center rounded-full ring-offset-2 ring-offset-card transition-shadow", d.color === c.id ? "ring-2 ring-primary" : "group-hover:ring-2 group-hover:ring-foreground/25")} style={{ background: c.hex }}>{d.color === c.id && <Check className="h-5 w-5" strokeWidth={3} style={{ color: ["branco", "prata", "amarelo", "verde"].includes(c.id) ? "#10201a" : "#fff" }} />}</span>
                  <span className={cn(d.color === c.id && "font-medium text-foreground")}>{tv(c.label)}</span>
                </button>
              ))}
            </div>
          </>
        )}
        {at === "city" && (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Estado"><HeroSelect aria-label="Estado" value={d.state ?? ""} onChange={(state) => { setUnlisted(false); set({ state, city_key: null }); }} options={STATES.map((s) => ({ value: s, label: s }))} /></Field>
            {d.state && (
              <Field label="Cidade" hint={d.city_key ? undefined : "Se a sua não está na lista, usamos o preço médio do estado."}>
                <HeroSelect aria-label="Cidade" value={d.city_key ?? (unlisted ? OTHER : "")} onChange={(c) => { setUnlisted(c === OTHER); set({ city_key: c === OTHER ? null : c }); }} options={[{ value: OTHER, label: "Não está na lista" }, ...(cities.data ?? []).map((c) => ({ value: c.city_key, label: c.city }))]} />
              </Field>
            )}
          </div>
        )}
        {at === "fuel" && (
          <div className="space-y-2">
            {FUELS.filter((f) => d.vehicle === "carro" || (f.value !== "diesel" && f.value !== "gnv")).map((f) => {
              const p = prices.of(f.value);
              return (
                <button key={f.value} type="button" aria-pressed={d.fuel === f.value} onClick={() => pickFuel(f.value)} className={option(d.fuel === f.value)}>
                  <span className="min-w-0 flex-1"><span className="block text-[15px] font-medium">{f.label}</span>{FUEL_HINT[f.value] && <span className="block text-[13px] text-muted-foreground">{FUEL_HINT[f.value]}</span>}</span>
                  {p && <span className="text-[16px] font-semibold tabular-nums">{brl(p.avg_price)}</span>}
                </button>
              );
            })}
            {d.fuel === "aditivada" && root === "fuel" && <p className="pt-1 text-[13px] text-muted-foreground">V-Power Racing e Podium custam mais. Troque o preço ao lançar os ganhos.</p>}
          </div>
        )}
        {at === "use" && (
          <div className="space-y-4">
            <div className="flex items-baseline gap-3">
              <Input id="runs-use" aria-label={d.fuel === "gnv" ? "Km por m³" : "Km por litro"} type="number" step="0.01" min={0} placeholder="0,0" value={use} onChange={(e) => { setUse(e.target.value); setTank(null); setError(null); }} className="h-20 max-w-[190px] text-[2.6rem] font-semibold tracking-tight md:text-[2.6rem]" />
              <span className="text-lg text-muted-foreground">{d.fuel === "gnv" ? "km por m³" : "km por litro"}</span>
            </div>
            {official && kml === official ? (
              <p className="text-[14px] text-muted-foreground">{d.vehicle === "carro" ? "Número do Inmetro para uso na cidade. Na rua pode fazer menos." : "Número de teste controlado, do Instituto Mauá ou da fábrica. Na rua pode fazer menos."} Se você já mediu, coloque o seu.</p>
            ) : !official && chosen && <p className="text-[14px] text-muted-foreground">Não achamos um número publicado para este modelo com {fuelName(d.fuel).toLowerCase()}. Calcule pelo último tanque.</p>}
            {kml > 0 && price && <p className="rounded-2xl bg-primary/10 px-4 py-3 text-[15px]">Cada km custa <strong className="font-semibold tabular-nums">{brl(price.avg_price / kml)}</strong>, com o {unit} a {brl(price.avg_price)}.</p>}
            {tank ? (
              <div className="grid grid-cols-2 gap-3 rounded-2xl bg-secondary/60 p-4">
                <Field label="Km rodados" htmlFor="tank-km"><Input id="tank-km" type="number" step="0.01" min={0} placeholder="0" value={tank.km} onChange={(e) => fillTank({ ...tank, km: e.target.value })} /></Field>
                <Field label={d.fuel === "gnv" ? "m³ para encher" : "Litros para encher"} htmlFor="tank-l"><Input id="tank-l" type="number" step="0.01" min={0} placeholder="0" value={tank.liters} onChange={(e) => fillTank({ ...tank, liters: e.target.value })} /></Field>
              </div>
            ) : <button type="button" onClick={() => setTank({ km: "", liters: "" })} className="inline-flex items-center gap-2 text-[14px] font-medium text-primary hover:underline"><Calculator className="h-4 w-4" /> Calcular pelo último tanque</button>}
          </div>
        )}
        {at === "money" && (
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
        )}
      </motion.div>
      {error && <p role="alert" className="mt-4 rounded-xl bg-destructive/10 px-3.5 py-2.5 text-[13.5px]">{error}</p>}
      <div className="mt-8 flex items-center gap-2">
        {(index > 0 || root) && <Button type="button" variant="outline" aria-label="Voltar" onClick={previous} className="h-12 w-12 shrink-0 p-0"><ArrowLeft className="h-5 w-5" /></Button>}
        <Button type="submit" disabled={saving} className="h-12 flex-1 text-[15px] font-semibold">{saving ? "Salvando..." : !last ? "Continuar" : root ? "Salvar" : "Começar"}</Button>
      </div>
    </form>
  );
};
