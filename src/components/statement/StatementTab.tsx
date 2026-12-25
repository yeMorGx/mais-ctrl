import { coupleCtx, fromPurchase } from "@/lib/coupleOffer";
import { tv } from "@/i18n/values";
import { useMemo, useRef, useState } from "react";
import { ArrowDownLeft, ArrowUpRight, FileUp, Loader2, MoreHorizontal, Repeat, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSub, DropdownMenuSubContent, DropdownMenuSubTrigger, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useToast } from "@/hooks/use-toast";
import { useStatement, type StatementTx } from "@/hooks/useStatement";
import { useConfirm } from "@/components/hero/ConfirmDialog";
import { cn } from "@/lib/utils";
import { CATEGORIES, monthKey, parseStatement, recurring, summarizeMonth, type StatementRow } from "@/lib/statement";

const MINT = "#1FD18A";
const brl = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const fmtDay = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const monthLabel = (m: string) => cap(new Date(`${m}-15T12:00:00`).toLocaleDateString("pt-BR", { month: "long", year: "numeric" }));
const monthChip = (m: string) => {
  const d = new Date(`${m}-15T12:00:00`);
  return `${cap(d.toLocaleDateString("pt-BR", { month: "short" }).replace(".", ""))}/${String(d.getFullYear()).slice(2)}`;
};

type Review = { file: string; source: string; rows: StatementRow[]; fresh: StatementRow[]; problem?: string };

