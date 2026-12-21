import type { ReactNode } from "react";
import { usePrivacy } from "@/hooks/usePrivacy";
import { cn } from "@/lib/utils";

/** Valor do salário: borrado até clicar; clicar de novo borra. Vale para todos os lugares em que ele aparece. */
export const Salary = ({ children, className }: { children: ReactNode; className?: string }) => {
  const { salaryHidden, setSalaryHidden } = usePrivacy();
  const label = salaryHidden ? "Mostrar salário" : "Esconder salário";
  return (
    <button type="button" onClick={(e) => { e.stopPropagation(); setSalaryHidden(!salaryHidden); }} aria-pressed={!salaryHidden} title={label}
      aria-label={salaryHidden ? label : undefined} className={cn("cursor-pointer rounded-md text-left", className)}>
      <span data-salary="" data-public="">{children}</span>
    </button>
  );
};
