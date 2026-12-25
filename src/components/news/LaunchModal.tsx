import { useEffect, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { useNavigate } from "react-router-dom";
import { useCouple } from "@/hooks/useCouple";
import { useQueryClient } from "@tanstack/react-query";
import { markLaunchSeen, useLaunchOffer } from "@/hooks/useLaunches";
import { isEn } from "@/i18n/lang";
import { inLang, launchFor, slugOf, type Launch } from "@/lib/launches";
import { LaunchDeck } from "./LaunchDeck";

/** Modal de um lançamento. `test`: aberto pelo admin, só para ver; os botões não saem da tela. */
export const LaunchModal = ({ launch, onClose, test }: { launch: Launch | null; onClose: () => void; test?: boolean }) => {
  const navigate = useNavigate();
  const [slide, setSlide] = useState(0);
  // Segura o conteúdo enquanto a janela fecha.
  const [shown, setShown] = useState(launch);
  useEffect(() => { if (launch) { setShown(launch); setSlide(0); } }, [launch]);
  const go = (path: string) => { onClose(); if (!test) { navigate(path); window.scrollTo({ top: 0 }); } };
  return (
    <Dialog.Root open={!!launch} onOpenChange={(o) => { if (!o) onClose(); }}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[60] bg-black/75 backdrop-blur-sm data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <Dialog.Content className="nw-dialog" aria-describedby={undefined} onOpenAutoFocus={(e) => { e.preventDefault(); (e.currentTarget as HTMLElement).focus(); }}>
          <Dialog.Title className="sr-only">Novidades do +Ctrl</Dialog.Title>
          {shown && <LaunchDeck launch={shown} slide={slide} onSlide={setSlide} onClose={onClose} onOpen={go} onAll={() => go(`/changelog#${slugOf(shown)}`)} />}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
};

export type NewsState = "wait" | "none" | "shown";
/** Abre o lançamento mais novo, uma vez por pessoa. Avisa o painel para os outros avisos esperarem ou ficarem para a próxima visita. */
export const LaunchGate = ({ userId, since, premium, hidden, onState }: { userId?: string; since?: string; premium: boolean; hidden: boolean; onState: (s: NewsState) => void }) => {
  const qc = useQueryClient();
  const offer = useLaunchOffer(userId);
  const couple = useCouple(!!offer.data?.launches.some((l) => l.audience === "couple"));
  const [launch, setLaunch] = useState<Launch | null>(null);
  const [done, setDone] = useState(false);
  const ready = !hidden && !done && !!userId && !!since && !offer.isPending && !couple.isLoading;
  useEffect(() => {
    if (!ready) return;
    const next = offer.data && launchFor(offer.data.launches, offer.data.seen, { premium, couple: couple.data?.status === "active", since: since! });
    if (!next) { setDone(true); return onState("none"); }
    // Um respiro para o painel aparecer antes.
    const t = window.setTimeout(() => { setDone(true); onState("shown"); setLaunch(inLang(next, isEn)); void markLaunchSeen(userId!, next.id).then(() => qc.invalidateQueries({ queryKey: ["launch-unread", userId] })); }, 800);
    return () => window.clearTimeout(t);
  }, [ready, offer.data, couple.data?.status, premium, since, userId, onState, qc]);
  return <LaunchModal launch={launch} onClose={() => setLaunch(null)} />;
};
