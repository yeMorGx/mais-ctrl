import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Aviso do "1 ano de +Premium grátis": quem assinar antes do app chegar às lojas
 * ganha 1 ano grátis no lançamento. Abre em toda visita ao painel, até a pessoa
 * clicar em "Não exibir novamente" (guardado por usuário neste aparelho).
 */
/** "admins": só admin/dono vê (fase de teste). "everyone": todos os não-+Premium. */
export const FREE_YEAR_ROLLOUT = "everyone" as "admins" | "everyone";

// Na fase de teste usa outra chave, para o teste não gastar o "não exibir" de verdade.
const key = (userId: string) =>
  `mc:free-year-${FREE_YEAR_ROLLOUT === "admins" ? "test-" : ""}dismissed:${userId}`;

const SERIF = { fontFamily: '"Crimson Text", Georgia, serif' };

/** Celular visto de frente. Quem usa corta a parte de baixo com a borda do modal. */
function Phone({ className }: { className?: string }) {
  return (
    <div aria-hidden className={cn("relative aspect-[1/2.05] w-[230px]", className)}>
      <span className="absolute -left-[3px] top-[19%] h-[5%] w-[3px] rounded-l bg-[#3a3a3a]" />
      <span className="absolute -left-[3px] top-[27%] h-[9%] w-[3px] rounded-l bg-[#3a3a3a]" />
      <span className="absolute -left-[3px] top-[38%] h-[9%] w-[3px] rounded-l bg-[#3a3a3a]" />
      <span className="absolute -right-[3px] top-[30%] h-[14%] w-[3px] rounded-r bg-[#3a3a3a]" />
      <div className="h-full w-full rounded-[42px] bg-gradient-to-b from-[#6a6a6a] via-[#3a3a3a] to-[#2a2a2a] p-[2px] shadow-[0_24px_60px_rgba(0,0,0,.55)]">
        <div className="h-full w-full rounded-[40px] bg-black p-[6px]">
          <div className="relative h-full w-full rounded-[34px] bg-[#1F1F1F]">
            <div className="absolute left-1/2 top-3 flex h-[22px] w-[76px] -translate-x-1/2 items-center justify-end rounded-full bg-black pr-[5px]">
              <span className="h-3 w-3 rounded-full bg-[#1b1b1b] ring-1 ring-white/5" />
            </div>
            <img src="/assets/logo.svg" alt="" className="absolute left-1/2 top-[27%] w-[62px] -translate-x-1/2" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function FreeYearModal({ userId, hidden, onOpen }: { userId?: string; hidden: boolean; onOpen?: (open: boolean) => void }) {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (!userId || hidden) { setOpen(false); return; }
    let dismissed = false;
    try { dismissed = localStorage.getItem(key(userId)) === "1"; } catch { /* sem storage: mostra */ }
    // ?novidades=1 reabre mesmo depois de dispensado (para testar).
    if (new URLSearchParams(window.location.search).get("novidades") === "1") dismissed = false;
    setOpen(!dismissed);
  }, [userId, hidden]);

  // Avisa o painel, para outro aviso não abrir por cima.
  useEffect(() => { onOpen?.(open); }, [open, onOpen]);

  const dismissForever = () => {
    if (userId) { try { localStorage.setItem(key(userId), "1"); } catch { /* ignora */ } }
    setOpen(false);
  };

  return (
    <DialogPrimitive.Root open={open} onOpenChange={setOpen}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-[60] bg-black/80 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
        <DialogPrimitive.Content
          data-free-year=""
          className="fixed left-1/2 top-1/2 z-[60] w-[calc(100%-2rem)] max-w-[760px] -translate-x-1/2 -translate-y-1/2 max-h-[calc(100dvh-2rem)] overflow-y-auto overflow-x-hidden rounded-[28px] bg-black text-white shadow-2xl outline-none data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95"
        >
          <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Crimson+Text:wght@700&display=swap" />
          <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-3/5"
            style={{ background: "radial-gradient(75% 95% at 72% 112%, #D9FBE9 0%, #1FD18A 32%, rgba(31,209,138,.35) 62%, transparent 100%), radial-gradient(45% 90% at 0% 112%, #1FD18A 0%, rgba(31,209,138,.45) 45%, transparent 100%)" }} />

          <DialogPrimitive.Close className="absolute right-4 top-4 z-10 rounded-full bg-white/10 p-2 text-white/80 transition-colors hover:bg-white/20 hover:text-white" aria-label="Fechar">
            <X className="h-4 w-4" />
          </DialogPrimitive.Close>

          <div className="relative overflow-hidden sm:min-h-[400px] sm:pl-[310px]">
            <Phone className="absolute left-[48px] top-12 hidden sm:block" />

            <div className="flex flex-col items-center px-6 pb-8 pt-12 text-center sm:min-h-[400px] sm:items-start sm:justify-center sm:py-10 sm:pl-0 sm:pr-10 sm:text-left">
              <span data-free-year-extra="" className="mb-3 inline-block rounded-full bg-[#1FD18A]/15 px-3 py-1 text-xs font-semibold tracking-wide text-[#1FD18A]">
                Novidade
              </span>
              <DialogPrimitive.Title style={SERIF} className="whitespace-nowrap text-[76px] font-bold leading-[.9] tracking-tight sm:text-[104px]">
                1 ANO
              </DialogPrimitive.Title>
              <p style={SERIF} className="mt-1 text-[22px] font-bold tracking-wide sm:text-[27px]">+PREMIUM | GRÁTIS</p>
              <DialogPrimitive.Description data-free-year-extra="" className="mt-5 text-[15px] leading-relaxed text-white/90">
                Assine o +Premium antes do app chegar ao Google Play e à App Store e ganhe 1 ano grátis no lançamento.
              </DialogPrimitive.Description>
              <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
                <button
                  type="button"
                  onClick={() => { setOpen(false); navigate("/pricing"); }}
                  className="rounded-full bg-[#1FD18A] px-6 py-3 text-sm font-bold text-[#0B100E] transition-opacity hover:opacity-90"
                >
                  Ver planos +Premium
                </button>
                <button
                  type="button"
                  onClick={dismissForever}
                  className="rounded-full bg-black/45 px-5 py-3 text-sm font-medium text-white transition-colors hover:bg-black/65"
                >
                  Não exibir novamente
                </button>
              </div>
            </div>

            {/* No celular a figura vai para baixo do texto, também cortada pela borda. */}
            <div className="flex h-[222px] items-start justify-center overflow-hidden pt-1 sm:hidden">
              <Phone className="shrink-0" />
            </div>
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