export const StatementTab = ({ demo }: { demo?: StatementTx[] }) => {
  const { toast } = useToast();
  const confirm = useConfirm();
  const st = useStatement(!demo);
  const items = demo ?? st.items;
  const fileRef = useRef<HTMLInputElement>(null);
  const [review, setReview] = useState<Review | null>(null);
  const [busy, setBusy] = useState(false);
  const [month, setMonth] = useState<string | null>(null);

  const months = useMemo(() => [...new Set(items.map((t) => monthKey(t.posted_on)))].sort().reverse(), [items]);
  const current = month && months.includes(month) ? month : months[0] ?? null;
  const rows = useMemo(() => items.filter((t) => current && monthKey(t.posted_on) === current), [items, current]);
  const sum = useMemo(() => summarizeMonth(rows), [rows]);
  const subs = useMemo(() => recurring(items).slice(0, 6), [items]);
  const sources = useMemo(() => [...new Set(items.map((t) => t.source))], [items]);

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    if (file.size > 5_000_000) { toast({ title: "Arquivo grande demais", description: "O limite é 5 MB. Exporte um período menor.", variant: "destructive" }); return; }
    setBusy(true);
    try {
      // Bancos antigos mandam OFX em Latin-1: tenta UTF-8 e cai para Latin-1 se vierem caracteres quebrados.
      const buf = await file.arrayBuffer();
      let text = new TextDecoder("utf-8").decode(buf);
      if (text.includes("\uFFFD")) text = new TextDecoder("windows-1252").decode(buf);
      const parsed = parseStatement(file.name, text);
      if (parsed.problem) { setReview({ file: file.name, source: file.name, rows: [], fresh: [], problem: parsed.problem }); return; }
      const have = demo ? new Set<string>() : await st.existingHashes(parsed.rows.map((r) => r.hash));
      setReview({
        file: file.name, source: parsed.account ?? file.name.replace(/\.[^.]+$/, ""),
        rows: parsed.rows, fresh: parsed.rows.filter((r) => !have.has(r.hash)),
      });
    } catch (e) {
      toast({ title: "Não deu para ler o arquivo", description: e instanceof Error ? e.message : "", variant: "destructive" });
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const doImport = async () => {
    if (!review) return;
    setBusy(true);
    try {
      const n = demo ? review.fresh.length : await st.save(review.fresh, review.source.trim() || review.file);
      toast({ title: n ? `${n} lançamentos importados` : "Nada novo para importar" });
      setReview(null);
      if (n && review.fresh.length) setMonth(monthKey(review.fresh.reduce((a, b) => (a.posted_on > b.posted_on ? a : b)).posted_on));
    } catch (e) {
      toast({ title: "Não deu para importar", description: e instanceof Error ? e.message : "", variant: "destructive" });
    } finally { setBusy(false); }
  };

  const importButton = (
    <Button className="h-10 rounded-full px-5 font-semibold" style={{ background: MINT, color: "#0B100E" }} disabled={busy} onClick={() => fileRef.current?.click()}>
      {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <FileUp className="mr-2 h-4 w-4" />}Importar extrato
    </Button>
  );

  return (
    <div className="space-y-6">
      <input ref={fileRef} type="file" accept=".ofx,.qfx,.csv,.txt" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />

      {items.length === 0 && !st.isLoading ? (
        <div className="rounded-[20px] bg-card p-8 text-center">
          <p className="text-lg font-semibold">Importe o extrato do seu banco</p>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
            No app ou no site do banco, procure Extrato e exporte em OFX (ou CSV). Aqui o MaisCtrl organiza por mês e categoria e mostra quanto você gasta de verdade.
          </p>
          <div className="mt-5 flex justify-center">{importButton}</div>
          <p className="mt-4 text-xs text-muted-foreground">O arquivo é lido no seu navegador. Só os lançamentos que você confirmar são salvos.</p>
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex gap-2 overflow-x-auto pb-1">
              {months.slice(0, 12).map((m) => (
                <button key={m} type="button" onClick={() => setMonth(m)} aria-pressed={m === current}
                  className={cn("shrink-0 rounded-full px-4 py-2 text-sm font-medium transition-colors", m === current ? "bg-primary/15 text-primary" : "bg-card text-muted-foreground hover:text-foreground")}>
                  {monthChip(m)}
                </button>
              ))}
            </div>
            {importButton}
          </div>

          {current && (
            <>
              <p className="text-sm text-muted-foreground">{monthLabel(current)}</p>
              <div className="grid gap-3 sm:grid-cols-3">
                <Tile label="Entradas" value={brl(sum.income)} icon={<ArrowDownLeft className="h-4 w-4 text-primary" />} />
                <Tile label="Saídas" value={brl(sum.spent)} icon={<ArrowUpRight className="h-4 w-4 text-destructive" />} />
                <Tile label="Saldo do mês" value={`${sum.income - sum.spent >= 0 ? "+" : "−"}${brl(Math.abs(sum.income - sum.spent))}`} tone={sum.income - sum.spent >= 0 ? "up" : "down"} />
              </div>

              <div className="grid gap-4 lg:grid-cols-[1fr_1.4fr]">
                <div className="rounded-[20px] bg-card p-6">
                  <p className="text-sm text-muted-foreground">Para onde foi o dinheiro</p>
                  {sum.categories.length === 0 ? <p className="mt-4 text-sm text-muted-foreground">Sem saídas neste mês.</p> : (
                    <ul className="mt-4 space-y-3">
                      {sum.categories.slice(0, 7).map((c) => (
                        <li key={c.name}>
                          <div className="flex justify-between text-sm"><span>{tv(c.name)}</span><span className="tabular-nums text-muted-foreground">{brl(c.value)}</span></div>
                          <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-secondary">
                            <div className="h-full rounded-full" style={{ width: `${(c.value / sum.categories[0].value) * 100}%`, background: MINT }} />
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="rounded-[20px] bg-card p-2">
                  <p className="px-4 pb-1 pt-4 text-sm text-muted-foreground">Lançamentos ({rows.length})</p>
                  <ul className="max-h-[520px] overflow-y-auto">
                    {rows.map((t) => (
                      <li key={t.id} {...coupleCtx(t.amount < 0 ? fromPurchase({ id: t.id, item: t.description, amount: -t.amount, purchased_on: t.posted_on, category: t.category }) : null)} className="grid grid-cols-[2.5rem_1fr_auto_2rem] items-center gap-3 rounded-xl px-3 py-2.5 hover:bg-secondary/60">
                        <span className="text-xs text-muted-foreground tabular-nums">{fmtDay(t.posted_on)}</span>
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-medium">{t.description}</span>
                          <span className="block truncate text-xs text-muted-foreground">{tv(t.category)}</span>
                        </span>
                        <span className={cn("text-sm font-semibold tabular-nums", t.amount > 0 ? "text-primary" : "")}>{t.amount > 0 ? "+" : "−"}{brl(Math.abs(t.amount))}</span>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground" aria-label="Opções"><MoreHorizontal className="h-4 w-4" /></Button></DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuSub>
                              <DropdownMenuSubTrigger>Mudar categoria</DropdownMenuSubTrigger>
                              <DropdownMenuSubContent className="max-h-72 overflow-y-auto">
                                {[...CATEGORIES, "Entradas"].map((c) => <DropdownMenuItem key={c} onClick={() => !demo && st.setCategory(t.id, c)}>{c}</DropdownMenuItem>)}
                              </DropdownMenuSubContent>
                            </DropdownMenuSub>
                            <DropdownMenuItem className="text-destructive focus:text-destructive" onClick={() => !demo && st.remove(t.id)}><Trash2 className="mr-2 h-4 w-4" />Excluir lançamento</DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </>
          )}

          {subs.length > 0 && (
            <div className="rounded-[20px] bg-card p-6">
              <p className="flex items-center gap-2 text-sm text-muted-foreground"><Repeat className="h-4 w-4" />Cobranças que se repetem todo mês</p>
              <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                {subs.map((s) => (
                  <li key={s.description} className="flex items-center justify-between rounded-xl bg-secondary/60 px-4 py-3 text-sm">
                    <span className="truncate pr-3">{s.description}</span>
                    <span className="shrink-0 font-semibold tabular-nums">{brl(s.value)}<span className="ml-1 text-xs font-normal text-muted-foreground">em {s.months} meses</span></span>
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-xs text-muted-foreground">Se alguma for assinatura, cadastre em Assinaturas para receber o lembrete antes da cobrança.</p>
            </div>
          )}

          {sources.length > 0 && !demo && (
            <div className="rounded-[20px] bg-card p-6">
              <p className="text-sm text-muted-foreground">Extratos importados</p>
              <ul className="mt-3 space-y-2">
                {sources.map((s) => (
                  <li key={s} className="flex items-center justify-between gap-3 rounded-xl bg-secondary/60 px-4 py-2.5 text-sm">
                    <span className="truncate">{s} <span className="text-muted-foreground">· {items.filter((t) => t.source === s).length} lançamentos</span></span>
                    <Button variant="ghost" size="sm" className="shrink-0 text-destructive"
                      onClick={async () => { if (await confirm({ title: `Remover "${s}"?`, description: "Apaga os lançamentos desse extrato do MaisCtrl. O arquivo no seu computador não muda.", confirmLabel: "Remover" })) st.removeSource(s); }}>
                      Remover
                    </Button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}

      <Dialog open={!!review} onOpenChange={(o) => !o && setReview(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Conferir importação</DialogTitle>
            <DialogDescription>{review?.file}</DialogDescription>
          </DialogHeader>
          {review?.problem ? <p className="rounded-xl bg-destructive/10 p-4 text-sm text-destructive">{review.problem}</p> : review && (
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-3 text-center">
                <Mini label="No arquivo" value={String(review.rows.length)} />
                <Mini label="Novos" value={String(review.fresh.length)} accent />
                <Mini label="Já importados" value={String(review.rows.length - review.fresh.length)} />
              </div>
              {review.rows.length > 0 && (
                <p className="text-xs text-muted-foreground">
                  De {fmtDay(review.rows.reduce((a, b) => (a.posted_on < b.posted_on ? a : b)).posted_on)} a {fmtDay(review.rows.reduce((a, b) => (a.posted_on > b.posted_on ? a : b)).posted_on)}.
                  Entradas {brl(review.fresh.filter((r) => r.amount > 0).reduce((s, r) => s + r.amount, 0))}, saídas {brl(-review.fresh.filter((r) => r.amount < 0).reduce((s, r) => s + r.amount, 0))}.
                </p>
              )}
              <div className="space-y-2">
                <Label htmlFor="stmt-source">Nome desta conta</Label>
                <Input id="stmt-source" value={review.source} onChange={(e) => setReview({ ...review, source: e.target.value })} placeholder="ex.: Nubank conta corrente" />
              </div>
              <ul className="max-h-44 divide-y divide-border overflow-y-auto rounded-xl bg-secondary/60 text-sm">
                {review.fresh.slice(0, 8).map((r) => (
                  <li key={r.hash} className="flex items-center justify-between gap-3 px-3 py-2">
                    <span className="truncate">{fmtDay(r.posted_on)} · {r.description}</span>
                    <span className="shrink-0 tabular-nums">{brl(r.amount)}</span>
                  </li>
                ))}
              </ul>
              <div className="flex gap-2">
                <Button variant="outline" className="flex-1 rounded-full" onClick={() => setReview(null)} disabled={busy}>Cancelar</Button>
                <Button className="flex-1 rounded-full font-semibold" style={{ background: MINT, color: "#0B100E" }} disabled={busy || review.fresh.length === 0} onClick={doImport}>
                  {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Importar {review.fresh.length}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

const Tile = ({ label, value, icon, tone }: { label: string; value: string; icon?: React.ReactNode; tone?: "up" | "down" }) => (
  <div className="rounded-[20px] bg-card p-5">
    <p className="flex items-center gap-2 text-sm text-muted-foreground">{icon}{label}</p>
    <p className={cn("mt-2 text-2xl font-semibold tracking-tight tabular-nums", tone === "up" && "text-primary", tone === "down" && "text-destructive")}>{value}</p>
  </div>
);
const Mini = ({ label, value, accent }: { label: string; value: string; accent?: boolean }) => (
  <div className="rounded-xl bg-secondary/60 p-3">
    <p className={cn("text-xl font-semibold", accent && "text-primary")}>{value}</p>
    <p className="text-xs text-muted-foreground">{label}</p>
  </div>
);
