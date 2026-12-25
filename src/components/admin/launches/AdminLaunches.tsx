import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { ExternalLink, Plus, Trash2 } from "lucide-react";
import { useConfirm } from "@/components/hero/ConfirmDialog";
import { coverOf, longDate, toneVars, when } from "@/components/news/parts";
import { Button } from "@/components/ui/button";
import { deleteLaunch, useAdminLaunches } from "@/hooks/useLaunches";
import { useToast } from "@/hooks/use-toast";
import { nextVersion, statusOf, toLaunch, type Launch } from "@/lib/launches";
import { LaunchEditor } from "./LaunchEditor";

const statusText = (l: Launch) => { const s = statusOf(l); return s === "draft" ? "Rascunho" : s === "scheduled" ? `Agendado para ${when(l.at)}` : `No ar desde ${longDate(l.at)}`; };
const people = (n: number) => (n === 1 ? "1 pessoa viu" : `${n} pessoas viram`);

/** Admin, aba Novidades: a lista de lançamentos e o editor. */
export const AdminLaunches = () => {
  const { data, isPending, isError, refetch } = useAdminLaunches();
  const [open, setOpen] = useState<Launch | null>(null);
  const confirm = useConfirm();
  const { toast } = useToast();
  const qc = useQueryClient();
  const launches = data?.launches ?? [];

  const create = () => setOpen(toLaunch({ id: crypto.randomUUID(), version: nextVersion(launches.map((l) => l.version)), color: "mint", show_modal: true, is_published: false, published_at: new Date().toISOString() }));
  const back = async () => { setOpen(null); await Promise.all([refetch(), qc.invalidateQueries({ queryKey: ["launches"] })]); };
  const remove = async (l: Launch) => {
    if (!(await confirm({ title: `Excluir ${l.title || "este lançamento"}?`, description: "Ele sai da página e do modal, e as imagens enviadas são apagadas. Não dá para desfazer.", confirmLabel: "Excluir" }))) return;
    try { await deleteLaunch(l.id); toast({ title: "Lançamento excluído" }); } catch { toast({ title: "Não deu para excluir", description: "Tente de novo.", variant: "destructive" }); }
    await back();
  };

  if (open) return <LaunchEditor key={open.id} initial={open} onBack={() => void back()} />;
  return (
    <div className="mx-auto max-w-[1100px] space-y-6">
      <div className="flex flex-wrap items-end gap-3">
        <div className="mr-auto">
          <h1 className="text-[28px] font-semibold tracking-tight">Novidades</h1>
          <p className="text-muted-foreground">Os lançamentos que aparecem no modal do painel e na página pública.</p>
        </div>
        <Button variant="ghost" asChild><a href="/changelog" target="_blank" rel="noreferrer"><ExternalLink className="mr-2 h-4 w-4" />Ver página</a></Button>
        <Button onClick={create} disabled={isPending || isError}><Plus className="mr-2 h-4 w-4" />Novo lançamento</Button>
      </div>
      {isPending ? <div className="grid gap-3">{[0, 1, 2].map((i) => <div key={i} className="h-[104px] animate-pulse rounded-3xl bg-card" />)}</div>
        : isError ? <div className="rounded-3xl bg-card p-10 text-center"><p className="text-muted-foreground">Os lançamentos não carregaram.</p><Button className="mt-4" variant="secondary" onClick={() => void refetch()}>Tentar de novo</Button></div>
          : !launches.length ? <div className="rounded-3xl bg-card p-12 text-center"><p className="text-lg font-semibold">Nenhum lançamento ainda</p><p className="mt-1 text-muted-foreground">Crie o primeiro, veja a prévia e lance quando quiser.</p></div>
            : (
              <ul className="grid gap-3">
                {launches.map((l) => {
                  const cover = coverOf(l), seen = data?.reach[l.id] ?? 0;
                  return (
                    <li key={l.id} className="group relative flex items-center gap-4 rounded-3xl bg-card p-3 pr-4 transition-colors focus-within:bg-secondary hover:bg-secondary sm:gap-5" style={toneVars(l.tone)}>
                      <div className="relative h-[80px] w-[112px] shrink-0 overflow-hidden rounded-2xl sm:w-[140px]" style={{ background: "var(--a)" }}>
                        {cover && <img src={cover} alt="" className="absolute left-4 top-4 w-[180px] max-w-none rounded-md" />}
                      </div>
                      <div className="min-w-0 flex-1">
                        <button type="button" onClick={() => setOpen(l)} className="block max-w-full truncate text-left text-[17px] font-semibold outline-none after:absolute after:inset-0 after:rounded-3xl focus-visible:after:ring-2 focus-visible:after:ring-ring">{l.title || "Sem nome"}</button>
                        <p className="truncate text-sm text-muted-foreground">{`Versão ${l.version || "sem número"}`}</p>
                        <p className="mt-1 text-sm">{statusText(l)}{l.showModal && l.published && <span className="text-muted-foreground">{`, ${people(seen)}`}</span>}</p>
                      </div>
                      <Button variant="ghost" size="icon" className="relative z-10 text-muted-foreground" aria-label={`Excluir ${l.title || "lançamento"}`} onClick={() => void remove(l)}><Trash2 className="h-4 w-4" /></Button>
                    </li>
                  );
                })}
              </ul>
            )}
    </div>
  );
};
