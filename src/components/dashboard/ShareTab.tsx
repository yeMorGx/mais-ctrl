import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { equalSplitCents, brl } from "@/lib/shareSplit";
import { SubscriptionLogo } from "@/components/dashboard/SubscriptionLogo";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { publicOrigin } from "@/lib/native";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Users, Plus, Share2, CheckCircle, XCircle, Clock, UserPlus, CreditCard, Eye, Sparkles, Link2, Copy, MessageCircle, Settings, Mail, Crown, Equal, SlidersHorizontal } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { EditSharedSubscriptionDialog } from "./EditSharedSubscriptionDialog";
import { InvitesListDialog } from "./InvitesListDialog";

/** canCreate: pode criar divisões. isPremium: falso mostra o aviso de assinar (convidado sem plano). */
export const ShareTab = ({ canCreate = true, isPremium = true }: { canCreate?: boolean; isPremium?: boolean }) => {
  const { toast } = useToast();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [nagOpen, setNagOpen] = useState(!isPremium);
  const [sharedSubscriptions, setSharedSubscriptions] = useState<any[]>([]);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [editingSubscription, setEditingSubscription] = useState<any>(null);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [invitesSubscription, setInvitesSubscription] = useState<any>(null);
  const [isInvitesDialogOpen, setIsInvitesDialogOpen] = useState(false);
  const [newSubscription, setNewSubscription] = useState({
    name: "",
    totalValue: "",
    renewalDate: "",
    paymentMethod: "credit",
    frequency: "monthly"
  });

  const generateInviteLink = async (subscriptionId: string) => {
    if (!user) return "";

    // Gerar token único
    const token = crypto.randomUUID();
    
    // Criar registro de convite
    const { error } = await supabase
      .from('invites')
      .insert({
        shared_subscription_id: subscriptionId,
        from_user_id: user.id,
        status: 'pending',
        token: token,
        sent_at: new Date().toISOString()
      });

    if (error) {
      console.error('Error creating invite:', error);
      toast({
        title: "Erro ao gerar convite",
        description: error.message,
        variant: "destructive"
      });
      return "";
    }

    return `${publicOrigin()}/invite?assinatura=${subscriptionId}&de=${user.id}&token=${token}`;
  };

  const copyInviteLink = async (subscriptionId: string) => {
    const link = await generateInviteLink(subscriptionId);
    if (!link) return;
    
    navigator.clipboard.writeText(link);
    toast({
      title: "Link de convite copiado! 🫶",
      description: "Agora é só mandar pro amigo"
    });
  };

  const shareViaWhatsApp = async (subscription: any) => {
    const link = await generateInviteLink(subscription.id);
    if (!link) return;
    
    const totalValue = subscription.total_value || subscription.totalValue || 0;
    const message = encodeURIComponent(
      `🎉 Você foi convidado para dividir a assinatura de *${subscription.name}*!\n\n` +
      `💰 Valor: ${(parseFloat(totalValue)).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}\n` +
      `👥 Participe e economize junto!\n\n` +
      `Clique no link para aceitar: ${link}`
    );
    window.open(`https://wa.me/?text=${message}`, '_blank');
  };


  // Dono ou participante: o RLS devolve as duas. Fotos vêm de uma função que só mostra quem divide com você.
  const loadShared = useCallback(async () => {
    if (!user) return;
    const { data: subs, error } = await supabase
      .from('shared_subscriptions')
      .select('*')
      .order('created_at', { ascending: true });
    if (error) {
      console.error('Error loading shared subscriptions:', error);
      return;
    }
    if (!subs || subs.length === 0) {
      setSharedSubscriptions([]);
      return;
    }
    const ids = subs.map(s => s.id);
    const [{ data: partners }, { data: profiles }] = await Promise.all([
      supabase.from('shared_subscription_partners').select('*').in('shared_subscription_id', ids).order('created_at', { ascending: true }),
      supabase.rpc('get_share_partner_profiles', { p_sub_ids: ids }),
    ]);
    const byUser = new Map((profiles || []).map(p => [p.user_id, p]));
    setSharedSubscriptions(subs.map(sub => ({
      ...sub,
      shared_subscription_partners: (partners || [])
        .filter(p => p.shared_subscription_id === sub.id)
        .map(p => ({ ...p, avatar_url: p.user_id ? byUser.get(p.user_id)?.avatar_url ?? null : null })),
    })));
  }, [user]);

  useEffect(() => {
    loadShared();
  }, [loadShared]);

  const applyEqualSplit = async (subscription: any) => {
    const partners = subscription.shared_subscription_partners || [];
    const cents = equalSplitCents(Math.round(Number(subscription.total_value) * 100), partners, subscription.user_id);
    for (const p of partners) {
      const { error } = await supabase.from('shared_subscription_partners').update({ value: (cents[p.id] ?? 0) / 100 }).eq('id', p.id);
      if (error) {
        toast({ title: "Erro ao dividir", description: error.message, variant: "destructive" });
        return;
      }
    }
    await supabase.from('shared_subscriptions').update({ split_mode: 'equal' }).eq('id', subscription.id);
    toast({ title: "Dividido igualmente", description: `${subscription.name}: cada um paga a mesma parte.` });
    loadShared();
  };

  const handleCreateSubscription = async () => {
    if (!user) return;

    if (!newSubscription.name || !newSubscription.totalValue || !newSubscription.renewalDate) {
      toast({
        title: "Campos obrigatórios",
        description: "Preencha todos os campos",
        variant: "destructive"
      });
      return;
    }

    // Criar assinatura compartilhada
    const { data: subscription, error: subError } = await supabase
      .from('shared_subscriptions')
      .insert({
        user_id: user.id,
        name: newSubscription.name,
        total_value: parseFloat(newSubscription.totalValue),
        renewal_date: newSubscription.renewalDate,
        payment_method: newSubscription.paymentMethod,
        frequency: newSubscription.frequency,
        is_active: true,
        recurring_billing: true
      })
      .select()
      .single();

    if (subError) {
      toast({
        title: "Erro ao criar assinatura",
        description: subError.message,
        variant: "destructive"
      });
      return;
    }

    // Buscar informações do perfil do usuário
    const { data: profile } = await supabase
      .from('profiles')
      .select('full_name, email')
      .eq('id', user.id)
      .single();

    // Adicionar o criador como primeiro parceiro
    const { error: partnerError } = await supabase
      .from('shared_subscription_partners')
      .insert({
        shared_subscription_id: subscription.id,
        user_id: user.id,
        name: profile?.full_name || 'Você',
        email: profile?.email || user.email || '',
        value: parseFloat(newSubscription.totalValue), // Inicialmente paga tudo
        status: 'active'
      });

    if (partnerError) {
      toast({
        title: "Erro ao adicionar você como parceiro",
        description: partnerError.message,
        variant: "destructive"
      });
      return;
    }

    setIsCreateDialogOpen(false);
    setNewSubscription({
      name: "",
      totalValue: "",
      renewalDate: "",
      paymentMethod: "credit",
      frequency: "monthly"
    });

    await loadShared();

    toast({
      title: "Conta criada!",
      description: "Compartilhe o link para dividir os custos. O valor será dividido automaticamente conforme pessoas entrarem."
    });
  };

  const statusLabel: Record<string, string> = { active: "Ativo", pending: "Pendente", paid: "Pago", overdue: "Atrasado" };

  return (
    <>
    <div className="space-y-6">
      {!isPremium && (
        <Card className="bg-warning/10">
          <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-warning/20 text-warning">
              <Crown className="h-5 w-5" />
            </span>
            <div className="flex-1">
              <p className="font-semibold">Você está no +Share como convidado</p>
              <p className="text-sm text-muted-foreground">
                Dá para ver e acompanhar o que dividem com você. Para criar as suas próprias divisões, assine o +Premium.
              </p>
            </div>
            <Button onClick={() => navigate('/pricing')}>Assinar o +Premium</Button>
          </CardContent>
        </Card>
      )}

      {/* Header */}
      <Card className="bg-card">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Share2 className="h-6 w-6 text-primary" />
                +Share
              </CardTitle>
              <CardDescription>
                Compartilhe assinaturas e divida custos
              </CardDescription>
            </div>
            {!canCreate && !isPremium && (
              <Button variant="outline" onClick={() => setNagOpen(true)}>
                <Plus className="mr-2 h-4 w-4" />
                Nova Conta Compartilhada
              </Button>
            )}
            {canCreate && (
            <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
              <DialogTrigger asChild>
                <Button className="bg-gradient-primary hover:shadow-glow transition-all duration-300">
                  <Plus className="mr-2 h-4 w-4" />
                  Nova Conta Compartilhada
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Criar Conta Compartilhada</DialogTitle>
                  <DialogDescription>
                    Crie a assinatura e compartilhe o link. O valor será dividido automaticamente entre todos que entrarem.
                  </DialogDescription>
                </DialogHeader>
                
                <div className="space-y-6 py-4">
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="subscription-name">Nome da Assinatura</Label>
                      <Input
                        id="subscription-name"
                        placeholder="Ex: Netflix Premium"
                        value={newSubscription.name}
                        onChange={(e) => setNewSubscription({ ...newSubscription, name: e.target.value })}
                      />
                    </div>
                    
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="total-value">Valor Total Mensal (R$)</Label>
                        <Input
                          id="total-value"
                          type="number"
                          step="0.01"
                          placeholder="0.00"
                          value={newSubscription.totalValue}
                          onChange={(e) => setNewSubscription({ ...newSubscription, totalValue: e.target.value })}
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="renewal-date">Data de Renovação</Label>
                        <Input
                          id="renewal-date"
                          type="date"
                          value={newSubscription.renewalDate}
                          onChange={(e) => setNewSubscription({ ...newSubscription, renewalDate: e.target.value })}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="payment-method">Método de Pagamento</Label>
                        <select
                          id="payment-method"
                          className="w-full h-10 rounded-md bg-background px-3 py-2"
                          value={newSubscription.paymentMethod}
                          onChange={(e) => setNewSubscription({ ...newSubscription, paymentMethod: e.target.value })}
                        >
                          <option value="credit">Crédito</option>
                          <option value="debit">Débito</option>
                          <option value="pix">PIX</option>
                          <option value="boleto">Boleto</option>
                        </select>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="frequency">Frequência</Label>
                        <select
                          id="frequency"
                          className="w-full h-10 rounded-md bg-background px-3 py-2"
                          value={newSubscription.frequency}
                          onChange={(e) => setNewSubscription({ ...newSubscription, frequency: e.target.value })}
                        >
                          <option value="monthly">Mensal</option>
                          <option value="yearly">Anual</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  <div className="bg-secondary rounded-lg p-4">
                    <div className="flex items-start gap-3">
                      <Users className="h-5 w-5 text-primary mt-0.5" />
                      <div className="space-y-1">
                        <p className="text-sm font-medium">Como funciona?</p>
                        <p className="text-xs text-muted-foreground">
                          1. Você será adicionado automaticamente ao criar<br/>
                          2. Compartilhe o link com quem quiser dividir<br/>
                          3. O valor é dividido automaticamente entre todos
                        </p>
                      </div>
                    </div>
                  </div>

                  <Button
                    className="w-full bg-gradient-primary"
                    onClick={handleCreateSubscription}
                  >
                    Criar Assinatura Compartilhada
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
            )}
          </div>
        </CardHeader>
      </Card>

      {/* Empty State */}
      {sharedSubscriptions.length === 0 && canCreate && (
        <Card className="border-dashed border-2 border-border bg-card">
          <CardContent className="py-16 text-center">
            <div className="relative w-48 h-32 mx-auto mb-8">
              <div className="absolute left-0 top-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-gradient-to-br from-primary to-primary-glow flex items-center justify-center text-primary-foreground shadow-lg animate-pulse">
                <Users className="h-6 w-6" />
              </div>
              
              <div className="absolute left-1/2 top-0 -translate-x-1/2 w-12 h-12 rounded-full bg-secondary flex items-center justify-center text-primary shadow-lg animate-pulse" style={{ animationDelay: '0.5s' }}>
                <Users className="h-6 w-6" />
              </div>
              
              <div className="absolute right-0 top-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-gradient-to-br from-primary to-primary-glow flex items-center justify-center text-primary-foreground shadow-lg animate-pulse" style={{ animationDelay: '1s' }}>
                <Users className="h-6 w-6" />
              </div>
              
              <svg className="absolute inset-0 w-full h-full" style={{ zIndex: -1 }}>
                <line x1="24" y1="50%" x2="50%" y2="24" stroke="hsl(var(--primary))" strokeWidth="2" strokeDasharray="4 4" className="animate-pulse" opacity="0.4" />
                <line x1="50%" y1="24" x2="calc(100% - 24px)" y2="50%" stroke="hsl(var(--primary))" strokeWidth="2" strokeDasharray="4 4" className="animate-pulse" style={{ animationDelay: '0.5s' }} opacity="0.4" />
                <line x1="24" y1="50%" x2="calc(100% - 24px)" y2="50%" stroke="hsl(var(--primary))" strokeWidth="2" strokeDasharray="4 4" className="animate-pulse" style={{ animationDelay: '1s' }} opacity="0.4" />
              </svg>
              
              <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-16 h-16 rounded-full bg-gradient-primary flex items-center justify-center text-primary-foreground shadow-xl">
                <Share2 className="h-8 w-8" />
              </div>
            </div>
            
            <h3 className="font-semibold text-xl mb-2 bg-gradient-primary bg-clip-text text-transparent">
              Nenhuma assinatura compartilhada
            </h3>
            <p className="text-sm text-muted-foreground mb-2 max-w-md mx-auto">
              Economize junto. Crie sua primeira conta compartilhada e divida custos com segurança.
            </p>
            <p className="text-xs text-muted-foreground/70 mb-8 max-w-sm mx-auto">
              Compartilhe Netflix, Spotify, Prime e mais com amigos e família
            </p>
            
            <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
              <DialogTrigger asChild>
                <Button className="bg-gradient-primary hover:shadow-glow transition-all duration-300 text-base px-8 py-6 h-auto">
                  <Plus className="mr-2 h-5 w-5" />
                  Criar Primeira Conta Compartilhada
                </Button>
              </DialogTrigger>
            </Dialog>
          </CardContent>
        </Card>
      )}
      
      {/* Subscription Cards */}
      {sharedSubscriptions.map((subscription) => {
        const totalValue = Number(subscription.total_value || 0);
        const partners = subscription.shared_subscription_partners || [];
        const isMine = subscription.user_id === user?.id;
        const mode = subscription.split_mode === 'custom' ? 'custom' : 'equal';
        const me = partners.find((p: any) => p.user_id === user?.id);
        const owner = partners.find((p: any) => p.user_id === subscription.user_id);
        const sumCents = partners.reduce((t: number, p: any) => t + Math.round(Number(p.value || 0) * 100), 0);
        const off = Math.round(totalValue * 100) - sumCents;

        return (
        <Card key={subscription.id}>
          <CardHeader>
            <div className="flex items-center justify-between gap-4">
              <div className="flex min-w-0 items-center gap-3">
                <SubscriptionLogo name={subscription.name} size={44} />
                <div className="min-w-0">
                  <CardTitle className="truncate text-xl">{subscription.name}</CardTitle>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {isMine ? "Você é o dono" : `Dividida com ${owner?.name?.split(" ")[0] || "o dono"}`}
                  </p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-sm text-muted-foreground">{isMine ? "Valor Total" : "Sua parte"}</p>
                <p className="text-2xl font-bold tabular-nums">{brl(isMine ? totalValue : Number(me?.value || 0))}</p>
                {!isMine && <p className="text-xs text-muted-foreground">de {brl(totalValue)}</p>}
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {isMine && (
              <Card className="bg-card">
                <CardContent className="pt-4 space-y-3">
                  <Label className="text-sm font-medium flex items-center gap-2">
                    <Link2 className="h-4 w-4 text-primary" />
                    Link de Convite
                  </Label>
                  <div className="text-xs text-muted-foreground mb-2">
                    Compartilhe este link para convidar pessoas
                  </div>
                  <div className="flex gap-2">
                    <Button variant="outline" className="flex-1" onClick={() => shareViaWhatsApp(subscription)}>
                      <MessageCircle className="h-4 w-4 mr-2 text-primary" />
                      Compartilhar no WhatsApp
                    </Button>
                    <Button variant="outline" className="flex-1" onClick={() => copyInviteLink(subscription.id)}>
                      <Copy className="h-4 w-4 mr-2" />
                      Copiar Link
                    </Button>
                  </div>
                </CardContent>
              </Card>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Users className="h-4 w-4" />
                  <span>{partners.length} {partners.length === 1 ? "participante" : "participantes"}</span>
                </div>
                {isMine ? (
                  <div className="flex rounded-full bg-secondary p-1 text-xs font-medium">
                    <button
                      type="button"
                      onClick={() => applyEqualSplit(subscription)}
                      className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 transition-colors ${mode === 'equal' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'}`}
                    >
                      <Equal className="h-3.5 w-3.5" /> Dividir igual
                    </button>
                    <button
                      type="button"
                      onClick={() => { setEditingSubscription(subscription); setIsEditDialogOpen(true); }}
                      className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 transition-colors ${mode === 'custom' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'}`}
                    >
                      <SlidersHorizontal className="h-3.5 w-3.5" /> Personalizar
                    </button>
                  </div>
                ) : (
                  <Badge variant="outline">{mode === 'equal' ? 'Divisão igual' : 'Divisão personalizada'}</Badge>
                )}
              </div>

              {partners.map((partner: any) => {
                const isOwnerRow = partner.user_id === subscription.user_id;
                const isMe = partner.user_id === user?.id;
                return (
                <div key={partner.id} className="flex items-center justify-between gap-3 rounded-2xl bg-secondary/60 p-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <Avatar className="h-10 w-10">
                      {partner.avatar_url && <AvatarImage src={partner.avatar_url} alt="" className="object-cover" />}
                      <AvatarFallback className="bg-primary font-semibold text-primary-foreground">
                        {(partner.name || "?")[0].toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <p className="truncate font-semibold">
                        {partner.name}
                        {isMe && <span className="ml-1.5 text-xs font-normal text-muted-foreground">(você)</span>}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {isOwnerRow ? "Dono" : statusLabel[partner.status] || partner.status}
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 rounded-full bg-background px-3 py-1 text-sm font-semibold tabular-nums">
                    {brl(Number(partner.value || 0))}
                  </span>
                </div>
                );
              })}

              {isMine && off !== 0 && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-warning/10 px-4 py-3 text-sm">
                  <span>
                    A soma das partes ({brl(sumCents / 100)}) não fecha com o total ({brl(totalValue)}).
                  </span>
                  <Button size="sm" variant="outline" onClick={() => { setEditingSubscription(subscription); setIsEditDialogOpen(true); }}>
                    Ajustar valores
                  </Button>
                </div>
              )}

              {isMine && (
              <div className="flex gap-2 pt-2">
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => {
                    setEditingSubscription(subscription);
                    setIsEditDialogOpen(true);
                  }}
                >
                  <Settings className="h-4 w-4 mr-2" />
                  Gerenciar
                </Button>
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => {
                    setInvitesSubscription(subscription);
                    setIsInvitesDialogOpen(true);
                  }}
                >
                  <Mail className="h-4 w-4 mr-2" />
                  Ver Convites
                </Button>
              </div>
              )}
            </div>
          </CardContent>
        </Card>
        );
      })}

      {/* How It Works */}
      <Card className="border-transparent">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" />
            Como funciona o +Share?
          </CardTitle>
          <CardDescription>
            Simples, seguro e rápido - comece a economizar em minutos
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ol className="space-y-4">
            <li className="flex gap-4 items-start group hover:bg-primary/5 p-3 rounded-lg transition-colors">
              <div className="flex-shrink-0 w-8 h-8 rounded-full bg-gradient-primary text-primary-foreground flex items-center justify-center text-sm font-bold shadow-md group-hover:shadow-glow transition-shadow">
                1
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <Plus className="h-4 w-4 text-primary" />
                  <span className="font-medium">Crie uma conta compartilhada</span>
                </div>
                <p className="text-sm text-muted-foreground">
                  Para uma assinatura específica (Netflix, Spotify, etc)
                </p>
              </div>
            </li>
            
            <li className="flex gap-4 items-start group hover:bg-primary/5 p-3 rounded-lg transition-colors">
              <div className="flex-shrink-0 w-8 h-8 rounded-full bg-gradient-primary text-primary-foreground flex items-center justify-center text-sm font-bold shadow-md group-hover:shadow-glow transition-shadow">
                2
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <UserPlus className="h-4 w-4 text-primary" />
                  <span className="font-medium">Adicione parceiros</span>
                </div>
                <p className="text-sm text-muted-foreground">
                  Através de convite por e-mail ou link compartilhável
                </p>
              </div>
            </li>
            
            <li className="flex gap-4 items-start group hover:bg-primary/5 p-3 rounded-lg transition-colors">
              <div className="flex-shrink-0 w-8 h-8 rounded-full bg-gradient-primary text-primary-foreground flex items-center justify-center text-sm font-bold shadow-md group-hover:shadow-glow transition-shadow">
                3
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <Users className="h-4 w-4 text-primary" />
                  <span className="font-medium">Defina a divisão</span>
                </div>
                <p className="text-sm text-muted-foreground">
                  Do valor (igualitária ou personalizada)
                </p>
              </div>
            </li>
            
            <li className="flex gap-4 items-start group hover:bg-primary/5 p-3 rounded-lg transition-colors">
              <div className="flex-shrink-0 w-8 h-8 rounded-full bg-gradient-primary text-primary-foreground flex items-center justify-center text-sm font-bold shadow-md group-hover:shadow-glow transition-shadow">
                4
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <CreditCard className="h-4 w-4 text-primary" />
                  <span className="font-medium">Pagamento seguro</span>
                </div>
                <p className="text-sm text-muted-foreground">
                  Cada parceiro paga sua parte via Stripe
                </p>
              </div>
            </li>
            
            <li className="flex gap-4 items-start group hover:bg-primary/5 p-3 rounded-lg transition-colors">
              <div className="flex-shrink-0 w-8 h-8 rounded-full bg-gradient-primary text-primary-foreground flex items-center justify-center text-sm font-bold shadow-md group-hover:shadow-glow transition-shadow">
                5
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <Eye className="h-4 w-4 text-primary" />
                  <span className="font-medium">Acompanhe em tempo real</span>
                </div>
                <p className="text-sm text-muted-foreground">
                  Status de pagamento de todos os participantes
                </p>
              </div>
            </li>
          </ol>
        </CardContent>
      </Card>
    </div>
    
    <EditSharedSubscriptionDialog
      open={isEditDialogOpen}
      onOpenChange={setIsEditDialogOpen}
      subscription={editingSubscription}
      onSuccess={loadShared}
    />
    
    <InvitesListDialog
      open={isInvitesDialogOpen}
      onOpenChange={setIsInvitesDialogOpen}
      subscriptionId={invitesSubscription?.id || ""}
      subscriptionName={invitesSubscription?.name || ""}
    />

    <Dialog open={nagOpen} onOpenChange={setNagOpen}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <span className="mb-2 grid h-12 w-12 place-items-center rounded-2xl bg-warning/15 text-warning">
            <Crown className="h-6 w-6" />
          </span>
          <DialogTitle>Quer fazer as suas divisões também?</DialogTitle>
          <DialogDescription>
            Você entrou no +Share por convite. Para criar as suas próprias assinaturas divididas e convidar outras pessoas, é preciso ter o +Premium.
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-2 pt-2 sm:flex-row">
          <Button variant="outline" className="flex-1" onClick={() => setNagOpen(false)}>Agora não</Button>
          <Button className="flex-1" onClick={() => navigate('/pricing')}>Ver planos</Button>
        </div>
      </DialogContent>
    </Dialog>
    </>
  );
};