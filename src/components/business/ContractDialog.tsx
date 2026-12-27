import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Field } from "@/components/cards/CardFields";
import { useConfirm } from "@/components/hero/ConfirmDialog";
import { DateInput } from "@/components/hero/DateInput";
import type { BizContract } from "@/lib/business";
import { parseBRL } from "@/lib/money";
import { asText, FormError, useAct, type TabProps } from "./parts";

export const ContractDialog = ({ biz, today, open, contract, onClose }: TabProps & { open: boolean; contract: BizContract | null; onClose: () => void }) => {
  const act = useAct(), confirm = useConfirm(), c = contract;
  const draft = () => ({
    client: c?.client ?? "", contact: c?.contact ?? "", phone: c?.phone ?? "", amount: asText(c?.amount), value_since: c?.value_since ?? "", starts_on: c?.starts_on ?? "", ends_on: c?.ends_on ?? "",
    notice: c?.notice_days != null ? String(c.notice_days) : "", issue: c ? String(c.issue_day) : "", pay: c ? String(c.pay_day) : "", paid_break: c?.paid_break ?? false,
  });
  const [v, setV] = useState(draft), [error, setError] = useState<string | null>(null), [saving, setSaving] = useState(false);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (open) { setV(draft()); setError(null); setSaving(false); } }, [open, c?.id]);
  const set = (p: Partial<typeof v>) => { setV((x) => ({ ...x, ...p })); setError(null); };
  const digits = (t: string) => t.replace(/\D/g, ""), dayOk = (t: string) => Number(t) >= 1 && Number(t) <= 31;

  const submit = async () => {
    if (saving) return;
    const amount = parseBRL(v.amount), client = v.client.trim(), phone = digits(v.phone);
    if (!client) return setError("Diga quem é o cliente.");
    if (!amount) return setError("Informe o valor por mês.");
    if (!v.starts_on) return setError("Escolha quando o contrato começa.");
    if (v.ends_on && v.ends_on < v.starts_on) return setError("O fim não pode ser antes do começo.");
    if (!dayOk(v.issue) || !dayOk(v.pay)) return setError("Os dias da nota e do pagamento vão de 1 a 31.");
    if (Number(v.notice) > 365) return setError("O aviso vai até 365 dias.");
    if (phone && (phone.length < 10 || phone.length > 13)) return setError("Confira o telefone, com o DDD.");
    // Valor novo sem data nova: vale a partir de hoje.
    const changed = !!c && Number(c.amount) !== amount && v.value_since === (c.value_since ?? "");
    setSaving(true);
    const ok = await act(() => biz.saveContract({
      id: c?.id, client, contact: v.contact.trim() || null, phone: phone || null, amount, value_since: changed ? today : v.value_since || v.starts_on, starts_on: v.starts_on, ends_on: v.ends_on || null,
      notice_days: v.notice ? Number(v.notice) : null, issue_day: Number(v.issue), pay_day: Number(v.pay), paid_break: v.paid_break,
    }), c ? "Mudança salva" : "Contrato salvo");
    setSaving(false);
    if (ok) onClose();
  };
  const remove = async () => {
    if (!c || !(await confirm({ title: `Excluir o contrato com ${c.client}?`, description: "As notas já emitidas continuam. Se o contrato só acabou, prefira informar a data do fim.", confirmLabel: "Excluir" }))) return;
    if (await act(() => biz.removeContract(c.id), "Contrato excluído")) onClose();
  };
  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-[500px]">
        <DialogHeader><DialogTitle>{c ? "Contrato" : "Novo contrato"}</DialogTitle><DialogDescription>{c ? "Renovou? Mude a data do fim e o valor." : "Quem paga todo mês pelo seu trabalho."}</DialogDescription></DialogHeader>
        <form noValidate className="space-y-4 pt-1" onSubmit={(e) => { e.preventDefault(); void submit(); }}>
          <div className="grid gap-4 sm:grid-cols-2 sm:gap-3">
            <Field label="Cliente" htmlFor="ct-client"><Input id="ct-client" maxLength={80} autoComplete="off" value={v.client} onChange={(e) => set({ client: e.target.value })} /></Field>
            <Field label="Valor por mês (R$)" htmlFor="ct-amount"><Input id="ct-amount" inputMode="decimal" autoComplete="off" placeholder="0,00" value={v.amount} onChange={(e) => set({ amount: e.target.value })} /></Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Começa em"><DateInput aria-label="Começa em" value={v.starts_on} onChange={(e) => set({ starts_on: e.target.value })} /></Field>
            <Field label="Acaba em" hint="Vazio: sem prazo."><DateInput aria-label="Acaba em" value={v.ends_on} onChange={(e) => set({ ends_on: e.target.value })} /></Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Dia de emitir a nota" htmlFor="ct-issue"><Input id="ct-issue" inputMode="numeric" maxLength={2} autoComplete="off" placeholder="1 a 31" value={v.issue} onChange={(e) => set({ issue: digits(e.target.value) })} /></Field>
            <Field label="Dia do pagamento" htmlFor="ct-pay" hint={dayOk(v.issue) && dayOk(v.pay) ? (Number(v.pay) <= Number(v.issue) ? "No mês seguinte ao da nota." : "No mesmo mês da nota.") : undefined}><Input id="ct-pay" inputMode="numeric" maxLength={2} autoComplete="off" placeholder="1 a 31" value={v.pay} onChange={(e) => set({ pay: digits(e.target.value) })} /></Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Mesmo valor desde"><DateInput aria-label="Mesmo valor desde" value={v.value_since} max={today} onChange={(e) => set({ value_since: e.target.value })} /></Field>
            <Field label="Aviso para sair (dias)" htmlFor="ct-notice"><Input id="ct-notice" inputMode="numeric" maxLength={3} autoComplete="off" placeholder="Opcional" value={v.notice} onChange={(e) => set({ notice: digits(e.target.value) })} /></Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 sm:gap-3">
            <Field label="Com quem você fala" htmlFor="ct-contact"><Input id="ct-contact" maxLength={60} autoComplete="off" placeholder="Opcional" value={v.contact} onChange={(e) => set({ contact: e.target.value })} /></Field>
            <Field label="WhatsApp" htmlFor="ct-phone"><Input id="ct-phone" type="tel" inputMode="tel" maxLength={20} autoComplete="off" placeholder="Opcional, com DDD" value={v.phone} onChange={(e) => set({ phone: e.target.value })} /></Field>
          </div>
          <label className="flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-2xl bg-secondary/60 px-4 py-2 text-[14.5px]">O cliente paga também o mês de férias<Switch checked={v.paid_break} onCheckedChange={(paid_break) => set({ paid_break })} /></label>
          <FormError>{error}</FormError>
          <div className="flex justify-end gap-2">
            {c && <Button type="button" variant="ghost" className="mr-auto text-destructive" onClick={() => void remove()}>Excluir</Button>}
            <Button type="button" variant="outline" onClick={onClose}>Cancelar</Button><Button type="submit" disabled={saving}>{saving ? "Salvando..." : "Salvar"}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
