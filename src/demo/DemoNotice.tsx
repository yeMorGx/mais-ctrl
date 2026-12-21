import { useState } from "react";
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
