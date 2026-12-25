import { useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { Download, Loader2, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { isDemo } from "@/demo/install";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { isEn } from "@/i18n/lang";
import { supabase } from "@/integrations/supabase/client";
import { exportCsv } from "@/lib/exportData";
import { Box, Panel, SettingRow } from "./parts";

const WORD = isEn ? "DELETE" : "EXCLUIR";
const WHY: Record<string, string> = {
  admin: "Contas de administrador não podem ser excluídas por aqui.",
  commission: "Você tem comissão de afiliado a receber. Saque o valor antes de excluir a conta.",
  stripe: "Não deu para cancelar a cobrança do seu plano, então nada foi excluído. Tente de novo.",
  auth: "Sua sessão expirou. Entre de novo e repita.",
};

export const DataPanel = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [exporting, setExporting] = useState(false);
  const [open, setOpen] = useState(false);

  const download = async () => {
    if (!user) return;
    setExporting(true);
    try {
      const url = URL.createObjectURL(new Blob([await exportCsv(user.id)], { type: "text/csv;charset=utf-8" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = `maisctrl-${format(new Date(), "yyyy-MM-dd")}.csv`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
    } catch {
      toast({ title: "Não deu para exportar", description: "Confira a internet e tente de novo.", variant: "destructive" });
    } finally { setExporting(false); }
  };

  return (
    <Panel title="Seus dados">
      <Box>
        <SettingRow icon={Download} label="Exportar" hint="Uma planilha CSV com tudo que você cadastrou. Abre no Excel e no Google Planilhas.">
          <Button variant="outline" size="sm" className="rounded-full" disabled={exporting} onClick={download}>
            {exporting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}{exporting ? "Exportando..." : "Baixar"}
          </Button>
        </SettingRow>
      </Box>
      <Box>
        <SettingRow icon={Trash2} label="Excluir conta" hint="Apaga tudo e cancela o seu plano. Não dá para desfazer.">
          <Button variant="outline" size="sm" className="rounded-full text-destructive hover:text-destructive" onClick={() => setOpen(true)}>Excluir</Button>
        </SettingRow>
      </Box>
      <DeleteDialog open={open} onClose={() => setOpen(false)} />
    </Panel>
  );
};

const DeleteDialog = ({ open, onClose }: { open: boolean; onClose: () => void }) => {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const close = () => { if (busy) return; setTyped(""); setError(null); onClose(); };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (typed.trim().toUpperCase() !== WORD || !user) return;
    if (isDemo) return setError("Na demonstração nada é excluído.");
    setBusy(true); setError(null);
    const { data, error } = await supabase.functions.invoke("delete-account", { body: { confirm: "delete-my-account" } });
    if (error || !data?.ok) {
      const context = (error as { context?: unknown } | null)?.context;
      const code = context instanceof Response ? (await context.json().catch(() => null))?.code : null;
      setError(WHY[code] ?? "Não deu para excluir a conta agora. Tente de novo ou fale com o suporte.");
      setBusy(false);
      return;
    }
    // A conta não existe mais: tira deste aparelho a sessão e o que era dela.
    await supabase.auth.signOut({ scope: "local" }).catch(() => {});
    try { Object.keys(localStorage).filter((k) => k.includes(user.id)).forEach((k) => localStorage.removeItem(k)); } catch { /* modo privado */ }
    qc.clear();
    window.location.replace("/");
  };

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) close(); }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Excluir a sua conta?</DialogTitle>
          <DialogDescription>Isso não pode ser desfeito. Se quiser guardar algo, exporte antes.</DialogDescription>
        </DialogHeader>
        <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
          <li>Seu login e tudo que você cadastrou são apagados.</li>
          <li>Se você tem plano pago, ele é cancelado na hora, e o tempo que falta se perde.</li>
          <li>Se você criou o Couple, ele acaba para os dois. Se foi convidado, as contas do casal ficam com a outra pessoa.</li>
          <li>As assinaturas que você divide no +Share deixam de aparecer para as outras pessoas.</li>
        </ul>
        <form noValidate onSubmit={submit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="delete-word">Digite {WORD} para confirmar</Label>
            <Input id="delete-word" autoComplete="off" value={typed} disabled={busy} onChange={(e) => setTyped(e.target.value)} />
            {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          </div>
          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" className="rounded-full" disabled={busy} onClick={close}>Cancelar</Button>
            <Button type="submit" variant="destructive" className="rounded-full" disabled={busy || typed.trim().toUpperCase() !== WORD}>
              {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}{busy ? "Excluindo..." : "Excluir conta"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
