import { useEffect, useState } from "react";
import { Check, Plus, Trash2, Undo2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Field, Segment } from "@/components/cards/CardFields";
import { useConfirm } from "@/components/hero/ConfirmDialog";
import { DateInput } from "@/components/hero/DateInput";
import { HeroSelect } from "@/components/hero/HeroSelect";
import { businessPath } from "@/components/dashboard/shell/sections";
import { BIZ_CATEGORIES, swapBalance, type BizSwap } from "@/lib/business";
import { parseBRL } from "@/lib/money";
import { cn } from "@/lib/utils";
import { tv } from "@/i18n/values";
import { B, brl, btnS, card, CashDayNote, fmt, FormError, GoTo, Group, H2, Muted, Row, useAct, type TabProps } from "./parts";

/** Contas que saíram do bolso errado. Um botão acerta todas de uma vez. */
export const SwapCard = ({ biz, d, today, detailed, onAdd }: TabProps & { detailed?: boolean; onAdd: () => void }) => {
  const act = useAct(), confirm = useConfirm(), [limit, setLimit] = useState(3);
  const open = d.swaps.filter((s) => !s.settled_on).sort((a, b) => a.swapped_on.localeCompare(b.swapped_on)), balance = swapBalance(d.swaps);
  const [mine, theirs] = [open.filter((s) => s.payer === "owner"), open.filter((s) => s.payer === "business")];
  const settle = () => { const ids = open.map((s) => s.id); void act(() => biz.settleSwaps(ids, today), "Contas acertadas", () => biz.settleSwaps(ids, null)); };
  const remove = async (s: BizSwap) => { if (await confirm({ title: `Excluir ${s.title}?`, description: s.settled_on ? "A conta e o acerto dela saem do caixa e do resumo do contador." : "A conta sai do acerto entre você e o negócio.", confirmLabel: "Excluir" })) void act(() => biz.removeSwap(s.id), "Conta excluída"); };
  const reopen = (s: BizSwap) => void act(() => biz.settleSwaps([s.id], null), "Acerto desfeito", () => biz.settleSwaps([s.id], s.settled_on));
  const round = "grid h-10 w-10 shrink-0 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground";
  const list = (rows: BizSwap[], sign: string, where: string) => (
    <ul>{rows.map((s) => (
      <Row key={s.id} title={s.title} category={s.category} sub={<>{fmt(s.swapped_on, "dd/MM")}, {where}</>} value={sign + brl(Number(s.amount))}>
        <button type="button" aria-label={`Excluir ${s.title}`} onClick={() => remove(s)} className={round}><Trash2 className="h-4 w-4" /></button>
      </Row>
    ))}</ul>
  );
  /** Já acertadas continuam aqui para corrigir um toque errado. */
  const settled = d.swaps.filter((s) => s.settled_on).sort((a, b) => b.settled_on!.localeCompare(a.settled_on!));
  const past = settled.length > 0 && (
    <>
      <Group>Já acertadas</Group>
      <ul>{settled.slice(0, limit).map((s) => (
        <Row key={s.id} title={s.title} category={s.category} sub={s.payer === "owner" ? `Você pagou, acertada em ${fmt(s.settled_on!, "dd/MM")}` : `O negócio pagou, acertada em ${fmt(s.settled_on!, "dd/MM")}`} value={brl(Number(s.amount))}>
          <span className="flex"><button type="button" aria-label={`Desfazer o acerto de ${s.title}`} title="Desfazer o acerto" onClick={() => reopen(s)} className={round}><Undo2 className="h-4 w-4" /></button>
          <button type="button" aria-label={`Excluir ${s.title}`} onClick={() => remove(s)} className={round}><Trash2 className="h-4 w-4" /></button></span>
        </Row>
      ))}</ul>
      {settled.length > limit && <button type="button" onClick={() => setLimit(limit + 20)} className={cn(btnS, "mt-2 w-full")}>Mostrar mais</button>}
    </>
  );
  const done = <button type="button" onClick={settle} className={btnS}><Check className="h-4 w-4" /> Marcar como acertado</button>;
  const add = <button type="button" onClick={onAdd} className={btnS}><Plus className="h-4 w-4" /> Anotar conta trocada</button>;

  if (!open.length) return (
    <section className={card}>
      <H2>Paguei com a conta errada</H2>
      <Muted className="mb-4 mt-2">Pagou algo do negócio com o seu dinheiro, ou o contrário? Anote aqui e acerte tudo de uma vez.</Muted>
      {add}
      {detailed && past}
    </section>
  );
  if (!detailed) return (
    <section className={card}>
      <H2>Paguei com a conta errada</H2>
      <Muted className="mb-4 mt-2">
        {balance > 0 ? <>O negócio te deve <B>{brl(balance)}</B>.</> : balance < 0 ? <>Você deve <B>{brl(-balance)}</B> ao negócio.</> : <>As contas trocadas se anulam.</>} {open.length === 1 ? "É 1 conta trocada." : <>São {open.length} contas trocadas.</>}
      </Muted>
      {done}
      <div className="mt-2.5"><GoTo to={businessPath("draw")}>{open.length === 1 ? "Ver a conta" : "Ver as contas"}</GoTo></div>
    </section>
  );
  return (
    <section className={card}>
      <div className="flex items-center justify-between gap-3"><H2>Paguei com a conta errada</H2><button type="button" onClick={onAdd} aria-label="Anotar conta trocada" className="grid h-10 w-10 place-items-center rounded-full bg-secondary transition-colors hover:bg-foreground/15"><Plus className="h-4 w-4" /></button></div>
      {mine.length > 0 && <><Group>Você pagou pelo negócio</Group>{list(mine, "+ ", "do seu dinheiro")}</>}
      {theirs.length > 0 && <><Group>O negócio pagou por você</Group>{list(theirs, "− ", "do caixa do negócio")}</>}
      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
        <p className="text-[14px] text-muted-foreground">{balance >= 0 ? "O negócio te deve" : "Você deve ao negócio"}<span className="mt-0.5 block text-[22px] font-semibold tabular-nums text-foreground">{brl(Math.abs(balance))}</span></p>
        {done}
      </div>
      <Muted className="mt-3 text-[12.5px]">Marque depois de passar o dinheiro de uma conta para a outra no seu banco.</Muted>
      {past}
    </section>
  );
};

