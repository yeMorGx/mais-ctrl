import { useEffect, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { usePrivacy } from "@/hooks/usePrivacy";
import { cn } from "@/lib/utils";

/** "admins": só admin/dono vê (fase de teste). "everyone": todos, uma vez. */
export const PRIVACY_NEWS_ROLLOUT: "admins" | "everyone" = "admins";
const key = (userId: string) => `mc:privacy-news-${PRIVACY_NEWS_ROLLOUT === "admins" ? "test-" : ""}seen:${userId}`;

/** Aviso da novidade: aparece uma vez por pessoa, com uma amostra do borrão. */
export const PrivacyNews = ({ userId, hidden }: { userId?: string; hidden: boolean }) => {
  const [open, setOpen] = useState(false);
  const [sample, setSample] = useState(true);
  const { hidden: on, setHidden } = usePrivacy();

  useEffect(() => {
    if (!userId || hidden) { setOpen(false); return; }
    let seen = false;
    try { seen = localStorage.getItem(key(userId)) === "1"; } catch { /* sem storage: mostra */ }
    // ?privacidade=1 reabre mesmo depois de visto (para testar).
    setOpen(!seen || new URLSearchParams(window.location.search).get("privacidade") === "1");
  }, [userId, hidden]);

  const close = () => {
    if (userId) { try { localStorage.setItem(key(userId), "1"); } catch { /* ignora */ } }
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) close(); }}>
      <DialogContent className="sm:max-w-[440px]">
        <button type="button" data-public="" onClick={() => setSample(!sample)} aria-label={sample ? "Mostrar valores do exemplo" : "Esconder valores do exemplo"}
          className="mt-4 flex w-full items-center justify-between gap-4 rounded-2xl bg-secondary p-5 text-left">
          <span>
            <span className="block text-[13px] text-muted-foreground">Exemplo</span>
            <span className={cn("mt-1 block text-[1.9rem] font-semibold leading-none tracking-tight tabular-nums transition-[filter] duration-300", sample && "blur-[9px]")}>R$ 1.250,00</span>
          </span>
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground">{sample ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}</span>
        </button>
        <DialogHeader>
          <DialogTitle>Esconda os seus valores</DialogTitle>
          <DialogDescription>
            Toque no olho, no topo do painel, para borrar todos os valores. Passe o mouse ou toque em um deles para ver só aquele. O salário fica borrado até você clicar nele.
          </DialogDescription>
        </DialogHeader>
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={close}>Entendi</Button>
          {!on && <Button onClick={() => { setHidden(true); close(); }}>Esconder agora</Button>}
        </div>
      </DialogContent>
    </Dialog>
  );
};
