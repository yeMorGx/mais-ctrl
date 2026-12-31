import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Trash2, Equal } from "lucide-react";
import { coversText, equalSplitCents, splitGap, splitPeople } from "@/lib/shareSplit";
import { Card } from "@/components/ui/card";
import { DateInput } from "@/components/hero/DateInput";

interface Partner {
  id: string;
  name: string;
  email: string;
  value: number;
  user_id?: string;
  covers?: string[];
}

interface EditSharedSubscriptionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  subscription: any;
  onSuccess: () => void;
}

export const EditSharedSubscriptionDialog = ({ 
  open, 
  onOpenChange, 
  subscription,
  onSuccess 
}: EditSharedSubscriptionDialogProps) => {
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [name, setName] = useState(subscription?.name || "");
  const [totalValue, setTotalValue] = useState(subscription?.total_value || "");
  const [renewalDate, setRenewalDate] = useState(subscription?.renewal_date || "");
  const [paymentMethod, setPaymentMethod] = useState(subscription?.payment_method || "credit");
  const [frequency, setFrequency] = useState(subscription?.frequency || "monthly");
  const [partners, setPartners] = useState<Partner[]>(subscription?.shared_subscription_partners || []);
  const [mode, setMode] = useState<"equal" | "custom">(subscription?.split_mode === "custom" ? "custom" : "equal");

  // O diálogo fica montado o tempo todo: recarrega os dados toda vez que abre.
  useEffect(() => {
    if (!open || !subscription) return;
    setName(subscription.name || "");
    setTotalValue(subscription.total_value ?? "");
    setRenewalDate(subscription.renewal_date || "");
    setPaymentMethod(subscription.payment_method || "credit");
    setFrequency(subscription.frequency === "annual" ? "yearly" : subscription.frequency || "monthly");
    setPartners(subscription.shared_subscription_partners || []);
    setMode(subscription.split_mode === "custom" ? "custom" : "equal");
  }, [open, subscription]);

  const isOwnerRow = (p: Partner) => !!p.user_id && p.user_id === subscription?.user_id;

  // Soma das partes em centavos x total: só salva quando bate.
  const totalCents = Math.round((parseFloat(String(totalValue)) || 0) * 100);
  const sumCents = partners.reduce((s, p) => s + Math.round((Number(p.value) || 0) * 100), 0);
  const diffCents = splitGap(totalCents, sumCents, mode === "equal", splitPeople(partners));
  const fmt = (c: number) => (Math.abs(c) / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  const hasNegative = partners.some(p => (Number(p.value) || 0) < 0);
  const canSave = totalCents > 0 && diffCents === 0 && !hasNegative;

  const splitEqually = (list: Partner[] = partners, total = totalCents) => {
    const cents = equalSplitCents(total, list);
    setPartners(list.map(p => ({ ...p, value: (cents[p.id] ?? 0) / 100 })));
    setMode("equal");
  };

  const handleRemovePartner = (partnerId: string) => {
    const target = partners.find(p => p.id === partnerId);
    if (target && isOwnerRow(target)) {
      toast({
        title: "Ação não permitida",
        description: "Você é o dono e não pode sair da própria divisão.",
        variant: "destructive"
      });
      return;
    }
    if (partners.length <= 1) {
      toast({
        title: "Ação não permitida",
        description: "Deve haver pelo menos 1 participante",
        variant: "destructive"
      });
      return;
    }
    const rest = partners.filter(p => p.id !== partnerId);
    if (mode === "equal") splitEqually(rest); else setPartners(rest);
  };

  const handleUpdatePartnerValue = (partnerId: string, value: string) => {
    setPartners(partners.map(p => 
      p.id === partnerId ? { ...p, value: parseFloat(value) || 0 } : p
    ));
    setMode("custom");
  };

  const handleTotalChange = (value: string) => {
    setTotalValue(value);
    if (mode === "equal") splitEqually(partners, Math.round((parseFloat(value) || 0) * 100));
  };

  const handleSave = async () => {
    if (!canSave) {
      toast({
        title: "A divisão não fecha",
        description: hasNegative ? "Nenhuma parte pode ser negativa." : totalCents <= 0 ? "Informe o valor total." : diffCents > 0 ? `Faltam ${fmt(diffCents)} para chegar ao total.` : `As partes passam do total em ${fmt(diffCents)}.`,
        variant: "destructive"
      });
      return;
    }
    setIsLoading(true);
    
    try {
      // Atualizar assinatura
      const { error: subError } = await supabase
        .from('shared_subscriptions')
        .update({
          name,
          total_value: totalCents / 100,
          renewal_date: renewalDate,
          payment_method: paymentMethod,
          frequency,
          split_mode: mode
        })
        .eq('id', subscription.id);

      if (subError) throw subError;

      // Atualizar valores dos parceiros
      for (const partner of partners) {
        const { error: partnerError } = await supabase
          .from('shared_subscription_partners')
          .update({ value: Math.round((Number(partner.value) || 0) * 100) / 100 })
          .eq('id', partner.id);

        if (partnerError) throw partnerError;
      }

      // Remover parceiros que foram excluídos
      const originalPartnerIds = subscription.shared_subscription_partners.map((p: any) => p.id);
      const currentPartnerIds = partners.map(p => p.id);
      const removedPartnerIds = originalPartnerIds.filter((id: string) => !currentPartnerIds.includes(id));

      if (removedPartnerIds.length > 0) {
        const { error: deleteError } = await supabase
          .from('shared_subscription_partners')
          .delete()
          .in('id', removedPartnerIds);

        if (deleteError) throw deleteError;
      }

      toast({
        title: "Assinatura atualizada!",
        description: "As alterações foram salvas com sucesso"
      });

      onSuccess();
      onOpenChange(false);
    } catch (error: any) {
      toast({
        title: "Erro ao atualizar",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Editar Assinatura Compartilhada</DialogTitle>
          <DialogDescription>
            Atualize os dados da assinatura e gerencie os participantes
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="edit-name">Nome da Assinatura</Label>
              <Input
                id="edit-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-total-value">Valor Total (R$)</Label>
                <Input
                  id="edit-total-value"
                  type="number"
                  step="0.01"
                  value={totalValue}
                  onChange={(e) => handleTotalChange(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-renewal-date">Data de Renovação</Label>
                <DateInput
                  id="edit-renewal-date"
                  value={renewalDate}
                  onChange={(e) => setRenewalDate(e.target.value)}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-payment-method">Método de Pagamento</Label>
                <Select value={paymentMethod} onValueChange={setPaymentMethod}>
                  <SelectTrigger id="edit-payment-method">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="credit">Crédito</SelectItem>
                    <SelectItem value="debit">Débito</SelectItem>
                    <SelectItem value="pix">PIX</SelectItem>
                    <SelectItem value="boleto">Boleto</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-frequency">Frequência</Label>
                <Select value={frequency} onValueChange={setFrequency}>
                  <SelectTrigger id="edit-frequency">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="monthly">Mensal</SelectItem>
                    <SelectItem value="yearly">Anual</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <Label>Quanto cada um paga</Label>
                <p className="mt-1 text-xs text-muted-foreground">
                  {mode === "equal"
                    ? "Dividido igualmente por pessoa. Quem entrar depois redivide sozinho."
                    : "Valores definidos por você. Quem entrar depois começa com R$ 0,00."}
                </p>
              </div>
              <Button type="button" variant="outline" size="sm" onClick={() => splitEqually()} disabled={partners.length === 0}>
                <Equal className="mr-1.5 h-4 w-4" /> Dividir igualmente
              </Button>
            </div>

            <div className="space-y-3">
              {partners.map((partner) => (
                <Card key={partner.id} className="p-4">
                  <div className="flex items-center gap-4">
                    <div className="flex-1">
                      <p className="font-medium">{partner.name}</p>
                      <p className="text-xs text-muted-foreground">{partner.email}</p>
                      {!!partner.covers?.length && <p className="text-xs text-muted-foreground">{coversText(partner.covers)}</p>}
                    </div>
                    <div className="w-32">
                      <Input
                        type="number"
                        step="0.01"
                        min="0"
                        value={partner.value}
                        onChange={(e) => handleUpdatePartnerValue(partner.id, e.target.value)}
                        className="text-right"
                      />
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => handleRemovePartner(partner.id)}
                      disabled={partners.length <= 1 || isOwnerRow(partner)}
                      title={isOwnerRow(partner) ? "O dono não sai da própria divisão" : undefined}
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </Card>
              ))}
            </div>

            <p className={`text-sm ${diffCents === 0 && !hasNegative ? "text-muted-foreground" : "text-destructive"}`}>
              Soma das partes: {fmt(sumCents)} de {fmt(totalCents)}
              {diffCents > 0 && ` · faltam ${fmt(diffCents)}`}
              {diffCents < 0 && ` · passou ${fmt(diffCents)}`}
            </p>
            {hasNegative && (
              <p className="text-sm text-destructive">Nenhuma parte pode ser negativa.</p>
            )}
          </div>

          <div className="flex gap-3 pt-4">
            <Button
              type="button"
              variant="outline"
              className="flex-1"
              onClick={() => onOpenChange(false)}
              disabled={isLoading}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              variant="gradient"
              className="flex-1"
              onClick={handleSave}
              disabled={isLoading || !canSave}
            >
              {isLoading ? "Salvando..." : "Salvar Alterações"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
