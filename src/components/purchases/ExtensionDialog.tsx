import { useState } from "react";
import { Copy, Download, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useConfirm } from "@/components/hero/ConfirmDialog";
import { useToast } from "@/hooks/use-toast";
import type { usePurchases } from "@/hooks/usePurchases";

const ZIP = "/downloads/ctrl-extension.zip";
const PAGE = /Edg\//.test(navigator.userAgent) ? "edge://extensions" : /OPR\//.test(navigator.userAgent) ? "opera://extensions" : "chrome://extensions";
const STEPS = [
  "Baixe o arquivo, clique nele com o botão direito e em Extrair tudo. Guarde a pasta num lugar fixo: se ela for apagada, a extensão para.",
  `Copie ${PAGE}, cole na barra de endereço e ligue o Modo do desenvolvedor.`,
  "Clique em Carregar sem compactação e escolha a pasta ctrl-extension.",
  "Volte aqui, recarregue a página e clique em Conectar.",
];
const day = (iso: string) => new Date(iso).toLocaleDateString("pt-BR");

/** Instalar, conectar e revogar a +Ctrl Extension. Só abre quando a pessoa pede. */
export const ExtensionDialog = ({ open, onOpenChange, purchases }: {
  open: boolean; onOpenChange: (o: boolean) => void; purchases: Pick<ReturnType<typeof usePurchases>, "keys" | "connect" | "revoke">;
}) => {
  const { toast } = useToast();
  const confirm = useConfirm();
  const [busy, setBusy] = useState(false);
  const { keys } = purchases;

  const connect = async () => {
    setBusy(true);
    try {
      if (await purchases.connect()) toast({ title: "Extensão conectada" });
      else toast({ title: "Extensão não encontrada", description: "Instale a +Ctrl Extension neste navegador, recarregue esta página e tente de novo.", variant: "destructive" });
    } catch (e) {
      toast({ title: "Não foi possível conectar", description: e instanceof Error ? e.message : "", variant: "destructive" });
    } finally { setBusy(false); }
  };

  const revoke = async (id: string) => {
    if (!(await confirm({ title: "Desconectar a extensão?", description: "Ela deixa de registrar compras até você conectar de novo.", confirmLabel: "Desconectar" }))) return;
    try { await purchases.revoke(id); }
    catch (e) { toast({ title: "Não deu certo", description: e instanceof Error ? e.message : "Tente de novo.", variant: "destructive" }); }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>+Ctrl Extension</DialogTitle>
          <DialogDescription>Ela avisa quando você termina uma compra e pergunta se quer registrar aqui. Nada é enviado sem o seu clique.</DialogDescription>
        </DialogHeader>
        {keys.length > 0 && (
          <ul className="space-y-2">
            {keys.map((k) => (
              <li key={k.id} className="flex items-center justify-between gap-3 rounded-xl bg-secondary/60 py-2 pl-4 pr-2 text-sm">
                <span className="min-w-0">
                  <span className="block truncate font-medium">{k.label}</span>
                  <span className="block text-xs text-muted-foreground">Conectada em {day(k.created_at)}{k.last_used_at ? ` · último uso ${day(k.last_used_at)}` : ""}</span>
                </span>
                <Button variant="ghost" size="sm" className="shrink-0" onClick={() => revoke(k.id)}>Desconectar</Button>
              </li>
            ))}
          </ul>
        )}
        <p className="text-sm text-muted-foreground md:hidden">A extensão funciona no Chrome, Edge e Opera do computador. Abra esta tela por lá para instalar.</p>
        <div className="hidden space-y-5 md:block">
          <ol className="space-y-3 text-sm">
            {STEPS.map((s, i) => (
              <li key={s} className="flex gap-3"><span className="w-4 shrink-0 font-semibold text-primary">{i + 1}</span><span className="select-text">{s}</span></li>
            ))}
          </ol>
          <div className="flex flex-wrap gap-2">
            <Button asChild><a href={ZIP} download="ctrl-extension.zip"><Download className="mr-2 h-4 w-4" />Baixar</a></Button>
            <Button variant="outline" onClick={() => navigator.clipboard.writeText(PAGE).then(() => toast({ title: "Endereço copiado", description: "Cole na barra de endereço do navegador." }))}>
              <Copy className="mr-2 h-4 w-4" />Copiar endereço
            </Button>
            <Button variant="outline" disabled={busy} onClick={connect}>{busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Conectar</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
