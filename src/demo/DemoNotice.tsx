import { useEffect, useRef, useState } from "react";
import { LogoMark } from "@/components/Logo";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { isDemo } from "./install";

/** O aviso abre a cada entrada no demo. O painel espera por ele para mostrar o ticket do plano. */
export const useDemoNotice = () => {
  const [open, setOpen] = useState(isDemo);
  return { open, close: () => setOpen(false) };
};

export const DemoNotice = ({ open, onClose }: { open: boolean; onClose: () => void }) => (
  <Dialog open={open} onOpenChange={(o) => { if (!o) onClose(); }}>
    <DialogContent className="sm:max-w-[420px]">
      <LogoMark className="mt-2 h-10 w-10" />
      <DialogHeader>
        <DialogTitle>Esta é uma demonstração</DialogTitle>
        <DialogDescription>
          Use o painel à vontade. As pessoas e os valores são fictícios, e nada do que você fizer aqui fica salvo.
        </DialogDescription>
      </DialogHeader>
      <Button className="w-full" onClick={onClose}>Começar</Button>
    </DialogContent>
  </Dialog>
);

/** Tempo que a pessoa tem para olhar o painel antes do convite. */
export const DEMO_INVITE_AFTER_MS = 3 * 60 * 1000;
/** Antes disso, sair com o mouse não abre o convite (a pessoa mal começou a olhar). */
export const DEMO_EXIT_AFTER_MS = 8 * 1000;

const anotherDialogOpen = () => !!document.querySelector('[role="dialog"]:not([data-state="closed"])');

/**
 * Convite para criar a conta. Abre depois de alguns minutos no demo ou quando o mouse sai pela parte de cima
 * da janela (indo para as abas ou para fechar). Aparece uma vez por visita e nunca por cima de outra janela.
 */
export const DemoInvite = ({ waiting, afterMs = DEMO_INVITE_AFTER_MS }: { waiting: boolean; afterMs?: number }) => {
  const [reason, setReason] = useState<"time" | "exit" | null>(null);
  const shown = useRef(false);
  const show = (why: "time" | "exit") => {
    if (shown.current || anotherDialogOpen()) return false;
    shown.current = true;
    setReason(why);
    return true;
  };

  // pelo tempo: vencido o prazo, espera qualquer outra janela (o ticket do plano, por exemplo) fechar
  useEffect(() => {
    if (waiting) return;
    let poll: number | undefined;
    const id = window.setTimeout(() => {
      const tryOpen = () => { if (shown.current || show("time")) window.clearInterval(poll); };
      poll = window.setInterval(tryOpen, 1000);
      tryOpen();
    }, afterMs);
    return () => { window.clearTimeout(id); window.clearInterval(poll); };
  }, [waiting, afterMs]);

  // pela saída: o mouse deixa a página pelo topo (só existe em computador)
  useEffect(() => {
    if (waiting) return;
    const since = Date.now();
    const onOut = (e: MouseEvent) => {
      if (e.relatedTarget || e.clientY > 0 || Date.now() - since < DEMO_EXIT_AFTER_MS) return;
      show("exit");
    };
    document.addEventListener("mouseout", onOut);
    return () => document.removeEventListener("mouseout", onOut);
  }, [waiting]);

  const exit = reason === "exit";
  return (
    <Dialog open={reason !== null} onOpenChange={(o) => { if (!o) setReason(null); }}>
      <DialogContent className="sm:max-w-[420px]">
        <LogoMark className="mt-2 h-10 w-10" />
        <DialogHeader>
          <DialogTitle>{exit ? "Já vai embora?" : "Gostou do +Ctrl?"}</DialogTitle>
          <DialogDescription>
            {exit
              ? "Antes de sair, teste com as suas assinaturas, cartões e dívidas de verdade. A conta é grátis e leva alguns minutos."
              : "Crie sua conta grátis e comece com as suas assinaturas, cartões e dívidas de verdade. Leva alguns minutos."}
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-2">
          <Button asChild className="w-full"><a href="/comecar">Criar minha conta</a></Button>
          <Button variant="ghost" className="w-full" onClick={() => setReason(null)}>Continuar vendo o demo</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
