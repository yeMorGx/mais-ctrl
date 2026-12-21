import { isDemo } from "./install";

/** Faixa no topo do /demo: deixa claro que os dados são fictícios e nada é salvo. */
export const DemoBanner = () => {
  if (!isDemo) return null;
  return (
    <div role="status" className="sticky top-0 z-[70] flex items-center justify-center gap-2 bg-primary px-4 py-2 text-center text-[13px] font-medium text-primary-foreground">
      Demonstração com dados totalmente fictícios. Nada do que você faz aqui é salvo.
    </div>
  );
};
