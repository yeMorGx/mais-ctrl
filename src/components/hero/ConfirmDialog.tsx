import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from "react";
import { AlertDialog, Button } from "@heroui/react";

/** Troca o confirm() do navegador por um AlertDialog do HeroUI. Uso: const ok = await confirm({ title }). */
type ConfirmOptions = {
  title: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
};

const ConfirmContext = createContext<(o: ConfirmOptions) => Promise<boolean>>(async () => false);

export const useConfirm = () => useContext(ConfirmContext);

export const ConfirmProvider = ({ children }: { children: ReactNode }) => {
  const [opts, setOpts] = useState<ConfirmOptions | null>(null);
  const resolver = useRef<((v: boolean) => void) | null>(null);

  const confirm = useCallback((o: ConfirmOptions) => {
    setOpts(o);
    return new Promise<boolean>((resolve) => {
      resolver.current = resolve;
    });
  }, []);

  const finish = (v: boolean) => {
    resolver.current?.(v);
    resolver.current = null;
    setOpts(null);
  };

  const danger = opts?.danger ?? true;

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      <AlertDialog>
        <AlertDialog.Backdrop isOpen={!!opts} onOpenChange={(open) => { if (!open) finish(false); }} isDismissable isKeyboardDismissDisabled={false}>
          <AlertDialog.Container placement="center" size="sm">
            <AlertDialog.Dialog>
              <AlertDialog.Header>
                <AlertDialog.Icon status={danger ? "danger" : "accent"} />
                <AlertDialog.Heading>{opts?.title}</AlertDialog.Heading>
              </AlertDialog.Header>
              {opts?.description && (
                <AlertDialog.Body>
                  <p>{opts.description}</p>
                </AlertDialog.Body>
              )}
              <AlertDialog.Footer>
                <Button variant="tertiary" onPress={() => finish(false)}>{opts?.cancelLabel ?? "Cancelar"}</Button>
                <Button variant={danger ? "danger" : "primary"} onPress={() => finish(true)}>{opts?.confirmLabel ?? "Confirmar"}</Button>
              </AlertDialog.Footer>
            </AlertDialog.Dialog>
          </AlertDialog.Container>
        </AlertDialog.Backdrop>
      </AlertDialog>
    </ConfirmContext.Provider>
  );
};
