import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { brandSlugs, getBrandLogoUrl } from "@/lib/subscriptionLogos";
import { Check, ChevronsUpDown, CreditCard } from "lucide-react";
import { BrandNameInput, WebsiteInput } from "@/components/hero/GhostInput";
import { SubscriptionLogo } from "@/components/dashboard/SubscriptionLogo";
import { cleanDomain } from "@/lib/brandCatalog";
import { SubscriptionCardField } from "@/components/cards/CardPicker";
import { cn } from "@/lib/utils";
import { DateInput } from "@/components/hero/DateInput";
import { Switch } from "@/components/ui/switch";

interface Subscription {
  id: string;
  name: string;
  value: number;
  frequency: string;
  payment_method: string;
  renewal_date: string;
  website?: string | null;
  plan_to_cancel?: boolean | null;
  next_value?: number | null;
  card_id?: string | null;
}

interface EditSubscriptionDialogProps {
  subscription: Subscription | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

// Lista única e ordenada de marcas (nome canônico) a partir do mapa de slugs
const BRANDS = Array.from(
  new Map(
    Object.entries(brandSlugs).map(([label, slug]) => [slug, { label, slug }])
  ).values()
).sort((a, b) => a.label.localeCompare(b.label));

export const EditSubscriptionDialog = ({
  subscription,
  open,
  onOpenChange,
  onSuccess,
}: EditSubscriptionDialogProps) => {
  const [isLoading, setIsLoading] = useState(false);
  const [frequency, setFrequency] = useState<string>("");
  const [paymentMethod, setPaymentMethod] = useState<string>("");
  const [cardId, setCardId] = useState<string | null>(null);
  const [name, setName] = useState<string>("");
  const [brandOpen, setBrandOpen] = useState(false);
  const [website, setWebsite] = useState("");
  const [planToCancel, setPlanToCancel] = useState(false);
  const [nextValue, setNextValue] = useState("");

  useEffect(() => {
    if (subscription) {
      setFrequency(subscription.frequency);
      setPaymentMethod(subscription.payment_method);
      setCardId(subscription.card_id ?? null);
      setName(subscription.name);
      setWebsite(subscription.website ?? "");
      setPlanToCancel(!!subscription.plan_to_cancel);
      setNextValue(subscription.next_value ? String(subscription.next_value) : "");
    }
  }, [subscription]);

  const handleSelectBrand = (label: string) => {
    // Capitaliza a primeira letra de cada palavra para exibição
    const pretty = label.replace(/\b\w/g, (c) => c.toUpperCase());
    setName(pretty);
    setBrandOpen(false);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!subscription) return;

    setIsLoading(true);

    try {
      const formData = new FormData(e.currentTarget);
      const value = parseFloat(formData.get("value") as string);
      const renewalDate = formData.get("renewal-date") as string;

      const { error } = await supabase
        .from("subscriptions")
        .update({
          name,
          website: cleanDomain(website),
          plan_to_cancel: planToCancel,
          next_value: !planToCancel && parseFloat(nextValue) > 0 && parseFloat(nextValue) !== value ? parseFloat(nextValue) : null,
          value,
          frequency: frequency || subscription.frequency,
          payment_method: paymentMethod || subscription.payment_method,
          ...(cardId || subscription.card_id ? { card_id: cardId } : {}),
          renewal_date: renewalDate,
        })
        .eq("id", subscription.id);

      if (error) throw error;

      toast({
        title: "Assinatura atualizada!",
        description: `${name} foi atualizada com sucesso`,
      });

      onSuccess();
      onOpenChange(false);
    } catch (error: any) {
      toast({
        title: "Erro ao atualizar",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  if (!subscription) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Editar Assinatura</DialogTitle>
          <DialogDescription>Atualize as informações e corrija a logo</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Preview da logo */}
          <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/30">
            <SubscriptionLogo name={name || " "} website={website} size={48} />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">{name || "Sem nome"}</p>
              <p className="text-xs text-muted-foreground">A logo vem do nome. Se não aparecer, informe o site.</p>
            </div>
          </div>

          <div className="space-y-2">
            <Label>Marca / Serviço</Label>
            <Popover open={brandOpen} onOpenChange={setBrandOpen}>
              <PopoverTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  role="combobox"
                  aria-expanded={brandOpen}
                  className="w-full justify-between font-normal"
                >
                  <span className="truncate">
                    {name || "Selecione uma marca..."}
                  </span>
                  <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-(--radix-popover-trigger-width) p-0" align="start">
                <Command
                  filter={(value, search) =>
                    value.toLowerCase().includes(search.toLowerCase()) ? 1 : 0
                  }
                >
                  <CommandInput placeholder="Buscar marca (Netflix, Nubank...)" />
                  <CommandList className="max-h-64">
                    <CommandEmpty>
                      <div className="text-sm text-muted-foreground py-2">
                        Nenhuma marca encontrada. Você pode digitar o nome livremente abaixo.
                      </div>
                    </CommandEmpty>
                    <CommandGroup>
                      {BRANDS.map((b) => (
                        <CommandItem
                          key={b.slug}
                          value={b.label}
                          onSelect={() => handleSelectBrand(b.label)}
                          className="flex items-center gap-2"
                        >
                          {getBrandLogoUrl(b.label) ? (
                            <img
                              src={getBrandLogoUrl(b.label)!}
                              alt=""
                              loading="lazy"
                              className="w-4 h-4 object-contain rounded-[3px]"
                              onError={(e) => {
                                // CDN sem a marca: troca por um cartão genérico (mesmo traço do lucide CreditCard)
                                const img = e.currentTarget as HTMLImageElement;
                                img.onerror = null;
                                img.src = "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#9e9e9e" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="20" height="14" x="2" y="5" rx="2"/><line x1="2" x2="22" y1="10" y2="10"/></svg>');
                              }}
                            />
                          ) : (
                            <CreditCard className="w-4 h-4 text-muted-foreground" />
                          )}
                          <span className="capitalize flex-1">{b.label}</span>
                          <Check
                            className={cn(
                              "h-4 w-4",
                              name.toLowerCase() === b.label ? "opacity-100" : "opacity-0"
                            )}
                          />
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  </CommandList>
                </Command>
              </PopoverContent>
            </Popover>
          </div>

          <div className="space-y-2">
            <Label htmlFor="name">Nome exibido</Label>
            <BrandNameInput
              id="name"
              name="name"
              value={name}
              onChange={setName}
              placeholder="Ex: Netflix, Spotify, Academia..."
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="website">Site <span className="font-normal text-muted-foreground">(opcional)</span></Label>
            <WebsiteInput id="website" brandName={name} placeholder="ex.: elevenlabs.io" value={website} onChange={setWebsite} />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="value">Valor (R$)</Label>
              <Input
                id="value"
                name="value"
                type="number"
                step="0.01"
                min="0.01"
                defaultValue={subscription.value}
                placeholder="29,90"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="frequency">Frequência</Label>
              <Select value={frequency} onValueChange={setFrequency} required>
                <SelectTrigger id="frequency">
                  <SelectValue placeholder="Selecione" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="monthly">Mensal</SelectItem>
                  <SelectItem value="annual">Anual</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="payment-method">Forma de pagamento</Label>
            <Select value={paymentMethod} onValueChange={setPaymentMethod} required>
              <SelectTrigger id="payment-method">
                <SelectValue placeholder="Selecione" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="credit">Cartão de Crédito</SelectItem>
                <SelectItem value="debit">Cartão de Débito</SelectItem>
                <SelectItem value="pix">PIX</SelectItem>
                <SelectItem value="boleto">Boleto</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <SubscriptionCardField method={paymentMethod} cardId={cardId} onChange={setCardId} />

          <div className="space-y-3 rounded-xl bg-muted/30 p-3">
            <label className="flex items-center justify-between gap-3 text-sm">
              <span>
                Vou cancelar antes da próxima cobrança
                <span className="block text-xs text-muted-foreground">Paguei só para testar. Vamos te lembrar de cancelar.</span>
              </span>
              <Switch checked={planToCancel} onCheckedChange={setPlanToCancel} />
            </label>
            {!planToCancel && (
              <div className="space-y-1.5">
                <Label htmlFor="next-value">Valor das próximas cobranças <span className="font-normal text-muted-foreground">(se mudar)</span></Label>
                <Input id="next-value" type="number" step="0.01" min="0.01" placeholder="Igual ao atual" value={nextValue} onChange={(e) => setNextValue(e.target.value)} />
              </div>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="renewal-date">Data de renovação</Label>
            <DateInput
              id="renewal-date"
              name="renewal-date"
              defaultValue={subscription.renewal_date}
              required
            />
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
            <Button type="submit" className="flex-1 bg-gradient-primary" disabled={isLoading}>
              {isLoading ? "Salvando..." : "Salvar"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
