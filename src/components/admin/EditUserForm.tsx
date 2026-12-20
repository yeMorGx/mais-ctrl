import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Loader2 } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";

interface EditUserFormProps {
  user: any;
  onSuccess: () => void;
  isOwner: boolean;
}

export const EditUserForm = ({ user, onSuccess, isOwner }: EditUserFormProps) => {
  const { toast } = useToast();
  const { user: currentUser } = useAuth();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    fullName: user.full_name || "",
    email: user.email || "",
    newPassword: "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      // Update profile
      const { error: profileError } = await supabase
        .from("profiles")
        .update({
          full_name: formData.fullName,
          email: formData.email,
        })
        .eq("id", user.id);

      if (profileError) throw profileError;

      // Update email in auth.users if changed (via edge function)
      if (formData.email !== user.email) {
        const { data: emailData, error: emailError } = await supabase.functions.invoke(
          "admin-user-management",
          {
            body: {
              action: "updateUserEmail",
              userId: user.id,
              email: formData.email,
            },
          }
        );

        if (emailError || emailData?.error) {
          console.error("Could not update email:", emailError || emailData?.error);
          toast({
            title: "Heads up",
            description: "The profile was updated, but the email may need to be confirmed.",
          });
        }
      }

      // Update password if provided (via edge function)
      if (formData.newPassword && formData.newPassword.length >= 6) {
        const { data: passwordData, error: passwordError } = await supabase.functions.invoke(
          "admin-user-management",
          {
            body: {
              action: "updateUserPassword",
              userId: user.id,
              password: formData.newPassword,
            },
          }
        );

        if (passwordError || passwordData?.error) {
          console.error("Could not update password:", passwordError || passwordData?.error);
          toast({
            title: "Could not update password",
            description: passwordError?.message || passwordData?.error || "Unknown error",
            variant: "destructive",
          });
        } else {
          toast({
            title: "Password updated",
            description: "The user's password was changed successfully.",
          });
        }
      }

      toast({
        title: "User updated!",
        description: "The details were saved successfully.",
      });

      onSuccess();
    } catch (error: any) {
      toast({
        title: "Could not update",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Edit details</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="fullName">Full name</Label>
            <Input
              id="fullName"
              value={formData.fullName}
              onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
              placeholder="User name"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              placeholder="email@example.com"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="newPassword">New password (optional)</Label>
            <Input
              id="newPassword"
              type="password"
              value={formData.newPassword}
              onChange={(e) => setFormData({ ...formData, newPassword: e.target.value })}
              placeholder="Leave empty to keep it unchanged"
            />
            <p className="text-xs text-muted-foreground">
              At least 6 characters. Leave blank to keep the password unchanged.
            </p>
          </div>

          <Button type="submit" disabled={loading}>
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Save changes
          </Button>
        </form>
      </CardContent>
    </Card>
  );
};
