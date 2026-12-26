import { useLayoutEffect, useRef, type ReactNode } from "react";
import { enterPage } from "@/lib/entrance";

/** Área de conteúdo do painel. Cada endereço novo (`id`) ganha a animação de entrada; `hold` espera a troca de espaço abrir. */
export const PageEntrance = ({ id, hold, className, children }: { id: string; hold: boolean; className?: string; children: ReactNode }) => {
  const root = useRef<HTMLDivElement>(null);
  const page = useRef<ReturnType<typeof enterPage> | null>(null);
  useLayoutEffect(() => {
    const now = enterPage(root.current!);
    page.current = now;
    return () => now.stop();
  }, [id]);
  useLayoutEffect(() => { if (!hold) page.current?.start(); }, [id, hold]);
  return <div ref={root} className={className}>{children}</div>;
};
