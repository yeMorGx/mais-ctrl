import { useState } from "react";
import { Settings, Loader2, Trash2, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription, DialogTrigger } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { supabase } from "@/integrations/supabase/client";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import type { Couple } from "@/hooks/useCouple";
import { DateInput } from "@/components/hero/DateInput";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabase as any;

interface Props { couple: Couple; }

export const CoupleSettings = ({ couple }: Props) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(couple.couple_name || "");
  const [startedAt, setStartedAt] = useState((couple.started_at || "").slice(0, 10));
  const [saving, setSaving] = useState(false);
  const [dissolving, setDissolving] = useState(false);

  const isOwner = user?.id === couple.owner_id;

  const save = async () => {
    setSaving(true);
    try {
      const { error } = await db.from("couples").update({ couple_name: name, started_at: startedAt || null }).eq("id", couple.id);
      if (error) throw error;
      toast({ title: "Settings saved" });
      qc.invalidateQueries({ queryKey: ["couple"] });
      setOpen(false);
    } catch (e) {
      toast({ title: "Error", description: e instanceof Error ? e.message : "", variant: "destructive" });
    } finally { setSaving(false); }
  };

  const dissolve = async () => {
    setDissolving(true);
    try {
      // Owner: delete entire couple (cascades to related tables)
      // Partner: just leave the couple
      if (isOwner) {
        const { error } = await db.from("couples").delete().eq("id", couple.id);
        if (error) throw error;
        toast({ title: "+2 space removed" });
      } else {
        const { error } = await db.from("couples").update({ partner_id: null, status: "pending" }).eq("id", couple.id);
        if (error) throw error;
        toast({ title: "You left the +2 space" });
      }
      qc.invalidateQueries({ queryKey: ["couple"] });
      setOpen(false);
    } catch (e) {
      toast({ title: "Error", description: e instanceof Error ? e.message : "", variant: "destructive" });
    } finally { setDissolving(false); }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="icon" className="rounded-full">
          <Settings className="h-4 w-4" />
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>+2 settings</DialogTitle>
          <DialogDescription>Customize the shared space.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <Label>Space name</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Alex & Sam" disabled={!isOwner} />
            {!isOwner && <p className="mt-1 text-xs text-muted-foreground">Only the space creator can change the name.</p>}
          </div>
          <div>
            <Label>Start date</Label>
            <DateInput value={startedAt} onChange={(e) => setStartedAt(e.target.value)} />
          </div>

          <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-4">
            <p className="mb-1 text-sm font-semibold text-destructive">
              {isOwner ? "Dissolve the pair" : "Leave the space"}
            </p>
            <p className="mb-3 text-xs text-muted-foreground">
              {isOwner
                ? "This will delete the +2 space and all shared data (income, expenses, dreams, timeline...). This cannot be undone."
                : "You will no longer be part of this space. The creator can invite someone else later."}
            </p>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="destructive" size="sm">
                  {isOwner ? <><Trash2 className="mr-1 h-4 w-4" /> Dissolve the pair</> : <><LogOut className="mr-1 h-4 w-4" /> Leave +2</>}
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Tem certeza?</AlertDialogTitle>
                  <AlertDialogDescription>
                    {isOwner
                      ? "All data in the +2 space will be permanently deleted."
                      : "You will leave this +2 space. The creator can invite you again later."}
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction onClick={dissolve} disabled={dissolving} className="bg-destructive hover:bg-destructive/90">
                    {dissolving ? <Loader2 className="h-4 w-4 animate-spin" /> : "Confirm"}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>Close</Button>
          <Button onClick={save} disabled={saving || !isOwner}>
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : "Save"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
