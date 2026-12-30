import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Check } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";

// Tabela nova, ainda fora dos tipos gerados.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabase as any;
const month = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-01`; };

/** Marca que a parte deste mês foi paga. O dono marca qualquer pessoa; cada um marca a si. */
export const PaidToggle = ({ subscription, partner, canMark }: { subscription: string; partner: string; canMark: boolean }) => {
  const { toast } = useToast();
  const qc = useQueryClient(), key = ["shared-paid", subscription, month()];
  const { data: paid = [], isSuccess } = useQuery<string[]>({
    queryKey: key,
    queryFn: async () => {
      const { data, error } = await db.from("shared_payments").select("partner_id").eq("shared_subscription_id", subscription).eq("month", month());
      if (error) throw error;
      return (data as { partner_id: string }[]).map((r) => r.partner_id);
    },
  });
  const done = paid.includes(partner);
  if (!isSuccess || (!canMark && !done)) return null;
  const flip = async () => {
    const { error } = done ? await db.from("shared_payments").delete().eq("partner_id", partner).eq("month", month())
      : await db.from("shared_payments").insert({ shared_subscription_id: subscription, partner_id: partner, month: month() });
    if (error) toast({ title: "Não deu para salvar", description: "Confira a internet e tente de novo.", variant: "destructive" });
    await qc.invalidateQueries({ queryKey: key });
  };
  return (
    <button type="button" disabled={!canMark} aria-pressed={done} onClick={flip}
      className={cn("flex h-8 shrink-0 items-center gap-1 rounded-full px-3 text-xs font-medium", done ? "bg-primary text-primary-foreground" : "bg-background text-muted-foreground hover:text-foreground")}>
      {done && <Check className="h-3.5 w-3.5" />}{done ? "Pagou" : "Marcar pago"}
    </button>
  );
};
