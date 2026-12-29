import { lazy, Suspense, useState } from "react";
import { ChevronLeft, ChevronRight, Palette, Pencil, Plus, Settings2, Share2, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { useConfirm } from "@/components/hero/ConfirmDialog";
import { useToast } from "@/hooks/use-toast";
import { useCardActivity } from "@/hooks/useCardActivity";
import { useIncome } from "@/hooks/useIncome";
import { useMonthCharges } from "@/hooks/useMonthCharges";
import { usePurchases } from "@/hooks/usePurchases";
import { useFuelPrices, useRuns } from "@/hooks/useRuns";
import { monthOf, shiftMonth } from "@/lib/cardMonth";
import { incomeIn } from "@/lib/income";
import { monthTotal, type MonthSubscription } from "@/lib/monthTotal";
import { byWeekday, dayResult, daysToPay, isoDay, monthResult, receivables, type RunDay } from "@/lib/runs";
import { modelOf } from "@/lib/vehicles";
import { cn } from "@/lib/utils";
import { tv } from "@/i18n/values";
import { gpsDay } from "@/lib/runs";
import { Phone } from "@/lib/deviceApp";
import { phoneDo, usePhone } from "@/hooks/usePhone";
import { CostDialog } from "./CostDialog";
import { DayDialog } from "./DayDialog";
import { DriveNow } from "./DriveNow";
import { Road } from "./Road";
import { RunsSetup } from "./RunsSetup";
import { Stations } from "./Stations";
import { Ride, VehicleArt } from "./VehicleArt";
import { brl, fmt, fuelName, fuelUnit, hours, kmText, SourceMark, sourceName, VEHICLES } from "./parts";

/** Só carrega quando a pessoa vai postar. */
const ShareRun = lazy(() => import("./ShareRun"));

const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const card = "rounded-[20px] bg-card p-6";
const link = "inline-flex items-center gap-1.5 text-[13.5px] font-medium text-muted-foreground transition-colors hover:text-foreground";

/** +Driver (corridas e entregas): quanto sobrou no dia, o que falta receber, o mês e os postos mais baratos. */
export const RunsTab = ({ subscriptions, prints }: { subscriptions: MonthSubscription[]; /** Pode preencher o dia com um print. */ prints: boolean }) => {
  const phone = usePhone();
  const runs = useRuns();
  const { profile, days, costs } = runs;
  const fuel = useFuelPrices(profile?.state ?? null, profile?.city_key ?? null);
  const income = useIncome();
  const charges = useMonthCharges(subscriptions, useCardActivity(), usePurchases());
  const confirm = useConfirm();
  const { toast } = useToast();
  const [month, setMonth] = useState(() => monthOf(new Date()));
  const [shown, setShown] = useState<string | null>(null);
  const [day, setDay] = useState<{ open: boolean; editing: RunDay | null; start?: string; gps?: ReturnType<typeof gpsDay> }>({ open: false, editing: null });
  const [cost, setCost] = useState(false);
  const [setup, setSetup] = useState<{ first: "color" | null } | null>(null);
  const [sharing, setSharing] = useState(false);

  const run = async (what: Promise<void>, done: string) => {
    try { await what; toast({ title: done }); return true; }
    catch { toast({ title: "Não deu para salvar", description: "Confira a internet e tente de novo.", variant: "destructive" }); return false; }
  };

  if (runs.loading || (runs.profile && income.loading)) return <div className="space-y-3"><Skeleton className="h-80 rounded-[20px]" /><Skeleton className="h-48 rounded-[20px]" /></div>;
  if (runs.failed) return <p className={cn(card, "text-sm text-muted-foreground")}>Não deu para carregar suas corridas agora. Atualize a página para tentar de novo.</p>;

  const today = new Date(), now = monthOf(today);
  const usual = income.setup ? incomeIn(income.setup, today).total : 0;
  if (!profile) {
    return (
      <div className={cn(card, "mx-auto max-w-2xl sm:p-8")}>
        <RunsSetup profile={null} income={usual} onSave={(d) => run(runs.saveProfile(d), "Cadastro salvo")} />
      </div>
    );
  }

  const current = days.find((d) => d.work_date === shown) ?? days[0] ?? null, at = current ? days.indexOf(current) : -1;
  const r = current && dayResult(current);
  const owed = receivables(days);
  const m = monthResult(days, costs, month), monthName = fmt(month, "MMMM");
  const recent = isoDay(new Date(today.getFullYear(), today.getMonth(), today.getDate() - 84));
  const week = byWeekday(days.filter((d) => d.work_date >= recent)), top = Math.max(...week.list.map((s) => s.perHour ?? 0), 1);
  const bills = monthTotal(charges.charges, today).total, billsReady = month === now && !charges.loading && !charges.failed && bills > 0;
  const goal = daysToPay({ bills, other: profile.same_income ? 0 : usual, net: m.net, average: m.average });
  const daysLeft = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate() - today.getDate();
  const station = profile.fuel ? fuel.of(profile.fuel) : null;
  const [gas, ethanol] = [fuel.of("gasolina"), fuel.of("etanol")];
  const flex = gas && ethanol && gas.city_key === ethanol.city_key && (profile.fuel === "gasolina" || profile.fuel === "aditivada" || profile.fuel === "etanol") ? { gas, ethanol } : null;
  const monthDays = days.filter((d) => monthOf(new Date(`${d.work_date}T12:00:00`)) === month), monthCosts = costs.filter((c) => c.spent_on.slice(0, 7) === month.slice(0, 7));

  const removeDay = async (d: RunDay) => (await confirm({ title: `Excluir o dia ${fmt(d.work_date, "d/MM")}?`, description: "Os ganhos, os km e as horas desse dia são apagados.", confirmLabel: "Excluir" })) && run(runs.removeDay(d.id), "Dia excluído");
  const close = <Button type="button" onClick={() => setDay({ open: true, editing: null })} className="h-12 w-full text-[15px] font-semibold sm:w-auto sm:px-7">Lançar ganhos</Button>;
  const art = <VehicleArt vehicle={profile.vehicle} model={profile.model} color={profile.color} className="w-full" />;
  const use = Number(profile.km_per_liter);

  return (
    <>
      {/* Rodando, o cartão da contagem já mostra o veículo. */}
      {!phone?.drive && <section className="mb-3 flex flex-wrap items-center gap-x-6 gap-y-5 rounded-[20px] bg-card px-6 py-5">
        <div className="flex min-w-0 flex-1 basis-[300px] items-center gap-5">
          <button type="button" aria-label="Mudar a cor do veículo" title="Mudar a cor" onClick={() => setSetup({ first: "color" })} className="group relative w-[136px] shrink-0 sm:w-[190px]">
            <Ride vehicle={profile.vehicle} model={profile.model} color={profile.color} />
            <span className="absolute -right-1 -top-1 grid h-7 w-7 place-items-center rounded-full bg-secondary text-muted-foreground transition-colors group-hover:text-foreground"><Palette className="h-3.5 w-3.5" /></span>
          </button>
          <div className="min-w-0">
            <p className="text-[1.35rem] font-semibold leading-tight tracking-tight">{modelOf(profile.model)?.name ?? (profile.model || tv(VEHICLES.find((v) => v.value === profile.vehicle)?.label ?? ""))}</p>
            {profile.fuel && <p className="mt-1 text-[14px] text-muted-foreground">{fuelName(profile.fuel)}{use > 0 && <>, {kmText(use)} km por {fuelUnit(profile.fuel)}</>}</p>}
          </div>
        </div>
        <div className="flex w-full flex-col-reverse gap-2 sm:w-auto sm:flex-row">
          <Button type="button" variant="outline" onClick={() => setSetup({ first: null })} className="h-12 px-5 text-[15px]"><Settings2 className="mr-2 h-4 w-4" />Meu cadastro</Button>
          {close}
        </div>
      </section>}
      <DriveNow profile={profile} days={days} fuelOf={fuel.of} onEnd={(trip) => setDay({ open: true, editing: null, gps: gpsDay(trip, new Date()) })} />
      <div className="grid grid-cols-1 items-start gap-3 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-3">
          <section className={cn(card, "sm:p-8")}>
            {!current || !r ? (
              <>
                <h2 className="text-[1.6rem] font-semibold tracking-tight">Quanto você ganhou hoje?</h2>
                <p className="mb-6 mt-2 max-w-[52ch] text-[15px] text-muted-foreground">Toque em quem pagou e coloque o valor, os km e as horas. O combustível é descontado e aparece quanto sobrou.</p>
                <ul className="grid gap-2 sm:grid-cols-2">
                  {profile.sources.map((id) => (
                    <li key={id}>
                      <button type="button" onClick={() => setDay({ open: true, editing: null, start: id })} className="flex min-h-[64px] w-full items-center gap-3 rounded-2xl bg-secondary px-4 text-left transition-colors hover:bg-secondary/70">
                        <SourceMark id={id} /><span className="min-w-0 flex-1 truncate text-[15px] font-medium">{sourceName(id)}</span><Plus className="h-5 w-5 text-primary" />
                      </button>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <>
                <div className="flex items-center justify-between gap-3">
                  <p className="text-[14px] text-muted-foreground">{r.net >= 0 ? "Sobrou" : "Faltou"} {current.work_date === isoDay(today) ? "hoje" : `em ${fmt(current.work_date, "d 'de' MMMM")}`}</p>
                  <div className="flex items-center">
                    <button type="button" aria-label="Dia anterior" disabled={at >= days.length - 1} onClick={() => setShown(days[at + 1].work_date)} className="grid h-9 w-9 place-items-center rounded-full hover:bg-secondary disabled:opacity-30"><ChevronLeft className="h-5 w-5" /></button>
                    <button type="button" aria-label="Dia seguinte" disabled={at <= 0} onClick={() => setShown(days[at - 1].work_date)} className="grid h-9 w-9 place-items-center rounded-full hover:bg-secondary disabled:opacity-30"><ChevronRight className="h-5 w-5" /></button>
                    <button type="button" aria-label="Editar o dia" onClick={() => setDay({ open: true, editing: current })} className="grid h-9 w-9 place-items-center rounded-full hover:bg-secondary"><Pencil className="h-4 w-4" /></button>
                  </div>
                </div>
                <p className={cn("mt-1 text-[3.2rem] font-semibold leading-none tracking-[-0.045em] tabular-nums sm:text-[4rem]", r.net < 0 && "text-warning")}>{brl(Math.abs(r.net))}</p>
                <p className="mt-3 text-[15px] text-muted-foreground">{r.fuelKnown ? <>Você ganhou {brl(r.gross)} e gastou {brl(r.fuel)} de combustível.</> : <>Você ganhou {brl(r.gross)}.</>}</p>

                <div className="grid items-center gap-x-8 sm:grid-cols-2">
                  <div className="order-2 min-w-0 sm:order-1">
                    <ul className="mt-5 space-y-3">
                      {current.driver_earnings.map((e) => (
                        <li key={e.id} className="flex items-center gap-3">
                          <SourceMark id={e.source} />
                          <span className="min-w-0 flex-1"><span className="block truncate text-[15px]">{sourceName(e.source, e.label)}</span>
                            {(e.units || !e.received_on) && <span className="block text-[13px] text-muted-foreground">{[e.units ? (e.units === 1 ? "1 entrega" : `${e.units} entregas`) : "", e.received_on ? "" : "a receber"].filter(Boolean).join(", ")}</span>}</span>
                          <span className="text-[15px] font-semibold tabular-nums">{brl(Number(e.amount))}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  {r.km && (r.fuelKnown || !current.fuel) ? (
                    <div className="order-1 -mx-6 sm:order-2 sm:mx-0">
                      <Road paid={!current.fuel ? 0 : r.paidKm === null ? 1 : r.paidKm / r.km} label={r.paidKm !== null ? `Combustível pago no km ${r.paidKm} de ${kmText(r.km)}` : current.fuel ? "O dia não pagou o combustível" : `${kmText(r.km)} km sem combustível`} />
                      <div className="mt-1 flex justify-between gap-4 px-6 text-[13.5px] text-muted-foreground sm:px-0">
                        {!current.fuel ? <p><b className="block text-[16px] font-semibold text-primary">{kmText(r.km)} km</b>sem gastar combustível</p>
                          : r.paidKm === null ? <p><b className="block text-[16px] font-semibold text-warning">{kmText(r.km)} km</b>e o dia não pagou o combustível</p>
                          : <><p><b className="block text-[16px] font-semibold text-warning">Até o km {r.paidKm}</b>pagou o combustível</p><p className="text-right"><b className="block text-[16px] font-semibold text-primary">{kmText(r.km - r.paidKm)} km seguintes</b>o que entrou é seu</p></>}
                      </div>
                    </div>
                  ) : (
                    <p className="order-1 mt-5 rounded-2xl bg-secondary/60 px-4 py-3.5 text-[14px] text-muted-foreground sm:order-2">{!r.km ? "Coloque os km deste dia para ver quanto foi para o combustível." : !current.km_per_liter ? "Diga quantos km o veículo faz e edite o dia para descontar o combustível." : "Coloque o preço do combustível neste dia para fazer o desconto."}</p>
                  )}
                </div>
                {(r.perHour !== null || r.perKm !== null || r.perUnit !== null) && (
                  <dl className="mt-6 flex flex-wrap gap-x-9 gap-y-4">
                    {([["por hora", r.perHour], ["por km", r.perKm], ["por entrega", r.perUnit && current.driver_earnings.every((e) => e.units) ? r.perUnit : null]] as const).map(([name, v]) => v !== null && (
                      <div key={name} className="flex flex-col-reverse"><dt className="text-[13.5px] text-muted-foreground">{name}</dt><dd className="text-[1.3rem] font-semibold tracking-tight tabular-nums">{brl(v)}</dd></div>
                    ))}
                    {r.minutes && <div className="flex flex-col-reverse"><dt className="text-[13.5px] text-muted-foreground">na rua</dt><dd className="text-[1.3rem] font-semibold tracking-tight tabular-nums">{hours(r.minutes)}</dd></div>}
                  </dl>
                )}
                <div className="mt-7 flex flex-wrap items-center justify-between gap-4">{(r.km || r.units || r.minutes) && <button type="button" onClick={() => setSharing(true)} className={link}><Share2 className="h-4 w-4" /> Imagem para postar</button>}</div>
              </>
            )}
          </section>

          {week.best && (
            <section className={card}>
              <h2 className="text-[17px] font-semibold">{cap(fmt(`2026-11-0${week.best.day + 1}`, "EEEE"))} rende mais: {brl(week.best.perHour!)} por hora</h2>
              <p className="mt-1 text-[13px] text-muted-foreground">Média das últimas 12 semanas, já sem o combustível.</p>
              <div className="mt-5 grid h-36 grid-cols-7 items-end gap-2">
                {[1, 2, 3, 4, 5, 6, 0].map((k) => {
                  const s = week.list[k], best = week.best!.day === k;
                  return (
                    <div key={k} className="text-center">
                      <p className={cn("text-[13px] tabular-nums", best ? "font-semibold text-primary" : "text-muted-foreground")}>{s.perHour !== null ? Math.round(s.perHour) : ""}</p>
                      <div className={cn("mx-auto mt-1 w-full max-w-16 rounded-lg", best ? "bg-primary" : "bg-foreground/12")} style={{ height: s.perHour !== null ? Math.max(6, (s.perHour / top) * 88) : 3 }} />
                      <p className="mt-2 text-[13px] text-muted-foreground">{fmt(`2026-11-0${k + 1}`, "EEEEEE")}</p>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          <section className="rounded-[20px] bg-card pb-3">
            <div className="flex items-center justify-between px-6 pb-2 pt-5">
              <h2 className="text-[17px] font-semibold">Dias e gastos de {monthName}</h2>
              <button type="button" onClick={() => setCost(true)} className="inline-flex items-center gap-1.5 text-[13.5px] font-medium text-primary hover:underline"><Plus className="h-4 w-4" /> Anotar gasto</button>
            </div>
            {!monthDays.length && !monthCosts.length && <p className="px-6 pb-3 pt-1 text-sm text-muted-foreground">Nada anotado neste mês.</p>}
            <ul>
              {[...monthDays.map((d) => ({ on: d.work_date, d, c: null })), ...monthCosts.map((c) => ({ on: c.spent_on, d: null, c }))].sort((a, b) => b.on.localeCompare(a.on)).map(({ on, d, c }) => d ? (
                <li key={d.id}>
                  <button type="button" onClick={() => { setShown(d.work_date); window.scrollTo({ top: 0, behavior: "smooth" }); }} className="flex w-full items-center gap-4 px-6 py-2.5 text-left transition-colors hover:bg-secondary">
                    <span className="w-14 shrink-0 text-[13px] text-muted-foreground tabular-nums">{fmt(on, "EEEEEE d")}</span>
                    <span className="min-w-0 flex-1 truncate text-[15px]">{d.driver_earnings.map((e) => sourceName(e.source, e.label)).join(", ")}</span>
                    <span className="text-[15px] font-semibold tabular-nums">{brl(dayResult(d).net)}</span>
                  </button>
                </li>
              ) : c && (
                <li key={c.id} className="group flex items-center gap-4 px-6 py-2.5">
                  <span className="w-14 shrink-0 text-[13px] text-muted-foreground tabular-nums">{fmt(on, "EEEEEE d")}</span>
                  <span className="min-w-0 flex-1 truncate text-[15px] text-muted-foreground">{tv(c.category)}{c.note && <span>, {c.note}</span>}</span>
                  <button type="button" aria-label={`Excluir gasto ${tv(c.category)}`} onClick={async () => { if (await confirm({ title: `Excluir o gasto de ${brl(Number(c.amount))}?`, description: "Ele volta para o que sobrou no mês.", confirmLabel: "Excluir" })) run(runs.removeCost(c.id), "Gasto excluído"); }} className="grid h-8 w-8 place-items-center rounded-full text-muted-foreground hover:bg-secondary hover:text-foreground"><Trash2 className="h-4 w-4" /></button>
                  <span className="text-[15px] font-semibold tabular-nums text-warning">−{brl(Number(c.amount))}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <div className="min-w-0 space-y-3">
          {owed.length > 0 && (
            <section className={card}>
              <p className="text-[14px] text-muted-foreground">A receber</p>
              <p className="mt-1 text-[2rem] font-semibold leading-none tracking-tight tabular-nums">{brl(owed.reduce((t, g) => t + g.amount, 0))}</p>
              <ul className="mt-5 space-y-4">
                {owed.map((g) => (
                  <li key={g.key} className="flex items-center gap-3">
                    <SourceMark id={g.source} />
                    <span className="min-w-0 flex-1"><span className="block truncate text-[15px] font-medium">{sourceName(g.source, g.label)}</span><span className="block text-[13px] text-muted-foreground">{brl(g.amount)}, desde {fmt(g.since, "d/MM")}</span></span>
                    <Button type="button" variant="outline" className="h-10 rounded-full px-4" onClick={async () => { if (await confirm({ title: `Recebeu ${brl(g.amount)}?`, description: "Tudo que estava a receber dessa origem passa a contar como recebido hoje.", confirmLabel: "Recebi" })) run(runs.receive(g.ids, isoDay(today)), "Marcado como recebido"); }}>Recebi</Button>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className={card}>
            <div className="flex items-center justify-between">
              <h2 className="text-[17px] font-semibold">{cap(fmt(month, "MMMM 'de' yyyy"))}</h2>
              <div className="-mr-2 flex">
                <button type="button" aria-label="Mês anterior" disabled={month <= shiftMonth(now, -11)} onClick={() => setMonth(shiftMonth(month, -1))} className="grid h-9 w-9 place-items-center rounded-full hover:bg-secondary disabled:opacity-30"><ChevronLeft className="h-5 w-5" /></button>
                <button type="button" aria-label="Mês seguinte" disabled={month >= now} onClick={() => setMonth(shiftMonth(month, 1))} className="grid h-9 w-9 place-items-center rounded-full hover:bg-secondary disabled:opacity-30"><ChevronRight className="h-5 w-5" /></button>
              </div>
            </div>
            {billsReady && m.days > 0 && (
              <div className="mt-3">
                <p className="text-[1.35rem] font-semibold leading-snug tracking-tight">
                  {goal.missing === 0 ? "As contas do mês já estão cobertas" : goal.days === null ? `Faltam ${brl(goal.missing)} para as contas do mês` : goal.days === 1 ? "Falta 1 dia de trabalho para pagar as contas do mês" : `Faltam ${goal.days} dias de trabalho para pagar as contas do mês`}
                </p>
                {goal.missing > 0 && goal.days !== null && m.days + goal.days <= 44 && (
                  <div className="mt-4 grid grid-cols-11 gap-1.5" aria-hidden>
                    {Array.from({ length: m.days + goal.days }, (_, i) => <span key={i} className={cn("h-6 rounded-md", i < m.days ? "bg-primary" : "border-2 border-dashed border-foreground/20")} />)}
                  </div>
                )}
                <p className="mt-3 text-[13.5px] text-muted-foreground">
                  Contas de {brl(bills)}{!profile.same_income && usual > 0 && <>, e {brl(usual)} já vêm da sua outra renda</>}.
                  {goal.missing > 0 && goal.days !== null && <> Faltam {brl(goal.missing)}, na sua média de {brl(m.average)} por dia.</>}
                  {goal.days !== null && goal.days > daysLeft + 1 && <> O mês só tem mais {daysLeft === 0 ? "hoje" : daysLeft === 1 ? "1 dia" : `${daysLeft} dias`}.</>}
                </p>
              </div>
            )}
            <dl className="mt-5 space-y-2.5 text-[14.5px] tabular-nums">
              <div className="flex justify-between gap-4"><dt className="text-muted-foreground">Ganhou em {m.days === 1 ? "1 dia" : `${m.days} dias`}</dt><dd>{brl(m.gross)}</dd></div>
              {m.fuel > 0 && <div className="flex justify-between gap-4"><dt className="text-muted-foreground">Combustível</dt><dd>−{brl(m.fuel)}</dd></div>}
              {m.costs > 0 && <div className="flex justify-between gap-4"><dt className="text-muted-foreground">Gastos do trabalho</dt><dd>−{brl(m.costs)}</dd></div>}
              <div className="flex items-baseline justify-between gap-4 border-t border-border pt-3 font-semibold"><dt>{m.net >= 0 ? "Sobrou" : "Faltou"}</dt><dd className={cn("text-[1.3rem] tracking-tight", m.net < 0 ? "text-warning" : "text-primary")}>{brl(Math.abs(m.net))}</dd></div>
            </dl>
          </section>

          {station && station.cheapest.length > 0 && <Stations row={station} other={flex} vehicle={art} />}
          {profile.fuel && station && !station.cheapest.length && <p className={cn(card, "text-[14px] text-muted-foreground")}>{fuelName(profile.fuel)} em {station.state}: média de {brl(station.avg_price)} na pesquisa da ANP até {fmt(station.last_day, "d/MM")}. Sua cidade não está na pesquisa.</p>}
        </div>
      </div>

      <DayDialog prints={prints} open={day.open} editing={day.editing} start={day.start} gps={day.gps} onClose={() => setDay((d) => ({ ...d, open: false }))} profile={profile} days={days} fuelOf={fuel.of} onDelete={removeDay}
        onSave={async (d, e) => { const ok = await run(runs.saveDay(d, e), "Dia salvo"); if (ok && day.gps) void phoneDo(Phone.clearDrive()); if (ok) { setShown(d.work_date); setMonth(`${d.work_date.slice(0, 7)}-01`); } return ok; }} />
      <CostDialog open={cost} onClose={() => setCost(false)} bike={profile.vehicle === "bicicleta"} onSave={(c) => run(runs.addCost(c), "Gasto anotado")} />
      {sharing && current && <Suspense fallback={null}><ShareRun day={current} onClose={() => setSharing(false)} /></Suspense>}
      <Dialog open={!!setup} onOpenChange={(open) => { if (!open) setSetup(null); }}>
        <DialogContent className="max-h-[92dvh] overflow-y-auto overflow-x-hidden sm:max-w-[560px]">
          <DialogHeader><DialogTitle>Meu cadastro</DialogTitle><DialogDescription>As mudanças valem para os próximos dias. Os dias já lançados não mudam.</DialogDescription></DialogHeader>
          {setup && <RunsSetup profile={profile} first={setup.first} income={usual} onSave={(d) => run(runs.saveProfile(d), "Cadastro salvo")} />}
        </DialogContent>
      </Dialog>
    </>
  );
};
