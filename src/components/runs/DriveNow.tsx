import { useEffect, useRef, useState } from "react";
import { Pause, Play, Square } from "lucide-react";
import { useSearchParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useConfirm } from "@/components/hero/ConfirmDialog";
import { useToast } from "@/hooks/use-toast";
import { phoneDo, usePhone } from "@/hooks/usePhone";
import type { FuelPrice } from "@/hooks/useRuns";
import { Phone, type Drive } from "@/lib/deviceApp";
import { fuelPerKm, type RunDay, type RunProfile } from "@/lib/runs";
import { cn } from "@/lib/utils";
import { brl, fuelName, hours, kmText } from "./parts";
import { Ride } from "./VehicleArt";

const ROAD = "M-10 112C60 112 70 30 140 30S210 98 262 98S330 34 360 34";

/** Só no app Android: conta os km e as horas pelo GPS, com o app fechado. Ao encerrar, o dia já vem preenchido. */
export const DriveNow = ({ profile, days, fuelOf, onEnd }: { profile: RunProfile; days: RunDay[]; fuelOf: (f: RunProfile["fuel"]) => FuelPrice | null; onEnd: (t: Drive) => void }) => {
  const phone = usePhone();
  const { toast } = useToast();
  const confirm = useConfirm();
  const [params, setParams] = useSearchParams();
  const [busy, setBusy] = useState(false);
  // O relógio anda na tela entre um sinal e outro.
  const trip = phone?.drive, read = useRef({ trip, at: Date.now() });
  if (read.current.trip !== trip) read.current = { trip, at: Date.now() };
  const [, tick] = useState(0);
  useEffect(() => { if (!trip?.running) return; const t = window.setInterval(() => tick((n) => n + 1), 10_000); return () => window.clearInterval(t); }, [trip?.running]);

  const last = days[0];
  const price = last?.fuel_typed && last.fuel === profile.fuel ? Number(last.fuel_price) : Number(fuelOf(profile.fuel)?.avg_price ?? 0);
  const cost = profile.fuel ? fuelPerKm(price, profile.km_per_liter) : 0;

  const act = async (job: () => Promise<unknown>) => { setBusy(true); try { await job(); } catch { toast({ title: "Não deu certo agora", description: "Tente de novo.", variant: "destructive" }); } setBusy(false); };
  const start = () => act(async () => {
    const s = await phoneDo(Phone.ask({ what: "location" }));
    if (!s.location || !s.precise) {
      toast({ title: "Falta a localização exata", description: "Nos ajustes do app, permita a localização e deixe ligada a opção Usar local exato.", variant: "destructive" });
      return Phone.settings();
    }
    if (!s.gps) return toast({ title: "O GPS do celular está desligado", description: "Ligue a localização do aparelho e toque de novo.", variant: "destructive" });
    await phoneDo(Phone.ask({ what: "notifications" }));
    const { started } = await phoneDo(Phone.startDrive({ cost, fuel: fuelName(profile.fuel) }));
    if (!started) toast({ title: "O celular não deixou contar", description: "Confira a permissão de localização e tente de novo.", variant: "destructive" });
  });
  const pause = () => act(() => phoneDo(Phone.pauseDrive()));
  const end = () => act(async () => { const s = await phoneDo(Phone.pauseDrive()); if (s.drive) onEnd(s.drive); });
  const discard = async () => { if (await confirm({ title: "Descartar esta contagem?", description: "Os km e o tempo contados agora são apagados.", confirmLabel: "Descartar" })) await act(() => phoneDo(Phone.clearDrive())); };

  // O "Encerrar" do aviso da barra abre /corridas?encerrar=1.
  const ending = params.get("encerrar") === "1";
  useEffect(() => {
    if (!ending || !phone) return;
    const next = new URLSearchParams(params);
    next.delete("encerrar");
    setParams(next, { replace: true });
    if (phone.drive) void end();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ending, !!phone]);

  if (!phone) return null;
  if (!trip) return (
    <section className="mb-3 flex flex-wrap items-center gap-4 rounded-[20px] bg-card px-6 py-5">
      <div className="min-w-0 flex-1 basis-[230px]">
        <h2 className="text-[17px] font-semibold">Vai rodar agora?</h2>
        <p className="mt-1 text-[14px] text-muted-foreground">O GPS conta os km e as horas, mesmo com o app fechado. No fim, você só coloca o que ganhou.</p>
      </div>
      <Button type="button" disabled={busy} onClick={start} className="h-12 w-full px-6 text-[15px] font-semibold sm:w-auto"><Play className="mr-2 h-4 w-4" fill="currentColor" />Começar a contar</Button>
    </section>
  );

  const ms = trip.ms + (trip.running ? Date.now() - read.current.at : 0), minutes = Math.floor(ms / 60_000), speed = ms > 5 * 60_000 ? Math.round(trip.km / (ms / 3_600_000)) : null;
  return (
    <section aria-label="Contagem do dia" className="mb-3">
      <div className="overflow-hidden rounded-[20px] bg-card">
        <div className="flex items-start justify-between gap-4 px-6 pt-6">
          <div className="w-[136px]"><Ride vehicle={profile.vehicle} model={profile.model} color={profile.color} /></div>
          <p className={cn("inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-[13.5px] font-medium", trip.running ? "bg-primary/15 text-primary" : "bg-secondary text-muted-foreground")}>
            <span aria-hidden className={cn("h-2 w-2 rounded-full", trip.running ? "bg-primary motion-safe:animate-pulse" : "bg-muted-foreground")} />{trip.running ? "Rodando" : "Pausado"}
          </p>
        </div>
        <p className="mt-4 px-6 text-[4rem] font-semibold leading-none tracking-[-0.045em] tabular-nums">{trip.km.toLocaleString("pt-BR", { minimumFractionDigits: 1 })}<span className="ml-2 text-[1.4rem] font-medium tracking-normal text-muted-foreground">km</span></p>
        <dl className="mt-5 flex flex-wrap gap-x-9 gap-y-3 px-6">
          <Stat name="na rua" value={minutes < 60 ? `${minutes} min` : hours(minutes)} />
          {cost > 0 && <Stat name={`de ${fuelName(profile.fuel).toLowerCase()}`} value={brl(trip.km * cost)} />}
          {speed !== null && <Stat name="de média" value={`${speed} km/h`} />}
        </dl>
        <svg viewBox="0 0 350 142" aria-hidden className="mt-3 block w-full">
          <path d={ROAD} fill="none" stroke="hsl(var(--c-foreground) / .08)" strokeWidth="30" />
          <path d={ROAD} fill="none" stroke="hsl(var(--c-primary))" strokeWidth="4" strokeDasharray="12 9" className={trip.running ? "drive-road" : undefined} opacity={trip.running ? 1 : 0.4} />
        </svg>
      </div>
      {trip.running && !phone.gps && <p role="alert" className="mt-3 rounded-2xl bg-warning/10 px-4 py-3 text-[14px]">O GPS do celular está desligado. Ligue para os km voltarem a contar.</p>}
      <p className="mt-3 px-1 text-[14px] text-muted-foreground">{trip.running ? "Pode fechar o app ou abrir o Uber por cima. A contagem continua." : `Parado em ${kmText(trip.km)} km. Continue ou encerre o dia.`}</p>
      {!phone.battery && trip.running && <button type="button" onClick={() => act(() => phoneDo(Phone.ask({ what: "battery" })))} className="mt-1 min-h-10 px-1 text-left text-[14px] font-medium text-primary hover:underline">Tirar da economia de bateria, para o celular não parar a contagem</button>}
      <div className="mt-3 grid grid-cols-[1fr_1.4fr] gap-2">
        <Button type="button" variant="secondary" disabled={busy} onClick={trip.running ? pause : start} className="h-[52px] rounded-full text-[15.5px] font-semibold">{trip.running ? <><Pause className="mr-2 h-4 w-4" />Pausar</> : <><Play className="mr-2 h-4 w-4" fill="currentColor" />Continuar</>}</Button>
        <Button type="button" disabled={busy} onClick={end} className="h-[52px] rounded-full text-[15.5px] font-semibold"><Square className="mr-2 h-4 w-4" />Encerrar o dia</Button>
      </div>
      {!trip.running && <button type="button" onClick={discard} className="mt-2 min-h-10 w-full text-[13.5px] text-muted-foreground hover:text-foreground">Descartar esta contagem</button>}
    </section>
  );
};
const Stat = ({ name, value }: { name: string; value: string }) => <div className="flex flex-col-reverse"><dt className="text-[13.5px] text-muted-foreground">{name}</dt><dd className="text-[1.3rem] font-semibold tracking-tight tabular-nums">{value}</dd></div>;
