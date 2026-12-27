import { useEffect, useState, type ReactNode } from "react";
import { FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Field } from "@/components/cards/CardFields";
import { useConfirm } from "@/components/hero/ConfirmDialog";
import { DateInput } from "@/components/hero/DateInput";
import { HeroSelect } from "@/components/hero/HeroSelect";
import { useToast } from "@/hooks/use-toast";
import { BIZ_CATEGORIES, splitParts, type BizEntry } from "@/lib/business";
import { parseBRL } from "@/lib/money";
import { tv } from "@/i18n/values";
import { asText, Attach, CashDayNote, fmt, FormError, useAct, type TabProps } from "./parts";

const PARTS = Array.from({ length: 24 }, (_, i) => ({ value: String(i + 1), label: i ? `${i + 1} vezes` : "Uma vez só" }));

/** Cria ou muda um recebimento ("in") ou uma conta avulsa ("out"). */
export const EntryDialog = ({ biz, d, today, kind, open, entry, onClose, top }: TabProps & {
  kind: BizEntry["kind"]; open: boolean; entry: BizEntry | null; onClose: () => void; /** Troca entre conta avulsa e conta fixa. */ top?: ReactNode;
}) => {
  const act = useAct(), confirm = useConfirm(), { toast } = useToast(), money = kind === "in", pj = d.profile.kind === "pj";
  const draft = () => ({
    title: entry?.title ?? "", detail: entry?.detail ?? "", amount: asText(entry?.amount), category: entry?.category ?? BIZ_CATEGORIES[kind][0], due_on: entry?.due_on ?? today, sold_on: entry?.sold_on ?? today,
    paid: !!entry?.paid_on, paid_on: entry?.paid_on ?? today, phone: entry?.phone ?? "", parts: "1",
  });
  const [v, setV] = useState(draft), [error, setError] = useState<string | null>(null), [saving, setSaving] = useState(false);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (open) { setV(draft()); setError(null); setSaving(false); } }, [open, entry?.id]);
  const set = (p: Partial<typeof v>) => { setV((x) => ({ ...x, ...p })); setError(null); };
  /** O comprovante muda com a janela aberta. */
  const live = entry && (d.entries.find((e) => e.id === entry.id) ?? entry);

  const submit = async () => {
    if (saving) return;
    const amount = parseBRL(v.amount), title = v.title.trim(), phone = v.phone.replace(/\D/g, "");
    if (!title) return setError(money ? "Diga quem vai pagar." : "Diga o que é a conta.");
    if (!amount) return setError("Informe o valor.");
    if (!v.due_on) return setError("Escolha o vencimento.");
    if (v.paid && (!v.paid_on || v.paid_on > today)) return setError("Escolha um dia até hoje.");
    if (v.paid && v.paid_on < d.profile.start_on) return setError(`O caixa começou em ${fmt(d.profile.start_on, "dd/MM/yyyy")}. O que veio antes entra no Cadastro.`);
    if (phone && (phone.length < 10 || phone.length > 13)) return setError("Confira o telefone, com o DDD.");
    const row = { title, detail: v.detail.trim() || null, category: v.category, amount, due_on: v.due_on, sold_on: money ? v.sold_on || null : null, paid_on: v.paid ? v.paid_on : null, phone: phone || null };
    setSaving(true);
    const ok = entry
      ? await act(() => biz.editEntry(entry.id, row), "Mudança salva")
      : await act(() => biz.addEntries(splitParts({ ...row, kind, fixed_id: null, fixed_month: null, part: null, parts: null, receipt_path: null }, Number(v.parts))), money ? "Recebimento salvo" : "Conta salva");
    setSaving(false);
    if (ok) onClose();
  };
  const remove = async () => {
    if (!entry || !(await confirm({ title: `Excluir ${entry.title}?`, description: entry.fixed_id || entry.tax ? "O pagamento é apagado e a conta do mês volta para A pagar." : entry.contract_id ? "A nota é apagada e volta para a lista de notas a emitir." : entry.parts ? "Só esta parcela é apagada." : "O lançamento é apagado.", confirmLabel: "Excluir" }))) return;
    if (await act(() => biz.removeEntry(live!), "Excluído")) onClose();
  };
  const see = async () => {
    const tab = window.open("", "_blank");
    try { const url = await biz.receiptUrl(live!.receipt_path!); if (tab) tab.location.href = url; else window.location.href = url; }
    catch { tab?.close(); toast({ title: "Não deu para abrir o comprovante", description: "Confira a internet e tente de novo.", variant: "destructive" }); }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-[460px]">
        <DialogHeader>
          <DialogTitle>{entry ? (money ? "Recebimento" : "Conta") : money ? "Novo recebimento" : "Nova conta"}</DialogTitle>
          <DialogDescription>{entry?.parts ? `Parcela ${entry.part} de ${entry.parts}` : money ? "O que um cliente pagou ou vai pagar." : "O que o negócio pagou ou vai pagar."}</DialogDescription>
        </DialogHeader>
        {!entry && top}
        <form noValidate className="space-y-4 pt-1" onSubmit={(e) => { e.preventDefault(); void submit(); }}>
          <Field label={!money ? "O que é" : pj ? "Cliente" : "Cliente ou venda"} htmlFor="biz-title"><Input id="biz-title" maxLength={80} autoComplete="off" value={v.title} onChange={(e) => set({ title: e.target.value })} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Valor (R$)" htmlFor="biz-amount" hint={!entry && v.parts !== "1" ? "Total, somando as parcelas." : undefined}><Input id="biz-amount" inputMode="decimal" autoComplete="off" placeholder="0,00" value={v.amount} onChange={(e) => set({ amount: e.target.value })} /></Field>
            <Field label="Vencimento"><DateInput aria-label="Vencimento" value={v.due_on} onChange={(e) => set({ due_on: e.target.value })} /></Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Tipo"><HeroSelect aria-label="Tipo" value={v.category} onChange={(category) => set({ category })} options={BIZ_CATEGORIES[kind].map((c) => ({ value: c, label: tv(c) }))} /></Field>
            {!entry ? <Field label="Dividido em"><HeroSelect aria-label="Dividido em" value={v.parts} onChange={(parts) => set({ parts })} options={PARTS} /></Field>
              : money && !pj ? <Field label="Dia da venda"><DateInput aria-label="Dia da venda" value={v.sold_on} onChange={(e) => set({ sold_on: e.target.value })} /></Field> : null}
          </div>
          {money && pj && <Field label="Data da nota" hint="O imposto conta por esta data."><DateInput aria-label="Data da nota" value={v.sold_on} onChange={(e) => set({ sold_on: e.target.value })} /></Field>}
          <Field label="Detalhe" htmlFor="biz-detail"><Input id="biz-detail" maxLength={120} autoComplete="off" placeholder={money ? "Opcional: o que você vendeu" : "Opcional: de quem comprou"} value={v.detail} onChange={(e) => set({ detail: e.target.value })} /></Field>
          {money && <Field label="WhatsApp do cliente" htmlFor="biz-phone"><Input id="biz-phone" type="tel" inputMode="tel" maxLength={20} autoComplete="off" placeholder="Opcional, com DDD" value={v.phone} onChange={(e) => set({ phone: e.target.value })} /></Field>}
          <div className="rounded-2xl bg-secondary/60 px-4 py-3">
            <label className="flex min-h-8 cursor-pointer items-center justify-between gap-3 text-[14.5px] font-medium">{v.parts !== "1" ? (money ? "Já recebi a primeira" : "Já paguei a primeira") : money ? "Já recebi" : "Já paguei"}<Switch checked={v.paid} onCheckedChange={(paid) => set({ paid })} /></label>
            {v.paid && <div className="mt-3"><DateInput aria-label={money ? "Dia em que recebeu" : "Dia em que pagou"} value={v.paid_on} min={d.profile.start_on} max={today} onChange={(e) => set({ paid_on: e.target.value })} /><div className="mt-2"><CashDayNote d={d} on={v.paid_on} /></div></div>}
          </div>
          {live && !money && (
            <div className="flex items-center justify-between gap-3">
              {live.receipt_path ? <button type="button" onClick={() => void see()} className="inline-flex min-h-11 items-center gap-2 text-[14px] font-medium text-primary"><FileText className="h-4 w-4" /> Abrir comprovante</button> : <span className="text-[14px] text-muted-foreground">Sem comprovante</span>}
              <Attach biz={biz} entry={live} />
            </div>
          )}
          <FormError>{error}</FormError>
          <div className="flex justify-end gap-2">
            {entry && <Button type="button" variant="ghost" className="mr-auto text-destructive" onClick={() => void remove()}>Excluir</Button>}
            <Button type="button" variant="outline" onClick={onClose}>Cancelar</Button><Button type="submit" disabled={saving}>{saving ? "Salvando..." : "Salvar"}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
