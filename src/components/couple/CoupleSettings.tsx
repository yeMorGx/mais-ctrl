import { useState } from "react";
import { Loader2, Trash2, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/cards/CardFields";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { supabase } from "@/integrations/supabase/client";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import type { Couple } from "@/hooks/useCouple";
import { DateInput } from "@/components/hero/DateInput";
import { clearCovers, clearWishPhotos } from "@/hooks/useCoupleCover";
import { Panel } from "./parts";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabase as any;

interface Props { couple: Couple; }

/** Configurações do Couple: nome, data e desfazer o par. */
export const CoupleSettings = ({ couple }: Props) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const qc = useQueryClient();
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
      toast({ title: "Configurações salvas" });
      qc.invalidateQueries({ queryKey: ["couple"] });
    } catch (e) {
      toast({ title: "Erro", description: e instanceof Error ? e.message : "", variant: "destructive" });
    } finally { setSaving(false); }
  };

  const dissolve = async () => {
    setDissolving(true);
    try {
      // Owner: delete entire couple (cascades to related tables)
      // Partner: just leave the couple
      if (isOwner) {
        await clearCovers(couple.id);
        const { error } = await db.from("couples").delete().eq("id", couple.id);
        if (error) throw error;
        toast({ title: "Espaço Couple desfeito" });
      } else {
        await clearWishPhotos(couple.id, user!.id);
        const { error } = await db.rpc("leave_couple", { _couple_id: couple.id });
        if (error) throw error;
        toast({ title: "Você saiu do espaço Couple" });
      }
      qc.invalidateQueries({ queryKey: ["couple"] });
    } catch (e) {
      toast({ title: "Erro", description: e instanceof Error ? e.message : "", variant: "destructive" });
    } finally { setDissolving(false); }
  };

  return (
    <div className="grid grid-cols-1 items-start gap-3 lg:grid-cols-2">
      <Panel title="Espaço de vocês">
        <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); save(); }}>
          <Field label="Nome do espaço" htmlFor="cs-name">
            <Input id="cs-name" value={name} maxLength={60} onChange={(e) => setName(e.target.value)} placeholder="Ex.: João & Maria" disabled={!isOwner} />
          </Field>
          <Field label="Juntos desde" htmlFor="cs-since">
            <DateInput id="cs-since" aria-label="Juntos desde" value={startedAt} disabled={!isOwner} onChange={(e) => setStartedAt(e.target.value)} />
          </Field>
          {isOwner
            ? <Button type="submit" disabled={saving}>{saving ? <Loader2 className="h-4 w-4 animate-spin" /> : "Salvar"}</Button>
            : <p className="text-[13px] text-muted-foreground">Só quem criou o espaço pode mudar o nome e a data.</p>}
        </form>
      </Panel>
      <Panel title={isOwner ? "Desfazer o par" : "Sair do espaço"}>
        <p className="mb-5 text-[14px] text-muted-foreground">
          {isOwner
            ? "Isso vai apagar o espaço Couple e todos os dados compartilhados (contas, acertos, sonhos, patrimônio, desejos, lugares, encontros, datas e compromissos). Não dá para desfazer."
            : "Você vai deixar de fazer parte deste espaço. Seus desejos, votos, planos de presente e compromissos só seus são apagados. O criador poderá convidar outra pessoa depois."}
        </p>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="destructive" size="sm">
              {isOwner ? <><Trash2 className="mr-1 h-4 w-4" /> Desfazer par</> : <><LogOut className="mr-1 h-4 w-4" /> Sair do Couple</>}
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Tem certeza?</AlertDialogTitle>
              <AlertDialogDescription>
                {isOwner
                  ? "Todos os dados do espaço Couple serão apagados permanentemente."
                  : "Você sairá deste espaço Couple. Poderá ser convidado(a) novamente pelo criador."}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancelar</AlertDialogCancel>
              <AlertDialogAction onClick={dissolve} disabled={dissolving} className="bg-destructive hover:bg-destructive/90">
                {dissolving ? <Loader2 className="h-4 w-4 animate-spin" /> : "Confirmar"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </Panel>
    </div>
  );
};
