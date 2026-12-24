import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/** Uma parte das Configurações: título e cartões. */
export const Panel = ({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) => (
  <section className="space-y-4">
    <div>
      <h2 className="text-xl font-semibold">{title}</h2>
      {hint && <p className="mt-1 text-sm text-muted-foreground">{hint}</p>}
    </div>
    {children}
  </section>
);

export const Box = ({ children, className }: { children: ReactNode; className?: string }) => (
  <div className={cn("rounded-[20px] bg-card p-5", className)}>{children}</div>
);

/** Linha com nome à esquerda e controle à direita. `htmlFor` liga o nome ao controle. */
export const SettingRow = ({ icon: Icon, label, hint, htmlFor, children }: { icon?: LucideIcon | ((p: { className?: string }) => ReactNode); label: string; hint?: ReactNode; htmlFor?: string; children: ReactNode }) => {
  const Name = htmlFor ? "label" : "p";
  return (
    <div className="flex min-h-12 items-center justify-between gap-4">
      <div className="flex min-w-0 items-center gap-3">
        {Icon && <Icon className="h-5 w-5 shrink-0 text-muted-foreground" />}
        <div className="min-w-0">
          <Name htmlFor={htmlFor} className="block text-[15px] font-medium">{label}</Name>
          {hint && <div className="text-sm text-muted-foreground">{hint}</div>}
        </div>
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
};
