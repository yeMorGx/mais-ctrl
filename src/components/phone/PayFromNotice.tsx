import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { useConfirm } from "@/components/hero/ConfirmDialog";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";

/** O "Já paguei" do aviso abre /cartoes?pagar=…: confere com a pessoa e marca a fatura. */
export const PayFromNotice = ({ userId }: { userId?: string }) => {
  const [params, setParams] = useSearchParams();
  const confirm = useConfirm();
  const { toast } = useToast();
  const qc = useQueryClient();
  const id = params.get("pagar");
  useEffect(() => {
    if (!id || !userId) return;
    const next = new URLSearchParams(params);
    next.delete("pagar");
    setParams(next, { replace: true });
    (async () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const bills = () => (supabase as any).from("credit_card_bills");
      const failed = () => toast({ title: "Não deu para salvar", description: "Confira a internet e tente de novo.", variant: "destructive" });
      const { data: bill, error } = await bills().select("id, card_name, amount, is_paid").eq("id", id).eq("user_id", userId).maybeSingle();
      if (error) return failed();
      if (!bill) return toast({ title: "Essa fatura não existe mais" });
      if (bill.is_paid) return toast({ title: "Essa fatura já estava paga" });
      const value = Number(bill.amount).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
      if (!(await confirm({ title: `Marcar a fatura do ${bill.card_name} como paga?`, description: `Valor de ${value}.`, confirmLabel: "Já paguei", danger: false }))) return;
      const { error: failedSave } = await bills().update({ is_paid: true, paid_at: new Date().toISOString() }).eq("id", id);
      if (failedSave) return failed();
      for (const k of ["credit_card_bills", "card_activity"]) void qc.invalidateQueries({ queryKey: [k] });
      toast({ title: "Fatura paga" });
    })();
    // Lê o endereço uma vez.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, userId]);
  return null;
};
