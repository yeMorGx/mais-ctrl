import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { Shield, Bell, Settings2, Key } from "lucide-react";

export const AdminSettings = () => {
  const { toast } = useToast();
  const [emailNotifications, setEmailNotifications] = useState(true);
  const [pushNotifications, setPushNotifications] = useState(false);
  const [autoConfirmEmail, setAutoConfirmEmail] = useState(true);
  const [maintenanceMode, setMaintenanceMode] = useState(false);

  const handleSaveGeneral = () => {
    toast({
      title: "Settings saved",
      description: "General settings were updated successfully.",
    });
  };

  const handleSaveSecurity = () => {
    toast({
      title: "Security settings saved",
      description: "Security settings were updated.",
    });
  };

  const handleSaveNotifications = () => {
    toast({
      title: "Notifications set up",
      description: "Notification preferences updated.",
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold tracking-tight">System settings</h2>
        <p className="text-muted-foreground">
          Manage the app's global settings
        </p>
      </div>

      <Tabs defaultValue="general" className="space-y-6">
        <TabsList>
          <TabsTrigger value="general">
            <Settings2 className="h-4 w-4 mr-2" />
            Geral
          </TabsTrigger>
          <TabsTrigger value="security">
            <Shield className="h-4 w-4 mr-2" />
            Security
          </TabsTrigger>
          <TabsTrigger value="notifications">
            <Bell className="h-4 w-4 mr-2" />
            Notifications
          </TabsTrigger>
          <TabsTrigger value="integrations">
            <Key className="h-4 w-4 mr-2" />
            Integrations
          </TabsTrigger>
        </TabsList>

        {/* General Settings */}
        <TabsContent value="general" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>General settings</CardTitle>
              <CardDescription>
                Basic app settings
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="app-name">App name</Label>
                  <Input id="app-name" defaultValue="SubManager" />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="support-email">Email de Suporte</Label>
                  <Input id="support-email" type="email" defaultValue="suporte@submanager.com" />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="company-name">Nome da Empresa</Label>
                  <Input id="company-name" defaultValue="SubManager Inc." />
                </div>

                <div className="border-t pt-4 mt-4">
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label>Maintenance mode</Label>
                      <p className="text-sm text-muted-foreground">
                        Blocks user access to the system
                      </p>
                    </div>
                    <Switch
                      checked={maintenanceMode}
                      onCheckedChange={setMaintenanceMode}
                    />
                  </div>
                </div>
              </div>

              <Button onClick={handleSaveGeneral}>
                Save settings
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Security Settings */}
        <TabsContent value="security" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Security and authentication</CardTitle>
              <CardDescription>
                Configure security and authentication options
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>Confirm email automatically</Label>
                    <p className="text-sm text-muted-foreground">
                      New users don't need to confirm their email
                    </p>
                  </div>
                  <Switch
                    checked={autoConfirmEmail}
                    onCheckedChange={setAutoConfirmEmail}
                  />
                </div>

                <div className="border-t pt-4">
                  <div className="space-y-2">
                    <Label htmlFor="session-timeout">Session timeout (minutes)</Label>
                    <Input id="session-timeout" type="number" defaultValue="60" />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="max-login-attempts">Maximum login attempts</Label>
                  <Input id="max-login-attempts" type="number" defaultValue="5" />
                </div>

                <div className="border-t pt-4">
                  <Label>Password settings</Label>
                  <div className="space-y-3 mt-3 pl-4">
                    <div className="space-y-2">
                      <Label htmlFor="min-password-length">Minimum length</Label>
                      <Input id="min-password-length" type="number" defaultValue="8" />
                    </div>
                  </div>
                </div>
              </div>

              <Button onClick={handleSaveSecurity}>
                <Shield className="h-4 w-4 mr-2" />
                Save security settings
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Notifications */}
        <TabsContent value="notifications" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Notification preferences</CardTitle>
              <CardDescription>
                Choose how and when to get notifications
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>Email notifications</Label>
                    <p className="text-sm text-muted-foreground">
                      Get important notifications by email
                    </p>
                  </div>
                  <Switch
                    checked={emailNotifications}
                    onCheckedChange={setEmailNotifications}
                  />
                </div>

                <div className="border-t pt-4">
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label>Push notifications</Label>
                      <p className="text-sm text-muted-foreground">
                        Get push notifications in the browser
                      </p>
                    </div>
                    <Switch
                      checked={pushNotifications}
                      onCheckedChange={setPushNotifications}
                    />
                  </div>
                </div>

                <div className="border-t pt-4">
                  <Label>Events to notify</Label>
                  <div className="space-y-3 mt-3 pl-4">
                    <div className="flex items-center justify-between">
                      <Label className="font-normal">New subscription</Label>
                      <Switch defaultChecked />
                    </div>
                    <div className="flex items-center justify-between">
                      <Label className="font-normal">Subscription cancelled</Label>
                      <Switch defaultChecked />
                    </div>
                    <div className="flex items-center justify-between">
                      <Label className="font-normal">New user</Label>
                      <Switch defaultChecked />
                    </div>
                    <div className="flex items-center justify-between">
                      <Label className="font-normal">Novo ticket de suporte</Label>
                      <Switch defaultChecked />
                    </div>
                  </div>
                </div>
              </div>

              <Button onClick={handleSaveNotifications}>
                <Bell className="h-4 w-4 mr-2" />
                Save preferences
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Integrations */}
        <TabsContent value="integrations" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Integrations</CardTitle>
              <CardDescription>
                Configure integrations with external services
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <div className="flex items-center gap-4 p-4 rounded-lg bg-secondary/60">
                  <div className="flex-1">
                    <h4 className="font-semibold">Stripe</h4>
                    <p className="text-sm text-muted-foreground">
                      Processamento de pagamentos
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="text-xs bg-primary text-primary dark:bg-primary dark:text-primary px-2 py-1 rounded">
                      Conectado
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-4 p-4 rounded-lg opacity-60 bg-secondary/60">
                  <div className="flex-1">
                    <h4 className="font-semibold">Email Provider</h4>
                    <p className="text-sm text-muted-foreground">
                      Envio de emails transacionais
                    </p>
                  </div>
                  <Button variant="outline" size="sm">
                    Configurar
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};
