import { motion } from "framer-motion";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

/** Bolinha de "paguei". */
export const PayCheck = ({ paid, label, onClick }: { paid: boolean; label: string; onClick: () => void }) => (
  <button type="button" role="checkbox" aria-checked={paid} aria-label={label} onClick={onClick} className="grid h-11 w-11 shrink-0 place-items-center rounded-full">
    <motion.span whileTap={{ scale: 0.8 }}
      className={cn("grid h-7 w-7 place-items-center rounded-full transition-colors",
        paid ? "bg-primary text-primary-foreground" : "bg-secondary text-transparent ring-1 ring-foreground/15 hover:text-muted-foreground")}>
      <motion.span initial={false} animate={{ scale: paid ? [0.4, 1.25, 1] : 1 }} transition={{ duration: 0.3 }}><Check className="h-4 w-4" strokeWidth={3} /></motion.span>
    </motion.span>
  </button>
);
