import { useState } from "react";
import { Plus, RefreshCw, Target as TargetIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useConfirm } from "@/components/hero/ConfirmDialog";
import { useToast } from "@/hooks/use-toast";
import { useWallet, type WalletAsset, type WalletDemo } from "@/hooks/useWallet";
import { usesTrades } from "@/lib/wallet";
import { cn } from "@/lib/utils";
import { InvestmentDialog } from "../InvestmentDialog";
import { TargetsDialog } from "./TargetsDialog";
import { TradesDialog } from "./TradesDialog";
import { WalletGroups, type AssetAction } from "./WalletGroups";
import { WalletSummary } from "./WalletSummary";

/** Carteira pessoal do +Invest, montada a partir das compras e vendas. O Couple usa a InvestmentsBoard. */
export const WalletPage = ({ userId, onOpenAsset, demo }: { userId: string; onOpenAsset?: (symbol: string) => void; demo?: WalletDemo }) => {
  const wallet = useWallet(userId, demo);
  const { toast } = useToast();
  const confirm = useConfirm();
  const [form, setForm] = useState<{ editing: WalletAsset | null } | null>(null);
  const [trades, setTrades] = useState<{ id: string; form: boolean } | null>(null);
  const [targets, setTargets] = useState(false);

  const run = async (job: () => Promise<void>, done?: string) => {
    if (demo) return true;
    try { await job(); if (done) toast({ title: done }); return true; }
    catch (e) {
      const err = e as { code?: string; message?: string };
      // P0001 é a nossa própria trava de venda maior que a posição.
      toast({ title: "Não deu para salvar", description: err.code === "P0001" ? err.message : "Confira a internet e tente de novo.", variant: "destructive" });
      return false;
    }
  };
  const act = async (what: AssetAction, a: WalletAsset) => {
    if (what === "open") { if (a.ticker) onOpenAsset?.(a.ticker.trim().toUpperCase()); return; }
    if (what === "trade" || what === "trades") { setTrades({ id: a.id, form: what === "trade" }); return; }
    if (what === "edit") { setForm({ editing: a }); return; }
    if (await confirm({ title: `Excluir ${a.name}?`, description: usesTrades(a.type) ? "As compras e vendas dele também são apagadas. Se você só vendeu, lance uma venda." : "Essa ação não pode ser desfeita.", confirmLabel: "Excluir" })) {
      run(() => wallet.remove(a.id), "Investimento excluído");
    }
  };

  if (wallet.loading) return <div className="space-y-3"><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-40 rounded-[20px]" />)}</div><Skeleton className="h-80 rounded-[20px]" /></div>;
  if (wallet.failed) return <p className="rounded-[20px] bg-card p-6 text-sm text-muted-foreground">Não deu para carregar sua carteira agora. Atualize a página para tentar de novo.</p>;

  const selected = trades ? wallet.items.find((i) => i.id === trades.id) ?? null : null;
  const guessed = wallet.items.filter((i) => wallet.tradesOf(i.id).some((t) => t.estimated));
  const dialogs = (
    <>
      <InvestmentDialog open={!!form} onOpenChange={(o) => { if (!o) setForm(null); }} initial={form?.editing ?? null} withTrade
        onSave={async (draft, trade) => {
          const editing = form?.editing;
          const patch = editing && usesTrades(editing.type) ? { name: draft.name, institution: draft.institution } : draft;
          if (await run(() => (editing ? wallet.update(editing.id, patch) : wallet.add(draft, trade)), editing ? "Investimento atualizado" : "Lançamento adicionado")) setForm(null);
        }} />
      <TradesDialog asset={selected} trades={selected ? wallet.tradesOf(selected.id) : []} startWithForm={!!trades?.form} onClose={() => setTrades(null)}
        onSave={(t, id) => run(() => wallet.saveTrade(selected!.id, t, id), id ? "Lançamento atualizado" : "Lançamento adicionado")}
        onRemove={(id) => run(() => wallet.removeTrade(id), "Lançamento excluído")} />
      <TargetsDialog open={targets} onClose={() => setTargets(false)} targets={wallet.targets} owned={[...new Set(wallet.items.map((i) => i.type))]} onSave={(t) => run(() => wallet.saveTargets(t), "Metas salvas")} />
    </>
  );

  if (wallet.items.length === 0) {
    return (
      <>
        <div className="rounded-[20px] bg-card p-10 text-center">
          <p className="text-[17px] font-semibold">Nenhum investimento ainda</p>
          <p className="mt-1.5 text-sm text-muted-foreground">Lance suas compras de ações, FIIs, ETFs e cripto, ou o que aplicou em CDB e Tesouro.</p>
          <Button className="mt-6" onClick={() => setForm({ editing: null })}><Plus className="mr-1 h-4 w-4" /> Adicionar lançamento</Button>
        </div>
        {dialogs}
      </>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-end gap-2">
        <Button variant="ghost" size="icon" className="text-muted-foreground" aria-label="Atualizar cotações" disabled={wallet.quotes.busy} onClick={wallet.quotes.run}
          title={wallet.quotes.at ? `Cotações de ${new Date(wallet.quotes.at).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}` : "Atualizar cotações"}>
          <RefreshCw className={cn("h-4 w-4", wallet.quotes.busy && "animate-spin")} />
        </Button>
        <Button variant="outline" onClick={() => setTargets(true)}><TargetIcon className="mr-2 h-4 w-4" />Metas</Button>
        <Button onClick={() => setForm({ editing: null })}><Plus className="mr-1 h-4 w-4" /><span className="hidden sm:inline">Adicionar lançamento</span><span className="sm:hidden">Lançamento</span></Button>
      </div>
      {wallet.quotes.failed && <p className="rounded-2xl bg-warning/10 px-4 py-3 text-[14px]">Não deu para buscar as cotações agora. Mostrando os últimos valores conhecidos.</p>}
      {guessed.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-warning/10 px-4 py-3 text-[14px]">
          <p className="min-w-0 flex-1">Confira a data de compra de <b className="font-semibold">{guessed.map((g) => g.name).join(", ")}</b>. Por enquanto vale o dia em que foi cadastrado, e os proventos dependem dela.</p>
          <Button size="sm" variant="outline" onClick={() => setTrades({ id: guessed[0].id, form: false })}>Conferir</Button>
        </div>
      )}
      <WalletSummary wallet={wallet} />
      <WalletGroups wallet={wallet} onAction={act} />
      <p className="px-1 pt-1 text-[12.5px] leading-relaxed text-muted-foreground">
        Rentabilidade: valorização, vendas e proventos sobre tudo que você aplicou. Proventos brutos, pela quantidade que você tinha na data com. Renda fixa é uma estimativa bruta, sem IR, IOF ou taxas.
      </p>
      {dialogs}
    </div>
  );
};