export const SwapDialog = ({ biz, d, today, open, onClose }: TabProps & { open: boolean; onClose: () => void }) => {
  const act = useAct();
  const empty = { payer: "owner" as BizSwap["payer"], title: "", amount: "", swapped_on: today, category: BIZ_CATEGORIES.out[0] };
  const [v, setV] = useState(empty), [error, setError] = useState<string | null>(null), [saving, setSaving] = useState(false);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (open) { setV(empty); setError(null); } }, [open]);
  const set = (p: Partial<typeof empty>) => { setV((x) => ({ ...x, ...p })); setError(null); };
  const submit = async () => {
    const amount = parseBRL(v.amount), title = v.title.trim();
    if (!title) return setError("Diga o que foi pago.");
    if (!amount) return setError("Informe o valor.");
    if (!v.swapped_on || v.swapped_on > today || v.swapped_on < d.profile.start_on) return setError(`Escolha um dia entre ${fmt(d.profile.start_on, "dd/MM/yyyy")} e hoje.`);
    setSaving(true);
    const ok = await act(() => biz.addSwap({ title, amount, payer: v.payer, swapped_on: v.swapped_on, category: v.payer === "owner" ? v.category : "Outros", settled_on: null }), "Conta trocada anotada");
    setSaving(false);
    if (ok) onClose();
  };
  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-[440px]">
        <DialogHeader><DialogTitle>Paguei com a conta errada</DialogTitle><DialogDescription>O +Ctrl soma as trocas e mostra quem deve a quem.</DialogDescription></DialogHeader>
        <form noValidate className="space-y-4 pt-1" onSubmit={(e) => { e.preventDefault(); void submit(); }}>
          <Segment label="Quem pagou" value={v.payer} onChange={(payer) => set({ payer })} options={[["owner", "Paguei pelo negócio"], ["business", "O negócio pagou por mim"]]} />
          <Field label="O que foi pago" htmlFor="swap-title"><Input id="swap-title" maxLength={80} autoComplete="off" placeholder={v.payer === "owner" ? "Gás, embalagens, frete" : "Farmácia, mercado"} value={v.title} onChange={(e) => set({ title: e.target.value })} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Valor (R$)" htmlFor="swap-amount"><Input id="swap-amount" inputMode="decimal" autoComplete="off" placeholder="0,00" value={v.amount} onChange={(e) => set({ amount: e.target.value })} /></Field>
            <Field label="Dia"><DateInput aria-label="Dia do pagamento" value={v.swapped_on} min={d.profile.start_on} max={today} onChange={(e) => set({ swapped_on: e.target.value })} /></Field>
          </div>
          {v.payer === "owner" && <Field label="Tipo de gasto" hint="Entra como despesa no resumo do contador."><HeroSelect aria-label="Tipo de gasto" value={v.category} onChange={(category) => set({ category })} options={BIZ_CATEGORIES.out.map((c) => ({ value: c, label: tv(c) }))} /></Field>}
          {v.payer === "business" && <CashDayNote d={d} on={v.swapped_on} />}
          <FormError>{error}</FormError>
          <div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={onClose}>Cancelar</Button><Button type="submit" disabled={saving}>{saving ? "Salvando..." : "Anotar"}</Button></div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
