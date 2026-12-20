import { useState, useEffect } from "react";
import { WhatsAppIcon } from "@/components/icons/WhatsAppIcon";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Globe, Bell, Download, Trash2, Crown, Clock, Sun, Loader2, Phone, MessageCircle, Mail, Save, Send, CheckCircle2, AlertCircle } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { toLocalDate } from "@/lib/dates";
import { PhoneInput } from "@/components/ui/phone-input";

interface NotificationPreferences {
  email_enabled: boolean;
  sms_enabled: boolean;
  whatsapp_enabled: boolean;
  phone_number: string;
  reminder_days: number[];
  reminder_time: string;
  phone_verified: boolean;
}

export const SettingsTab = () => {
  const { user } = useAuth();
  const [premiumTheme, setPremiumTheme] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isSavingPrefs, setIsSavingPrefs] = useState(false);
  const [isSendingTest, setIsSendingTest] = useState(false);
  const [testResults, setTestResults] = useState<{ channel: string; success: boolean; error?: string }[]>([]);
  const [deleteConfirmation, setDeleteConfirmation] = useState("");
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const { toast } = useToast();
  const navigate = useNavigate();

  const [notifPrefs, setNotifPrefs] = useState<NotificationPreferences>({
    email_enabled: true,
    sms_enabled: false,
    whatsapp_enabled: false,
    phone_number: "",
    reminder_days: [7, 3, 2, 1],
    reminder_time: "morning",
    phone_verified: false,
  });

  useEffect(() => {
    const savedTheme = localStorage.getItem('premium-theme') === 'true';
    setPremiumTheme(savedTheme);
    if (savedTheme) {
      document.documentElement.classList.add('premium-theme');
    }
    
    // Load notification preferences from database
    if (user?.id) {
      loadNotificationPreferences();
    }
  }, [user?.id]);

  const loadNotificationPreferences = async () => {
    if (!user?.id) return;
    
    const { data, error } = await supabase
      .from('user_notification_preferences')
      .select('*')
      .eq('user_id', user.id)
      .maybeSingle();

    if (data) {
      setNotifPrefs({
        email_enabled: data.email_enabled,
        sms_enabled: data.sms_enabled,
        whatsapp_enabled: data.whatsapp_enabled,
        phone_number: data.phone_number || "",
        reminder_days: data.reminder_days || [7, 3, 2, 1],
        reminder_time: data.reminder_time || "morning",
        phone_verified: false, // Will be verified by test
      });
    }
  };

  const saveNotificationPreferences = async () => {
    if (!user?.id) return;
    
    setIsSavingPrefs(true);
    try {
      const { data: existing } = await supabase
        .from('user_notification_preferences')
        .select('id')
        .eq('user_id', user.id)
        .maybeSingle();

      if (existing) {
        await supabase
          .from('user_notification_preferences')
          .update({
            email_enabled: notifPrefs.email_enabled,
            sms_enabled: notifPrefs.sms_enabled,
            whatsapp_enabled: notifPrefs.whatsapp_enabled,
            phone_number: notifPrefs.phone_number || null,
            reminder_days: notifPrefs.reminder_days,
            reminder_time: notifPrefs.reminder_time,
          })
          .eq('user_id', user.id);
      } else {
        await supabase
          .from('user_notification_preferences')
          .insert({
            user_id: user.id,
            email_enabled: notifPrefs.email_enabled,
            sms_enabled: notifPrefs.sms_enabled,
            whatsapp_enabled: notifPrefs.whatsapp_enabled,
            phone_number: notifPrefs.phone_number || null,
            reminder_days: notifPrefs.reminder_days,
            reminder_time: notifPrefs.reminder_time,
          });
      }

      toast({
        title: "Preferences saved",
        description: "Your notification preferences were updated.",
      });
    } catch (error) {
      console.error("Error saving preferences:", error);
      toast({
        title: "Erro ao salvar",
        description: "Couldn't save your preferences.",
        variant: "destructive",
      });
    } finally {
      setIsSavingPrefs(false);
    }
  };

  const sendTestNotification = async () => {
    if (!user?.email) return;
    
    // Validate phone number if SMS or WhatsApp is enabled
    if ((notifPrefs.sms_enabled || notifPrefs.whatsapp_enabled) && !notifPrefs.phone_number) {
      toast({
        title: "Phone number needed",
        description: "Enter your phone number to test SMS/WhatsApp.",
        variant: "destructive",
      });
      return;
    }
    
    setIsSendingTest(true);
    setTestResults([]);
    
    try {
      // Get user profile for name
      const { data: profile } = await supabase
        .from('profiles')
        .select('full_name')
        .eq('id', user.id)
        .single();
      
      const { data, error } = await supabase.functions.invoke('send-test-notification', {
        body: {
          channels: {
            email: notifPrefs.email_enabled,
            sms: notifPrefs.sms_enabled,
            whatsapp: notifPrefs.whatsapp_enabled,
          },
          email: user.email,
          phone_number: notifPrefs.phone_number,
          name: profile?.full_name || 'Cliente',
        }
      });

      if (error) throw error;

      setTestResults(data.results || []);
      
      const successCount = data.results?.filter((r: any) => r.success).length || 0;
      const totalCount = data.results?.length || 0;
      
      if (successCount === totalCount && totalCount > 0) {
        toast({
          title: "Teste enviado!",
          description: `All ${totalCount} notifications were sent successfully.`,
        });
        setNotifPrefs(prev => ({ ...prev, phone_verified: true }));
      } else if (successCount > 0) {
        toast({
          title: "Teste parcial",
          description: `${successCount} of ${totalCount} notifications sent.`,
          variant: "destructive",
        });
      } else {
        toast({
          title: "Falha no teste",
          description: "No notifications were sent. Check your settings.",
          variant: "destructive",
        });
      }
    } catch (error: any) {
      console.error("Error sending test notification:", error);
      toast({
        title: "Erro no teste",
        description: error.message || "Couldn't send the test notifications.",
        variant: "destructive",
      });
    } finally {
      setIsSendingTest(false);
    }
  };

  const toggleReminderDay = (day: number) => {
    setNotifPrefs(prev => ({
      ...prev,
      reminder_days: prev.reminder_days.includes(day)
        ? prev.reminder_days.filter(d => d !== day)
        : [...prev.reminder_days, day].sort((a, b) => b - a)
    }));
  };

  const togglePremiumTheme = (checked: boolean) => {
    setPremiumTheme(checked);
    localStorage.setItem('premium-theme', String(checked));
    if (checked) {
      document.documentElement.classList.add('premium-theme');
    } else {
      document.documentElement.classList.remove('premium-theme');
    }
  };

  const formatDate = (dateString: string | null) => {
    if (!dateString) return "Not provided";
    return new Date(dateString).toLocaleDateString('en-US', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'BRL'
    }).format(value);
  };

  const translateFrequency = (freq: string) => {
    const map: Record<string, string> = {
      'monthly': 'Mensal',
      'yearly': 'Anual',
      'weekly': 'Semanal',
      'daily': 'Diária',
      'quarterly': 'Trimestral'
    };
    return map[freq] || freq;
  };

  const handleExportData = async () => {
    setIsExporting(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("User not signed in");

      // Fetch all user data
      const [profileRes, subscriptionsRes, sharedSubsRes, partnersRes] = await Promise.all([
        supabase.from('profiles').select('*').eq('id', user.id).single(),
        supabase.from('subscriptions').select('*').eq('user_id', user.id),
        supabase.from('shared_subscriptions').select('*').eq('user_id', user.id),
        supabase.from('shared_subscription_partners').select('*').eq('user_id', user.id),
      ]);

      const profile = profileRes.data;
      const subscriptions = subscriptionsRes.data || [];
      const sharedSubs = sharedSubsRes.data || [];
      const partnerships = partnersRes.data || [];

      // Build readable text content
      let content = `╔════════════════════════════════════════════════════════════╗
║                    MEUS DADOS - EXPORTAÇÃO                   ║
╚════════════════════════════════════════════════════════════╝

📅 Export date: ${formatDate(new Date().toISOString())}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

👤 PERFIL
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
   Name: ${profile?.full_name || "Not provided"}
   Email: ${profile?.email || "Not provided"}
   Conta criada em: ${formatDate(profile?.created_at)}
   Last updated: ${formatDate(profile?.updated_at)}

`;

      if (subscriptions.length > 0) {
        content += `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

📋 MINHAS ASSINATURAS (${subscriptions.length})
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
`;
        subscriptions.forEach((sub, index) => {
          content += `
   ${index + 1}. ${sub.name}
      ├─ Valor: ${formatCurrency(sub.value)}
      ├─ Frequency: ${translateFrequency(sub.frequency)}
      ├─ Payment method: ${sub.payment_method}
      ├─ Renewal date: ${toLocalDate(sub.renewal_date).toLocaleDateString('en-US')}
      └─ Status: ${sub.is_active ? '✅ Ativa' : '❌ Inativa'}
`;
        });
      } else {
        content += `
📋 MINHAS ASSINATURAS
   Nenhuma assinatura cadastrada.
`;
      }

      if (sharedSubs.length > 0) {
        content += `
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

🤝 ASSINATURAS COMPARTILHADAS QUE GERENCIO (${sharedSubs.length})
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
`;
        sharedSubs.forEach((sub, index) => {
          content += `
   ${index + 1}. ${sub.name}
      ├─ Valor total: ${formatCurrency(sub.total_value)}
      ├─ Frequency: ${translateFrequency(sub.frequency)}
      ├─ Payment method: ${sub.payment_method}
      ├─ Renewal date: ${toLocalDate(sub.renewal_date).toLocaleDateString('en-US')}
      └─ Status: ${sub.is_active ? '✅ Ativa' : '❌ Inativa'}
`;
        });
      }

      if (partnerships.length > 0) {
        content += `
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

👥 ASSINATURAS QUE PARTICIPO (${partnerships.length})
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
`;
        partnerships.forEach((p, index) => {
          content += `
   ${index + 1}. Parceria
      ├─ Minha parte: ${formatCurrency(p.value)}
      ├─ Status: ${p.status === 'accepted' ? '✅ Aceito' : p.status === 'pending' ? '⏳ Pendente' : p.status}
      └─ Desde: ${formatDate(p.created_at)}
`;
        });
      }

      content += `
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Este arquivo foi gerado automaticamente.
If you have questions, contact our support team.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
`;

      // Create and download TXT file
      const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `meus-dados-${new Date().toISOString().split('T')[0]}.txt`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      toast({
        title: "Dados exportados",
        description: "Seus dados foram baixados com sucesso.",
      });
    } catch (error) {
      console.error("Error exporting data:", error);
      toast({
        title: "Erro ao exportar",
        description: "Couldn't export your data.",
        variant: "destructive",
      });
    } finally {
      setIsExporting(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (deleteConfirmation !== "EXCLUIR") return;
    
    setIsDeleting(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("User not signed in");

      // Get profile for notification
      const { data: profile } = await supabase
        .from('profiles')
        .select('full_name, email')
        .eq('id', user.id)
        .single();

      // Send account deletion notification before deleting data
      if (profile?.email) {
        try {
          await supabase.functions.invoke('send-notification', {
            body: {
              type: 'account_deleted',
              email: profile.email,
              name: profile.full_name || 'Cliente',
            }
          });
        } catch (notifError) {
          console.error('Failed to send deletion notification:', notifError);
        }
      }

      // Delete user data in order (respecting foreign keys)
      await supabase.from('shared_subscription_partners').delete().eq('user_id', user.id);
      await supabase.from('invites').delete().eq('from_user_id', user.id);
      
      // Get shared subscriptions to delete partners
      const { data: sharedSubs } = await supabase
        .from('shared_subscriptions')
        .select('id')
        .eq('user_id', user.id);
      
      if (sharedSubs && sharedSubs.length > 0) {
        const sharedSubIds = sharedSubs.map(s => s.id);
        await supabase.from('shared_subscription_partners').delete().in('shared_subscription_id', sharedSubIds);
        await supabase.from('invites').delete().in('shared_subscription_id', sharedSubIds);
        await supabase.from('shared_subscriptions').delete().eq('user_id', user.id);
      }

      await supabase.from('subscriptions').delete().eq('user_id', user.id);
      await supabase.from('user_subscriptions').delete().eq('user_id', user.id);
      await supabase.from('user_2fa').delete().eq('user_id', user.id);
      await supabase.from('user_roles').delete().eq('user_id', user.id);
      await supabase.from('user_notification_preferences').delete().eq('user_id', user.id);
      await supabase.from('profiles').delete().eq('id', user.id);

      // Sign out and redirect
      await supabase.auth.signOut();
      
      toast({
        title: "Account deleted",
        description: "Your account was permanently deleted.",
      });
      
      navigate('/');
    } catch (error) {
      console.error("Error deleting account:", error);
      toast({
        title: "Erro ao excluir conta",
        description: "Couldn't delete your account. Try again.",
        variant: "destructive",
      });
    } finally {
      setIsDeleting(false);
      setDeleteDialogOpen(false);
      setDeleteConfirmation("");
    }
  };

  const getChannelIcon = (channel: string) => {
    switch (channel) {
      case 'email': return <Mail className="h-4 w-4" />;
      case 'sms': return <Phone className="h-4 w-4" />;
      case 'whatsapp': return <MessageCircle className="h-4 w-4" />;
      default: return null;
    }
  };

  const getChannelName = (channel: string) => {
    switch (channel) {
      case 'email': return 'E-mail';
      case 'sms': return 'SMS';
      case 'whatsapp': return 'WhatsApp';
      default: return channel;
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Appearance</CardTitle>
          <CardDescription>Customize how the app looks</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5 flex items-center gap-2">
              <Crown className="h-4 w-4 text-warning" />
              <div>
                <Label className="flex items-center gap-2">
                  Tema Premium Dourado
                  <Crown className="h-3 w-3 text-warning" />
                </Label>
                <p className="text-sm text-muted-foreground">
                  Ative o tema luxuoso exclusivo
                </p>
              </div>
            </div>
            <Switch checked={premiumTheme} onCheckedChange={togglePremiumTheme} />
          </div>
        </CardContent>
      </Card>


      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Bell className="h-5 w-5" />
            <div>
              <CardTitle>Payment notifications</CardTitle>
              <CardDescription>Configure os alertas de vencimento</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* notification channels */}
          <div className="space-y-4">
            <Label className="text-base font-medium">Notification channels</Label>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Mail className="h-5 w-5 text-muted-foreground" />
                  <div className="space-y-0.5">
                    <Label>E-mail</Label>
                    <p className="text-sm text-muted-foreground">Receber lembretes por e-mail</p>
                  </div>
                </div>
                <Switch 
                  checked={notifPrefs.email_enabled}
                  onCheckedChange={(checked) => setNotifPrefs(prev => ({ ...prev, email_enabled: checked }))}
                />
              </div>
              
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Phone className="h-5 w-5 text-muted-foreground" />
                  <div className="space-y-0.5">
                    <Label>SMS</Label>
                    <p className="text-sm text-muted-foreground">Receber lembretes por SMS</p>
                  </div>
                </div>
                <Switch 
                  checked={notifPrefs.sms_enabled}
                  onCheckedChange={(checked) => setNotifPrefs(prev => ({ ...prev, sms_enabled: checked }))}
                />
              </div>
              
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <WhatsAppIcon className="h-5 w-5" />
                  <div className="space-y-0.5">
                    <Label>WhatsApp</Label>
                    <p className="text-sm text-muted-foreground">Receber lembretes por WhatsApp</p>
                  </div>
                </div>
                <Switch 
                  checked={notifPrefs.whatsapp_enabled}
                  onCheckedChange={(checked) => setNotifPrefs(prev => ({ ...prev, whatsapp_enabled: checked }))}
                />
              </div>

              {(notifPrefs.sms_enabled || notifPrefs.whatsapp_enabled) && (
                <div className="pt-2 space-y-3">
                  <Label className="text-sm font-medium">Phone number</Label>
                  <PhoneInput
                    value={notifPrefs.phone_number}
                    onChange={(value) => setNotifPrefs(prev => ({ ...prev, phone_number: value, phone_verified: false }))}
                    isVerified={notifPrefs.phone_verified}
                  />
                  <p className="text-xs text-muted-foreground">
                    Select the country code and enter your number
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* days of notice */}
          <div className="space-y-3">
            <Label className="text-base font-medium">Remind me in advance:</Label>
            <div className="grid grid-cols-2 gap-3">
              {[7, 3, 2, 1].map((day) => (
                <div key={day} className="flex items-center space-x-2">
                  <Switch 
                    checked={notifPrefs.reminder_days.includes(day)}
                    onCheckedChange={() => toggleReminderDay(day)}
                  />
                  <Label className="text-sm font-normal">{day} {day === 1 ? 'dia' : 'dias'}</Label>
                </div>
              ))}
            </div>
          </div>

          {/* Horário */}
          <div className="space-y-2">
            <Label htmlFor="reminder-time" className="flex items-center gap-2">
              <Clock className="h-4 w-4" />
              Horário dos avisos
            </Label>
            <Select 
              value={notifPrefs.reminder_time} 
              onValueChange={(value) => setNotifPrefs(prev => ({ ...prev, reminder_time: value }))}
            >
              <SelectTrigger id="reminder-time">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="morning">
                  <div className="flex items-center gap-2">
                    <Sun className="h-4 w-4" />
                    Morning (8:00)
                  </div>
                </SelectItem>
                <SelectItem value="afternoon">
                  <div className="flex items-center gap-2">
                    <Sun className="h-4 w-4" />
                    Tarde (14:00)
                  </div>
                </SelectItem>
                <SelectItem value="evening">
                  <div className="flex items-center gap-2">
                    <Bell className="h-4 w-4" />
                    Noite (20:00)
                  </div>
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Resultado do teste */}
          {testResults.length > 0 && (
            <div className="space-y-2 p-4 rounded-lg bg-muted/50">
              <Label className="text-sm font-medium">Resultado do teste:</Label>
              <div className="space-y-2">
                {testResults.map((result, index) => (
                  <div key={index} className="flex items-center gap-2 text-sm">
                    {getChannelIcon(result.channel)}
                    <span>{getChannelName(result.channel)}:</span>
                    {result.success ? (
                      <span className="flex items-center gap-1 text-primary">
                        <CheckCircle2 className="h-4 w-4" />
                        Enviado
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 text-destructive">
                        <AlertCircle className="h-4 w-4" />
                        Falhou: {result.error || 'Erro desconhecido'}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex gap-3">
            <Button 
              onClick={saveNotificationPreferences} 
              disabled={isSavingPrefs}
              className="flex-1"
            >
              {isSavingPrefs ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Save className="mr-2 h-4 w-4" />
              )}
              {isSavingPrefs ? "Saving..." : "Save preferences"}
            </Button>
            
            <Button 
              onClick={sendTestNotification} 
              disabled={isSendingTest || (!notifPrefs.email_enabled && !notifPrefs.sms_enabled && !notifPrefs.whatsapp_enabled)}
              variant="outline"
              className="flex-1"
            >
              {isSendingTest ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Send className="mr-2 h-4 w-4" />
              )}
              {isSendingTest ? "Enviando..." : "Enviar Teste"}
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Preferences</CardTitle>
          <CardDescription>Adjust your preferences</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5 flex items-center gap-2">
              <Globe className="h-4 w-4 text-muted-foreground" />
              <div>
                <Label>Idioma</Label>
                <p className="text-sm text-muted-foreground">English (US)</p>
              </div>
            </div>
            <Button variant="outline" size="sm">Alterar</Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Dados</CardTitle>
          <CardDescription>Gerencie seus dados</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <Button 
            variant="outline" 
            className="w-full justify-start"
            onClick={handleExportData}
            disabled={isExporting}
          >
            {isExporting ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Download className="mr-2 h-4 w-4" />
            )}
            {isExporting ? "Exportando..." : "Exportar Dados"}
          </Button>
          
          <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
            <AlertDialogTrigger asChild>
              <Button variant="destructive" className="w-full justify-start">
                <Trash2 className="mr-2 h-4 w-4" />
                Excluir Conta
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Excluir conta permanentemente?</AlertDialogTitle>
                <AlertDialogDescription className="space-y-3">
                  <p>
                    This action is <strong>irreversible</strong>. All your data will be permanently deleted, including:
                  </p>
                  <ul className="list-disc list-inside text-sm space-y-1">
                    <li>Profile and personal information</li>
                    <li>Todas as assinaturas cadastradas</li>
                    <li>Assinaturas compartilhadas</li>
                    <li>Convites enviados</li>
                    <li>Two-factor authentication settings</li>
                  </ul>
                  <p className="pt-2">
                    Para confirmar, digite <strong>EXCLUIR</strong> abaixo:
                  </p>
                </AlertDialogDescription>
              </AlertDialogHeader>
              <Input
                value={deleteConfirmation}
                onChange={(e) => setDeleteConfirmation(e.target.value.toUpperCase())}
                placeholder="Digite EXCLUIR para confirmar"
                className="mt-2"
              />
              <AlertDialogFooter>
                <AlertDialogCancel onClick={() => setDeleteConfirmation("")}>
                  Cancelar
                </AlertDialogCancel>
                <AlertDialogAction
                  onClick={handleDeleteAccount}
                  disabled={deleteConfirmation !== "EXCLUIR" || isDeleting}
                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                >
                  {isDeleting ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Excluindo...
                    </>
                  ) : (
                    "Excluir Conta"
                  )}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </CardContent>
      </Card>
    </div>
  );
};
