import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowDown, ArrowUp, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";

type Item = { name: string; n: number };
export type SiteReport = {
  visitors: number; visits: number; signups: number; plans: number; started: number; checkouts: number; before: number;
  days: { day: string; visitors: number }[]; pages: Item[]; sources: Item[]; devices: Item[];
};
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabase as any;

const PAGE: Record<string, string> = {
  "/": "Página inicial", "/auth": "Entrar", "/comecar": "Criar conta", "/pricing": "Planos", "/download": "Baixar para Android", "/convite": "Convite", "/premium": "Link de +Premium",
  "/dashboard": "Visão geral", "/changelog": "Novidades", "/affiliates": "Afiliados", "/support": "Suporte", "/privacy": "Privacidade", "/terms": "Termos", "/cookies": "Cookies",
};
const SOURCE: Record<string, string> = { direto: "Direto no endereço", afiliado: "Link de afiliado" };
const pct = (n: number, of: number) => (of ? Math.round((n / of) * 100) : 0);
const day = (iso: string) => iso.slice(8, 10) + "/" + iso.slice(5, 7);

const Bars = ({ title, rows, names = {} }: { title: string; rows: Item[]; names?: Record<string, string> }) => {
  const max = Math.max(1, ...rows.map((r) => r.n));
  return (
    <section className="rounded-[20px] bg-card p-5">
      <h2 className="text-base font-semibold">{title}</h2>
      <ul className="mt-4 space-y-3">
        {rows.map((r) => (
          <li key={r.name}>
            <div className="flex justify-between gap-3 text-sm"><span className="truncate">{names[r.name] ?? r.name}</span><span className="tabular-nums text-muted-foreground">{r.n}</span></div>
            <div className="mt-1.5 h-1.5 rounded-full bg-secondary"><div className="h-full rounded-full bg-primary" style={{ width: `${(r.n / max) * 100}%` }} /></div>
          </li>
        ))}
      </ul>
    </section>
  );
};

/** Uso do site por quem permitiu a medição. Sem nome, conta ou IP de ninguém. */
export const AdminVisits = () => {
  const [days, setDays] = useState(30);
  const { data: r, isLoading, isError, refetch } = useQuery<SiteReport>({
    queryKey: ["site-report", days],
    queryFn: async () => { const { data, error } = await db.rpc("site_report", { _days: days }); if (error) throw error; return data; },
  });
  const change = r?.before ? Math.round(((r.visitors - r.before) / r.before) * 100) : null;
  const max = Math.max(1, ...(r?.days ?? []).map((d) => d.visitors));
  const steps = r ? [["Visitaram o site", r.visitors], ["Viram os planos", r.plans], ["Abriram o cadastro", r.started], ["Criaram a conta", r.signups], ["Foram para o pagamento", r.checkouts]] as [string, number][] : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Visitas</h1>
          <p className="mt-1 text-muted-foreground">Só quem aceitou a medição aparece aqui. O total real é maior.</p>
        </div>
        <div className="flex rounded-full bg-secondary p-1" role="group" aria-label="Período">
          {[7, 30, 90].map((d) => (
            <button key={d} type="button" aria-pressed={d === days} onClick={() => setDays(d)}
              className={cn("rounded-full px-4 py-1.5 text-sm font-medium", d === days ? "bg-primary text-primary-foreground" : "text-muted-foreground")}>{`${d} dias`}</button>
          ))}
        </div>
      </div>

      {isLoading && <Loader2 className="mx-auto my-16 h-6 w-6 animate-spin text-muted-foreground" />}
      {isError && <div className="rounded-[20px] bg-card p-6"><p>Não deu para carregar as visitas.</p><Button variant="outline" size="sm" className="mt-3 rounded-full" onClick={() => refetch()}>Tentar de novo</Button></div>}
      {r && !r.visitors && <div className="rounded-[20px] bg-card p-6"><p className="font-medium">Nenhuma visita medida neste período.</p><p className="mt-1 text-sm text-muted-foreground">As visitas aparecem assim que alguém aceitar a medição no aviso de cookies.</p></div>}
      {r && r.visitors > 0 && (
        <>
          <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
            <section className="rounded-[20px] bg-card p-5">
              <p className="text-sm text-muted-foreground">Visitantes</p>
              <div className="mt-1 flex items-baseline gap-3">
                <p className="text-4xl font-semibold tabular-nums">{r.visitors}</p>
                {change !== null && <p className={cn("flex items-center gap-1 text-sm", change < 0 ? "text-destructive" : "text-primary")}>{change < 0 ? <ArrowDown className="h-4 w-4" /> : <ArrowUp className="h-4 w-4" />}{`${Math.abs(change)}% que no período anterior`}</p>}
              </div>
              <p className="mt-1 text-sm text-muted-foreground">{`${r.visits} visitas no total`}</p>
              <div className="mt-6 flex h-36 items-end gap-[3px]" role="img" aria-label="Visitantes por dia">
                {r.days.map((d) => <div key={d.day} title={`${day(d.day)}: ${d.visitors}`} className={cn("min-h-[3px] flex-1 rounded-t-[4px]", d.visitors ? "bg-primary" : "bg-secondary")} style={{ height: `${(d.visitors / max) * 100}%` }} />)}
              </div>
              <div className="mt-2 flex justify-between text-xs text-muted-foreground"><span>{day(r.days[0].day)}</span><span>Hoje</span></div>
            </section>
            <section className="rounded-[20px] bg-card p-5">
              <h2 className="text-base font-semibold">Da visita à conta</h2>
              <ol className="mt-4 space-y-4">
                {steps.map(([name, n]) => (
                  <li key={name}>
                    <div className="flex justify-between gap-3 text-sm"><span>{name}</span><span className="tabular-nums"><b className="font-semibold">{n}</b> <span className="text-muted-foreground">{pct(n, r.visitors)}%</span></span></div>
                    <div className="mt-1.5 h-2 rounded-full bg-secondary"><div className="h-full rounded-full bg-primary" style={{ width: `${pct(n, r.visitors)}%` }} /></div>
                  </li>
                ))}
              </ol>
            </section>
          </div>
          <div className="grid gap-4 lg:grid-cols-3">
            <Bars title="Telas mais vistas" rows={r.pages} names={PAGE} />
            <Bars title="De onde vieram" rows={r.sources} names={SOURCE} />
            <Bars title="Aparelho" rows={r.devices} names={{ celular: "Celular", tablet: "Tablet", computador: "Computador" }} />
          </div>
        </>
      )}
    </div>
  );
};
