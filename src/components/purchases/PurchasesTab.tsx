import { coupleCtx, fromPurchase } from "@/lib/coupleOffer";
import { tv } from "@/i18n/values";
import { useMemo, useState } from "react";
import { Loader2, Plug, Plus, Repeat, Sparkles, Trash2, Truck } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { usePurchases } from "@/hooks/usePurchases";
import { useConfirm } from "@/components/hero/ConfirmDialog";
import { DateInput } from "@/components/hero/DateInput";
import { HeroSelect } from "@/components/hero/HeroSelect";
import { Switch } from "@/components/ui/switch";
import { AddSubscriptionDialog } from "@/components/dashboard/AddSubscriptionDialog";
import { CATEGORIES, categorize } from "@/lib/statement";
import { parseBRL } from "@/lib/money";
import { isoDay, monthSummary, type Purchase } from "@/lib/purchases";
import { insightsReady, monthInsights } from "@/lib/purchaseInsights";
import { cn } from "@/lib/utils";
import { ExtensionDialog } from "./ExtensionDialog";
import { RankBars } from "./PurchasesPanel";

const MINT = "#1FD18A";
const brl = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const monthLabel = (m: string) => cap(new Date(`${m}-15T12:00:00`).toLocaleDateString("pt-BR", { month: "long", year: "numeric" }));
const monthChip = (m: string) => `${cap(new Date(`${m}-15T12:00:00`).toLocaleDateString("pt-BR", { month: "short" }).replace(".", ""))}/${m.slice(2, 4)}`;
const fmtDay = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;

const AUTO = "__auto";
type Draft = { store: string; item: string; amount: string; date: string; category: string; subscription: boolean; arrives: string };
const emptyDraft = (): Draft => ({ store: "", item: "", amount: "", date: isoDay(), category: "", subscription: false, arrives: "" });

type SubInitial = { name: string; value: number; frequency: "monthly" | "annual" };

