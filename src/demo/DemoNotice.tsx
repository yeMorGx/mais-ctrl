import { useEffect, useState } from "react";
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

/** Convite para criar a conta. A contagem começa quando o aviso inicial fecha; aparece uma vez por visita. */
export const DemoInvite = ({ waiting, afterMs = DEMO_INVITE_AFTER_MS }: { waiting: boolean; afterMs?: number }) => {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (waiting) return;
    let poll: number | undefined;
    // Vencido o tempo, espera qualquer outra janela aberta (o ticket do plano, por exemplo) fechar.
    const id = window.setTimeout(() => {
      const tryOpen = () => {
        if (document.querySelector('[role="dialog"]:not([data-state="closed"])')) return;
        window.clearInterval(poll);
        setOpen(true);
      };
      poll = window.setInterval(tryOpen, 1000);
      tryOpen();
    }, afterMs);
    return () => { window.clearTimeout(id); window.clearInterval(poll); };
  }, [waiting, afterMs]);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="sm:max-w-[420px]">
        <LogoMark className="mt-2 h-10 w-10" />
        <DialogHeader>
          <DialogTitle>Gostou do +Ctrl?</DialogTitle>
          <DialogDescription>
            Crie sua conta grátis e comece com as suas assinaturas, cartões e dívidas de verdade. Leva alguns minutos.
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-2">
          <Button asChild className="w-full"><a href="/comecar">Criar minha conta</a></Button>
          <Button variant="ghost" className="w-full" onClick={() => setOpen(false)}>Continuar vendo o demo</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
