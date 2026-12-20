import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Shield, UserCog, Headphones, Crown, Plus, Trash2, Users, UserPlus, X, AlertTriangle } from "lucide-react";
import { useState } from "react";
import { CreateRoleDialog } from "./CreateRoleDialog";
import { useToast } from "@/hooks/use-toast";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

interface AdminRolesProps {
  isOwner: boolean;
}

const roleIcons: Record<string, any> = {
  owner: Crown,
  admin: Shield,
  support: Headphones,
  moderator: UserCog,
};

const roleLabels: Record<string, string> = {
  owner: "Owner",
  admin: "Admin",
  support: "Suporte",
  moderator: "Moderador",
};

export const AdminRoles = ({ isOwner }: AdminRolesProps) => {
  const { toast } = useToast();
  const [showCreateRole, setShowCreateRole] = useState(false);
  const [roleToDelete, setRoleToDelete] = useState<string | null>(null);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [selectedRole, setSelectedRole] = useState<string | null>(null);
  const [showManageUsers, setShowManageUsers] = useState(false);

  const OWNER_USER_ID = "88cc73bd-b776-40e4-a9ee-4e6c9c30a7a1";

  // Fetch all roles with user count
  const { data: rolesData = [], refetch } = useQuery({
    queryKey: ["admin-roles"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("user_roles")
        .select("role, user_id");

      if (error) throw error;

      // Group by role and count users
      const roleMap = new Map<string, Set<string>>();
      
      // Add owner role with the specific user ID
      roleMap.set("owner", new Set([OWNER_USER_ID]));
      
      data.forEach(item => {
        if (!roleMap.has(item.role)) {
          roleMap.set(item.role, new Set());
        }
        roleMap.get(item.role)?.add(item.user_id);
      });

      return Array.from(roleMap.entries()).map(([role, userIds]) => ({
        role,
        userCount: userIds.size,
      }));
    },
  });

  // Fetch all users for the manage users dialog
  const { data: allUsers = [] } = useQuery({
    queryKey: ["all-users-for-roles"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("id, full_name, email, avatar_url");

      if (error) throw error;
      return data;
    },
  });

  // Fetch users for selected role
  const { data: roleUsers = [], refetch: refetchRoleUsers } = useQuery({
    queryKey: ["role-users", selectedRole],
    queryFn: async () => {
      if (!selectedRole) return [];
      
      // If owner role, return only the specific owner user
      if (selectedRole === "owner") {
        const { data, error } = await supabase
          .from("profiles")
          .select("id, full_name, email, avatar_url")
          .eq("id", OWNER_USER_ID)
          .single();

        if (error) throw error;
        return data ? [data] : [];
      }
      
      const { data, error } = await supabase
        .from("user_roles")
        .select("user_id, profiles(id, full_name, email, avatar_url)")
        .eq("role", selectedRole);

      if (error) throw error;
      return data.map(item => item.profiles).filter(Boolean);
    },
    enabled: !!selectedRole && showManageUsers,
  });

  const handleManageUsers = (role: string) => {
    setSelectedRole(role);
    setShowManageUsers(true);
  };

  const handleAddUserToRole = async (userId: string) => {
    if (!selectedRole) return;

    try {
      const { error } = await supabase
        .from("user_roles")
        .insert({ user_id: userId, role: selectedRole });

      if (error) throw error;

      toast({
        title: "User added",
        description: "Role assigned successfully.",
      });

      refetch();
      refetchRoleUsers();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const handleRemoveUserFromRole = async (userId: string) => {
    if (!selectedRole) return;

    // Prevent removing the owner
    if (selectedRole === "owner" || userId === OWNER_USER_ID) {
      toast({
        title: "Action not allowed",
        description: "The Owner cannot be removed.",
        variant: "destructive",
      });
      return;
    }

    try {
      const { error } = await supabase
        .from("user_roles")
        .delete()
        .eq("user_id", userId)
        .eq("role", selectedRole);

      if (error) throw error;

      toast({
        title: "User removed",
        description: "Role removed successfully.",
      });

      refetch();
      refetchRoleUsers();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const handleDeleteClick = (role: string) => {
    if (role === "owner") {
      toast({
        title: "Action not allowed",
        description: "The Owner cannot be removed.",
        variant: "destructive",
      });
      return;
    }
    setRoleToDelete(role);
    setShowDeleteDialog(true);
  };

  const handleDeleteConfirm = async () => {
    if (!roleToDelete) return;

    try {
      const { error } = await supabase
        .from("user_roles")
        .delete()
        .eq("role", roleToDelete);

      if (error) throw error;

      toast({
        title: "Role removed",
        description: `The role "${roleLabels[roleToDelete] || roleToDelete}" was removed from all users.`,
      });

      refetch();
    } catch (error: any) {
      toast({
        title: "Could not remove role",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setShowDeleteDialog(false);
      setRoleToDelete(null);
    }
  };

  const getRoleIcon = (role: string) => {
    const Icon = roleIcons[role] || Shield;
    return <Icon className="h-5 w-5" />;
  };

  const getUserInitials = (name: string | null, email: string | null) => {
    if (name) {
      return name.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2);
    }
    return email?.slice(0, 2).toUpperCase() || "U";
  };

  // Filter available users, excluding owner from other roles
  const availableUsers = allUsers.filter(user => {
    const isAlreadyInRole = roleUsers.some((ru: any) => ru.id === user.id);
    const isOwner = user.id === OWNER_USER_ID;
    
    // If managing owner role, only show owner
    if (selectedRole === "owner") {
      return user.id === OWNER_USER_ID && !isAlreadyInRole;
    }
    
    // For other roles, exclude owner
    return !isAlreadyInRole && !isOwner;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Role management</CardTitle>
              <CardDescription>
                View and manage all system roles
              </CardDescription>
            </div>
            {isOwner && (
              <Button onClick={() => setShowCreateRole(true)}>
                <Plus className="h-4 w-4 mr-2" />
                New role
              </Button>
            )}
          </div>
        </CardHeader>
      </Card>

      {/* Roles Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {rolesData.length === 0 ? (
          <Card className="col-span-full animate-fade-in">
            <CardContent className="py-12 text-center">
              <Shield className="h-12 w-12 mx-auto text-muted-foreground mb-4 animate-pulse" />
              <p className="text-muted-foreground">
                No roles set up in the system
              </p>
              {isOwner && (
                <Button
                  variant="outline"
                  className="mt-4 hover-scale"
                  onClick={() => setShowCreateRole(true)}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Create the first role
                </Button>
              )}
            </CardContent>
          </Card>
        ) : (
          rolesData.map(({ role, userCount }) => (
            <Card 
              key={role} 
              className={`relative transition-all duration-300 hover:shadow-lg hover:-translate-y-1 animate-fade-in ${
                role === 'owner' 
                  ? 'border-2 border-warning/50 bg-linear-to-br from-warning to-warning dark:from-warning/20 dark:to-warning/20 shadow-warning/20' 
                  : 'hover:border-primary/50'
              }`}
            >
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-lg transition-all duration-300 ${
                      role === 'owner' 
                        ? 'bg-linear-to-br from-warning to-warning' 
                        : 'bg-primary/10 hover:bg-primary/20'
                    }`}>
                      {role === 'owner' ? (
                        <Crown className="h-5 w-5 text-primary-foreground" />
                      ) : (
                        <span className="text-primary">{getRoleIcon(role)}</span>
                      )}
                    </div>
                    <div>
                      <CardTitle className={`text-base flex items-center gap-2 ${
                        role === 'owner' ? 'text-warning dark:text-warning' : ''
                      }`}>
                        {roleLabels[role] || role}
                        {role === 'owner' && (
                          <Badge className="bg-linear-to-r from-warning to-warning text-warning-foreground border-0">
                            Rei
                          </Badge>
                        )}
                      </CardTitle>
                      <CardDescription className="flex items-center gap-1 mt-1">
                        <Users className="h-3 w-3" />
                        {userCount} {userCount === 1 ? "user" : "users"}
                      </CardDescription>
                    </div>
                  </div>
                  <div className="flex gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 transition-all duration-200 hover:scale-110"
                      onClick={() => handleManageUsers(role)}
                    >
                      <UserPlus className="h-4 w-4" />
                    </Button>
                    {isOwner && role !== 'owner' && (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10 transition-all duration-200 hover:scale-110"
                        onClick={() => handleDeleteClick(role)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <Badge variant="outline" className={`w-full justify-center ${
                  role === 'owner' ? 'border-warning text-warning dark:text-warning' : ''
                }`}>
                  {role === 'owner' ? 'Full system control' : 'System role'}
                </Badge>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {/* Info Card */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">About roles</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm text-muted-foreground">
          <p>
            • <strong className="text-warning dark:text-warning">Owner (King):</strong> Absolute control of the system. Can create/remove roles and manage every aspect.
          </p>
          <p>
            • <strong>Admin:</strong> Full access to the admin panel. Can manage users, plans, and settings.
          </p>
          <p>
            • <strong>Support:</strong> Can view support tickets and messages, and reply to users.
          </p>
          <p>
            • <strong>Moderator:</strong> Can moderate content and manage user reports.
          </p>
          {isOwner && (
            <p className="pt-2 border-t">
              <strong className="text-primary">Nota:</strong> Only the owner can create and remove system roles.
            </p>
          )}
        </CardContent>
      </Card>

      {/* Dialogs */}
      {isOwner && (
        <CreateRoleDialog
          open={showCreateRole}
          onOpenChange={setShowCreateRole}
          onSuccess={refetch}
        />
      )}

      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent className="animate-scale-in">
          <AlertDialogHeader>
            <div className="flex items-center gap-2 text-destructive mb-2">
              <AlertTriangle className="h-5 w-5" />
              <AlertDialogTitle>Remove role?</AlertDialogTitle>
            </div>
            <AlertDialogDescription>
              You are about to permanently remove the role{" "}
              <strong className="text-foreground">{roleLabels[roleToDelete || ""] || roleToDelete}</strong> from all users.
              <br />
              <br />
              This action <strong className="text-destructive">cannot be undone</strong>.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="transition-all duration-200 hover:scale-105">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteConfirm}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90 transition-all duration-200 hover:scale-105"
            >
              <Trash2 className="h-4 w-4 mr-2" />
              Remove role
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Manage Users Dialog */}
      <Dialog open={showManageUsers} onOpenChange={setShowManageUsers}>
        <DialogContent className="max-w-2xl animate-scale-in">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <span className="transition-all duration-200 hover:scale-110 inline-block">
                {selectedRole && getRoleIcon(selectedRole)}
              </span>
              Manage users - {selectedRole && (roleLabels[selectedRole] || selectedRole)}
            </DialogTitle>
            <DialogDescription>
              Add or remove users for this role
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 max-h-[60vh] overflow-y-auto">
            {/* Add User Section - Hide for owner role */}
            {selectedRole !== "owner" && (
              <Card className="animate-fade-in">
                <CardHeader>
                  <CardTitle className="text-sm">Add user</CardTitle>
                </CardHeader>
                <CardContent>
                  <Select onValueChange={handleAddUserToRole}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select a user" />
                    </SelectTrigger>
                    <SelectContent>
                      {availableUsers.length === 0 ? (
                        <div className="p-2 text-sm text-muted-foreground text-center">
                          All users already have this role
                        </div>
                      ) : (
                        availableUsers.map((user: any) => (
                          <SelectItem key={user.id} value={user.id}>
                            {user.full_name || user.email}
                          </SelectItem>
                        ))
                      )}
                    </SelectContent>
                  </Select>
                </CardContent>
              </Card>
            )}

            {/* Current Users */}
            <Card className="animate-fade-in">
              <CardHeader>
                <CardTitle className="text-sm">Users with this role</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {roleUsers.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-4">
                    No users with this role
                  </p>
                ) : (
                  roleUsers.map((user: any) => (
                    <div 
                      key={user.id} 
                      className="flex items-center justify-between p-3 bg-muted/50 rounded-lg transition-all duration-200 hover:bg-muted hover:scale-[1.02]"
                    >
                      <div className="flex items-center gap-3">
                        <Avatar className="h-8 w-8">
                          <AvatarImage src={user.avatar_url || undefined} />
                          <AvatarFallback className="text-xs">
                            {getUserInitials(user.full_name, user.email)}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="font-medium text-sm">{user.full_name || "Sem nome"}</p>
                          <p className="text-xs text-muted-foreground">{user.email}</p>
                        </div>
                      </div>
                       {selectedRole !== "owner" && user.id !== OWNER_USER_ID && (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 w-8 p-0 text-destructive hover:text-destructive hover:bg-destructive/10 transition-all duration-200 hover:scale-110"
                          onClick={() => handleRemoveUserFromRole(user.id)}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};