export const PurchasesTab = ({ demo }: { demo?: Purchase[] }) => {
  const { toast } = useToast();
  const confirm = useConfirm();
  const qc = useQueryClient();
  const real = usePurchases(!demo);
  const pu = demo ? { ...real, purchases: demo } : real;
  const [month, setMonth] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [busy, setBusy] = useState(false);
  const [extension, setExtension] = useState(false);
  const [subInitial, setSubInitial] = useState<SubInitial | null>(null);

  const months = useMemo(() => [...new Set(pu.purchases.map((p) => p.purchased_on.slice(0, 7)))].sort().reverse(), [pu.purchases]);
  const current = month && months.includes(month) ? month : months[0] ?? null;
  const sum = useMemo(() => (current ? monthSummary(pu.purchases, current) : null), [pu.purchases, current]);
  const insights = useMemo(() => (current && insightsReady(current) ? monthInsights(pu.purchases, current) : []), [pu.purchases, current]);
  const rows = useMemo(() => pu.purchases.filter((p) => current && p.purchased_on.slice(0, 7) === current), [pu.purchases, current]);

  const save = async () => {
    if (!draft) return;
    const amount = parseBRL(draft.amount);
    if (!draft.store.trim() || !draft.item.trim() || !amount || !draft.date) {
      toast({ title: "Preencha loja, item, data e um valor maior que zero", variant: "destructive" });
      return;
    }
    setBusy(true);
    try {
      await pu.add({
        store: draft.store.trim().slice(0, 60), item: draft.item.trim().slice(0, 200), amount: Math.round(amount * 100) / 100,
        purchased_on: draft.date, kind: draft.subscription ? "subscription" : "purchase", billing_cycle: draft.subscription ? "monthly" : null,
        category: draft.category || categorize(`${draft.store} ${draft.item}`, -amount), arrives_on: draft.arrives || null,
      });
      setMonth(draft.date.slice(0, 7));
      setDraft(null);
    } catch (e) {
      toast({ title: "Não foi possível salvar", description: e instanceof Error ? e.message : "", variant: "destructive" });
    } finally { setBusy(false); }
  };

  const attempt = async (fn: () => Promise<void>) => {
    try { await fn(); }
    catch (e) { toast({ title: "Não deu certo", description: e instanceof Error ? e.message : "Tente de novo.", variant: "destructive" }); }
  };

  const toSubscription = (p: Purchase) =>
    setSubInitial({ name: p.store, value: p.amount, frequency: p.billing_cycle === "yearly" ? "annual" : "monthly" });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2 overflow-x-auto pb-1">
          {months.slice(0, 12).map((m) => (
            <button key={m} type="button" onClick={() => setMonth(m)} aria-pressed={m === current}
              className={cn("shrink-0 rounded-full px-4 py-2 text-sm font-medium transition-colors", m === current ? "bg-primary/15 text-primary" : "bg-card text-muted-foreground hover:text-foreground")}>
              {monthChip(m)}
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <Button variant="outline" className="h-10 rounded-full px-4" onClick={() => setExtension(true)}><Plug className="mr-2 h-4 w-4" />Extensão</Button>
          <Button className="h-10 rounded-full px-5 font-semibold" style={{ background: MINT, color: "#0B100E" }} onClick={() => setDraft(emptyDraft())}>
            <Plus className="mr-2 h-4 w-4" />Adicionar compra
          </Button>
        </div>
      </div>

      {pu.isLoading ? <Loader2 className="mx-auto h-5 w-5 animate-spin text-muted-foreground" /> : !current || !sum ? (
        <div className="rounded-[20px] bg-card p-8 text-center">
          <p className="text-lg font-semibold">Nenhuma compra online ainda</p>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
            Adicione uma à mão ou instale a extensão para registrar com um clique ao comprar.
          </p>
        </div>
      ) : (
        <>
          <p className="text-sm text-muted-foreground">{monthLabel(current)}</p>
          {insights.length > 0 && (
            <div className="rounded-[20px] bg-card p-6">
              <p className="flex items-center gap-2 text-sm text-muted-foreground"><Sparkles className="h-4 w-4" />Resumo de {monthLabel(current)}</p>
              <ul className="mt-3 space-y-2 text-sm">
                {insights.map((i) => <li key={i.id}>{i.text}</li>)}
              </ul>
            </div>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-[20px] bg-card p-5">
              <p className="text-sm text-muted-foreground">Gasto no mês</p>
              <p className="mt-2 text-2xl font-semibold tracking-tight tabular-nums">{brl(sum.total)}</p>
            </div>
            <div className="rounded-[20px] bg-card p-5">
              <p className="text-sm text-muted-foreground">Compras registradas</p>
              <p className="mt-2 text-2xl font-semibold tracking-tight tabular-nums">{sum.count}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 items-start gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
            <div className="space-y-3">
              <div className="rounded-[20px] bg-card p-6"><RankBars title="Por loja" items={sum.byStore.slice(0, 6).map((s) => ({ name: s.store, value: s.total }))} /></div>
              <div className="rounded-[20px] bg-card p-6"><RankBars title="Por categoria" items={sum.byCategory.slice(0, 6).map((c) => ({ name: c.category, value: c.total }))} /></div>
            </div>
            <div className="rounded-[20px] bg-card p-2">
              <p className="px-4 pb-1 pt-4 text-sm text-muted-foreground">Compras ({rows.length})</p>
              <ul className="max-h-[520px] overflow-y-auto">
                {rows.map((p) => (
                  <li key={p.id} {...coupleCtx(fromPurchase(p))} className="grid grid-cols-[2.5rem_1fr_auto_auto] items-center gap-3 rounded-xl px-3 py-2.5 hover:bg-secondary/60">
                    <span className="text-xs tabular-nums text-muted-foreground">{fmtDay(p.purchased_on)}</span>
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium">{p.store} · {p.item}</span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {tv(p.category)}{p.kind === "subscription" ? " · assinatura" : ""}{p.source === "extension" ? " · extensão" : ""}{p.arrives_on ? ` · chega ${fmtDay(p.arrives_on)}` : ""}
                      </span>
                    </span>
                    <span className="text-sm font-semibold tabular-nums">{brl(p.amount)}</span>
                    <span className="flex">
                      {p.kind === "purchase" && (
                        <label className="relative flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-muted-foreground hover:bg-secondary" title="Quando chega">
                          <Truck className="h-4 w-4" />
                          <input type="date" aria-label="Quando chega" className="absolute inset-0 h-full w-full cursor-pointer opacity-0" value={p.arrives_on ?? ""} onClick={(e) => e.currentTarget.showPicker?.()} onChange={(e) => attempt(() => pu.setArrival(p.id, e.target.value || null))} />
                        </label>
                      )}
                      {p.kind === "subscription" && (
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground" aria-label="Adicionar às assinaturas" title="Adicionar às assinaturas" onClick={() => toSubscription(p)}>
                          <Repeat className="h-4 w-4" />
                        </Button>
                      )}
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground" aria-label="Apagar compra"
                        onClick={async () => { if (await confirm({ title: "Apagar esta compra?", description: `${p.store} · ${brl(p.amount)}`, confirmLabel: "Apagar" })) attempt(() => pu.remove(p.id)); }}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </>
      )}

      <ExtensionDialog open={extension} onOpenChange={setExtension} purchases={pu} />

      <Dialog open={!!draft} onOpenChange={(o) => !o && setDraft(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Adicionar compra</DialogTitle>
            <DialogDescription>Registre à mão uma compra feita na internet.</DialogDescription>
          </DialogHeader>
          {draft && (
            <div className="space-y-4">
              <Field id="pu-store" label="Loja"><Input id="pu-store" value={draft.store} onChange={(e) => setDraft({ ...draft, store: e.target.value })} placeholder="Ex.: Mercado Livre" /></Field>
              <Field id="pu-item" label="Item"><Input id="pu-item" value={draft.item} onChange={(e) => setDraft({ ...draft, item: e.target.value })} placeholder="Ex.: Fone Bluetooth" /></Field>
              <div className="grid grid-cols-2 gap-3">
                <Field id="pu-amount" label="Valor (R$)"><Input id="pu-amount" type="number" step="0.01" min={0} value={draft.amount} onChange={(e) => setDraft({ ...draft, amount: e.target.value })} placeholder="129,90" /></Field>
                <Field id="pu-date" label="Data"><DateInput id="pu-date" aria-label="Data da compra" value={draft.date} onChange={(e) => setDraft({ ...draft, date: e.target.value })} /></Field>
              </div>
              <Field id="pu-arrives" label="Chega em (opcional)"><DateInput id="pu-arrives" aria-label="Data de chegada" value={draft.arrives} onChange={(e) => setDraft({ ...draft, arrives: e.target.value })} /></Field>
              <Field id="pu-cat" label="Categoria">
                <HeroSelect id="pu-cat" aria-label="Categoria" value={draft.category || AUTO} onChange={(v) => setDraft({ ...draft, category: v === AUTO ? "" : v })}
                  options={[{ value: AUTO, label: "Automática" }, ...CATEGORIES.map((c) => ({ value: c, label: c }))]} />
              </Field>
              <label className="flex items-center justify-between gap-3 rounded-xl bg-secondary/60 px-4 py-3 text-sm">
                É uma assinatura (cobra todo mês)
                <Switch checked={draft.subscription} onCheckedChange={(v) => setDraft({ ...draft, subscription: v })} />
              </label>
              <div className="flex gap-2">
                <Button variant="outline" className="flex-1 rounded-full" onClick={() => setDraft(null)} disabled={busy}>Cancelar</Button>
                <Button className="flex-1 rounded-full font-semibold" style={{ background: MINT, color: "#0B100E" }} disabled={busy} onClick={save}>
                  {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Salvar
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <AddSubscriptionDialog open={!!subInitial} onOpenChange={(o) => !o && setSubInitial(null)} onSuccess={() => { qc.invalidateQueries({ queryKey: ["subscription-count"] }); qc.invalidateQueries({ queryKey: ["all-subscriptions"] }); }} initial={subInitial ?? undefined} />
    </div>
  );
};

const Field = ({ id, label, children }: { id: string; label: string; children: React.ReactNode }) => (
  <div className="space-y-2"><Label htmlFor={id}>{label}</Label>{children}</div>
);
