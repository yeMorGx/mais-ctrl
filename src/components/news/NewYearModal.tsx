import { useEffect, useRef, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { newYearSeason } from "@/lib/newYear";
import { Fireworks, type Sky } from "./Fireworks";
import type { NewsState } from "./LaunchModal";
import "./news.css";

const key = (userId: string) => `mc:new-year-2027:${userId}`;
const OPEN = "maisctrl:new-year";
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Pílula fina no topo do painel, até 31 de janeiro. Tocar abre o modal de novo. */
export const NewYearPill = () => newYearSeason(new Date()) ? (
  <div className="flex justify-center px-3 pb-1 pt-2">
    <button type="button" className="ny-pill" onClick={() => window.dispatchEvent(new Event(OPEN))}>
      <span className="nw-serif">Feliz 2027</span><span>Feliz ano novo!</span>
    </button>
  </div>
) : null;

/** O modal abre sozinho uma vez para cada pessoa, neste aparelho. Avisa o painel para os outros avisos ficarem para a próxima visita. */
export const NewYearGate = ({ userId, hidden, onState }: { userId?: string; hidden: boolean; onState: (s: NewsState) => void }) => {
  const [open, setOpen] = useState(false), [done, setDone] = useState(false), sky = useRef<Sky>(null);
  useEffect(() => {
    if (!userId || hidden || done) return;
    let seen: string | null = null;
    try { seen = localStorage.getItem(key(userId)); } catch { /* sem armazenamento: mostra */ }
    if (seen || !newYearSeason(new Date())) { setDone(true); return onState("none"); }
    // Um respiro para o painel aparecer antes.
    const t = window.setTimeout(() => {
      try { localStorage.setItem(key(userId), "1"); } catch { /* ignora */ }
      setDone(true); setOpen(true); onState("shown");
    }, 800);
    return () => window.clearTimeout(t);
  }, [userId, hidden, done, onState]);
  useEffect(() => {
    const show = () => setOpen(true);
    window.addEventListener(OPEN, show);
    return () => window.removeEventListener(OPEN, show);
  }, []);
  useEffect(() => {
    if (!open || calm()) return;
    const ts = [500, 1000, 1700].map((ms) => window.setTimeout(() => sky.current?.burst(), ms));
    return () => ts.forEach((t) => window.clearTimeout(t));
  }, [open]);

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[60] bg-black/75 backdrop-blur-sm data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <Dialog.Content className="nw ny-dialog" onOpenAutoFocus={(e) => { e.preventDefault(); (e.currentTarget as HTMLElement).focus(); }}>
          <img src="/news/ano-novo.webp" alt="" className="ny-photo" />
          <div aria-hidden className="ny-shade" />
          <Fireworks ref={sky} className="ny-sky" />
          <div aria-hidden className="ny-touch" onPointerDown={(e) => { const r = e.currentTarget.getBoundingClientRect(); sky.current?.burst(e.clientX - r.left, e.clientY - r.top); }} />
          <div className="ny-say">
            <Dialog.Title className="nw-serif">Feliz 2027</Dialog.Title>
            <Dialog.Description>Que o ano seja leve, no bolso e na vida. Obrigado por estar com a gente.</Dialog.Description>
            <div className="ny-row">
              <button type="button" className="nw-btn" onClick={() => sky.current?.burst()}>Soltar fogos</button>
              <button type="button" className="nw-btn q" onClick={() => setOpen(false)}>Começar o ano</button>
            </div>
          </div>
          <Dialog.Close className="nw-x" aria-label="Fechar"><X size={20} /></Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
};
