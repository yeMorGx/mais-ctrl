import type { ReactNode } from "react";
import { motion } from "framer-motion";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

export const Segment = <T extends string>({ label, value, options, onChange }: { label: string; value: T; options: [T, string][]; onChange: (v: T) => void }) => (
  <div role="radiogroup" aria-label={label} className="flex rounded-xl bg-secondary p-1">
    {options.map(([k, text]) => (
      <button key={k} type="button" role="radio" aria-checked={value === k} onClick={() => onChange(k)}
        className={cn("relative h-9 flex-1 whitespace-nowrap rounded-lg px-2 text-[13px] font-medium transition-colors", value === k ? "text-foreground" : "text-muted-foreground hover:text-foreground")}>
        {value === k && <motion.span layoutId={`seg-${label}`} className="absolute inset-0 rounded-lg bg-foreground/10" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
        <span className="relative">{text}</span>
      </button>
    ))}
  </div>
);

export const Field = ({ label, htmlFor, hint, children, className }: { label: string; htmlFor?: string; hint?: ReactNode; children: ReactNode; className?: string }) => (
  <div className={cn("space-y-2", className)}>
    <Label htmlFor={htmlFor}>{label}</Label>
    {children}
    {hint && <p className="text-[12.5px] text-muted-foreground">{hint}</p>}
  </div>
);
